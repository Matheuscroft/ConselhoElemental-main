/**
 * Assistente de cadastro da Botica (Matheus, 06/12/2026): o item é montado em telas curtas, uma decisão por vez
 * (tipo, nome e compostos, aparência, frequência, horários, estoque) e uma tela final para revisar e salvar.
 * Puro: o rascunho e a validação de cada tela vivem aqui; a tela só desenha e navega.
 */
import { validarLigacao, type LigacaoComAMesa } from '@/lib/alimentacao/da-botica';
import type { RecurrenceConfig, RecurrenceType } from '@/types';
import { dateToInput } from '@/lib/temporal/recurrence';
import type { AparenciaBotica } from './aparencia';
import {
  LIMITES, compostosDe, duracaoEmDias, formaDe, validarDose, validarItem,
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

/** O rascunho da ligação como o item a guarda. */
export const ligacaoDe = (mesa: Rascunho['mesa']): LigacaoComAMesa | undefined => {
  if (!mesa?.alvo) return undefined;
  const [tipo, ...id] = mesa.alvo.split(':');
  return { tipo: tipo as LigacaoComAMesa['tipo'], id: id.join(':'), refeicaoId: mesa.refeicaoId, ...(tipo === 'alimento' ? { gramas: Number(mesa.gramas.replace(',', '.')) } : {}) };
};

export const rascunhoNovo = (): Rascunho => ({
  nome: '', aparencia: null, compostos: [{ nome: '', concentracao: '' }], forma: 'comprimido', categoria: 'remedio', necessario: false,
  horarios: [{ hora: '08:00', dose: '1' }], agenda: { type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } },
  inicio: dateToInput(new Date()), fim: '', avisoDias: '7', instrucoes: '', validade: '', duracao: '', lembrar: true, estoque: '', estoqueBase: null,
});

/** `estoque` é o que o app calcula hoje (null para forma não contável); `comCompras` diz se a pessoa já registrou alguma entrada. */
export const rascunhoDe = (item: ItemBotica, estoque: number | null, comCompras: boolean): Rascunho => ({
  nome: item.nome, aparencia: item.aparencia ?? null,
  compostos: compostosDe(item).map(c => ({ nome: c.nome, concentracao: c.concentracao ?? '' })).concat(compostosDe(item).length ? [] : [{ nome: '', concentracao: '' }]),
  forma: item.forma, categoria: item.categoria, necessario: item.necessario,
  horarios: item.horarios.map(h => ({ id: h.id, hora: h.hora, dose: String(h.dose) })), agenda: { type: item.recurrenceType, config: { ...item.recurrenceConfig } },
  inicio: item.inicio, fim: item.fim ?? '', avisoDias: String(item.avisoDias), instrucoes: item.instrucoes ?? '', validade: item.validade ?? '',
  duracao: item.fim ? String(duracaoEmDias(item.inicio, item.fim) ?? '') : '',
  lembrar: item.lembrarReabastecer !== false,
  estoque: comCompras && estoque !== null ? String(Math.max(0, estoque)) : '', estoqueBase: estoque,
  ...(item.mesa ? { mesa: { alvo: `${item.mesa.tipo}:${item.mesa.id}`, gramas: item.mesa.gramas ? String(item.mesa.gramas).replace('.', ',') : '', refeicaoId: item.mesa.refeicaoId } } : {}),
});

export const entradaDe = (r: Rascunho): EntradaItem => ({
  nome: r.nome, aparencia: r.aparencia, compostos: r.compostos, forma: r.forma, categoria: r.categoria, necessario: r.necessario,
  horarios: r.necessario ? [] : r.horarios.map(h => ({ ...(h.id ? { id: h.id } : {}), hora: h.hora, dose: Number(h.dose.replace(',', '.')) })),
  recurrenceType: r.agenda.type, recurrenceConfig: r.agenda.config, inicio: r.inicio, ...(r.fim ? { fim: r.fim } : {}), avisoDias: Number(r.avisoDias),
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
        recurrenceType: r.agenda.type, recurrenceConfig: r.agenda.config, inicio: r.inicio, ...(r.fim ? { fim: r.fim } : {}),
      }, () => 'x'));
    case 'horarios':
      if (r.necessario) return null;
      if (!r.horarios.length) return 'Informe pelo menos um horário.';
      if (r.horarios.length > LIMITES.horariosMax) return `No máximo ${LIMITES.horariosMax} horários por dia.`;
      if (new Set(r.horarios.map(h => h.hora)).size !== r.horarios.length) return 'Há dois horários iguais.';
      return mensagem(() => r.horarios.forEach(h => validarDose(Number(h.dose.replace(',', '.')), r.forma)));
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
