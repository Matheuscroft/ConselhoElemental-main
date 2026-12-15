/**
 * Uma leitura de tarô, física ou virtual (ADR-014, fase 1). Funções puras: cada gesto devolve a leitura seguinte, e
 * quem chama grava a cada gesto. Na virtual, a ordem do baralho fica na leitura enquanto ela está aberta, e a carta
 * escolhida entra na mesa fechada, antes de virar: fechar o app e voltar continua a mesma leitura, sem novo sorteio.
 * Conteúdo íntimo: pergunta e anotações nunca vão para notificação, cartão do Santuário ou IA sem pedido. Nada aqui pontua.
 */
import { acasoDoAparelho, cortado, embaralhado, type Acaso, type CartaDoBaralho } from './baralho';
import { cartaExiste } from './cartas';
import { tiragemPorId, type Posicao, type Tiragem } from './tiragens';
import { usadoValido, type BaralhoUsado } from './meus-baralhos';

export const LIMITES = { pergunta: 300, anotacao: 4000 } as const;

export type ModoDaLeitura = 'fisica' | 'virtual';
export type EstadoDaLeitura = 'aberta' | 'concluida' | 'nao-terminada';
export interface CartaNaMesa {
  /** O id da posição da tiragem. */
  posicao: string;
  carta: string;
  invertida: boolean;
  /** Na virtual, falso até a pessoa virar. Na física, sempre verdadeiro. */
  virada: boolean;
  anotacao?: string;
}
export interface Leitura {
  id: string;
  modo: ModoDaLeitura;
  estado: EstadoDaLeitura;
  /** O instante em que foi registrada (ISO). */
  registradaEm: string;
  /** O dia local da leitura, `YYYY-MM-DD`; numa física pode ser passado. */
  dia: string;
  pergunta?: string;
  cartaDoDia?: true;
  /** Feita com o ritual guiado (fase 2): a mesa mostra o passo de cada momento. */
  ritual?: true;
  /** Cópia da tiragem como era na hora. */
  tiragem: { id: string; versao: string; nome: string; posicoes: Posicao[] };
  /** Na física (fase 4): com qual dos meus baralhos, com o nome como era. Sem ele, "o seu baralho". */
  baralho?: BaralhoUsado;
  mesa: CartaNaMesa[];
  anotacao?: string;
  /** Revisitar (fase 2): em que dia a leitura volta e o que a pessoa respondeu. Texto livre, sem nota de acerto. */
  revisita?: Revisita;
  /** As cartas que restam no monte, na ordem sorteada. Só na virtual aberta. */
  monte?: CartaDoBaralho[];
}

export const PRAZOS_DE_REVISITA = [7, 30] as const;
export type PrazoDeRevisita = typeof PRAZOS_DE_REVISITA[number];
export interface Revisita { prazo: PrazoDeRevisita; /** `YYYY-MM-DD`: a partir deste dia a leitura volta. */ dia: string; resposta?: string; respondidaEm?: string }

/** Uma mudança numa leitura: recebe a versão mais recente e devolve a próxima. */
export type Gesto = (leitura: Leitura) => Leitura;
/** `tiragem` é o id de uma pronta ou a própria tiragem, já montada (as próprias moram na conta, não no código). */
export interface EntradaDaLeitura { modo: ModoDaLeitura; tiragem: string | Tiragem; versao?: string; pergunta?: string; cartaDoDia?: boolean; ritual?: boolean; baralho?: BaralhoUsado }
export interface Registro { id: string; dia: string; registradaEm: string }

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const texto = (bruto: string | undefined, limite: number, rotulo: string): string => {
  const limpo = (bruto ?? '').trim();
  if (limpo.length > limite) throw new Error(`${rotulo} vai até ${limite} caracteres.`);
  return limpo;
};
const exigirAberta = (leitura: Leitura) => { if (leitura.estado !== 'aberta') throw new Error('Esta leitura já foi encerrada.'); };
const exigirModo = (leitura: Leitura, modo: ModoDaLeitura) => {
  if (leitura.modo !== modo) throw new Error(modo === 'virtual' ? 'Só a leitura virtual usa o baralho do app.' : 'Na leitura virtual, as cartas vêm do baralho.');
};
const exigirPosicao = (leitura: Leitura, posicao: string) => { if (!leitura.tiragem.posicoes.some(item => item.id === posicao)) throw new Error('Posição desconhecida.'); };
const exigirCarta = (leitura: Leitura, posicao: string) => { if (!leitura.mesa.some(item => item.posicao === posicao)) throw new Error('Ainda não há carta nessa posição.'); };

