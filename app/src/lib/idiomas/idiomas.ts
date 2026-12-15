/**
 * Os idiomas da pessoa (ADR-012, fase 1; Matheus, 10/12/2026), um registro por idioma (`idiomas`), com tabela própria
 * na sincronização (`languages`). O mapa pronto é arquivo do app; aqui só fica o que é dela: o que marcou e o que
 * acrescentou, escondeu ou reordenou. Puro: sem loja, armazenamento ou rede.
 */
import type { Palavra, Prova } from './conveniencia';
import { lerEmCurso, lerNivelamentos, type NivelamentoEmCurso, type NivelamentoFeito } from './nivelamento';
import { ESCALAS, type Escala, type MapaDeIdioma, type Topico, type Trilha } from './mapa';

export const AREA_COMUNICACAO = 'area-comunicacao';
export const SUBAREA_IDIOMAS = 'sub-comunicacao-idiomas';

/** Base da sessão de estudo (ADR-012, aprovada por Matheus em 10/12/2026). Não mudar sem ele. */
export const BASE_DE_IDIOMAS = 5;

/**
 * Cada mapa é um arquivo à parte, que só é baixado quando o idioma é usado (são 8, uns 39 KB compactados). Até chegar,
 * `mapaDe` devolve nada e `topicosDe` só mostra os tópicos próprios; quem desenha chama `useMapas` para esperar.
 */
const CARREGADORES: Record<string, () => Promise<MapaDeIdioma>> = {
  en: () => import('./mapa-ingles').then(m => m.MAPA_INGLES),
  es: () => import('./mapa-espanhol').then(m => m.MAPA_ESPANHOL),
  it: () => import('./mapa-italiano').then(m => m.MAPA_ITALIANO),
  fr: () => import('./mapa-frances').then(m => m.MAPA_FRANCES),
  de: () => import('./mapa-alemao').then(m => m.MAPA_ALEMAO),
  ja: () => import('./mapa-japones').then(m => m.MAPA_JAPONES),
  ko: () => import('./mapa-coreano').then(m => m.MAPA_COREANO),
  zh: () => import('./mapa-chines').then(m => m.MAPA_CHINES),
};
const MAPAS: Record<string, MapaDeIdioma> = {};
const CHEGANDO = new Map<string, Promise<void>>();

/** Baixa o mapa do idioma, uma vez só. Falha de rede não trava: dá para tentar de novo. */
export function carregarMapa(codigo: string | null): Promise<void> {
  if (!codigo || !CARREGADORES[codigo] || MAPAS[codigo]) return Promise.resolve();
  let espera = CHEGANDO.get(codigo);
  if (!espera) {
    espera = CARREGADORES[codigo]().then(mapa => { MAPAS[codigo] = mapa; }).finally(() => { CHEGANDO.delete(codigo); });
    CHEGANDO.set(codigo, espera);
  }
  return espera;
}
/** Se o mapa desse idioma já chegou (ou se ele não tem mapa). */
export const mapaChegou = (codigo: string | null) => !codigo || !CARREGADORES[codigo] || !!MAPAS[codigo];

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
export const temMapaPronto = (codigo: string | null) => !!codigo && !!CARREGADORES[codigo];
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
  /** Bandeira escolhida, uma das de `BANDEIRAS_DO_IDIOMA`; sem ela vale a primeira do idioma. */
  bandeira?: string | null;
  /** Posição no ciclo de estudo (1, 2, ...), na ordem em que os idiomas se revezam; ausente ou null: fora do ciclo. */
  ciclo?: number | null;
  /** O que a pessoa quer praticar mais (ouvir, conversar...); base do aviso de foco. Ausente ou vazio: sem foco. */
  foco?: Habilidade[];
  /** Como a pessoa se avalia em cada habilidade, numa nota da escala do idioma (fase 3). */
  nivelPorHabilidade?: Partial<Record<Habilidade, string>>;
  /** Palavras e frases da pessoa, com a revisão espaçada (fase 3). */
  palavras?: Palavra[];
  provas?: Prova[];
  /** Ids de livros da Biblioteca ligados ao idioma (fase 3). */
  livros?: string[];
  /** O nivelamento em andamento e os já feitos, do mais recente ao mais antigo; só o inglês tem perguntas por enquanto. */
  nivelamentoEmCurso?: NivelamentoEmCurso;
  nivelamentos?: NivelamentoFeito[];
  criadoEm: string;
  /** As listas abaixo existem sempre, mesmo vazias: a junção entre aparelhos é campo a campo. */
  marcas: Record<string, Marca>;
  proprios: TopicoProprio[];
  ocultos: string[];
  /** Ordem escolhida dentro de um nível e trilha (`B1:gramatica`); o que não está na lista vem depois, na ordem do mapa. */
  ordem: Record<string, string[]>;
}

export interface EntradaIdioma { codigo?: string | null; nome?: string; motivo?: string; nivelDesejado?: string | null; bandeira?: string | null; foco?: readonly Habilidade[] }

