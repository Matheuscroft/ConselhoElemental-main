/**
 * Enfermaria (ADR-020): as regras que leem os registros. Puro: recebe o estado e devolve o que mostrar.
 *
 * Os pontos não moram aqui. O atendimento único que paga tem um encargo, e o que se repete tem um ciclo:
 * "Fui" é concluir o encargo, ou o ciclo naquele dia. A Enfermaria só lê os dois, então nada paga duas vezes.
 */
import { completionDay, type CompletionDayLike } from '../cycles/completion-day';
import { dailyDateKey } from '../cycles/daily-tracking';
import { recurrenceMatchesDate, type RecurrenceSchedule } from '../temporal/recurrence';
import { especialidade, mesmoLocal, type Local } from './corpo';
import {
  TIPOS_DE_ATENDIMENTO, TIPOS_QUE_PAGAM, atendimentosDe, diasDoCicloDe, donoDoCaderno, ehDiaDoCiclo, ehDoCaderno, ehVacina, idDoDiaDoCiclo, problemasDe,
  receitasDe, type Atendimento, type DiaDoCiclo, type ItemDaEnfermaria, type Problema, type Receita, type RegistroDaEnfermaria,
  type SituacaoDoAtendimento, type SituacaoDoProblema,
} from './tipos';

export const MODULO_DA_ENFERMARIA = 'modulo_enfermaria';
/** Um ciclo comum, sem tempo previsto, como as contas do Cofre (Matheus, 17/12/2026). */
export const BASE_DA_CONSULTA = 5;
/** Até quantos dias para trás a Enfermaria pergunta se a pessoa foi a um dia do ciclo. */
const DIAS_PARA_PERGUNTAR = 7;
/** Um retorno com prazo aparece no início a partir de quantos dias antes. */
export const DIAS_ANTES_DO_PRAZO = 14;

export interface EncargoLido { id: string; isCompleted: boolean; dueDate?: string | null }
export interface CicloLido extends RecurrenceSchedule {
  id: string;
  parentId?: string | null;
  sourceModule?: string;
  sourceRefId?: string;
  completions: readonly CompletionDayLike[];
}
export interface EstadoDaEnfermaria {
  itens: readonly ItemDaEnfermaria[];
  registros: readonly RegistroDaEnfermaria[];
  tasks: readonly EncargoLido[];
  habits: readonly CicloLido[];
}

const DIA_MS = 86_400_000;
const utc = (dia: string) => Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, Number(dia.slice(8, 10)));
export const somarDias = (dia: string, dias: number) => new Date(utc(dia) + dias * DIA_MS).toISOString().slice(0, 10);
export const diasEntre = (de: string, ate: string) => Math.round((utc(ate) - utc(de)) / DIA_MS);
/** Meio-dia local do dia: a conclusão cai nele em qualquer fuso do Brasil. */
export const meioDia = (dia: string) => new Date(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, Number(dia.slice(8, 10)), 12);

// ---------- O corpo ----------

export const PRIORIDADE: readonly SituacaoDoProblema[] = ['ativo', 'investigando', 'recuperacao', 'acompanhando'];
const ordem = (situacao: SituacaoDoProblema) => { const i = PRIORIDADE.indexOf(situacao); return i < 0 ? PRIORIDADE.length : i; };

export interface SituacaoDaParte {
  /** A que vale no desenho: a primeira na ordem de `PRIORIDADE`. Sem nenhuma, a parte fica neutra. */
  situacao?: SituacaoDoProblema;
  /** Só há problema que "também afeta" esta parte, nenhum com ela como local principal. */
  afetada: boolean;
  /** Quantos problemas em aberto tocam a parte, como local ou afetada. */
  quantos: number;
}