export function abrirLeitura(entrada: EntradaDaLeitura, { id, dia, registradaEm }: Registro): Leitura {
  if (entrada.modo !== 'fisica' && entrada.modo !== 'virtual') throw new Error('Escolha leitura física ou virtual.');
  if (!DIA.test(dia)) throw new Error('Dia inválido.');
  const tiragem = typeof entrada.tiragem === 'string' ? tiragemPorId(entrada.tiragem) : entrada.tiragem;
  const versao = entrada.versao === undefined ? tiragem?.versoes[0] : tiragem?.versoes.find(item => item.id === entrada.versao);
  if (!tiragem || !versao) throw new Error('Tiragem desconhecida.');
  if (entrada.cartaDoDia && versao.posicoes.length !== 1) throw new Error('A carta do dia é uma carta só.');
  const pergunta = texto(entrada.pergunta, LIMITES.pergunta, 'A pergunta');
  if (entrada.baralho && (entrada.modo !== 'fisica' || !usadoValido(entrada.baralho))) throw new Error('O baralho vale só para a leitura física.');
  return {
    id, modo: entrada.modo, estado: 'aberta', registradaEm, dia, ...(pergunta ? { pergunta } : {}), ...(entrada.cartaDoDia ? { cartaDoDia: true as const } : {}), ...(entrada.ritual ? { ritual: true as const } : {}),
    tiragem: { id: tiragem.id, versao: versao.id, nome: tiragem.nome, posicoes: versao.posicoes.map(posicao => ({ ...posicao })) },
    ...(entrada.baralho ? { baralho: { id: entrada.baralho.id, nome: entrada.baralho.nome } } : {}),
    mesa: [],
  };
}

/** A próxima posição vazia, na ordem da tiragem; nula com a mesa cheia. */
export const proximaPosicao = (leitura: Leitura): Posicao | null =>
  leitura.tiragem.posicoes.find(posicao => !leitura.mesa.some(item => item.posicao === posicao.id)) ?? null;

// Virtual

const exigirMesaVazia = (leitura: Leitura) => { if (leitura.mesa.length) throw new Error('A primeira carta já foi escolhida: o baralho não muda mais.'); };

/** Pode ser repetido até a primeira carta ser escolhida; depois dela, nunca mais. */
export function embaralhar(leitura: Leitura, invertidas: boolean, acaso: Acaso = acasoDoAparelho): Leitura {
  exigirAberta(leitura); exigirModo(leitura, 'virtual'); exigirMesaVazia(leitura);
  return { ...leitura, monte: embaralhado(invertidas, acaso) };
}

export function cortar(leitura: Leitura, quantas: number): Leitura {
  exigirAberta(leitura); exigirModo(leitura, 'virtual'); exigirMesaVazia(leitura);
  if (!leitura.monte) throw new Error('Embaralhe antes de cortar.');
  return { ...leitura, monte: cortado(leitura.monte, quantas) };
}

/** Tira do leque a carta `indice` e a põe fechada na próxima posição. */
export function escolher(leitura: Leitura, indice: number): Leitura {
  exigirAberta(leitura); exigirModo(leitura, 'virtual');
  if (!leitura.monte) throw new Error('Embaralhe antes de escolher.');
  const posicao = proximaPosicao(leitura), escolhida = leitura.monte[indice];
  if (!posicao) throw new Error('A mesa já está completa.');
  if (!escolhida) throw new Error('Essa carta não está no leque.');
  return {
    ...leitura, monte: leitura.monte.filter((_, i) => i !== indice),
    mesa: [...leitura.mesa, { posicao: posicao.id, carta: escolhida.carta, invertida: escolhida.invertida, virada: false }],
  };
}

