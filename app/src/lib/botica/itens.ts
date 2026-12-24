/**
 * Módulo Botica, fase 1 (Matheus, 05/12/2026): remédios, suplementos e cuidados.
 *
 * Puro: sem stores, armazenamento ou rede. O app registra o que foi prescrito ou escolhido pela
 * pessoa; não sugere dose, não confere interação e não substitui orientação médica.
 * Nome de remédio é dado de saúde: não vai em URL, log nem texto de notificação.
 *
 * O estoque nunca é um número gravado: é a soma das compras e ajustes menos as doses tomadas
 * (as do ciclo do item e os usos avulsos). Assim, dois aparelhos descontando juntos se somam.
 */
import { validarLigacao, type LigacaoComAMesa } from '@/lib/alimentacao/da-botica';
import type { RecurrenceConfig, RecurrenceType } from '@/types';
import { validarAparencia, type AparenciaBotica } from './aparencia';
import { FASES_MAX, horariosNoDia, type FaseDaDose } from './fases';
import { dateFromInput, dateToInput, faseDaPausa, recurrenceMatchesDate, validateRecurrence, type FaseDaPausa } from '@/lib/temporal/recurrence';

export type CategoriaBotica = 'remedio' | 'suplemento' | 'cuidado';
export type FormaBotica = 'comprimido' | 'capsula' | 'capsula_gel' | 'liquido' | 'topico' | 'creme' | 'aparelho' | 'gotas' | 'espuma' | 'gel' | 'goma' | 'inalador' | 'injecao' | 'locao' | 'pomada' | 'adesivo' | 'po' | 'spray' | 'supositorio' | 'outro'
  | 'sache' | 'shampoo' | 'colirio';

