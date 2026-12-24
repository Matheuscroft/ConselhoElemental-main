/**
 * Assistente de cadastro da Botica (Matheus, 06/12/2026): o item é montado em telas curtas, uma decisão por vez
 * (tipo, nome e compostos, aparência, frequência, horários, estoque) e uma tela final para revisar e salvar.
 * Puro: o rascunho e a validação de cada tela vivem aqui; a tela só desenha e navega.
 */
import { validarLigacao, type LigacaoComAMesa } from '@/lib/alimentacao/da-botica';
import type { RecurrenceConfig, RecurrenceType } from '@/types';
import { dateToInput } from '@/lib/temporal/recurrence';
import type { AparenciaBotica } from './aparencia';
import { fasesDoItem } from './fases';
import {
  LIMITES, compostosDe, duracaoEmDias, fimPorDuracao, formaDe, validarDose, validarItem,
  type CategoriaBotica, type EntradaItem, type FormaBotica, type ItemBotica,
} from './itens';

export type EtapaId = 'tipo' | 'nome' | 'aparencia' | 'frequencia' | 'horarios' | 'estoque' | 'revisar';

export const ETAPAS: ReadonlyArray<{ id: EtapaId; titulo: string; dica: string }> = [
  { id: 'tipo', titulo: 'Tipo', dica: 'Que tipo de item é?' },
  { id: 'nome', titulo: 'Nome e compostos', dica: 'Como você chama e o que tem dentro.' },
  { id: 'aparencia', titulo: 'Aparência', dica: 'Escolha o formato e as cores para reconhecer de relance.' },
  { id: 'frequencia', titulo: 'Frequência', dica: 'Com que frequência e por quanto tempo.' },
  { id: 'horarios', titulo: 'Horários e dose', dica: 'Em que horas e quanto em cada uma.' },
  { id: 'estoque', titulo: 'Estoque e lembretes', dica: 'Quanto você tem e quando avisar para repor.' },
  { id: 'revisar', titulo: 'Revisar', dica: 'Confira tudo antes de salvar.' },
];

export interface Rascunho {
  nome: string; aparencia: AparenciaBotica | null; compostos: { nome: string; concentracao: string }[]; forma: FormaBotica; categoria: CategoriaBotica; necessario: boolean;
  horarios: { id?: string; hora: string; dose: string }[];
  agenda: { type: RecurrenceType; config: RecurrenceConfig };
  inicio: string; fim: string; avisoDias: string; instrucoes: string; validade: string;
  /** Dias seguidos com e sem (21 e 7); `desde` é o primeiro dia da leva atual, vazio quando é o próprio início. Nulo sem pausa. */
  pausa: { com: string; sem: string; desde: string } | null;
  /** A dose que muda por fase: os dias da primeira e, em cada mudança, os dias e a dose por horário (na ordem de `horarios`). Nulo com dose fixa. */
  desmame: { dias: string; depois: { dias: string; doses: string[] }[] } | null;
  /** Duração em dias; vazio quando a data final foi escolhida direto ou não há fim. */
  duracao: string;
  /** Aviso de reabastecimento ligado. */
  lembrar: boolean;
  /** Quanto há agora, na unidade da forma; vazio quando a pessoa não quer informar. */
  estoque: string;
  /** O estoque que o app calculava ao abrir o assistente (só na edição), para lançar apenas a diferença. */
  estoqueBase: number | null;
  /** Ligação com o Caldeirão; ausente = não lançar. `alvo` é "alimento:id" ou "salva:id". */
  mesa?: { alvo: string; gramas: string; refeicaoId: string };
}

