/**
 * Enfermaria, fase 1 (ADR-020; Matheus, 17/12/2026). Problemas e profissionais em `saudeItens`; atendimentos, dias
 * dos ciclos e notas em `saudeRegistros`.
 *
 * Pontos só pelas regras que já existem: o atendimento único que paga (consulta, retorno, exame, sessão) tem um
 * encargo comum; o que se repete tem um ciclo comum de base 5, sem tempo previsto. "Fui" conclui um ou outro.
 * Problema, nota, procedimento e pronto atendimento não pagam. Nada aqui mexe em Prana.
 *
 * Fase 2: receitas e resultados de exames. Não pagam: o exame já pagou quando foi feito. As ações que tiram registros
 * devolvem as fotos e PDF que saíram, para a tela apagá-los do servidor.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import {
  BASE_DA_CONSULTA, MODULO_DA_ENFERMARIA, areaDoAtendimento, cicloDoAtendimento, encargoDe, foiNoDia, meioDia,
  arquivosDaEnfermaria, conferirReceita, conferirResultado, pagaComPontos, semProblema, semProfissional, somarDias, tituloDoAtendimento, type CicloLido,
} from '@/lib/enfermaria/regras';
import { conferirParaLevar, conferirSessao, idDaSessao, paraLevar } from '@/lib/enfermaria/sessoes';
import {
  atendimentosDe, donoDoCaderno, ehDiaDoCiclo, ehDoCaderno, idDoDiaDoCiclo, problemasDe,
  receitasDe, type Atendimento, type DiaDoCiclo, type ItemDaEnfermaria, type Nota, type NotaDaSessao, type Receita, type RegistroDaEnfermaria,
  type AjustesDoVicio, type DiaDoVicio, type TipoDeVicio,
} from '@/lib/enfermaria/tipos';
import { arquivosDoSorriso } from '@/lib/enfermaria/sorriso';
import type { Local } from '@/lib/enfermaria/corpo';
import { CICLO_DA_LUZ, NOME_DA_LUZ, PONTOS_DA_LUZ, REF_DA_LUZ, cicloDaLuz } from '@/lib/enfermaria/luz-da-manha';
import { idDaParteDoCorpo, prepararParteDoCorpo, type DadosDaParteDoCorpo } from '@/lib/enfermaria/corpo-de-cada-um';
import { conferirVacina, vacinasDe, type EntradaDeVacina } from '@/lib/enfermaria/vacinas';
import { ID_DOS_AJUSTES, ajustesDoCiclo, cicloLigado, conferirCostume, conferirDiaMenstrual, diasMenstruaisDe, ehDoCicloMenstrual, idDoDiaMenstrual, type EntradaDoDia } from '@/lib/enfermaria/ciclo-menstrual';
import { conferirDiaDoVicio, conferirVicio, diasDoVicio, idDoDiaDoVicio, idDoVicio, vicioPorId, type EntradaDoVicio } from '@/lib/enfermaria/vicios';
import { adicionarCartao, lerPainel, paraGravar, removerCartao } from '@/lib/santuario/painel';
import type { Habit, RecurrenceConfig, RecurrenceType } from '@/types';
import type { StoreGet, StoreSet } from './types';

export type RespostaDoAtendimento = 'fui' | 'nao_fui' | 'cancelado';
export interface AgendaDoAtendimento { type: RecurrenceType; config: RecurrenceConfig }

const hoje = () => dailyDateKey(new Date());
const trocar = <T extends { id: string }>(lista: readonly T[], novo: T) =>
  lista.some(item => item.id === novo.id) ? lista.map(item => item.id === novo.id ? novo : item) : [...lista, novo];
/** Tira os campos vazios: o registro salvo não leva `undefined` nem texto vazio. */
const limpo = <T extends object>(item: T): T =>
  Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;

export const ciclosDaEnfermaria = (habits: readonly Habit[]) => habits.filter(h => h.sourceModule === MODULO_DA_ENFERMARIA && !h.parentId);