export const SUBAREA_MEDICAMENTOS = 'sub-saude-fisica-medicamentos';
export const UNIDADE_DOSE = 'dose';
export const AREA_PADRAO: Record<CategoriaBotica, { areaId: string; subareaId: string }> = {
  remedio: { areaId: 'area-saude-fisica', subareaId: SUBAREA_MEDICAMENTOS },
  suplemento: { areaId: 'area-nutricao', subareaId: 'sub-nutricao-suplementacao' },
  cuidado: { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-pele' },
};
export const CATEGORIAS: ReadonlyArray<{ valor: CategoriaBotica; rotulo: string }> = [
  { valor: 'remedio', rotulo: 'Remédio' }, { valor: 'suplemento', rotulo: 'Suplemento' }, { valor: 'cuidado', rotulo: 'Cuidado' },
];
/** A unidade da dose vem da forma: a pessoa não escolhe "unidade" solta. */
export const FORMAS: ReadonlyArray<{ valor: FormaBotica; rotulo: string; unidade: string; plural: string; passo: number; contavel: boolean; legado?: true }> = [
  { valor: 'comprimido', rotulo: 'Comprimido', unidade: 'comprimido', plural: 'comprimidos', passo: 0.5, contavel: true },
  { valor: 'capsula', rotulo: 'Cápsula', unidade: 'cápsula', plural: 'cápsulas', passo: 1, contavel: true },
  { valor: 'liquido', rotulo: 'Líquido', unidade: 'ml', plural: 'ml', passo: 0.5, contavel: true },
  { valor: 'gotas', rotulo: 'Gotas', unidade: 'gota', plural: 'gotas', passo: 1, contavel: true },
  { valor: 'spray', rotulo: 'Spray', unidade: 'jato', plural: 'jatos', passo: 1, contavel: true },
  { valor: 'inalador', rotulo: 'Inalador', unidade: 'inalação', plural: 'inalações', passo: 1, contavel: true },
  { valor: 'po', rotulo: 'Pó', unidade: 'g', plural: 'g', passo: 0.5, contavel: true },
  { valor: 'sache', rotulo: 'Sachê', unidade: 'sachê', plural: 'sachês', passo: 1, contavel: true, legado: true },
  { valor: 'creme', rotulo: 'Creme', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: false },
  { valor: 'gel', rotulo: 'Gel', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: false },
  { valor: 'shampoo', rotulo: 'Shampoo', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: false, legado: true },
  { valor: 'colirio', rotulo: 'Colírio', unidade: 'gota', plural: 'gotas', passo: 1, contavel: true, legado: true },
  { valor: 'adesivo', rotulo: 'Adesivo', unidade: 'adesivo', plural: 'adesivos', passo: 1, contavel: true },
  { valor: 'injecao', rotulo: 'Injeção', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: true },
  { valor: 'capsula_gel', rotulo: 'Cápsula de gel', unidade: 'cápsula de gel', plural: 'cápsulas de gel', passo: 1, contavel: true },
  { valor: 'topico', rotulo: 'Tópico', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: false },
  { valor: 'aparelho', rotulo: 'Aparelho', unidade: 'uso', plural: 'usos', passo: 1, contavel: false },
  { valor: 'espuma', rotulo: 'Espuma', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: false },
  { valor: 'goma', rotulo: 'Goma', unidade: 'goma', plural: 'gomas', passo: 1, contavel: true },
  { valor: 'locao', rotulo: 'Loção', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: false },
  { valor: 'pomada', rotulo: 'Pomada', unidade: 'aplicação', plural: 'aplicações', passo: 1, contavel: false },
  { valor: 'supositorio', rotulo: 'Supositório', unidade: 'supositório', plural: 'supositórios', passo: 1, contavel: true },
  { valor: 'outro', rotulo: 'Outro', unidade: 'dose', plural: 'doses', passo: 0.5, contavel: true },
];
/** A ordem e a lista da tela "Tipo" do assistente de cadastro; as formas antigas (legado) só aparecem em quem já as usa. */
export const ORDEM_DAS_FORMAS: ReadonlyArray<FormaBotica> = ['capsula', 'capsula_gel', 'comprimido', 'liquido', 'topico', 'creme', 'aparelho', 'gotas', 'espuma', 'gel', 'goma', 'inalador', 'injecao', 'locao', 'pomada', 'adesivo', 'po', 'spray', 'supositorio', 'outro'];
export const formaDe = (forma: FormaBotica) => FORMAS.find(item => item.valor === forma) ?? FORMAS[0];
/** A unidade da dose no singular até 1 (0,5 comprimido, 1 comprimido) e no plural acima disso (1,5 comprimidos, 20 comprimidos). */
export const unidadeDe = (forma: FormaBotica, quantidade: number) => Math.abs(quantidade) > 1 ? formaDe(forma).plural : formaDe(forma).unidade;

/** O verbo de cada forma: tomar o que se engole, aplicar o que vai na pele, usar o que se inala, borrifa ou liga. */
export interface VerboBotica { eu: string; passado: string; infinitivo: string }
const TOMAR: VerboBotica = { eu: 'Tomei', passado: 'tomada', infinitivo: 'tomar' };
const APLICAR: VerboBotica = { eu: 'Apliquei', passado: 'aplicada', infinitivo: 'aplicar' };
const USAR: VerboBotica = { eu: 'Usei', passado: 'usada', infinitivo: 'usar' };
const VERBOS: Partial<Record<FormaBotica, VerboBotica>> = {
  topico: APLICAR, creme: APLICAR, gel: APLICAR, espuma: APLICAR, locao: APLICAR, pomada: APLICAR, adesivo: APLICAR, injecao: APLICAR, shampoo: APLICAR,
  aparelho: USAR, spray: USAR, inalador: USAR, gotas: USAR, colirio: USAR, supositorio: USAR, outro: USAR,
};
export const verboDe = (forma: FormaBotica): VerboBotica => VERBOS[forma] ?? TOMAR;

export interface HorarioBotica { id: string; hora: string; dose: number }
/** Uma substância do item, com a concentração (ex.: "Paracetamol", "500 mg"). Um item pode ter vários (remédio combinado). */
export interface CompostoBotica { nome: string; concentracao?: string }
export interface ItemBotica {
  id: string;
  nome: string;
  /** Mantidos para versões antigas do app: espelham `compostos` (nomes unidos por " + " e a concentração do primeiro). */
  principioAtivo?: string;
  concentracao?: string;
  compostos?: CompostoBotica[];
  /** Cores e formato do ícone; sem isto vale o padrão da forma. */
  aparencia?: AparenciaBotica;
  forma: FormaBotica;
  categoria: CategoriaBotica;
  areaId: string;
  subareaId: string;
  instrucoes?: string;
  /** Sem agenda: uso avulso ("quando necessário"). Não cria ciclo nem pontua. */
  necessario: boolean;
  horarios: HorarioBotica[];
  /** Mudanças de dose (desmame ou aumento), depois da primeira, que é a dos horários. Ler sempre por `horariosNoDia`. */
  fases?: FaseDaDose[];
  recurrenceType: RecurrenceType;
  recurrenceConfig: RecurrenceConfig;
  /** YYYY-MM-DD */
  inicio: string;
  fim?: string;
  /** Avisar quando o estoque durar menos que isto. */
  avisoDias: number;
  /** Falso desliga o aviso de reabastecimento; ausente vale como ligado (itens antigos). */
  lembrarReabastecer?: boolean;
  arquivado?: boolean;
  /** YYYY-MM-DD do dia em que foi arquivado: a agenda vale até a véspera, e o histórico dos dias anteriores segue. */
  arquivadoEm?: string;
  /** Validade da embalagem em uso, YYYY-MM-DD. Só avisa; não bloqueia nenhuma dose. */
  validade?: string;
  /** Pausas do tratamento. A última sem `ate` está em andamento. Dias pausados não têm dose nem contam como esquecidos. */
  pausas?: PausaBotica[];
  /** O que uma dose lança no Caldeirão, se a pessoa quiser (ADR-011). */
  mesa?: LigacaoComAMesa;
}
export interface PausaBotica { de: string; ate?: string }
export type TipoLancamento = 'compra' | 'ajuste';
/** Compra soma; ajuste soma ou subtrai (acerto manual). Lançamentos nunca são editados, só somados. */
export interface LancamentoEstoque { id: string; itemId: string; tipo: TipoLancamento; quantidade: number; dateKey: string; recordedAt: string }
export interface UsoAvulso { id: string; itemId: string; dose: number; dateKey: string; recordedAt: string }
export interface PuloDeDose { id: string; itemId: string; doseId: string; dateKey: string; recordedAt: string }
/** Frasco ou tubo de item não contável: aberto num dia, acabou noutro. A duração real dos que acabaram ensina a previsão. */
export interface FrascoBotica { id: string; itemId: string; abertoEm: string; acabouEm?: string; fechadoPor?: string; recordedAt: string }
export interface BoticaSettings { itens: ItemBotica[]; lancamentos: LancamentoEstoque[]; usos: UsoAvulso[]; pulos: PuloDeDose[]; frascos: FrascoBotica[] }

export const LIMITES = { compostosMax: 6, nomeMax: 60, textoMax: 200, doseMax: 100, /** Pó e líquido se medem em g e ml. */ doseMaxEmMassa: 500, horariosMax: 8, avisoMinDias: 1, avisoMaxDias: 90, quantidadeMax: 100000 } as const;

export const boticaVazia = (): BoticaSettings => ({ itens: [], lancamentos: [], usos: [], pulos: [], frascos: [] });
const lista = <T,>(value: unknown, ok: (item: unknown) => item is T): T[] => Array.isArray(value) ? value.filter(ok) : [];
const rec = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const chave = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const horaValida = (value: unknown): value is string => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** Lê o que veio do armazenamento ou da conta; o que estiver malformado é descartado, nunca quebra a tela. */
export function readBoticaSettings(value: unknown): BoticaSettings {
  if (!rec(value)) return boticaVazia();
  const itens = lista(value.itens, (item): item is ItemBotica => rec(item) && typeof item.id === 'string' && typeof item.nome === 'string'
    && FORMAS.some(forma => forma.valor === item.forma) && CATEGORIAS.some(cat => cat.valor === item.categoria) && Array.isArray(item.horarios));
  const lancamentos = lista(value.lancamentos, (item): item is LancamentoEstoque => rec(item) && typeof item.id === 'string' && typeof item.itemId === 'string'
    && Number.isFinite(item.quantidade) && chave(item.dateKey));
  const usos = lista(value.usos, (item): item is UsoAvulso => rec(item) && typeof item.id === 'string' && typeof item.itemId === 'string' && Number.isFinite(item.dose) && chave(item.dateKey));
  const pulos = lista(value.pulos, (item): item is PuloDeDose => rec(item) && typeof item.id === 'string' && typeof item.itemId === 'string' && typeof item.doseId === 'string' && chave(item.dateKey));
  const frascos = lista(value.frascos, (item): item is FrascoBotica => rec(item) && typeof item.id === 'string' && typeof item.itemId === 'string' && chave(item.abertoEm)
    && (item.acabouEm === undefined || (chave(item.acabouEm) && item.acabouEm >= item.abertoEm)));
  return { itens, lancamentos, usos, pulos, frascos };
}

export interface EntradaItem {
  nome: string; principioAtivo?: string; concentracao?: string; compostos?: ReadonlyArray<CompostoBotica>; aparencia?: AparenciaBotica | null; forma: FormaBotica; categoria: CategoriaBotica;
  areaId?: string; subareaId?: string; instrucoes?: string; necessario: boolean;
  horarios: ReadonlyArray<{ id?: string; hora: string; dose: number }>;
  /** As doses de cada fase seguem a ordem de `horarios`. */
  fases?: ReadonlyArray<{ de: string; doses: ReadonlyArray<number> }>;
  recurrenceType: RecurrenceType; recurrenceConfig: RecurrenceConfig; inicio: string; fim?: string; avisoDias?: number; lembrarReabastecer?: boolean; validade?: string; mesa?: LigacaoComAMesa;
}

const texto = (value: string | undefined, max: number, rotulo: string) => {
  const limpo = (value ?? '').trim();
  if (limpo.length > max) throw new Error(`${rotulo}: até ${max} letras.`);
  return limpo || undefined;
};

export function validarDose(dose: number, forma: FormaBotica): number {
  const { passo } = formaDe(forma);
  const maximo = forma === 'po' || forma === 'liquido' ? LIMITES.doseMaxEmMassa : LIMITES.doseMax;
  if (!Number.isFinite(dose) || dose <= 0 || dose > maximo || Math.abs(dose / passo - Math.round(dose / passo)) > 1e-9) {
    throw new Error(`A dose precisa ser um múltiplo de ${String(passo).replace('.', ',')} ${unidadeDe(forma, passo)}, até ${maximo}.`);
  }
  return dose;
}

/** Os compostos vêm da lista nova ou, em quem ainda manda só um princípio ativo e uma concentração, desses dois campos. */
function validarCompostos(entrada: EntradaItem): CompostoBotica[] {
  const bruto = entrada.compostos ?? [{ nome: entrada.principioAtivo ?? '', concentracao: entrada.concentracao }];
  if (bruto.length > LIMITES.compostosMax) throw new Error(`No máximo ${LIMITES.compostosMax} compostos por item.`);
  const saida: CompostoBotica[] = [];
  for (const composto of bruto) {
    const nome = texto(composto.nome, LIMITES.nomeMax, 'Composto');
    const concentracao = texto(composto.concentracao, 40, 'Concentração');
    if (!nome && !concentracao) continue;
    saida.push({ nome: nome ?? '', ...(concentracao ? { concentracao } : {}) });
  }
  return saida;
}

/** Os compostos de um item: a lista nova ou, nos itens antigos, o princípio ativo e a concentração de antes. */
export function compostosDe(item: Pick<ItemBotica, 'compostos' | 'principioAtivo' | 'concentracao'>): CompostoBotica[] {
  const lista = Array.isArray(item.compostos) ? item.compostos.filter(c => rec(c) && typeof c.nome === 'string') : [];
  if (lista.length) return lista.map(c => ({ nome: c.nome, ...(typeof c.concentracao === 'string' && c.concentracao ? { concentracao: c.concentracao } : {}) }));
  if (item.principioAtivo || item.concentracao) return [{ nome: item.principioAtivo ?? '', ...(item.concentracao ? { concentracao: item.concentracao } : {}) }];
  return [];
}

/** "Paracetamol 500 mg + Cafeína 65 mg"; vazio quando não há composto. */
export const descreverCompostos = (item: Pick<ItemBotica, 'compostos' | 'principioAtivo' | 'concentracao'>): string =>
  compostosDe(item).map(c => [c.nome, c.concentracao].filter(Boolean).join(' ')).filter(Boolean).join(' + ');

/** Valida e normaliza o que a pessoa digitou. Os horários saem em ordem, com id estável. */
export function validarItem(entrada: EntradaItem, novoId: () => string): Omit<ItemBotica, 'id'> {
  const nome = texto(entrada.nome, LIMITES.nomeMax, 'Nome');
  if (!nome) throw new Error('Dê um nome ao item.');
  if (!FORMAS.some(item => item.valor === entrada.forma)) throw new Error('Escolha a forma.');
  if (!CATEGORIAS.some(item => item.valor === entrada.categoria)) throw new Error('Escolha a categoria.');
  const compostos = validarCompostos(entrada);
  const aparencia = validarAparencia(entrada.forma, entrada.aparencia);
  if (!chave(entrada.inicio)) throw new Error('Escolha a data de início.');
  if (entrada.fim !== undefined && (!chave(entrada.fim) || entrada.fim < entrada.inicio)) throw new Error('A data final deve ser igual ou posterior ao início.');
  if (entrada.validade !== undefined && !chave(entrada.validade)) throw new Error('Escolha uma data de validade válida.');
  const padrao = AREA_PADRAO[entrada.categoria];
  const aviso = entrada.avisoDias ?? 7;
  if (!Number.isInteger(aviso) || aviso < LIMITES.avisoMinDias || aviso > LIMITES.avisoMaxDias) throw new Error(`O aviso de estoque vai de ${LIMITES.avisoMinDias} a ${LIMITES.avisoMaxDias} dias.`);
  const horarios: HorarioBotica[] = [];
  let fases: FaseDaDose[] = [];
  if (!entrada.necessario) {
    if (!entrada.horarios.length) throw new Error('Informe pelo menos um horário.');
    if (entrada.horarios.length > LIMITES.horariosMax) throw new Error(`No máximo ${LIMITES.horariosMax} horários por dia.`);
    for (const horario of entrada.horarios) {
      if (!horaValida(horario.hora)) throw new Error('Horário inválido.');
      horarios.push({ id: horario.id ?? novoId(), hora: horario.hora, dose: validarDose(horario.dose, entrada.forma) });
    }
    if (new Set(horarios.map(item => item.hora)).size !== horarios.length) throw new Error('Há dois horários iguais.');
    fases = validarFases(entrada, horarios);
    horarios.sort((a, b) => a.hora.localeCompare(b.hora));
  }
  const recurrenceConfig: RecurrenceConfig = { ...entrada.recurrenceConfig };
  // Os dias de pausa contam do início quando a pessoa não disse em que dia começou a leva atual.
  if (recurrenceConfig.onDays && recurrenceConfig.restDays && !recurrenceConfig.restAnchor) recurrenceConfig.restAnchor = entrada.inicio;
  // "A cada N dias" conta do início do tratamento quando a pessoa não escolheu outra referência.
  if (entrada.recurrenceType === 'INTERVAL' && !recurrenceConfig.anchor) recurrenceConfig.anchor = entrada.inicio;
  delete recurrenceConfig.time; delete recurrenceConfig.period;
  if (entrada.fim) recurrenceConfig.until = entrada.fim; else delete recurrenceConfig.until;
  if (!entrada.necessario) validarAgenda(entrada.recurrenceType, recurrenceConfig, entrada.inicio);
  return {
    nome, forma: entrada.forma, categoria: entrada.categoria,
    ...(compostos.length ? { compostos, ...(compostos.some(c => c.nome) ? { principioAtivo: compostos.map(c => c.nome).filter(Boolean).join(' + ') } : {}), ...(compostos[0].concentracao ? { concentracao: compostos[0].concentracao } : {}) } : {}),
    ...(texto(entrada.instrucoes, LIMITES.textoMax, 'Instruções') ? { instrucoes: texto(entrada.instrucoes, LIMITES.textoMax, 'Instruções') } : {}),
    areaId: entrada.areaId || padrao.areaId, subareaId: entrada.subareaId || padrao.subareaId,
    necessario: entrada.necessario, horarios, ...(fases.length ? { fases } : {}), recurrenceType: entrada.recurrenceType, recurrenceConfig,
    inicio: entrada.inicio, ...(entrada.fim ? { fim: entrada.fim } : {}), avisoDias: aviso,
    ...(entrada.lembrarReabastecer === false ? { lembrarReabastecer: false } : {}),
    ...(entrada.validade ? { validade: entrada.validade } : {}),
    ...(entrada.mesa ? { mesa: validarLigacao(entrada.mesa) } : {}),
    ...(aparencia ? { aparencia } : {}),
  };
}

/** As mudanças de dose em ordem de data, depois do início e até o fim. `horarios` ainda na ordem em que a pessoa digitou. */
function validarFases(entrada: EntradaItem, horarios: readonly HorarioBotica[]): FaseDaDose[] {
  const pedidas = entrada.fases ?? [];
  if (pedidas.length > FASES_MAX) throw new Error(`No máximo ${FASES_MAX} mudanças de dose.`);
  let anterior = entrada.inicio;
  return pedidas.map(fase => {
    if (!chave(fase.de) || fase.de <= anterior) throw new Error('Cada mudança de dose precisa começar depois da anterior.');
    if (entrada.fim && fase.de > entrada.fim) throw new Error('A última mudança de dose começa depois do fim do tratamento.');
    anterior = fase.de;
    return { de: fase.de, doses: Object.fromEntries(horarios.map((horario, i) => [horario.id, validarDose(fase.doses[i], entrada.forma)])) };
  });
}

function validarAgenda(tipo: RecurrenceType, config: RecurrenceConfig, inicio: string) {
  validateRecurrence(tipo, config, inicio);
}

/** O ciclo leva o primeiro horário, só para ordenar a rotina. */
export const agendaDoCiclo = (item: ItemBotica): RecurrenceConfig => ({ ...item.recurrenceConfig, ...(item.horarios[0] ? { time: item.horarios[0].hora } : {}) });

/** Alvo diário do ciclo: o número de doses do dia. */
export const dosesPorDia = (item: ItemBotica) => item.horarios.length;
/** Base do ciclo do item (Matheus, 07/12/2026): 1 ponto por dose do dia; passar pomada duas vezes vale 2. */
export const pontosDoItem = (item: ItemBotica) => dosesPorDia(item);

/** O instante de uma dose "HH:MM" num dia. */
export function momentoDaDose(data: Date, hora: string): Date {
  const [h, m] = hora.split(':').map(Number), momento = new Date(data);
  momento.setHours(h, m, 0, 0);
  return momento;
}
/** Marcar mais de 30 minutos antes do horário pede um sim. */
export const doseAindaNaoChegou = (data: Date, hora: string, agora: Date) => momentoDaDose(data, hora).getTime() - agora.getTime() > 30 * 60_000;

/** O dia está dentro de alguma pausa do item? */
export const emPausa = (item: Pick<ItemBotica, 'pausas'>, dia: string): boolean =>
  (item.pausas ?? []).some(p => p.de <= dia && (p.ate === undefined || dia <= p.ate));
/** Pausado agora: a última pausa não tem fim. */
export const pausadoAgora = (item: Pick<ItemBotica, 'pausas'>): boolean => (item.pausas ?? []).some(p => p.ate === undefined);

export interface SituacaoValidade { dias: number; vencida: boolean; avisar: boolean }
export const AVISO_VALIDADE_DIAS = 30;
/** Dias até a validade da embalagem (negativo = vencida). Local: não depende de fuso. */
export function situacaoDaValidade(item: Pick<ItemBotica, 'validade'>, hoje: Date): SituacaoValidade | null {
  if (!item.validade) return null;
  const dia = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const alvo = dateFromInput(item.validade);
  if (!alvo) return null;
  const dias = dia(alvo) - dia(hoje);
  return { dias, vencida: dias < 0, avisar: dias <= AVISO_VALIDADE_DIAS };
}

/** `AAAA-MM-DD` lido como dia local (como texto puro viraria meia-noite UTC e adiantaria o início um dia no Brasil). */
const inicioLocal = (item: ItemBotica): Date | string => { try { return dateFromInput(item.inicio) ?? item.inicio; } catch { return item.inicio; } };

/** A agenda dispara no dia? Item arquivado só vale até a véspera do arquivamento (sem a data, de arquivos antigos, não tem histórico). */
const agendaDispara = (item: ItemBotica, data: Date): boolean => !item.necessario
  && !emPausa(item, dateToInput(data))
  && (!item.arquivado || (item.arquivadoEm !== undefined && dateToInput(data) < item.arquivadoEm))
  && recurrenceMatchesDate({ recurrenceType: item.recurrenceType, recurrenceConfig: item.recurrenceConfig, createdAt: inicioLocal(item), startDate: inicioLocal(item) }, data);

export const itemNoDia = (item: ItemBotica, data: Date): boolean => !item.arquivado && agendaDispara(item, data);

/** Remédio com dias de pausa (21 com, 7 sem): em que parte está no dia. `null` sem essa agenda, fora do período, pausado ou arquivado. */
export function pausaDoItem(item: ItemBotica, data: Date): (FaseDaPausa & { /** O dia em que a outra parte começa, YYYY-MM-DD. */ muda: string }) | null {
  const dia = dateToInput(data);
  if (item.necessario || item.arquivado || emPausa(item, dia) || dia < item.inicio || (item.fim && dia > item.fim)) return null;
  if (item.recurrenceType !== 'DAILY' && item.recurrenceType !== 'WEEKLY') return null;
  const fase = faseDaPausa(item.recurrenceConfig, item.inicio, data);
  if (!fase) return null;
  const muda = dateToInput(new Date(data.getFullYear(), data.getMonth(), data.getDate() + fase.faltam, 12));
  // Depois do fim do tratamento não há outra parte para anunciar.
  return item.fim && muda > item.fim ? null : { ...fase, muda };
}

export interface DoseDoDia {
  item: ItemBotica; horario: HorarioBotica;
  estado: 'pendente' | 'tomada' | 'pulada';
  /** Instante em que foi marcada; pode ser outro horário que o previsto. */
  registradaEm?: string; entradaId?: string;
}
export interface EntradaDose { id: string; itemId?: string; doseId?: string; dateKey: string; recordedAt: string; amount?: number }

/** As doses de um dia, em ordem de horário, com o que já foi marcado. `entradas` são as do ciclo de cada item. */
export function dosesDoDia(settings: BoticaSettings, entradas: ReadonlyMap<string, readonly EntradaDose[]>, data: Date, dateKey: string): DoseDoDia[] {
  const doses: DoseDoDia[] = [];
  for (const item of settings.itens) {
    if (!itemNoDia(item, data)) continue;
    for (const horario of horariosNoDia(item, dateKey)) {
      const tomada = (entradas.get(item.id) ?? []).find(entrada => entrada.dateKey === dateKey && entrada.doseId === horario.id);
      const pulo = settings.pulos.find(p => p.itemId === item.id && p.doseId === horario.id && p.dateKey === dateKey);
      doses.push({ item, horario, estado: tomada ? 'tomada' : pulo ? 'pulada' : 'pendente',
        ...(tomada ? { registradaEm: tomada.recordedAt, entradaId: tomada.id } : pulo ? { registradaEm: pulo.recordedAt } : {}) });
    }
  }
  return doses.sort((a, b) => a.horario.hora.localeCompare(b.horario.hora) || a.item.nome.localeCompare(b.item.nome, 'pt-BR'));
}

export type EstadoNoHistorico = DoseDoDia['estado'] | 'esquecida';
export interface DoseNoHistorico { item: ItemBotica; horario: HorarioBotica; estado: EstadoNoHistorico; /** Instante em que foi marcada (tomada ou pulada). */ registradaEm?: string }
export interface DiaDeAdesao {
  dateKey: string; data: Date; ehHoje: boolean; doses: DoseNoHistorico[];
  tomadas: number; puladas: number; esquecidas: number; pendentes: number;
}

/**
 * Visão por dia: os últimos `dias` dias (o mais novo primeiro), com cada dose agendada tomada, pulada ou esquecida.
 * Dose sem registro num dia que já passou é "esquecida"; hoje ela ainda é "pendente". Só lê: não cria nem altera registro.
 */
export function adesaoDosDias(settings: BoticaSettings, entradas: ReadonlyMap<string, readonly EntradaDose[]>, hoje: Date, dias: number): DiaDeAdesao[] {
  const total = Math.max(1, Math.min(Math.floor(dias), 366));
  const chaveHoje = dateToInput(hoje);
  const resultado: DiaDeAdesao[] = [];
  for (let passado = 0; passado < total; passado++) {
    const data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - passado, 12);
    const dateKey = dateToInput(data), ehHoje = dateKey === chaveHoje;
    const doses: DoseNoHistorico[] = [];
    for (const item of settings.itens) {
      if (!agendaDispara(item, data)) continue;
      for (const horario of horariosNoDia(item, dateKey)) {
        const tomada = (entradas.get(item.id) ?? []).find(e => e.dateKey === dateKey && e.doseId === horario.id);
        const pulada = tomada ? undefined : settings.pulos.find(p => p.itemId === item.id && p.doseId === horario.id && p.dateKey === dateKey);
        const registro = tomada ?? pulada;
        doses.push({ item, horario, estado: tomada ? 'tomada' : pulada ? 'pulada' : ehHoje ? 'pendente' : 'esquecida', ...(registro ? { registradaEm: registro.recordedAt } : {}) });
      }
    }
    doses.sort((a, b) => a.horario.hora.localeCompare(b.horario.hora) || a.item.nome.localeCompare(b.item.nome, 'pt-BR'));
    const conta = (estado: EstadoNoHistorico) => doses.filter(d => d.estado === estado).length;
    resultado.push({ dateKey, data, ehHoje, doses, tomadas: conta('tomada'), puladas: conta('pulada'), esquecidas: conta('esquecida'), pendentes: conta('pendente') });
  }
  return resultado;
}