/** Resolvido não pinta. O local principal vale mais que "também afeta". */
export function situacaoDaParte(problemas: readonly Problema[], local: Local): SituacaoDaParte {
  const abertos = problemas.filter(p => p.situacao !== 'resolvido');
  const aqui = abertos.filter(p => mesmoLocal(p.local, local));
  const afetados = abertos.filter(p => !mesmoLocal(p.local, local) && p.afeta.some(a => mesmoLocal(a, local)));
  const vale = (lista: Problema[]) => lista.map(p => p.situacao).sort((a, b) => ordem(a) - ordem(b))[0];
  return aqui.length ? { situacao: vale(aqui), afetada: false, quantos: aqui.length + afetados.length }
    : afetados.length ? { situacao: vale(afetados), afetada: true, quantos: afetados.length }
      : { afetada: false, quantos: 0 };
}

export const problemasDoLocal = (problemas: readonly Problema[], local: Local) =>
  problemas.filter(p => mesmoLocal(p.local, local) || p.afeta.some(a => mesmoLocal(a, local)));

/** Em aberto, do que pede mais atenção para o que pede menos; empate em ordem alfabética. */
export const emAberto = (problemas: readonly Problema[]) => problemas.filter(p => p.situacao !== 'resolvido')
  .sort((a, b) => ordem(a.situacao) - ordem(b.situacao) || a.nome.localeCompare(b.nome, 'pt-BR'));

// ---------- Atendimentos ----------

export const pagaComPontos = (atendimento: Pick<Atendimento, 'tipo' | 'soRegistro'>) => TIPOS_QUE_PAGAM.has(atendimento.tipo) && !atendimento.soRegistro;
export const tituloDoAtendimento = (atendimento: Pick<Atendimento, 'tipo' | 'titulo'>) => atendimento.titulo?.trim() || TIPOS_DE_ATENDIMENTO[atendimento.tipo];

export const cicloDoAtendimento = (habits: readonly CicloLido[], atendimentoId: string) =>
  habits.find(h => h.sourceModule === MODULO_DA_ENFERMARIA && h.sourceRefId === atendimentoId && !h.parentId);
/** O ciclo continua na agenda (não foi encerrado antes de hoje). */
export const cicloAtivo = (ciclo: CicloLido, hoje: string) => !(ciclo.recurrenceConfig.until && ciclo.recurrenceConfig.until < hoje);
export const encargoDe = (tasks: readonly EncargoLido[], atendimento: Pick<Atendimento, 'encargoId'>) =>
  atendimento.encargoId ? tasks.find(t => t.id === atendimento.encargoId) : undefined;

/**
 * O tratamento de um problema (ADR-020): não é uma entidade nova. Junta os itens da Botica ligados a ele (direto ou
 * pelas receitas dele) e os ciclos da pessoa ligados a ele. Itens arquivados e ciclos encerrados ficam de fora; os
 * que sumiram também. Os atendimentos que se repetem já aparecem nos atendimentos do problema.
 */
export function tratamentoDoProblema(
  problema: Pick<Problema, 'id' | 'itensDaBotica' | 'ciclos'>, registros: readonly RegistroDaEnfermaria[],
  botica: ReadonlyArray<{ id: string; nome: string; arquivado?: boolean }>,
  habits: ReadonlyArray<{ id: string; title: string; parentId?: string | null; recurrenceConfig?: { until?: string | null } }>, hoje: string,
): { elixires: Array<{ id: string; nome: string; receita?: string }>; ciclos: Array<{ id: string; titulo: string }> } {
  const daReceita = new Map<string, string>();
  for (const r of receitasDe(registros).filter(item => item.problemas.includes(problema.id)).sort((a, b) => b.dia.localeCompare(a.dia))) {
    for (const item of r.itensDaBotica) if (!daReceita.has(item)) daReceita.set(item, r.dia);
  }
  const ids = [...new Set([...(problema.itensDaBotica ?? []), ...daReceita.keys()])];
  const elixires = ids.map(id => botica.find(b => b.id === id)).filter((b): b is NonNullable<typeof b> => Boolean(b && !b.arquivado))
    .map(b => ({ id: b.id, nome: b.nome, receita: (problema.itensDaBotica ?? []).includes(b.id) ? undefined : daReceita.get(b.id) }));
  const ciclos = (problema.ciclos ?? []).map(id => habits.find(h => h.id === id && !h.parentId))
    .filter((h): h is NonNullable<typeof h> => Boolean(h && (!h.recurrenceConfig?.until || h.recurrenceConfig.until.slice(0, 10) >= hoje)))
    .map(h => ({ id: h.id, titulo: h.title }));
  return { elixires, ciclos };
}