/** As bandeiras que cada idioma do catálogo oferece; a primeira é a de partida. Os desenhos ficam em `Bandeira.tsx`. */
export const BANDEIRAS_DO_IDIOMA: Readonly<Record<string, readonly { id: string; nome: string }[]>> = {
  en: [{ id: 'gb', nome: 'Reino Unido' }, { id: 'us', nome: 'Estados Unidos' }, { id: 'ca', nome: 'Canadá' }, { id: 'au', nome: 'Austrália' }],
  es: [{ id: 'es', nome: 'Espanha' }, { id: 'mx', nome: 'México' }, { id: 'ar', nome: 'Argentina' }, { id: 'co', nome: 'Colômbia' }],
  it: [{ id: 'it', nome: 'Itália' }, { id: 'ch', nome: 'Suíça' }],
  fr: [{ id: 'fr', nome: 'França' }, { id: 'ca', nome: 'Canadá' }, { id: 'be', nome: 'Bélgica' }, { id: 'ch', nome: 'Suíça' }],
  de: [{ id: 'de', nome: 'Alemanha' }, { id: 'at', nome: 'Áustria' }, { id: 'ch', nome: 'Suíça' }],
  ja: [{ id: 'jp', nome: 'Japão' }],
  ko: [{ id: 'kr', nome: 'Coreia do Sul' }],
  zh: [{ id: 'cn', nome: 'China' }, { id: 'tw', nome: 'Taiwan' }],
};
/** A bandeira que vale para o idioma: a escolhida, se ainda é uma das do idioma, ou a primeira. `null` num idioma fora do catálogo. */
export function bandeiraDe(idioma: Pick<Idioma, 'codigo' | 'bandeira'>): string | null {
  const opcoes = idioma.codigo ? BANDEIRAS_DO_IDIOMA[idioma.codigo] : undefined;
  return opcoes ? (opcoes.find(item => item.id === idioma.bandeira) ?? opcoes[0]).id : null;
}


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
    bandeira: (() => { const codigo = doCatalogo?.codigo ?? null, quer = entrada.bandeira === undefined ? atual?.bandeira : entrada.bandeira; return quer && codigo && BANDEIRAS_DO_IDIOMA[codigo]?.some(item => item.id === quer) ? quer : null; })(),
    ciclo: atual?.ciclo ?? null,
    nivelPorHabilidade: atual?.nivelPorHabilidade ?? {},
    palavras: atual?.palavras ?? [],
    provas: atual?.provas ?? [],
    livros: atual?.livros ?? [],
    ...(lerEmCurso(atual?.nivelamentoEmCurso, niveisDe({ escala })) ? { nivelamentoEmCurso: lerEmCurso(atual?.nivelamentoEmCurso, niveisDe({ escala }))! } : {}),
    nivelamentos: lerNivelamentos(atual?.nivelamentos, niveisDe({ escala })),
    foco: HABILIDADES.map(item => item.id).filter(item => (entrada.foco ?? atual?.foco ?? []).includes(item)),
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

/** O aviso de foco olha as sessões dos últimos 28 dias que disseram o que praticaram, e só fala com pelo menos 5 delas. */
export const DIAS_DO_FOCO = 28;
export const SESSOES_PARA_O_FOCO = 5;

export interface AvisoDeFoco { foco: Habilidade[]; sessoes: number; noFoco: number; maisPraticada: Habilidade | null }

/**
 * Compara o foco da pessoa com o que ela praticou. Avisa (sem cobrar) quando menos de um quarto das sessões com habilidade
 * informada tocou o foco. `sessoes` traz o dia (AAAA-MM-DD) e as habilidades de cada sessão; `hoje` no mesmo formato.
 */
export function avisoDeFoco(idioma: Pick<Idioma, 'foco'>, sessoes: readonly { dia: string; habilidades?: readonly Habilidade[] }[], hoje: string): AvisoDeFoco | null {
  const foco = idioma.foco ?? [];
  if (!foco.length) return null;
  const limite = new Date(`${hoje}T12:00:00`); limite.setDate(limite.getDate() - DIAS_DO_FOCO);
  const corte = `${limite.getFullYear()}-${String(limite.getMonth() + 1).padStart(2, '0')}-${String(limite.getDate()).padStart(2, '0')}`;
  const contadas = sessoes.filter(item => item.dia > corte && item.dia <= hoje && item.habilidades?.length);
  if (contadas.length < SESSOES_PARA_O_FOCO) return null;
  const noFoco = contadas.filter(item => item.habilidades!.some(habilidade => foco.includes(habilidade))).length;
  if (noFoco / contadas.length >= .25) return null;
  const vezes = (habilidade: Habilidade) => contadas.filter(item => item.habilidades!.includes(habilidade)).length;
  const maisPraticada = HABILIDADES.map(item => item.id).filter(item => !foco.includes(item)).sort((a, b) => vezes(b) - vezes(a))[0] ?? null;
  return { foco, sessoes: contadas.length, noFoco, maisPraticada: maisPraticada && vezes(maisPraticada) ? maisPraticada : null };
}

/** Marcou "domino" e o tempo passou: a pergunta "continua firme?" volta depois de tantos dias. */
export const DIAS_PARA_CONFIRMAR = 30;

/** Os tópicos marcados "domino" há `DIAS_PARA_CONFIRMAR` dias ou mais (`hoje` e `desde` no formato AAAA-MM-DD), os mais antigos primeiro. */
export function paraConfirmar(idioma: Idioma, topicos: readonly TopicoDoIdioma[], hoje: string): TopicoDoIdioma[] {
  const limite = new Date(`${hoje}T12:00:00`); limite.setDate(limite.getDate() - DIAS_PARA_CONFIRMAR);
  const corte = `${limite.getFullYear()}-${String(limite.getMonth() + 1).padStart(2, '0')}-${String(limite.getDate()).padStart(2, '0')}`;
  return topicos.filter(item => !item.oculto && idioma.marcas[item.id]?.estado === 'domino' && idioma.marcas[item.id].desde <= corte)
    .sort((a, b) => idioma.marcas[a.id].desde.localeCompare(idioma.marcas[b.id].desde));
}

/** "Continua firme": o tópico segue dominado, e a contagem recomeça de `dia`. */
export function reafirmar(idioma: Idioma, topicoId: string, dia: string): Idioma {
  const marca = idioma.marcas[topicoId];
  return marca?.estado === 'domino' ? { ...idioma, marcas: { ...idioma.marcas, [topicoId]: { estado: 'domino', desde: dia } } } : idioma;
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