/** Adesão do período: tomadas sobre o que já devia ter sido decidido (tomadas + puladas + esquecidas). Hoje, pendente, fica de fora. `taxa` é null sem dose vencida. */
export function resumoDeAdesao(dias: readonly DiaDeAdesao[]) {
  const soma = (campo: 'tomadas' | 'puladas' | 'esquecidas') => dias.reduce((total, dia) => total + dia[campo], 0);
  const tomadas = soma('tomadas'), puladas = soma('puladas'), esquecidas = soma('esquecidas');
  const vencidas = tomadas + puladas + esquecidas;
  return { tomadas, puladas, esquecidas, vencidas, taxa: vencidas ? tomadas / vencidas : null };
}

/** Dias entre dois `AAAA-MM-DD`, pelo calendário local (sem fuso). */
const diasEntre = (de: string, ate: string): number => {
  const dia = (chaveDia: string) => { const [a, m, d] = chaveDia.split('-').map(Number); return Math.floor(Date.UTC(a, m - 1, d) / 86400000); };
  return dia(ate) - dia(de);
};

export const FRASCOS_NA_MEDIA = 5;
export interface PrevisaoDoFrasco {
  /** Há um frasco aberto agora. */
  aberto: boolean;
  abertoHa: number | null;
  /** Média, em dias, dos últimos frascos que acabaram; null enquanto nenhum acabou. */
  duracaoMedia: number | null;
  frascosMedidos: number;
  diasRestantes: number | null;
  acabaEm: string | null;
  avisar: boolean;
  passouDaMedia: boolean;
}