export interface EncargoParaLigar { id: string; title: string; isCompleted: boolean; dueDate?: string | null; dueScope?: unknown; sourceModule?: string; parentId?: string | null }

/**
 * Sem pagar duas vezes (ADR-020): os encargos da pessoa naquele dia, de fora de qualquer módulo, que podem ser a mesma
 * consulta. Concluídos também, para quem marcou "Dentista" como feito e agora registra que foi. Encargo de período não.
 */
export function encargosParaLigar<T extends EncargoParaLigar>(tasks: readonly T[], dia: string | undefined): T[] {
  if (!dia) return [];
  return tasks.filter(t => !t.sourceModule && !t.parentId && !t.dueScope && t.dueDate?.slice(0, 10) === dia);
}

export const foiNoDia = (ciclo: Pick<CicloLido, 'completions'>, dia: string) => ciclo.completions.some(c => dailyDateKey(completionDay(c)) === dia);
export const diaDoCiclo = (registros: readonly RegistroDaEnfermaria[], atendimentoId: string, dia: string) =>
  registros.find((r): r is DiaDoCiclo => ehDiaDoCiclo(r) && r.id === idDoDiaDoCiclo(atendimentoId, dia));
export const tocaNoDia = (ciclo: CicloLido, dia: string) => recurrenceMatchesDate(ciclo, meioDia(dia));

/** O que houve com um atendimento único. Com encargo, quem diz se foi é o encargo. */
export function situacaoDe(estado: Pick<EstadoDaEnfermaria, 'tasks'>, atendimento: Atendimento): SituacaoDoAtendimento {
  const encargo = encargoDe(estado.tasks, atendimento);
  if (encargo) return encargo.isCompleted ? 'aconteceu' : atendimento.situacao === 'aconteceu' ? 'marcado' : atendimento.situacao;
  return atendimento.situacao;
}

/** O que houve num dia de um atendimento que se repete. */
export function situacaoNoDia(estado: Pick<EstadoDaEnfermaria, 'registros'>, ciclo: CicloLido, atendimentoId: string, dia: string): SituacaoDoAtendimento {
  if (foiNoDia(ciclo, dia)) return 'aconteceu';
  return diaDoCiclo(estado.registros, atendimentoId, dia)?.situacao ?? 'marcado';
}

/**
 * Um dia cancelado pela clínica sai da conta dos marcos (Matheus, 17/12/2026), como o "não teve" do Liceu.
 * Um dia concluído conta normalmente, mesmo que algum aparelho tenha marcado o cancelamento antes.
 */
export function diaCancelado(registros: readonly unknown[], atendimentoId: string, dia: string): boolean {
  const id = idDoDiaDoCiclo(atendimentoId, dia);
  return registros.some(r => !!r && typeof r === 'object' && (r as DiaDoCiclo).id === id && (r as DiaDoCiclo).situacao === 'cancelado');
}

export interface Compromisso {
  atendimento: Atendimento;
  dia: string;
  hora?: string;
  /** O dia veio da agenda do ciclo. */
  doCiclo: boolean;
}

const porDia = (a: Compromisso, b: Compromisso) => a.dia.localeCompare(b.dia) || (a.hora ?? '99').localeCompare(b.hora ?? '99');

/** O próximo dia do ciclo a partir de `desde`, dentro de um ano. */
export function proximoDiaDoCiclo(ciclo: CicloLido, desde: string): string | undefined {
  for (let i = 0; i <= 366; i++) {
    const dia = somarDias(desde, i);
    if (tocaNoDia(ciclo, dia)) return dia;
  }
  return undefined;
}