type HorarioDoRascunho = Rascunho['horarios'][number];
/** De quantas em quantas horas; 24 é uma vez ao dia. Todos dividem o dia, então a conta se repete igual todo dia. */
export const INTERVALOS = [24, 12, 8, 6, 4] as const;
const DIA_EM_MIN = 24 * 60;
const emMinutos = (hora: string) => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };
const emHora = (minutos: number) => `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
const horasACada = (primeira: string, cada: number) => Array.from({ length: 24 / cada }, (_, i) => emHora((emMinutos(primeira) + i * cada * 60) % DIA_EM_MIN));

/**
 * "De 8 em 8 horas": o dia preenchido a partir do primeiro horário, com a dose dele. O horário que já existia na mesma hora
 * continua sendo o mesmo (o id liga às doses marcadas); os que sobram emprestam o id aos que mudaram de hora.
 */
export function horariosACada(atuais: readonly HorarioDoRascunho[], cada: number): HorarioDoRascunho[] {
  const primeiro = atuais[0] ?? { hora: '08:00', dose: '1' };
  const horas = horasACada(primeiro.hora, cada);
  const livres = atuais.filter(h => !horas.includes(h.hora));
  return horas.map(hora => {
    const antigo = atuais.find(h => h.hora === hora) ?? livres.shift();
    return { ...(antigo?.id ? { id: antigo.id } : {}), hora, dose: antigo?.dose ?? primeiro.dose };
  });
}
/** O intervalo que os horários formam, em qualquer ordem; `null` quando são livres. */
export function intervaloDosHorarios(horarios: readonly Pick<HorarioDoRascunho, 'hora'>[]): number | null {
  const cada = INTERVALOS.find(valor => 24 / valor === horarios.length);
  if (!cada) return null;
  const esperadas = horasACada(horarios[0].hora, cada);
  return horarios.every(h => esperadas.includes(h.hora)) && new Set(horarios.map(h => h.hora)).size === horarios.length ? cada : null;
}
/** Mudar a primeira hora leva as outras junto enquanto elas formam um intervalo; mudar outra ajusta só ela. */
export function mudarHora(horarios: readonly HorarioDoRascunho[], indice: number, hora: string): HorarioDoRascunho[] {
  const cada = indice === 0 ? intervaloDosHorarios(horarios) : null;
  if (!cada) return horarios.map((h, i) => i === indice ? { ...h, hora } : h);
  const diferenca = emMinutos(hora) - emMinutos(horarios[0].hora);
  return horarios.map(h => ({ ...h, hora: emHora((((emMinutos(h.hora) + diferenca) % DIA_EM_MIN) + DIA_EM_MIN) % DIA_EM_MIN) }));
}

/** Troca a lista de horários levando junto a dose de cada fase; horário novo repete a dose do primeiro. */
export function comHorarios(r: Pick<Rascunho, 'horarios' | 'desmame'>, horarios: HorarioDoRascunho[]): Partial<Rascunho> {
  if (!r.desmame) return { horarios };
  const deOnde = horarios.map(novo => Math.max(0, r.horarios.findIndex(h => h === novo || (h.id ? h.id === novo.id : h.hora === novo.hora))));
  return { horarios, desmame: { ...r.desmame, depois: r.desmame.depois.map(fase => ({ ...fase, doses: deOnde.map(i => fase.doses[i] ?? '') })) } };
}
/** Uma mudança de dose em branco: quem diz a dose e os dias é a receita, não o app. */
export const faseNova = (r: Pick<Rascunho, 'horarios'>) => ({ dias: '', doses: r.horarios.map(() => '') });

const diasValidos = (dias: string) => /^\d+$/.test(dias.trim()) && Number(dias) >= 1 && Number(dias) <= 365;
/** O dia em que cada mudança começa; `null` a partir de onde falta dizer os dias. */
export function iniciosDasFases(r: Pick<Rascunho, 'desmame' | 'inicio'>): (string | null)[] {
  if (!r.desmame) return [];
  let dia: string | null = r.inicio;
  return r.desmame.depois.map((_, i) => {
    const dias = i === 0 ? r.desmame!.dias : r.desmame!.depois[i - 1].dias;
    dia = dia && diasValidos(dias) ? fimPorDuracao(dia, Number(dias) + 1) : null;
    return dia;
  });
}
/** A última dose tem dias contados? Então é ela que diz quando o tratamento termina. */
export const fimVemDasFases = (r: Pick<Rascunho, 'desmame' | 'necessario'>) => !r.necessario && !!r.desmame?.depois.at(-1)?.dias.trim();
export function fimDe(r: Pick<Rascunho, 'desmame' | 'inicio' | 'fim' | 'necessario'>): string {
  if (!fimVemDasFases(r)) return r.fim;
  const ultima = iniciosDasFases(r).at(-1), dias = r.desmame!.depois.at(-1)!.dias;
  return (ultima && diasValidos(dias) && fimPorDuracao(ultima, Number(dias))) || '';
}
/** As mudanças como o item as recebe. Lança o texto do que falta. */
export function fasesDoRascunho(r: Pick<Rascunho, 'desmame' | 'inicio' | 'necessario'>): NonNullable<EntradaItem['fases']> {
  if (r.necessario || !r.desmame) return [];
  if (!r.desmame.depois.length) throw new Error('Diga qual é a próxima dose.');
  const inicios = iniciosDasFases(r), ultima = r.desmame.depois.at(-1)!.dias.trim();
  if (inicios.includes(null) || (ultima && !diasValidos(ultima))) throw new Error('Diga por quantos dias fica cada dose, de 1 a 365.');
  return r.desmame.depois.map((fase, i) => {
    if (fase.doses.some(dose => !dose.trim())) throw new Error('Preencha a dose de cada fase.');
    return { de: inicios[i]!, doses: fase.doses.map(dose => Number(dose.replace(',', '.'))) };
  });
}
/** O plano do item de volta às telas: datas viram dias. */
const desmameDe = (item: ItemBotica): Rascunho['desmame'] => {
  const fases = fasesDoItem(item);
  if (!fases.length) return null;
  const diasEntre = (de: string, ate: string) => String((duracaoEmDias(de, ate) ?? 1) - 1);
  return { dias: diasEntre(item.inicio, fases[0].de), depois: fases.map((fase, i) => {
    const ateOFim = item.fim ? duracaoEmDias(fase.de, item.fim) : null;
    return { dias: fases[i + 1] ? diasEntre(fase.de, fases[i + 1].de) : ateOFim && ateOFim <= 365 ? String(ateOFim) : '', doses: item.horarios.map(h => String(fase.doses[h.id] ?? h.dose).replace('.', ',')) };
  }) };
};

/** Só quem toma todo dia ou em dias da semana pode ter dias de pausa. */
export const aceitaPausa = (r: Pick<Rascunho, 'agenda' | 'necessario'>) => !r.necessario && (r.agenda.type === 'DAILY' || r.agenda.type === 'WEEKLY');
/** A agenda como o item a guarda: a escolha dos dias mais a pausa, quando há. */
export function agendaDe(r: Pick<Rascunho, 'agenda' | 'necessario' | 'pausa' | 'inicio'>): Rascunho['agenda'] {
  if (!r.pausa || !aceitaPausa(r)) return r.agenda;
  return { type: r.agenda.type, config: { ...r.agenda.config, onDays: Number(r.pausa.com), restDays: Number(r.pausa.sem), restAnchor: r.pausa.desde || r.inicio } };
}
/** Separa a pausa do resto da agenda, para o editor de dias não a perder. */
const separarPausa = (item: Pick<ItemBotica, 'recurrenceType' | 'recurrenceConfig' | 'inicio'>): Pick<Rascunho, 'agenda' | 'pausa'> => {
  const { onDays, restDays, restAnchor, ...config } = item.recurrenceConfig;
  return { agenda: { type: item.recurrenceType, config },
    pausa: onDays && restDays ? { com: String(onDays), sem: String(restDays), desde: restAnchor && restAnchor !== item.inicio ? restAnchor : '' } : null };
};

/** O rascunho da ligação como o item a guarda. */
export const ligacaoDe = (mesa: Rascunho['mesa']): LigacaoComAMesa | undefined => {
  if (!mesa?.alvo) return undefined;
  const [tipo, ...id] = mesa.alvo.split(':');
  return { tipo: tipo as LigacaoComAMesa['tipo'], id: id.join(':'), refeicaoId: mesa.refeicaoId, ...(tipo === 'alimento' ? { gramas: Number(mesa.gramas.replace(',', '.')) } : {}) };
};

export const rascunhoNovo = (): Rascunho => ({
  nome: '', aparencia: null, compostos: [{ nome: '', concentracao: '' }], forma: 'comprimido', categoria: 'remedio', necessario: false,
  horarios: [{ hora: '08:00', dose: '1' }], agenda: { type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } },
  pausa: null, desmame: null, inicio: dateToInput(new Date()), fim: '', avisoDias: '7', instrucoes: '', validade: '', duracao: '', lembrar: true, estoque: '', estoqueBase: null,
});

/** `estoque` é o que o app calcula hoje (null para forma não contável); `comCompras` diz se a pessoa já registrou alguma entrada. */
export const rascunhoDe = (item: ItemBotica, estoque: number | null, comCompras: boolean): Rascunho => ({
  nome: item.nome, aparencia: item.aparencia ?? null,
  compostos: compostosDe(item).map(c => ({ nome: c.nome, concentracao: c.concentracao ?? '' })).concat(compostosDe(item).length ? [] : [{ nome: '', concentracao: '' }]),
  forma: item.forma, categoria: item.categoria, necessario: item.necessario,
  horarios: item.horarios.map(h => ({ id: h.id, hora: h.hora, dose: String(h.dose).replace('.', ',') })), ...separarPausa(item), desmame: desmameDe(item),
  inicio: item.inicio, fim: item.fim ?? '', avisoDias: String(item.avisoDias), instrucoes: item.instrucoes ?? '', validade: item.validade ?? '',
  duracao: item.fim ? String(duracaoEmDias(item.inicio, item.fim) ?? '') : '',
  lembrar: item.lembrarReabastecer !== false,
  estoque: comCompras && estoque !== null ? String(Math.max(0, estoque)) : '', estoqueBase: estoque,
  ...(item.mesa ? { mesa: { alvo: `${item.mesa.tipo}:${item.mesa.id}`, gramas: item.mesa.gramas ? String(item.mesa.gramas).replace('.', ',') : '', refeicaoId: item.mesa.refeicaoId } } : {}),
});

/** Lança o texto do que falta quando as fases da dose estão incompletas. */
export const entradaDe = (r: Rascunho): EntradaItem => ({
  nome: r.nome, aparencia: r.aparencia, compostos: r.compostos, forma: r.forma, categoria: r.categoria, necessario: r.necessario,
  horarios: r.necessario ? [] : r.horarios.map(h => ({ ...(h.id ? { id: h.id } : {}), hora: h.hora, dose: Number(h.dose.replace(',', '.')) })),
  ...(r.desmame && !r.necessario ? { fases: fasesDoRascunho(r) } : {}),
  recurrenceType: r.agenda.type, recurrenceConfig: agendaDe(r).config, inicio: r.inicio, ...(fimDe(r) ? { fim: fimDe(r) } : {}), avisoDias: Number(r.avisoDias),
  ...(r.lembrar ? {} : { lembrarReabastecer: false }), ...(r.validade ? { validade: r.validade } : {}), instrucoes: r.instrucoes,
  ...(r.mesa?.alvo ? { mesa: ligacaoDe(r.mesa) } : {}),
});

/** As telas que valem para este rascunho: "quando necessário" não tem horários. */
/** O cadastro rápido de item novo: só o essencial (tipo, nome e horário); cor, frequência e estoque ficam nos padrões e se ajustam depois. */
export const ETAPAS_RAPIDAS: ReadonlyArray<EtapaId> = ['tipo', 'nome', 'horarios'];
export const etapasDe = (r: Pick<Rascunho, 'necessario'>, rapido = false) =>
  ETAPAS.filter(etapa => !(r.necessario && etapa.id === 'horarios') && (!rapido || ETAPAS_RAPIDAS.includes(etapa.id)));

const mensagem = (fn: () => unknown): string | null => {
  try { fn(); return null; } catch (error) { return error instanceof Error ? error.message : 'Confira os dados.'; }
};

/** Quantidade que a pessoa digitou no estoque; `null` quando vazio, `NaN` quando não é número. */
export const estoqueDigitado = (valor: string): number | null => {
  const limpo = valor.trim();
  return limpo === '' ? null : Number(limpo.replace(',', '.'));
};

/**
 * Valida só o que a tela mostra, para a pessoa corrigir ali mesmo e não só no fim.
 * Devolve o texto do problema ou `null` quando pode seguir.
 */
export function validarEtapa(etapa: EtapaId, r: Rascunho): string | null {
  const passo = formaDe(r.forma).passo;
  switch (etapa) {
    case 'tipo': return mensagem(() => { if (!formaDe(r.forma)) throw new Error('Escolha o tipo.'); });
    case 'nome':
      if (!r.nome.trim()) return 'Dê um nome ao item.';
      if (r.nome.trim().length > LIMITES.nomeMax) return `Nome: até ${LIMITES.nomeMax} letras.`;
      if (r.compostos.filter(c => c.nome.trim() || c.concentracao.trim()).length > LIMITES.compostosMax) return `No máximo ${LIMITES.compostosMax} compostos por item.`;
      return null;
    case 'aparencia': return null;
    case 'frequencia':
      if (r.necessario) return null;
      return mensagem(() => validarItem({
        nome: 'x', forma: r.forma, categoria: r.categoria, necessario: false, horarios: [{ hora: '08:00', dose: passo }],
        recurrenceType: r.agenda.type, recurrenceConfig: agendaDe(r).config, inicio: r.inicio, ...(fimDe(r) ? { fim: fimDe(r) } : {}),
      }, () => 'x'));
    case 'horarios':
      if (r.necessario) return null;
      if (!r.horarios.length) return 'Informe pelo menos um horário.';
      if (r.horarios.length > LIMITES.horariosMax) return `No máximo ${LIMITES.horariosMax} horários por dia.`;
      if (new Set(r.horarios.map(h => h.hora)).size !== r.horarios.length) return 'Há dois horários iguais.';
      return mensagem(() => {
        r.horarios.forEach(h => validarDose(Number(h.dose.replace(',', '.')), r.forma));
        if (r.desmame) { let n = 0; validarItem({ ...entradaDe(r), nome: 'x', compostos: [], mesa: undefined, instrucoes: undefined, avisoDias: undefined }, () => String(n++)); }
      });
    case 'estoque': {
      const quantidade = estoqueDigitado(r.estoque);
      if (quantidade !== null && (!Number.isFinite(quantidade) || quantidade < 0 || quantidade > LIMITES.quantidadeMax)) return 'Informe quanto há agora: zero ou mais.';
      const dias = Number(r.avisoDias);
      if (r.lembrar && (!Number.isInteger(dias) || dias < LIMITES.avisoMinDias || dias > LIMITES.avisoMaxDias)) return `O aviso vai de ${LIMITES.avisoMinDias} a ${LIMITES.avisoMaxDias} dias.`;
      const ligacao = ligacaoDe(r.mesa);
      return ligacao ? mensagem(() => validarLigacao(ligacao)) : null;
    }
    case 'revisar': return mensagem(() => validarItem(entradaDe(r), () => 'x'));
  }
}

/** O que o estoque digitado pede ao salvar: compra (item novo), ajuste da diferença (edição) ou nada. */
export function movimentoDeEstoque(r: Rascunho, novo: boolean): { tipo: 'compra' | 'ajuste'; quantidade: number } | null {
  if (!formaDe(r.forma).contavel) return null;
  const real = estoqueDigitado(r.estoque);
  if (real === null || !Number.isFinite(real)) return null;
  if (novo) return real > 0 ? { tipo: 'compra', quantidade: real } : null;
  const diferenca = Math.round((real - (r.estoqueBase ?? 0)) * 1000) / 1000;
  return diferenca === 0 ? null : { tipo: 'ajuste', quantidade: diferenca };
}
