/**
 * Os idiomas da pessoa (ADR-012, fase 1; Matheus, 10/12/2026), um registro por idioma (`idiomas`), com tabela própria
 * na sincronização (`languages`). O mapa pronto é arquivo do app; aqui só fica o que é dela: o que marcou e o que
 * acrescentou, escondeu ou reordenou. Puro: sem loja, armazenamento ou rede.
 */
import { ESCALAS, type Escala, type MapaDeIdioma, type Topico, type Trilha } from './mapa';
import { MAPA_ALEMAO } from './mapa-alemao';
import { MAPA_CHINES } from './mapa-chines';
import { MAPA_COREANO } from './mapa-coreano';
import { MAPA_ESPANHOL } from './mapa-espanhol';
import { MAPA_FRANCES } from './mapa-frances';
import { MAPA_INGLES } from './mapa-ingles';
import { MAPA_ITALIANO } from './mapa-italiano';
import { MAPA_JAPONES } from './mapa-japones';

export const AREA_COMUNICACAO = 'area-comunicacao';
export const SUBAREA_IDIOMAS = 'sub-comunicacao-idiomas';

/** Base da sessão de estudo (ADR-012, aprovada por Matheus em 10/12/2026). Não mudar sem ele. */
export const BASE_DE_IDIOMAS = 5;

const MAPAS: Record<string, MapaDeIdioma> = { en: MAPA_INGLES, es: MAPA_ESPANHOL, it: MAPA_ITALIANO, fr: MAPA_FRANCES, de: MAPA_ALEMAO, ja: MAPA_JAPONES, ko: MAPA_COREANO, zh: MAPA_CHINES };

/** Os idiomas oferecidos no cadastro e a escala de nível de cada um. */
export const CATALOGO: readonly { codigo: string; nome: string; escala: Escala }[] = [
  { codigo: 'en', nome: 'Inglês', escala: 'cefr' },
  { codigo: 'es', nome: 'Espanhol', escala: 'cefr' },
  { codigo: 'it', nome: 'Italiano', escala: 'cefr' },
  { codigo: 'fr', nome: 'Francês', escala: 'cefr' },
  { codigo: 'de', nome: 'Alemão', escala: 'cefr' },
  { codigo: 'ja', nome: 'Japonês', escala: 'jlpt' },
  { codigo: 'ko', nome: 'Coreano', escala: 'topik' },
  { codigo: 'zh', nome: 'Chinês', escala: 'hsk' },
];
export const temMapaPronto = (codigo: string | null) => !!codigo && !!MAPAS[codigo];
export const mapaDe = (idioma: Pick<Idioma, 'codigo'>): MapaDeIdioma | null => idioma.codigo ? MAPAS[idioma.codigo] ?? null : null;

export const TRILHAS: readonly { id: Trilha; nome: string }[] = [
  { id: 'gramatica', nome: 'Gramática' }, { id: 'vocabulario', nome: 'Vocabulário' }, { id: 'pronuncia', nome: 'Pronúncia' },
  { id: 'situacoes', nome: 'Situações' }, { id: 'escrita', nome: 'Escrita' },
];

/** "Não vi" é a ausência de marca: não se guarda. */
export const ESTADOS_DO_TOPICO = [
  { id: 'nao-vi', nome: 'Não vi' }, { id: 'estudando', nome: 'Estudando' }, { id: 'domino', nome: 'Domino' }, { id: 'revisar', nome: 'Revisar' },
] as const;
export type EstadoDoTopico = typeof ESTADOS_DO_TOPICO[number]['id'];
export interface Marca { estado: Exclude<EstadoDoTopico, 'nao-vi'>; desde: string }

export const HABILIDADES = [
  { id: 'ouvir', nome: 'Ouvir' }, { id: 'ler', nome: 'Ler' }, { id: 'conversar', nome: 'Conversar' }, { id: 'falar', nome: 'Falar' }, { id: 'escrever', nome: 'Escrever' },
] as const;
export type Habilidade = typeof HABILIDADES[number]['id'];
export const FONTES = [
  { id: 'duolingo', nome: 'Duolingo' }, { id: 'aula', nome: 'Aula' }, { id: 'livro', nome: 'Livro' }, { id: 'serie', nome: 'Série' },
  { id: 'conversa', nome: 'Conversa' }, { id: 'outra', nome: 'Outra' },
] as const;
export type Fonte = typeof FONTES[number]['id'];