/** O que vem por aí, de hoje em diante: os marcados únicos e o próximo dia de cada um que se repete. */
export function proximos(estado: EstadoDaEnfermaria, hoje: string): Compromisso[] {
  const lista: Compromisso[] = [];
  for (const atendimento of atendimentosDe(estado.registros)) {
    if (atendimento.repete) {
      const ciclo = cicloDoAtendimento(estado.habits, atendimento.id);
      if (!ciclo || !cicloAtivo(ciclo, hoje)) continue;
      let dia = proximoDiaDoCiclo(ciclo, hoje);
      // Hoje já respondido: vale o próximo.
      if (dia === hoje && situacaoNoDia(estado, ciclo, atendimento.id, hoje) !== 'marcado') dia = proximoDiaDoCiclo(ciclo, somarDias(hoje, 1));
      if (dia) lista.push({ atendimento, dia, hora: ciclo.recurrenceConfig.time ?? atendimento.hora, doCiclo: true });
    } else if (atendimento.dia && atendimento.dia >= hoje && situacaoDe(estado, atendimento) === 'marcado') {
      lista.push({ atendimento, dia: atendimento.dia, hora: atendimento.hora, doCiclo: false });
    }
  }
  return lista.sort(porDia);
}

/**
 * Passado o dia de um marcado, a Enfermaria pergunta uma vez se a pessoa foi. Nos que se repetem, pergunta pelos
 * últimos 7 dias da agenda que não foram concluídos nem respondidos.
 */
export function esperandoResposta(estado: EstadoDaEnfermaria, hoje: string): Compromisso[] {
  const lista: Compromisso[] = [];
  for (const atendimento of atendimentosDe(estado.registros)) {
    if (atendimento.repete) {
      const ciclo = cicloDoAtendimento(estado.habits, atendimento.id);
      if (!ciclo) continue;
      for (let i = DIAS_PARA_PERGUNTAR; i >= 1; i--) {
        const dia = somarDias(hoje, -i);
        if (tocaNoDia(ciclo, dia) && situacaoNoDia(estado, ciclo, atendimento.id, dia) === 'marcado') {
          lista.push({ atendimento, dia, hora: ciclo.recurrenceConfig.time ?? atendimento.hora, doCiclo: true });
        }
      }
    } else if (atendimento.dia && atendimento.dia < hoje && situacaoDe(estado, atendimento) === 'marcado') {
      lista.push({ atendimento, dia: atendimento.dia, hora: atendimento.hora, doCiclo: false });
    }
  }
  return lista.sort(porDia);
}

export interface AMarcar { atendimento: Atendimento; /** Dias até o prazo; negativo, já passou. */ emDias?: number }

/** Os que estão a marcar, com prazo primeiro. */
export function aMarcar(estado: Pick<EstadoDaEnfermaria, 'registros' | 'tasks'>, hoje: string): AMarcar[] {
  return atendimentosDe(estado.registros).filter(a => !a.repete && situacaoDe(estado, a) === 'a_marcar')
    .map(atendimento => ({ atendimento, ...(atendimento.prazo ? { emDias: diasEntre(hoje, atendimento.prazo) } : {}) }))
    .sort((a, b) => (a.emDias ?? Infinity) - (b.emDias ?? Infinity));
}

/** No início do módulo: só os retornos com prazo a 14 dias ou menos, inclusive os de prazo vencido. */
export const aMarcarPerto = (estado: Pick<EstadoDaEnfermaria, 'registros' | 'tasks'>, hoje: string) =>
  aMarcar(estado, hoje).filter(item => item.emDias !== undefined && item.emDias <= DIAS_ANTES_DO_PRAZO);

export interface Passado { atendimento: Atendimento; dia: string; situacao: SituacaoDoAtendimento; doCiclo: boolean }