export function virar(leitura: Leitura, posicao: string): Leitura {
  exigirAberta(leitura); exigirModo(leitura, 'virtual'); exigirCarta(leitura, posicao);
  return { ...leitura, mesa: leitura.mesa.map(item => item.posicao === posicao ? { ...item, virada: true } : item) };
}

// Física

/** Registra a carta que saiu numa posição; repetir a posição corrige o que estava lá e mantém a anotação. */
export function colocar(leitura: Leitura, posicao: string, carta: string, invertida = false): Leitura {
  exigirAberta(leitura); exigirModo(leitura, 'fisica'); exigirPosicao(leitura, posicao);
  if (!cartaExiste(carta)) throw new Error('Carta desconhecida.');
  if (leitura.mesa.some(item => item.carta === carta && item.posicao !== posicao)) throw new Error('Essa carta já está na mesa.');
  const anterior = leitura.mesa.find(item => item.posicao === posicao);
  const nova: CartaNaMesa = { ...anterior, posicao, carta, invertida, virada: true };
  return { ...leitura, mesa: anterior ? leitura.mesa.map(item => item === anterior ? nova : item) : [...leitura.mesa, nova] };
}

export function retirar(leitura: Leitura, posicao: string): Leitura {
  exigirAberta(leitura); exigirModo(leitura, 'fisica'); exigirPosicao(leitura, posicao);
  return { ...leitura, mesa: leitura.mesa.filter(item => item.posicao !== posicao) };
}

// As duas

function comAnotacao<T extends { anotacao?: string }>(alvo: T, anotacao: string): T {
  const copia = { ...alvo };
  if (anotacao) copia.anotacao = anotacao; else delete copia.anotacao;
  return copia;
}
/** Sem `posicao`, é a anotação geral. Texto vazio apaga. Vale também depois de encerrada: reler e anotar faz parte. */
export function anotar(leitura: Leitura, bruto: string, posicao?: string): Leitura {
  const anotacao = texto(bruto, LIMITES.anotacao, 'A anotação');
  if (posicao === undefined) return comAnotacao(leitura, anotacao);
  exigirCarta(leitura, posicao);
  return { ...leitura, mesa: leitura.mesa.map(item => item.posicao === posicao ? comAnotacao(item, anotacao) : item) };
}

// Revisitar

/** O dia `YYYY-MM-DD` somado de `dias`, contado no calendário (sem fuso). */
export function somarDias(dia: string, dias: number): string {
  if (!DIA.test(dia)) throw new Error('Dia inválido.');
  const [ano, mes, numero] = dia.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, numero + dias)).toISOString().slice(0, 10);
}
/** Marca a leitura para voltar em 7 ou 30 dias, contados de `hoje`; `null` desmarca. Depois de respondida, não muda mais. */
export function marcarRevisita(leitura: Leitura, prazo: PrazoDeRevisita | null, hoje: string): Leitura {
  if (leitura.revisita?.resposta) throw new Error('Esta leitura já foi revisitada.');
  if (prazo !== null && !PRAZOS_DE_REVISITA.includes(prazo)) throw new Error('Escolha 7 ou 30 dias.');
  const copia = { ...leitura };
  if (prazo === null) delete copia.revisita; else copia.revisita = { prazo, dia: somarDias(hoje, prazo) };
  return copia;
}
/** A resposta a "o que fez sentido?", só a partir do dia marcado. Pode ser reescrita; texto vazio volta a esperar resposta. */
export function responderRevisita(leitura: Leitura, bruto: string, agora: Date, hoje: string): Leitura {
  const revisita = leitura.revisita;
  if (!revisita) throw new Error('Esta leitura não está marcada para revisitar.');
  if (hoje < revisita.dia) throw new Error('Ainda não chegou o dia de revisitar.');
  const resposta = texto(bruto, LIMITES.anotacao, 'A resposta');
  return { ...leitura, revisita: resposta ? { prazo: revisita.prazo, dia: revisita.dia, resposta, respondidaEm: agora.toISOString() } : { prazo: revisita.prazo, dia: revisita.dia } };
}
/** As leituras encerradas cujo dia de revisitar chegou e que ainda não têm resposta, da mais antiga à mais nova. */
export const revisitasPendentes = (leituras: readonly Leitura[], hoje: string): Leitura[] =>
  leituras.filter(leitura => leitura.estado !== 'aberta' && leitura.revisita && !leitura.revisita.resposta && leitura.revisita.dia <= hoje)
    .sort((a, b) => a.revisita!.dia.localeCompare(b.revisita!.dia));