/** Frasco aberto de um item (o mais recente sem data de fim). */
export const frascoAberto = (item: Pick<ItemBotica, 'id'>, settings: Pick<BoticaSettings, 'frascos'>): FrascoBotica | undefined =>
  settings.frascos.filter(f => f.itemId === item.id && f.acabouEm === undefined).sort((a, b) => b.abertoEm.localeCompare(a.abertoEm) || b.recordedAt.localeCompare(a.recordedAt))[0];

/**
 * Para forma não contável: quanto dura um frasco, pelo uso real. Um frasco que acabou no mesmo dia em que abriu conta 1 dia.
 * Sem frasco que tenha acabado não há previsão (só se mostra há quantos dias o atual está aberto).
 */
export function previsaoDoFrasco(item: Pick<ItemBotica, 'id' | 'avisoDias' | 'lembrarReabastecer'>, settings: Pick<BoticaSettings, 'frascos'>, hoje: string): PrevisaoDoFrasco {
  const doItem = settings.frascos.filter(f => f.itemId === item.id);
  const medidos = doItem.filter(f => f.acabouEm !== undefined)
    .sort((a, b) => (b.acabouEm as string).localeCompare(a.acabouEm as string)).slice(0, FRASCOS_NA_MEDIA)
    .map(f => Math.max(1, diasEntre(f.abertoEm, f.acabouEm as string)));
  const duracaoMedia = medidos.length ? Math.max(1, Math.round(medidos.reduce((s, n) => s + n, 0) / medidos.length)) : null;
  const atual = frascoAberto(item, settings);
  const abertoHa = atual ? Math.max(0, diasEntre(atual.abertoEm, hoje)) : null;
  const diasRestantes = atual && duracaoMedia !== null ? duracaoMedia - (abertoHa as number) : null;
  let acabaEm: string | null = null;
  if (atual && duracaoMedia !== null) {
    const [a, m, d] = atual.abertoEm.split('-').map(Number);
    acabaEm = dateToInput(new Date(a, m - 1, d + duracaoMedia, 12));
  }
  return { aberto: Boolean(atual), abertoHa, duracaoMedia, frascosMedidos: medidos.length, diasRestantes, acabaEm,
    avisar: diasRestantes !== null && diasRestantes >= 0 && diasRestantes < item.avisoDias && item.lembrarReabastecer !== false, passouDaMedia: diasRestantes !== null && diasRestantes < 0 };
}