export function createEnfermariaSlice(set: StoreSet, get: StoreGet) {
  const ciclos = () => get().habits as unknown as CicloLido[];
  const atendimento = (id: string) => atendimentosDe(get().saudeRegistros).find(a => a.id === id);
  const guardarRegistro = (registro: RegistroDaEnfermaria) => set(state => ({ saudeRegistros: trocar(state.saudeRegistros, limpo(registro)) }));
  const tirarRegistros = (ids: ReadonlySet<string>) => set(state => ({ saudeRegistros: state.saudeRegistros.filter(r => !ids.has(r.id)) }));

  /** O encargo aberto sai; o concluído fica, com os pontos que já pagou. O que era da pessoa só é solto, como era. */
  const soltarEncargo = (a: Atendimento) => {
    const encargo = encargoDe(get().tasks, a);
    if (!encargo || encargo.isCompleted) return;
    if (a.encargoDaPessoa) get().updateTask(encargo.id, { sourceModule: undefined, sourceRefId: undefined });
    else get().deleteTask(encargo.id);
  };
  /** Sem nenhuma conclusão, o ciclo sai; com histórico, a agenda termina ontem e o que já pagou fica. */
  const encerrarCiclo = (ciclo: CicloLido) => {
    if (!ciclo.completions.length) return get().deleteHabit(ciclo.id);
    const ontem = somarDias(hoje(), -1);
    if (!ciclo.recurrenceConfig.until || ciclo.recurrenceConfig.until > ontem) {
      get().updateHabit(ciclo.id, { recurrenceConfig: { ...ciclo.recurrenceConfig, until: ontem } });
    }
  };

  const criarEncargo = (a: Atendimento, dia: string) => {
    const area = areaDoAtendimento(a, problemasDe(get().saudeItens));
    const novo = get().addTask({ title: tituloDoAtendimento(a), dueDate: dia, ...area });
    get().updateTask(novo.id, { sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: a.id });
    return novo.id;
  };

  /** Acerta o encargo ou o ciclo do atendimento com o que ele é agora. Devolve o atendimento com o `encargoId` certo. */
  const ligarAosPontos = (a: Atendimento, agenda?: AgendaDoAtendimento): Atendimento => {
    const ciclo = cicloDoAtendimento(ciclos(), a.id);
    const area = areaDoAtendimento(a, problemasDe(get().saudeItens));
    const paga = pagaComPontos(a);
    if (paga && a.repete) {
      soltarEncargo(a);
      const atual = ciclo ? { type: (ciclo as unknown as Habit).recurrenceType, config: ciclo.recurrenceConfig } : undefined;
      const escolhida = agenda ?? atual;
      if (!escolhida) throw new Error('Escolha quando se repete.');
      const config: RecurrenceConfig = { ...escolhida.config, ...(a.hora ? { time: a.hora } : {}) };
      delete config.until;
      if (ciclo) get().updateHabit(ciclo.id, { title: tituloDoAtendimento(a), ...area, recurrenceType: escolhida.type, recurrenceConfig: config });
      else get().addHabit({
        title: tituloDoAtendimento(a), description: '', ...area, recurrenceType: escolhida.type, recurrenceConfig: config,
        sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: a.id, effortLevel: 1, baseValue: BASE_DA_CONSULTA, plannedPoints: BASE_DA_CONSULTA,
        plannedTimeMinutes: 0, startDate: meioDia(a.dia ?? hoje()),
      });
      return { ...a, encargoId: undefined };
    }
    if (ciclo) encerrarCiclo(ciclo);
    const encargo = encargoDe(get().tasks, a);
    if (paga && a.dia && (a.situacao === 'marcado' || a.situacao === 'aconteceu')) {
      if (encargo) {
        if (!encargo.isCompleted) get().updateTask(encargo.id, { title: tituloDoAtendimento(a), dueDate: a.dia, ...(a.encargoDaPessoa ? {} : area) });
        if (a.situacao === 'aconteceu' && !encargo.isCompleted) get().completeTask(encargo.id);
        return a;
      }
      const encargoId = criarEncargo(a, a.dia);
      if (a.situacao === 'aconteceu') get().completeTask(encargoId);
      return { ...a, encargoId };
    }
    soltarEncargo(a);
    return encargo?.isCompleted ? a : { ...a, encargoId: undefined, encargoDaPessoa: undefined };
  };

  /** Apaga o atendimento, os dias do ciclo dele, o encargo aberto e encerra o ciclo. */
  const desfazerDoCore = (a: Atendimento) => {
    soltarEncargo(a);
    const ciclo = cicloDoAtendimento(ciclos(), a.id);
    if (ciclo) encerrarCiclo(ciclo);
  };

  return {
    saudeItens: [] as ItemDaEnfermaria[],
    saudeRegistros: [] as RegistroDaEnfermaria[],

    /** Luz da manhã: um ciclo de todo dia. Ligar de novo reabre o mesmo. */
    ligarLuzDaManha: () => {
      const atual = cicloDaLuz(get().habits);
      if (atual) {
        const recurrenceConfig = { ...atual.recurrenceConfig };
        delete recurrenceConfig.until;
        get().updateHabit(atual.id, { recurrenceConfig });
        return;
      }
      const criado = get().addHabit({
        title: NOME_DA_LUZ, description: '', areaId: 'area-saude-fisica', elementId: 'terra', recurrenceType: 'DAILY', sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: REF_DA_LUZ,
        effortLevel: 1, baseValue: PONTOS_DA_LUZ, plannedPoints: PONTOS_DA_LUZ, plannedTimeMinutes: 0, startDate: meioDia(hoje()),
      });
      set(state => ({ habits: state.habits.map(outro => outro.id === criado.id ? { ...outro, id: CICLO_DA_LUZ } : outro) }));
    },
    desligarLuzDaManha: () => {
      const atual = cicloDaLuz(get().habits);
      if (atual) encerrarCiclo(atual as unknown as CicloLido);
    },

    /**
     * O que não veio fica como estava: cada formulário manda só os campos dele, e o tratamento (remédios e ciclos) de um problema
     * não aparece no formulário do nome. Um campo que veio vazio (`undefined`) sai.
     */
    guardarItemDaEnfermaria: (item: ItemDaEnfermaria) => set(state => ({ saudeItens: trocar(state.saudeItens, limpo({ ...state.saudeItens.find(antigo => antigo.id === item.id), ...item } as ItemDaEnfermaria)) })),

    /** Fase 3: falta, prótese, órgãos retirados e nota de uma parte. Sem nada disso, o registro sai. Não paga. */
    guardarParteDoCorpo: (local: Local, dados: DadosDaParteDoCorpo) => {
      const registro = prepararParteDoCorpo(local, dados), id = idDaParteDoCorpo(local);
      set(state => ({ saudeItens: registro ? trocar(state.saudeItens, limpo(registro)) : state.saudeItens.filter(item => item.id !== id) }));
    },

    /** Cria ou edita, e põe nos Ciclos ou nos Encargos quando paga. */
    guardarAtendimento: (a: Atendimento, agenda?: AgendaDoAtendimento, ligarA?: string): Atendimento => {
      // O formulário não mostra o resultado, os arquivos nem de quem é o encargo: o que não veio fica como estava.
      a = { ...atendimento(a.id), ...a };
      // Sem pagar duas vezes: um encargo que a pessoa já tinha naquele dia passa a ser o deste atendimento.
      const daPessoa = ligarA && !a.encargoId && !a.repete ? get().tasks.find(t => t.id === ligarA && !t.sourceModule) : undefined;
      if (daPessoa) {
        // Sem área, o encargo não renderia nada: recebe a da Enfermaria, para o "Fui" valer como o encargo que o app criaria.
        const semArea = daPessoa.areaId ? {} : areaDoAtendimento(a, problemasDe(get().saudeItens));
        get().updateTask(daPessoa.id, { sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: a.id, ...semArea });
        a = { ...a, encargoId: daPessoa.id, encargoDaPessoa: true, titulo: a.titulo ?? (daPessoa.title.trim().slice(0, 60) || undefined) };
      }
      const ligado = ligarAosPontos(limpo(a), agenda);
      guardarRegistro(ligado);
      return ligado;
    },

    /** "Fui", "Não fui" ou "Foi cancelada". Num que se repete, vale para o dia. */
    responderAtendimento: (id: string, resposta: RespostaDoAtendimento, dia?: string) => {
      const a = atendimento(id);
      if (!a) return;
      if (a.repete) {
        const ciclo = cicloDoAtendimento(ciclos(), a.id);
        if (!ciclo || !dia) return;
        const registroId = idDoDiaDoCiclo(a.id, dia);
        if (resposta === 'fui') {
          tirarRegistros(new Set([registroId]));
          if (!foiNoDia(ciclo, dia)) get().completeHabit(ciclo.id, 0, meioDia(dia));
        } else {
          if (foiNoDia(ciclo, dia)) get().uncompleteHabit(ciclo.id, meioDia(dia));
          guardarRegistro({ id: registroId, kind: 'atendimento', de: a.id, dia, situacao: resposta } satisfies DiaDoCiclo);
        }
        return;
      }
      const encargo = encargoDe(get().tasks, a);
      if (resposta === 'fui') {
        if (encargo) {
          if (!encargo.isCompleted) get().completeTask(encargo.id);
          guardarRegistro({ ...a, situacao: 'aconteceu' });
        } else guardarRegistro(ligarAosPontos({ ...a, situacao: 'aconteceu', dia: a.dia ?? hoje() }));
        return;
      }
      if (encargo) {
        if (encargo.isCompleted) get().uncompleteTask(encargo.id);
        get().deleteTask(encargo.id);
      }
      guardarRegistro({ ...a, situacao: resposta, encargoId: undefined });
    },

    /** Desfaz a resposta: o atendimento volta a "marcado". */
    voltarAtendimento: (id: string, dia?: string) => {
      const a = atendimento(id);
      if (!a) return;
      if (a.repete) {
        const ciclo = cicloDoAtendimento(ciclos(), a.id);
        if (!ciclo || !dia) return;
        tirarRegistros(new Set([idDoDiaDoCiclo(a.id, dia)]));
        if (foiNoDia(ciclo, dia)) get().uncompleteHabit(ciclo.id, meioDia(dia));
        return;
      }
      const encargo = encargoDe(get().tasks, a);
      if (encargo?.isCompleted) get().uncompleteTask(encargo.id);
      guardarRegistro(ligarAosPontos({ ...a, situacao: a.dia ? 'marcado' : 'a_marcar' }));
    },

    remarcarAtendimento: (id: string, dia: string, hora?: string) => {
      const a = atendimento(id);
      if (!a || a.repete) return;
      const encargo = encargoDe(get().tasks, a);
      if (encargo?.isCompleted) get().uncompleteTask(encargo.id);
      guardarRegistro(ligarAosPontos(limpo({ ...a, situacao: 'marcado', dia, hora, prazo: undefined })));
    },

    apagarAtendimentoDaEnfermaria: (id: string): string[] => {
      const a = atendimento(id);
      if (a) desfazerDoCore(a);
      set(state => ({ saudeRegistros: state.saudeRegistros.filter(r => r.id !== id && !(ehDiaDoCiclo(r) && r.de === id) && !(ehDoCaderno(r) && donoDoCaderno(r) === id)) }));
      return a?.arquivos ?? [];
    },

    /** O caderno das sessões: o que ficou e o combinado de um dia. Uma por dia. Não paga nem marca a ida. */
    guardarSessao: (atendimentoId: string, nota: Pick<NotaDaSessao, 'dia' | 'ficou' | 'combinado' | 'combinadoFeito'>) => {
      if (!atendimento(atendimentoId)) throw new Error('Este atendimento não existe mais.');
      const erro = conferirSessao(nota, hoje());
      if (erro) throw new Error(erro);
      const ficou = nota.ficou?.trim() || undefined, combinado = nota.combinado?.trim() || undefined;
      guardarRegistro({ id: idDaSessao(atendimentoId, nota.dia), kind: 'nota', sessaoDe: atendimentoId, dia: nota.dia, ficou, combinado, combinadoFeito: combinado && nota.combinadoFeito ? true : undefined });
    },

    /** Uma dose tomada. Não paga nem marca atendimento. Sai por `apagarNotaDaEnfermaria`. */
    guardarVacina: (entrada: EntradaDeVacina, id?: string) => {
      if (id && !vacinasDe(get().saudeRegistros).some(vacina => vacina.id === id)) throw new Error('Esta dose não está mais aqui.');
      guardarRegistro({ id: id ?? crypto.randomUUID(), kind: 'nota', ...conferirVacina(entrada, hoje()) });
    },

    /** Ciclo menstrual (ADR-037): liga, põe o cartão no Santuário e, se a pessoa disse, anota quando começou a última. Não paga. */
    ligarCicloMenstrual: ({ costume, ultima }: { costume?: number; ultima?: string } = {}) => {
      const antes = ajustesDoCiclo(get().saudeRegistros), certo = conferirCostume(costume);
      const anotado = ultima ? diasMenstruaisDe(get().saudeRegistros).find(d => d.dia === ultima) : undefined;
      const comeco = ultima && !anotado?.fluxo ? conferirDiaMenstrual(ultima, { ...anotado, fluxo: 'veio' }, hoje()) : null;
      guardarRegistro({ ...antes, id: ID_DOS_AJUSTES, kind: 'nota', ciclo: 'ajustes', ligado: true, costume: certo ?? antes?.costume });
      if (comeco) guardarRegistro(comeco);
      get().updateUser({ painelSantuario: paraGravar(adicionarCartao(lerPainel(get().user.painelSantuario), 'ciclo')) });
    },
    mudarAjustesDoCiclo: ({ costume, semPrevisao }: { costume?: number; semPrevisao: boolean }) => {
      const antes = ajustesDoCiclo(get().saudeRegistros);
      if (antes) guardarRegistro({ ...antes, costume: conferirCostume(costume), semPrevisao: semPrevisao ? true : undefined });
    },
    /** Some das telas e do Santuário; o que foi anotado fica guardado. */
    desligarCicloMenstrual: () => {
      const antes = ajustesDoCiclo(get().saudeRegistros);
      if (antes) guardarRegistro({ ...antes, ligado: false });
    },
    /** Um registro por dia. Sem nada marcado, o dia sai. */
    guardarDiaMenstrual: (dia: string, entrada: EntradaDoDia) => {
      if (!cicloLigado(get().saudeRegistros)) throw new Error('Ligue o acompanhamento primeiro.');
      const registro = conferirDiaMenstrual(dia, entrada, hoje());
      if (registro) guardarRegistro(registro); else tirarRegistros(new Set([idDoDiaMenstrual(dia)]));
    },
    apagarCicloMenstrual: () => set(state => ({ saudeRegistros: state.saudeRegistros.filter(r => !ehDoCicloMenstrual(r)) })),

    /** Vícios (ADR-041). Começa a acompanhar, ou volta a um desligado sem perder o que já tinha. Não paga. */
    acompanharVicio: (tipo: TipoDeVicio, entrada: EntradaDoVicio): string => {
      const certo = conferirVicio(tipo, entrada), id = idDoVicio(tipo === 'outro' ? `outro:${crypto.randomUUID()}` : tipo), antes = vicioPorId(get().saudeRegistros, id);
      guardarRegistro({ id, kind: 'nota', vicio: 'ajustes', tipo, ...certo, planos: antes?.planos, desde: antes?.desde ?? hoje(), criadoEm: antes?.criadoEm ?? new Date().toISOString(), ligado: true });
      return id;
    },
    mudarVicio: (id: string, entrada: EntradaDoVicio) => {
      const antes = vicioPorId(get().saudeRegistros, id);
      if (antes) guardarRegistro({ ...antes, ...conferirVicio(antes.tipo, entrada) });
    },
    /** Desligar esconde e guarda; ligar de novo traz tudo de volta. */
    ligarVicio: (id: string, ligado: boolean) => {
      const antes = vicioPorId(get().saudeRegistros, id);
      if (antes) guardarRegistro({ ...antes, ligado });
    },
    planejarVicio: (id: string, puxou: string, saida: string) => {
      const antes = vicioPorId(get().saudeRegistros, id);
      if (antes) guardarRegistro({ ...antes, planos: { ...antes.planos, [puxou]: saida } });
    },
    /** Grava o dia inteiro. `undefined` ou nada anotado tira o dia. */
    guardarDiaDoVicio: (id: string, dia: string, entrada?: Omit<DiaDoVicio, 'id' | 'kind' | 'vicio' | 'de' | 'dia'>) => {
      const vicio: AjustesDoVicio | undefined = vicioPorId(get().saudeRegistros, id);
      if (!vicio?.ligado) throw new Error('Isto não está mais sendo acompanhado.');
      const registro = entrada ? conferirDiaDoVicio(vicio, dia, entrada, hoje()) : null;
      if (registro) guardarRegistro(registro); else tirarRegistros(new Set([idDoDiaDoVicio(id, dia)]));
    },
    apagarVicio: (id: string) => tirarRegistros(new Set([id, ...diasDoVicio(get().saudeRegistros, id).map(d => d.id)])),
    /** O cartão "A onda" só entra no Santuário quando a pessoa pede. */
    mostrarOnda: (mostrar: boolean) => {
      const painel = lerPainel(get().user.painelSantuario);
      get().updateUser({ painelSantuario: paraGravar(mostrar ? adicionarCartao(painel, 'onda') : removerCartao(painel, 'onda')) });
    },

    anotarParaLevar: (atendimentoId: string, texto: string) => {
      if (!atendimento(atendimentoId)) throw new Error('Este atendimento não existe mais.');
      const erro = conferirParaLevar(texto);
      if (erro) throw new Error(erro);
      guardarRegistro({ id: crypto.randomUUID(), kind: 'nota', levarPara: atendimentoId, texto: texto.trim(), criadoEm: new Date().toISOString() });
    },

    /** Marca que levou, ou devolve à lista. */
    marcarLevado: (atendimentoId: string, id: string, levou: boolean) => {
      const { falta, levado } = paraLevar(get().saudeRegistros, atendimentoId), item = [...falta, ...levado].find(r => r.id === id);
      if (item) guardarRegistro({ ...item, levadoEm: levou ? hoje() : undefined });
    },

    /** O resultado de um exame: texto, dia e arquivos. Não paga nem muda o encargo. */
    guardarResultadoDoExame: (id: string, resultado: Pick<Atendimento, 'resultado' | 'resultadoEm'>) => {
      const a = atendimento(id);
      if (!a || a.tipo !== 'exame') throw new Error('Este exame não existe mais.');
      const erro = conferirResultado(resultado, hoje());
      if (erro) throw new Error(erro);
      guardarRegistro({ ...a, resultado: resultado.resultado?.trim() || undefined, resultadoEm: resultado.resultadoEm || undefined });
    },

    guardarReceita: (receita: Receita) => {
      const pronta = limpo({ ...receita, texto: receita.texto?.trim() || undefined, itensDaBotica: [...new Set(receita.itensDaBotica)] });
      const erro = conferirReceita(pronta);
      if (erro) throw new Error(erro);
      guardarRegistro(pronta);
    },

    /** O item da Botica que nasceu da receita. Sem a receita, nada acontece. */
    ligarItemNaReceita: (receitaId: string, itemId: string) => {
      const receita = receitasDe(get().saudeRegistros).find(r => r.id === receitaId);
      if (receita && !receita.itensDaBotica.includes(itemId)) guardarRegistro({ ...receita, itensDaBotica: [...receita.itensDaBotica, itemId] });
    },

    /** Apagar a receita não apaga os itens da Botica. */
    apagarReceitaDaEnfermaria: (id: string): string[] => {
      const receita = receitasDe(get().saudeRegistros).find(r => r.id === id);
      tirarRegistros(new Set([id]));
      return receita?.arquivos ?? [];
    },

    /** Troca a lista de fotos e PDF de uma receita ou de um exame. */
    arquivosDoRegistro: (id: string, arquivos: string[]) => {
      const registro = get().saudeRegistros.find(r => r.id === id);
      if (!registro || (registro.kind !== 'receita' && (registro.kind !== 'atendimento' || ehDiaDoCiclo(registro)))) throw new Error('Este registro não existe mais.');
      guardarRegistro(limpo({ ...registro, arquivos: arquivos.length ? arquivos : undefined }));
    },

    guardarNotaDaEnfermaria: (nota: Nota) => guardarRegistro(nota),
    apagarNotaDaEnfermaria: (id: string) => tirarRegistros(new Set([id])),

    /** Os atendimentos ligados só a ele vão junto se a pessoa escolher; senão, ficam sem a ligação. */
    apagarProblemaDaEnfermaria: (id: string, levarAtendimentos: boolean): string[] => {
      const fica = semProblema({ itens: get().saudeItens, registros: get().saudeRegistros }, id, levarAtendimentos);
      fica.removidos.forEach(desfazerDoCore);
      set({ saudeItens: fica.itens, saudeRegistros: fica.registros });
      return fica.arquivos;
    },

    apagarProfissionalDaEnfermaria: (id: string) => {
      const fica = semProfissional({ itens: get().saudeItens, registros: get().saudeRegistros }, id);
      set({ saudeItens: fica.itens, saudeRegistros: fica.registros });
    },

    /** Tudo sai de todos os aparelhos. Os encargos concluídos e o histórico dos ciclos ficam, com os pontos já ganhos. */
    apagarTudoDaEnfermaria: (): string[] => {
      const arquivos = [...arquivosDaEnfermaria(get().saudeRegistros), ...arquivosDoSorriso(get().saudeItens)];
      atendimentosDe(get().saudeRegistros).forEach(desfazerDoCore);
      set({ saudeItens: [], saudeRegistros: [] });
      return arquivos;
    },
  };
}