export const podeConcluir = (leitura: Leitura): boolean => leitura.estado === 'aberta' && !proximaPosicao(leitura) && leitura.mesa.every(item => item.virada);

const encerrar = (leitura: Leitura, estado: EstadoDaLeitura): Leitura => {
  const copia = { ...leitura, estado };
  delete copia.monte;
  return copia;
};
export function concluir(leitura: Leitura): Leitura {
  exigirAberta(leitura);
  if (!podeConcluir(leitura)) throw new Error('Ainda falta carta para abrir.');
  return encerrar(leitura, 'concluida');
}
/** Na física, em qualquer estado: dizer (ou trocar) com qual baralho a leitura foi feita. Sem baralho, volta a "o seu baralho". */
export function trocarBaralho(leitura: Leitura, baralho?: BaralhoUsado): Leitura {
  exigirModo(leitura, 'fisica');
  const copia = { ...leitura };
  delete copia.baralho;
  return baralho ? { ...copia, baralho: { id: baralho.id, nome: baralho.nome } } : copia;
}
/** Fica no diário como não terminada, com o que já estava na mesa. */
export function abandonar(leitura: Leitura): Leitura {
  exigirAberta(leitura);
  return encerrar(leitura, 'nao-terminada');
}

/** A carta do dia já tirada naquele dia, terminada ou não: existindo, não se abre outra. */
export const cartaDoDia = (leituras: readonly Leitura[], dia: string): Leitura | undefined => leituras.find(item => item.cartaDoDia && item.dia === dia);

const objeto = (valor: unknown): valor is Record<string, unknown> => !!valor && typeof valor === 'object' && !Array.isArray(valor);
const ESTADOS: ReadonlySet<unknown> = new Set<EstadoDaLeitura>(['aberta', 'concluida', 'nao-terminada']);
const cartaValida = (valor: unknown): valor is Record<string, unknown> => objeto(valor) && cartaExiste(valor.carta) && typeof valor.invertida === 'boolean';
const revisitaValida = (valor: unknown): boolean => valor === undefined || (objeto(valor) && PRAZOS_DE_REVISITA.includes(valor.prazo as PrazoDeRevisita)
  && typeof valor.dia === 'string' && DIA.test(valor.dia) && (valor.resposta === undefined || typeof valor.resposta === 'string'));

function leituraValida(item: unknown): item is Leitura {
  if (!objeto(item) || typeof item.id !== 'string' || typeof item.registradaEm !== 'string' || typeof item.dia !== 'string' || !DIA.test(item.dia)) return false;
  if ((item.modo !== 'fisica' && item.modo !== 'virtual') || !ESTADOS.has(item.estado) || !revisitaValida(item.revisita)) return false;
  if (item.baralho !== undefined && !usadoValido(item.baralho)) return false;
  if (!objeto(item.tiragem) || !Array.isArray(item.tiragem.posicoes) || !Array.isArray(item.mesa)) return false;
  if (!item.tiragem.posicoes.every(posicao => objeto(posicao) && typeof posicao.id === 'string')) return false;
  const posicoes = new Set<unknown>(item.tiragem.posicoes.map(posicao => posicao.id));
  return item.mesa.every(carta => cartaValida(carta) && posicoes.has(carta.posicao) && typeof carta.virada === 'boolean')
    && (item.monte === undefined || (Array.isArray(item.monte) && item.monte.every(cartaValida)));
}
/** Lê o que veio da conta sem confiar: descarta o que não tem a forma de uma leitura. */
export const lerLeituras = (bruto: unknown): Leitura[] => Array.isArray(bruto) ? bruto.filter(leituraValida) : [];