/** Estoque atual: compras e ajustes menos doses tomadas e usos avulsos. `null` para item não contável. */
export function estoqueDe(item: ItemBotica, settings: BoticaSettings, tomadas: readonly EntradaDose[]): number | null {
  if (!formaDe(item.forma).contavel) return null;
  const entrou = settings.lancamentos.filter(l => l.itemId === item.id).reduce((soma, l) => soma + l.quantidade, 0);
  const saiu = tomadas.reduce((soma, d) => soma + (d.amount ?? 0), 0) + settings.usos.filter(u => u.itemId === item.id).reduce((soma, u) => soma + u.dose, 0);
  return Math.round((entrou - saiu) * 1000) / 1000;
}

/** Consumo diário previsto: a soma das doses do dia vezes a fração de dias em que a agenda dispara. */
export function consumoDiario(item: ItemBotica): number {
  if (item.necessario) return 0;
  const porDia = item.horarios.reduce((soma, h) => soma + h.dose, 0);
  const { recurrenceType: tipo, recurrenceConfig: cfg } = item;
  const fracao = tipo === 'INTERVAL' ? 1 / (cfg.everyDays || 1)
    : tipo === 'MONTHLY' ? (cfg.daysOfMonth?.length ?? 1) / 30
      : tipo === 'YEARLY' ? 1 / 365
        : ((cfg.daysOfWeek?.length ?? 7) / 7) * (cfg.onDays && cfg.restDays ? cfg.onDays / (cfg.onDays + cfg.restDays) : 1);
  return porDia * fracao;
}