/** O que fica na conclusão do dia: o idioma estudado e, se informados, tópico, habilidades e fonte. Nunca pontua. */
export interface EstudoDaSessao { idiomaId: string; topicoId?: string; habilidades?: Habilidade[]; fonte?: Fonte }

export interface TopicoProprio { id: string; trilha: Trilha; nivel: string; nome: string }

export interface Idioma {
  id: string;
  /** Do catálogo; `null` num idioma que a pessoa nomeou. */
  codigo: string | null;
  nome: string;
  escala: Escala;
  motivo: string;
  nivelDesejado: string | null;
  criadoEm: string;
  /** As listas abaixo existem sempre, mesmo vazias: a junção entre aparelhos é campo a campo. */
  marcas: Record<string, Marca>;
  proprios: TopicoProprio[];
  ocultos: string[];
  /** Ordem escolhida dentro de um nível e trilha (`B1:gramatica`); o que não está na lista vem depois, na ordem do mapa. */
  ordem: Record<string, string[]>;
}

export interface EntradaIdioma { codigo?: string | null; nome?: string; motivo?: string; nivelDesejado?: string | null }

const texto = (value: unknown, max: number): string => typeof value === 'string' ? value.trim().slice(0, max) : '';
export const niveisDe = (idioma: Pick<Idioma, 'escala'>): readonly string[] => ESCALAS[idioma.escala];

/** Um idioma conferido a partir do formulário; lança com a mensagem que a pessoa lê. */
export function validarIdioma(entrada: EntradaIdioma, id: string, criadoEm: string, atual?: Idioma): Idioma {
  // O idioma escolhido não muda depois: as marcas são dos tópicos dele.
  const doCatalogo = CATALOGO.find(item => item.codigo === (atual ? atual.codigo : entrada.codigo));
  const nome = doCatalogo?.nome ?? texto(entrada.nome ?? atual?.nome, 60);
  if (!nome) throw new Error('Informe o nome do idioma.');
  const escala = atual?.escala ?? doCatalogo?.escala ?? 'cefr';
  const desejado = entrada.nivelDesejado === undefined ? atual?.nivelDesejado : entrada.nivelDesejado;
  return {
    id, criadoEm, nome, escala,
    codigo: doCatalogo?.codigo ?? null,
    motivo: texto(entrada.motivo ?? atual?.motivo, 300),
    nivelDesejado: desejado && niveisDe({ escala }).includes(desejado) ? desejado : null,
    marcas: atual?.marcas ?? {},
    proprios: atual?.proprios ?? [],
    ocultos: atual?.ocultos ?? [],
    ordem: atual?.ordem ?? {},
  };
}

export type TopicoDoIdioma = (Topico & { proprio: false; oculto: boolean }) | (TopicoProprio & { resumo: ''; exemplo: ''; proprio: true; oculto: boolean });

/** Os tópicos do idioma (mapa pronto e próprios), por nível, trilha e pela ordem da pessoa. Inclui os escondidos. */
export function topicosDe(idioma: Idioma): TopicoDoIdioma[] {
  const ocultos = new Set(idioma.ocultos);
  const todos: TopicoDoIdioma[] = [
    ...(mapaDe(idioma)?.topicos ?? []).map(item => ({ ...item, proprio: false as const, oculto: ocultos.has(item.id) })),
    ...idioma.proprios.map(item => ({ ...item, resumo: '' as const, exemplo: '' as const, proprio: true as const, oculto: ocultos.has(item.id) })),
  ];
  const niveis = niveisDe(idioma), trilhas = TRILHAS.map(item => item.id);
  const base = new Map(todos.map((item, index) => [item.id, index]));
  const posicao = (item: TopicoDoIdioma) => {
    const em = idioma.ordem[grupoDe(item)]?.indexOf(item.id) ?? -1;
    return em < 0 ? todos.length + base.get(item.id)! : em;
  };
  return todos.sort((a, b) => niveis.indexOf(a.nivel) - niveis.indexOf(b.nivel) || trilhas.indexOf(a.trilha) - trilhas.indexOf(b.trilha) || posicao(a) - posicao(b));
}
export const grupoDe = (topico: { nivel: string; trilha: Trilha }) => `${topico.nivel}:${topico.trilha}`;