/** O que já passou e foi respondido, do mais novo para o mais antigo. */
export function historico(estado: EstadoDaEnfermaria, hoje: string): Passado[] {
  const lista: Passado[] = [];
  for (const atendimento of atendimentosDe(estado.registros)) {
    if (atendimento.repete) {
      const ciclo = cicloDoAtendimento(estado.habits, atendimento.id);
      const dias = new Set([
        ...(ciclo ? ciclo.completions.map(c => dailyDateKey(completionDay(c))) : []),
        ...diasDoCicloDe(estado.registros).filter(d => d.de === atendimento.id).map(d => d.dia),
      ]);
      for (const dia of dias) if (dia <= hoje) {
        lista.push({ atendimento, dia, situacao: ciclo ? situacaoNoDia(estado, ciclo, atendimento.id, dia) : diaDoCiclo(estado.registros, atendimento.id, dia)?.situacao ?? 'aconteceu', doCiclo: true });
      }
    } else {
      const situacao = situacaoDe(estado, atendimento);
      if (atendimento.dia && (situacao === 'aconteceu' || situacao === 'nao_fui' || situacao === 'cancelado')) lista.push({ atendimento, dia: atendimento.dia, situacao, doCiclo: false });
    }
  }
  return lista.sort((a, b) => b.dia.localeCompare(a.dia));
}