const DIAS_SIMULADOS = 730;
/**
 * Quantos dias, contando hoje, o estoque cobre, dia a dia, com a dose de cada fase. `null` quando dá até o fim do tratamento.
 * Pausa aberta e arquivamento não contam: a conta é de quanto dura o que há em casa quando a pessoa usa.
 */
function diasCobertos(item: ItemBotica, estoque: number, hoje: Date, tomadas: readonly EntradaDose[]): number | null {
  const ativo: ItemBotica = { ...item, pausas: undefined, arquivado: undefined };
  let resta = Math.max(0, estoque);
  for (let i = 0; i < DIAS_SIMULADOS; i++) {
    const data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i, 12), dia = dateToInput(data);
    if (item.fim && dia > item.fim) return null;
    if (!itemNoDia(ativo, data)) continue;
    // O que já foi tomado hoje já saiu do estoque.
    const falta = horariosNoDia(item, dia).filter(h => i > 0 || !tomadas.some(t => t.dateKey === dia && t.doseId === h.id)).reduce((soma, h) => soma + h.dose, 0);
    if (falta > resta + 1e-9) return i;
    resta -= falta;
  }
  return DIAS_SIMULADOS;
}

export interface SituacaoEstoque { estoque: number; diasRestantes: number | null; avisar: boolean; acabou: boolean; /** Há o bastante para terminar o tratamento. */ ateOFim?: true }
/** Com data final ou dose que muda, a conta é dia a dia; no uso contínuo, pela média. `tomadas` são as doses do ciclo do item. */
export function situacaoDoEstoque(item: ItemBotica, estoque: number | null, hoje: Date = new Date(), tomadas: readonly EntradaDose[] = []): SituacaoEstoque | null {
  if (estoque === null) return null;
  if (!item.necessario && (item.fim || item.fases?.length)) {
    const diasRestantes = diasCobertos(item, estoque, hoje, tomadas), emCurso = !item.fim || dateToInput(hoje) <= item.fim;
    return { estoque, diasRestantes, acabou: estoque < 0 || (estoque === 0 && diasRestantes !== null),
      avisar: diasRestantes !== null && diasRestantes < item.avisoDias && item.lembrarReabastecer !== false, ...(diasRestantes === null && emCurso && estoque >= 0 ? { ateOFim: true as const } : {}) };
  }
  const consumo = consumoDiario(item);
  const diasRestantes = consumo > 0 ? Math.floor(Math.max(0, estoque) / consumo) : null;
  return { estoque, diasRestantes, acabou: estoque <= 0 && (consumo > 0 || estoque < 0), avisar: diasRestantes !== null && diasRestantes < item.avisoDias && item.lembrarReabastecer !== false };
}