export const estadoDe = (idioma: Pick<Idioma, 'marcas'>, topicoId: string): EstadoDoTopico => idioma.marcas[topicoId]?.estado ?? 'nao-vi';

/** Marca vários tópicos de uma vez; quem já está naquele estado guarda a data de quando entrou nele. */
export function marcar(idioma: Idioma, ids: readonly string[], estado: EstadoDoTopico, dia: string): Idioma {
  const marcas = { ...idioma.marcas };
  for (const id of ids) {
    if (estado === 'nao-vi') delete marcas[id];
    else if (marcas[id]?.estado !== estado) marcas[id] = { estado, desde: dia };
  }
  return { ...idioma, marcas };
}

/** Quantos tópicos à vista de um recorte estão em cada estado. */
export function contar(idioma: Idioma, topicos: readonly TopicoDoIdioma[]) {
  const aVista = topicos.filter(item => !item.oculto);
  const em = (estado: EstadoDoTopico) => aVista.filter(item => estadoDe(idioma, item.id) === estado).length;
  return { total: aVista.length, domino: em('domino'), estudando: em('estudando'), revisar: em('revisar') };
}

export function novoTopico(idioma: Idioma, entrada: { nome: string; trilha: Trilha; nivel: string }, id: string): Idioma {
  const nome = texto(entrada.nome, 120);
  if (!nome) throw new Error('Informe o nome do tópico.');
  if (!TRILHAS.some(item => item.id === entrada.trilha)) throw new Error('Escolha a trilha.');
  if (!niveisDe(idioma).includes(entrada.nivel)) throw new Error('Escolha o nível.');
  if (idioma.proprios.length >= 1000) throw new Error('Limite de 1000 tópicos próprios.');
  return { ...idioma, proprios: [...idioma.proprios, { id, nome, trilha: entrada.trilha, nivel: entrada.nivel }] };
}

/** Só os tópicos próprios saem de vez; os do mapa podem ser escondidos. */
export function tirarTopico(idioma: Idioma, topicoId: string): Idioma {
  if (!idioma.proprios.some(item => item.id === topicoId)) return idioma;
  const marcas = { ...idioma.marcas };
  delete marcas[topicoId];
  return { ...idioma, marcas, proprios: idioma.proprios.filter(item => item.id !== topicoId), ocultos: idioma.ocultos.filter(id => id !== topicoId) };
}

export const esconder = (idioma: Idioma, topicoId: string, oculto: boolean): Idioma =>
  ({ ...idioma, ocultos: [...idioma.ocultos.filter(id => id !== topicoId), ...(oculto ? [topicoId] : [])] });

/** Sobe ou desce o tópico entre os do mesmo nível e trilha que estão à vista. */
export function mover(idioma: Idioma, topicoId: string, passo: -1 | 1): Idioma {
  const todos = topicosDe(idioma);
  const topico = todos.find(item => item.id === topicoId);
  if (!topico) return idioma;
  const grupo = todos.filter(item => grupoDe(item) === grupoDe(topico));
  const aVista = grupo.filter(item => !item.oculto || item.id === topicoId);
  const vizinho = aVista[aVista.findIndex(item => item.id === topicoId) + passo];
  if (!vizinho) return idioma;
  const ids = grupo.map(item => item.id);
  const a = ids.indexOf(topicoId), b = ids.indexOf(vizinho.id);
  [ids[a], ids[b]] = [ids[b], ids[a]];
  return { ...idioma, ordem: { ...idioma.ordem, [grupoDe(topico)]: ids } };
}