/** Onde os pontos caem: a área da especialidade; na coluna, Coluna e postura; no exame sem área própria, Exames de rotina. */
export function areaDoAtendimento(atendimento: Pick<Atendimento, 'tipo' | 'especialidade' | 'problemas'>, problemas: readonly Problema[]): { areaId: string; subareaId: string } {
  const propria = especialidade(atendimento.especialidade)?.area;
  if (propria && propria.subareaId !== 'sub-saude-fisica-checkup') return propria;
  const naColuna = problemas.some(p => atendimento.problemas.includes(p.id) && p.local.parte.startsWith('coluna-'));
  if (naColuna) return { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-coluna' };
  if (atendimento.tipo === 'exame') return { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-exames' };
  return { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-checkup' };
}

// ---------- Apagar ----------

interface Conteudo { itens: ItemDaEnfermaria[]; registros: RegistroDaEnfermaria[] }

/**
 * Apagar um problema leva as notas dele. Os atendimentos e as receitas ligados só a ele vão junto quando a pessoa escolhe;
 * senão, ficam sem a ligação. O caderno das sessões vai com o atendimento dele. Os ligados também a outro problema sempre ficam. `arquivos` são as fotos e PDF que saíram.
 */
export function semProblema(conteudo: Conteudo, id: string, levarAtendimentos: boolean): Conteudo & { removidos: Atendimento[]; arquivos: string[] } {
  const removidos: Atendimento[] = [], arquivos: string[] = [];
  const registros = conteudo.registros.flatMap((registro): RegistroDaEnfermaria[] => {
    if (ehDoCaderno(registro) || ehVacina(registro) || (registro.kind === 'nota' && ('ciclo' in registro || 'vicio' in registro))) return [registro];
    if (registro.kind === 'nota') return registro.problemaId === id ? [] : [registro];
    if (ehDiaDoCiclo(registro) || !registro.problemas.includes(id)) return [registro];
    const resto = registro.problemas.filter(p => p !== id);
    if (!resto.length && levarAtendimentos) {
      if (registro.kind === 'atendimento') removidos.push(registro);
      arquivos.push(...registro.arquivos ?? []);
      return [];
    }
    return [{ ...registro, problemas: resto }];
  });
  const idsRemovidos = new Set(removidos.map(r => r.id));
  return {
    itens: conteudo.itens.filter(item => item.id !== id),
    registros: registros.filter(r => ehDoCaderno(r) ? !idsRemovidos.has(donoDoCaderno(r)) : !ehDiaDoCiclo(r) || !idsRemovidos.has(r.de)),
    removidos, arquivos,
  };
}

/** Quantos atendimentos e receitas sairiam junto, para a tela dizer antes de confirmar. */
export const atendimentosSoDoProblema = (registros: readonly RegistroDaEnfermaria[], id: string) =>
  [...atendimentosDe(registros), ...receitasDe(registros)].filter(a => a.problemas.length === 1 && a.problemas[0] === id);

/** Apagar um profissional não apaga nada: problemas e atendimentos só perdem a ligação. */
export function semProfissional(conteudo: Conteudo, id: string): Conteudo {
  const solto = <T extends { profissionalId?: string }>(item: T): T => {
    if (item.profissionalId !== id) return item;
    const copia = { ...item };
    delete copia.profissionalId;
    return copia;
  };
  return {
    itens: conteudo.itens.filter(item => item.id !== id).map(item => item.kind === 'problema' ? solto(item) : item),
    registros: conteudo.registros.map(r => (r.kind === 'atendimento' && !ehDiaDoCiclo(r)) || r.kind === 'receita' ? solto(r) : r),
  };
}

// ---------- Conferir o que entra ----------

const DIA = /^\d{4}-\d{2}-\d{2}$/, HORA = /^([01]\d|2[0-3]):[0-5]\d$/, DESDE = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

/** A mensagem do primeiro problema, ou `null`. */
export function conferirProblema(problema: Problema): string | null {
  if (!problema.nome.trim()) return 'Dê um nome ao problema, do jeito que você chama.';
  if (problema.nome.length > 80) return 'Use até 80 letras no nome.';
  if (problema.desde && !DESDE.test(problema.desde)) return 'Escolha o mês ou o ano de início.';
  return null;
}

export function conferirAtendimento(atendimento: Atendimento, hoje: string): string | null {
  if (atendimento.titulo && atendimento.titulo.length > 60) return 'Use até 60 letras no título.';
  if (atendimento.dia && !DIA.test(atendimento.dia)) return 'Escolha um dia válido.';
  if (atendimento.hora && !HORA.test(atendimento.hora)) return 'Escolha um horário válido.';
  if (atendimento.prazo && !DIA.test(atendimento.prazo)) return 'Escolha um prazo válido.';
  if (atendimento.situacao === 'marcado' && !atendimento.dia) return 'Escolha o dia.';
  if (atendimento.situacao === 'aconteceu' && (!atendimento.dia || atendimento.dia > hoje)) return 'Escolha um dia que já chegou.';
  if (atendimento.repete && !pagaComPontos(atendimento)) return 'Só consulta, retorno, exame e sessão se repetem.';
  if (atendimento.exame && atendimento.exame.length > 80) return 'Use até 80 letras no nome do exame.';
  return null;
}

/** Até 10 fotos ou PDF por receita ou exame. */
export const ARQUIVOS_MAX = 10;

export function conferirReceita(receita: Receita): string | null {
  if (!DIA.test(receita.dia)) return 'Escolha o dia da receita.';
  if (receita.validade && !DIA.test(receita.validade)) return 'Escolha uma validade válida.';
  if (receita.validade && receita.validade < receita.dia) return 'A validade vem depois do dia da receita.';
  if (receita.texto && receita.texto.length > 4000) return 'Use até 4000 letras na anotação.';
  if ((receita.arquivos?.length ?? 0) > ARQUIVOS_MAX) return `Junte até ${ARQUIVOS_MAX} arquivos.`;
  return null;
}

export function conferirResultado(resultado: Pick<Atendimento, 'resultado' | 'resultadoEm'>, hoje: string): string | null {
  if (resultado.resultado && resultado.resultado.length > 8000) return 'Use até 8000 letras no resultado.';
  if (resultado.resultadoEm && (!DIA.test(resultado.resultadoEm) || resultado.resultadoEm > hoje)) return 'Escolha um dia que já chegou.';
  return null;
}

/** "vale até 10/01", "vence hoje" ou "venceu em 02/12". Sem validade, nada. */
export function validadeDaReceita(receita: Pick<Receita, 'validade'>, hoje: string): { texto: string; vencida: boolean } | null {
  if (!receita.validade) return null;
  const data = meioDia(receita.validade).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: receita.validade.slice(0, 4) === hoje.slice(0, 4) ? undefined : 'numeric' });
  if (receita.validade < hoje) return { texto: `venceu em ${data}`, vencida: true };
  return { texto: receita.validade === hoje ? 'vence hoje' : `vale até ${data}`, vencida: false };
}

/** As receitas, da mais nova para a mais antiga. */
export const receitasOrdenadas = (registros: readonly RegistroDaEnfermaria[]) =>
  receitasDe(registros).sort((a, b) => b.dia.localeCompare(a.dia) || a.id.localeCompare(b.id));

export type SituacaoDoExame = 'a_fazer' | 'marcado' | 'feito' | 'com_resultado' | 'nao_fez';
export const NOMES_DO_EXAME: Record<SituacaoDoExame, string> = {
  a_fazer: 'a fazer', marcado: 'marcado', feito: 'esperando resultado', com_resultado: 'com resultado', nao_fez: 'não fez',
};

/** O exame pelo que aconteceu: o encargo decide se foi feito, e o resultado, se já saiu. */
export function situacaoDoExame(estado: Pick<EstadoDaEnfermaria, 'tasks'>, exame: Atendimento): SituacaoDoExame {
  const situacao = situacaoDe(estado, exame);
  if (situacao === 'a_marcar') return 'a_fazer';
  if (situacao === 'marcado') return 'marcado';
  if (situacao !== 'aconteceu') return 'nao_fez';
  return exame.resultado || exame.arquivos?.length ? 'com_resultado' : 'feito';
}

/** Os exames que não se repetem, para a aba Papéis: os feitos à espera de resultado primeiro, depois do mais novo ao mais antigo. */
export function examesNosPapeis(estado: Pick<EstadoDaEnfermaria, 'registros' | 'tasks'>): Array<{ exame: Atendimento; situacao: SituacaoDoExame }> {
  const ordem: Record<SituacaoDoExame, number> = { feito: 0, marcado: 1, a_fazer: 2, com_resultado: 3, nao_fez: 4 };
  return atendimentosDe(estado.registros).filter(a => a.tipo === 'exame' && !a.repete)
    .map(exame => ({ exame, situacao: situacaoDoExame(estado, exame) }))
    .sort((a, b) => ordem[a.situacao] - ordem[b.situacao] || (b.exame.dia ?? '').localeCompare(a.exame.dia ?? '') || a.exame.id.localeCompare(b.exame.id));
}

/** Todas as fotos e PDF da Enfermaria, para apagar junto com tudo. */
export const arquivosDaEnfermaria = (registros: readonly RegistroDaEnfermaria[]) =>
  registros.flatMap(r => (r.kind === 'receita' || (r.kind === 'atendimento' && !ehDiaDoCiclo(r))) ? r.arquivos ?? [] : []);

/** Os exames escritos um por linha: sem linhas vazias nem repetidos. */
export function lerExames(texto: string): string[] {
  const vistos = new Set<string>();
  return texto.split(/\r?\n/).map(linha => linha.trim().replace(/\s+/g, ' ')).filter(nome => {
    const chave = nome.toLocaleLowerCase('pt-BR');
    if (!nome || vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}

/**
 * Exames diferentes na mesma ida pagam cada um (aprovado por Matheus em 17/12/2026): sangue e fezes são dois trabalhos.
 * Vira um atendimento por exame, com o mesmo dia, lugar e problemas, cada um com o seu encargo e o seu "Feito".
 * Vários pedidos no mesmo tubo de sangue são uma linha só. Fora da Enfermaria o nome do exame não aparece: só "Exame 1 de 2".
 */
export function separarExames(base: Atendimento, exames: readonly string[], novoId: () => string): Atendimento[] {
  if (base.tipo !== 'exame' || base.repete || exames.length === 0) return [base];
  if (exames.length === 1) return [{ ...base, exame: exames[0] }];
  const ida = novoId(), titulo = tituloDoAtendimento(base);
  return exames.map((exame, i) => ({
    ...base, id: i === 0 ? base.id : novoId(), exame, ida, encargoId: undefined,
    titulo: `${titulo.slice(0, 50)} ${i + 1} de ${exames.length}`,
  }));
}

/** "hoje, 14:00", "amanhã", "sex., 19/12", "19/12/2027". */
export function quando(dia: string, hoje: string, hora?: string): string {
  const diferenca = diasEntre(hoje, dia);
  const data = meioDia(dia);
  const nome = diferenca === 0 ? 'hoje' : diferenca === 1 ? 'amanhã' : diferenca === -1 ? 'ontem'
    : dia.slice(0, 4) !== hoje.slice(0, 4) ? data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
      : data.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return hora ? `${nome}, ${hora}` : nome;
}

export const problemasDoEstado = (estado: Pick<EstadoDaEnfermaria, 'itens'>) => problemasDe(estado.itens);