export function validarQuantidade(quantidade: number, permitirNegativa = false): number {
  if (!Number.isFinite(quantidade) || quantidade === 0 || Math.abs(quantidade) > LIMITES.quantidadeMax || (!permitirNegativa && quantidade < 0)) {
    throw new Error(permitirNegativa ? 'Informe uma quantidade diferente de zero.' : 'Informe uma quantidade maior que zero.');
  }
  return Math.round(quantidade * 1000) / 1000;
}

/** Quantas vezes cada item "quando necessário" foi usado nos últimos `dias`, contando hoje. */
export function usosRecentes(settings: Pick<BoticaSettings, 'usos'>, hoje: Date, dias: number): Map<string, number> {
  const de = dateToInput(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias + 1, 12)), ate = dateToInput(hoje);
  const vezes = new Map<string, number>();
  for (const uso of settings.usos) if (uso.dateKey >= de && uso.dateKey <= ate) vezes.set(uso.itemId, (vezes.get(uso.itemId) ?? 0) + 1);
  return vezes;
}

const quantia = (valor: number, forma: FormaBotica) => `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${unidadeDe(forma, valor)}`;
/** "1 comprimido", "1 comprimido por vez" ou "08:00 (1 comprimido), 20:00 (0,5 comprimido)", conforme os horários tenham a mesma dose ou não. */
export function textoDasDoses(horarios: readonly Pick<HorarioBotica, 'hora' | 'dose'>[], forma: FormaBotica): string {
  if (!horarios.length) return '';
  const iguais = horarios.every(h => h.dose === horarios[0].dose);
  return iguais ? `${quantia(horarios[0].dose, forma)}${horarios.length > 1 ? ' por vez' : ''}` : horarios.map(h => `${h.hora} (${quantia(h.dose, forma)})`).join(', ');
}

/** Busca por nome ou princípio ativo, sem acento nem caixa. */
export function buscarItens(itens: readonly ItemBotica[], busca: string): ItemBotica[] {
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');
  const alvo = norm(busca.trim());
  if (!alvo) return [...itens];
  return itens.filter(item => norm(item.nome).includes(alvo) || norm(item.principioAtivo ?? '').includes(alvo) || compostosDe(item).some(c => norm(c.nome).includes(alvo)));
}

export const DURACAO_MAX_DIAS = 366;

/** Último dia de um tratamento de `dias` dias que começa em `inicio` (o dia do início conta como o primeiro). */
export function fimPorDuracao(inicio: string, dias: number): string | null {
  if (!Number.isInteger(dias) || dias < 1 || dias > DURACAO_MAX_DIAS) return null;
  const base = chave(inicio) ? dateFromInput(inicio) : null;
  if (!base) return null;
  base.setDate(base.getDate() + dias - 1);
  return dateToInput(base);
}

/** Quantos dias vai de `inicio` a `fim`, contando os dois; `null` se a data final vier antes do início. */
export function duracaoEmDias(inicio: string, fim: string): number | null {
  const a = chave(inicio) ? dateFromInput(inicio) : null, b = chave(fim) ? dateFromInput(fim) : null;
  if (!a || !b) return null;
  const dias = Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000) + 1;
  return dias >= 1 ? dias : null;
}

/** Quanto o tratamento inteiro pede, na unidade da forma, com a dose de cada fase. `null` sem fim ou quando a forma não se conta. */
export function quantidadeDoTratamento(item: Pick<ItemBotica, 'forma' | 'horarios' | 'fases' | 'recurrenceType' | 'recurrenceConfig' | 'inicio' | 'fim' | 'necessario'>): number | null {
  const dias = item.fim && !item.necessario && formaDe(item.forma).contavel ? duracaoEmDias(item.inicio, item.fim) : null, dia = dateFromInput(item.inicio);
  if (!dias || dias > 3660 || !dia) return null;
  const agenda = { recurrenceType: item.recurrenceType, recurrenceConfig: item.recurrenceConfig, createdAt: item.inicio, startDate: item.inicio };
  let total = 0;
  for (let i = 0; i < dias; i++, dia.setDate(dia.getDate() + 1)) if (recurrenceMatchesDate(agenda, dia)) total += horariosNoDia(item, dateToInput(dia)).reduce((soma, h) => soma + h.dose, 0);
  return Math.round(total * 1000) / 1000;
}

/** Total de doses de um tratamento com data final: cada dia em que a agenda dispara vezes os horários. `null` sem fim. */
export function totalDeDoses(item: Pick<ItemBotica, 'horarios' | 'recurrenceType' | 'recurrenceConfig' | 'inicio' | 'fim' | 'necessario'>): number | null {
  if (item.necessario || !item.fim) return null;
  const dias = duracaoEmDias(item.inicio, item.fim);
  if (!dias || dias > 3660) return null;
  const dia = dateFromInput(item.inicio);
  if (!dia) return null;
  const agenda = { recurrenceType: item.recurrenceType, recurrenceConfig: item.recurrenceConfig, createdAt: item.inicio, startDate: item.inicio };
  let diasComDose = 0;
  for (let i = 0; i < dias; i++, dia.setDate(dia.getDate() + 1)) if (recurrenceMatchesDate(agenda, dia)) diasComDose++;
  return diasComDose * item.horarios.length;
}
