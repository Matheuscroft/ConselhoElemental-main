/**
 * Os livros do módulo de Leitura (ADR-006, fase 1; Matheus, 08/12/2026), um registro por livro (`books`),
 * com tabela própria na sincronização: o perfil tem limite de tamanho. Aqui só o formato, os gêneros e a conferência
 * do que vem da busca ou do formulário. Puro: sem loja, armazenamento ou rede.
 */

import type { RecurrenceConfig, RecurrenceType } from '@/types';

export const AREA_LEITURA = 'area-leitura';
export const SUBAREA_LIVROS = 'sub-leitura-livros';

export type EstadoDoLivro = 'quero-ler' | 'lendo' | 'lido' | 'abandonado';
export type FormatoDoLivro = 'fisico' | 'ebook' | 'audiolivro';

/**
 * A lista de gêneros do app e a área secundária que cada um sugere (ADR-006, item 3). As linhas da
 * tabela que citam duas áreas viraram dois gêneros. `null`: o livro é 100% Leitura.
 */
export const GENEROS = [
  { id: 'ficcao', nome: 'Ficção', area: null },
  { id: 'fantasia', nome: 'Fantasia', area: null },
  { id: 'poesia', nome: 'Poesia', area: null },
  { id: 'hq', nome: 'HQ', area: null },
  { id: 'ciencia', nome: 'Ciência', area: null },
  { id: 'filosofia', nome: 'Filosofia', area: null },
  { id: 'historia', nome: 'História', area: null },
  { id: 'espiritualidade', nome: 'Espiritualidade, magia e esoterismo', area: 'area-espiritualidade' },
  { id: 'psicologia', nome: 'Psicologia e autoconhecimento', area: 'area-desenvolvimento-pessoal' },
  { id: 'saude', nome: 'Saúde e esporte', area: 'area-saude-fisica' },
  { id: 'nutricao', nome: 'Nutrição', area: 'area-nutricao' },
  { id: 'financas', nome: 'Finanças pessoais', area: 'area-financas' },
  { id: 'negocios', nome: 'Negócios e carreira', area: 'area-carreira' },
  { id: 'lideranca', nome: 'Liderança', area: 'area-lideranca' },
  { id: 'arte', nome: 'Arte, música e escrita', area: 'area-arte' },
] as const;
export type GeneroId = typeof GENEROS[number]['id'];

export const areaDoGenero = (genero: string): string | null => GENEROS.find(item => item.id === genero)?.area ?? null;

/** Base da sessão de leitura (ADR-006, aprovada por Matheus em 08/12/2026). Não mudar sem ele. */
export const BASE_DA_LEITURA = 5;

export type MetaDeLeitura = { porDia: number } | { ate: string };
/** O que se escolhe ao tornar um livro o da vez. */
export interface PlanoDeLeitura {
  meta: MetaDeLeitura;
  recurrenceType: RecurrenceType;
  recurrenceConfig: RecurrenceConfig;
  /** Previsto da sessão: vale quando se marca sem cronômetro. */
  minutos: number;
}

/** Foco da sessão (ADR-006, item 4): registro, sem efeito nos pontos. */
export const FOCOS = [{ id: 'disperso', nome: 'Disperso' }, { id: 'ok', nome: 'Ok' }, { id: 'imerso', nome: 'Imerso' }] as const;
export type FocoDaLeitura = typeof FOCOS[number]['id'];
/** A capa é um link `https` ou a foto guardada na conta (`capa-foto.ts`). */
export const PREFIXO_DA_FOTO = 'foto:';
export const ehFoto = (capa: string | null | undefined): capa is string => /^foto:[\w-]+\/[\w-]+\.jpg$/.test(capa ?? '');

/** E-book e audiolivro se informam em %; o que se guarda é a página que o total dá. */
export const emPercentual = (livro: { formato: FormatoDoLivro }) => livro.formato !== 'fisico';
export const paginaDoPercentual = (percentual: number, paginas: number) => Math.ceil(percentual * paginas / 100);
export const percentualDaPagina = (pagina: number, paginas: number) => Math.floor(pagina * 100 / paginas);

/** O que fica na conclusão do dia: o livro lido e, se informados, a página e o foco. */
export interface LeituraDaSessao { bookId: string; volta?: number; pagina?: number; foco?: FocoDaLeitura }

/** Um marco do bônus já pago (`marcos.ts`), guardado no livro; o livro-razão só lê. */
export interface MarcoPago {
  /** `<livro>:<volta>:<percentual>`: o mesmo marco nunca entra duas vezes. */
  id: string;
  volta: number;
  percentual: number;
  pagina: number;
  pontos: number;
  data: string;
  dia: string;
  xpShares?: import('../cycles/area-split').XpShare[];
}

export interface Citacao { id: string; texto: string; pagina?: number; dia: string }
/** O que a pessoa aprendeu ou pensou com o livro, nas palavras dela (Matheus, 23/12/2026). Não paga pontos. */
export interface Aprendizado { id: string; texto: string; pagina?: number; dia: string }
export const APRENDIZADO_MAX = 2000;
/** O livro é um registro só na sincronização: o limite mantém o tamanho dele longe do teto do servidor. */
export const APRENDIZADOS_POR_LIVRO = 200;
/** Em que dia uma leitura terminou; `volta` como nos marcos. */
export interface Conclusao { volta: number; dia: string }
export interface Emprestimo { quem: string; desde: string }

export interface Livro {
  id: string;
  titulo: string;
  autores: string[];
  isbn: string | null;
  editora: string | null;
  ano: number | null;
  paginas: number;
  formato: FormatoDoLivro;
  genero: GeneroId;
  /** Sugerida pelo gênero; a pessoa pode trocar ou tirar. */
  areaSecundariaId: string | null;
  subareaSecundariaId: string | null;
  /** Link externo da capa. */
  capa: string | null;
  estado: EstadoDoLivro;
  /** Página em que o livro estava quando a leitura atual começou: só o que passar dela paga bônus. */
  paginaInicial: number;
  paginaAtual: number;
  criadoEm: string;
  meta?: MetaDeLeitura;
  /** Qual leitura é a atual: 0 na primeira, 1 na primeira releitura. */
  volta?: number;
  /** Bônus pagos, de todas as leituras. */
  marcos?: MarcoPago[];
  citacoes?: Citacao[];
  aprendizados?: Aprendizado[];
  concluidoEm?: Conclusao[];
  emprestimo?: Emprestimo;
  /** Audiolivro: duração total, para mostrar quanto já se ouviu. */
  duracaoMin?: number;
}

export type EntradaLivro = Partial<Omit<Livro, 'id' | 'criadoEm'>>;

const PAGINAS_MAXIMAS = 20_000;
const texto = (value: unknown, max = 300): string => typeof value === 'string' ? value.trim().slice(0, max) : '';
const inteiro = (value: unknown, min: number, max: number): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null;

/** Os dígitos de um ISBN-10 ou ISBN-13 com o dígito verificador certo, ou `null`. */
export function lerIsbn(value: string): string | null {
  const isbn = value.replace(/[\s-]/g, '').toUpperCase();
  if (/^97[89]\d{10}$/.test(isbn)) {
    const soma = [...isbn].reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0);
    return soma % 10 === 0 ? isbn : null;
  }
  if (/^\d{9}[\dX]$/.test(isbn)) {
    const soma = [...isbn].reduce((total, d, i) => total + (d === 'X' ? 10 : Number(d)) * (10 - i), 0);
    return soma % 11 === 0 ? isbn : null;
  }
  return null;
}

/** Um livro conferido a partir do formulário; lança com a mensagem que a pessoa lê. */
export function validarLivro(entrada: EntradaLivro, id: string, criadoEm: string): Livro {
  const titulo = texto(entrada.titulo);
  if (!titulo) throw new Error('Informe o título do livro.');
  const paginas = inteiro(entrada.paginas, 1, PAGINAS_MAXIMAS);
  if (paginas === null) throw new Error('Informe o total de páginas.');
  const genero = GENEROS.find(item => item.id === entrada.genero)?.id;
  if (!genero) throw new Error('Escolha o gênero.');
  const paginaInicial = inteiro(entrada.paginaInicial ?? 0, 0, paginas);
  if (paginaInicial === null) throw new Error('A página em que você está não pode passar do total.');
  const secundaria = entrada.areaSecundariaId === undefined ? areaDoGenero(genero) : entrada.areaSecundariaId;
  const areaSecundariaId = secundaria && secundaria !== AREA_LEITURA ? secundaria : null;
  const isbn = texto(entrada.isbn, 20);
  if (isbn && !lerIsbn(isbn)) throw new Error('Confira o ISBN: o número não fecha.');
  const meta = entrada.meta && 'porDia' in entrada.meta && inteiro(entrada.meta.porDia, 1, paginas) !== null ? { porDia: entrada.meta.porDia }
    : entrada.meta && 'ate' in entrada.meta && /^\d{4}-\d{2}-\d{2}$/.test(entrada.meta.ate) ? { ate: entrada.meta.ate } : null;
  const citacoes = (entrada.citacoes ?? []).filter(item => texto(item.texto, 1000)).slice(-300)
    .map(item => ({ id: item.id, dia: item.dia, texto: texto(item.texto, 1000), ...(inteiro(item.pagina, 1, paginas) !== null ? { pagina: item.pagina } : {}) }));
  const aprendizados = (entrada.aprendizados ?? []).filter(item => texto(item.texto, APRENDIZADO_MAX))
    .map(item => ({ id: item.id, dia: item.dia, texto: texto(item.texto, APRENDIZADO_MAX), ...(inteiro(item.pagina, 1, paginas) !== null ? { pagina: item.pagina } : {}) }));
  // Passar do limite avisa, em vez de apagar calado o que a pessoa escreveu primeiro.
  if (aprendizados.length > APRENDIZADOS_POR_LIVRO) throw new Error(`Cada livro guarda até ${APRENDIZADOS_POR_LIVRO} aprendizados. Junte ou apague algum.`);
  const quem = texto(entrada.emprestimo?.quem, 80);
  const duracaoMin = inteiro(entrada.duracaoMin, 1, 60_000);
  return {
    ...(meta ? { meta } : {}),
    ...(entrada.volta ? { volta: entrada.volta } : {}),
    ...(entrada.marcos?.length ? { marcos: entrada.marcos } : {}),
    ...(citacoes.length ? { citacoes } : {}),
    ...(aprendizados.length ? { aprendizados } : {}),
    ...(entrada.concluidoEm?.length ? { concluidoEm: entrada.concluidoEm } : {}),
    ...(quem ? { emprestimo: { quem, desde: texto(entrada.emprestimo?.desde, 10) } } : {}),
    ...(entrada.formato === 'audiolivro' && duracaoMin ? { duracaoMin } : {}),
    id, criadoEm, titulo, paginas, genero, paginaInicial,
    paginaAtual: Math.max(paginaInicial, inteiro(entrada.paginaAtual, 0, paginas) ?? paginaInicial),
    autores: (entrada.autores ?? []).map(autor => texto(autor, 120)).filter(Boolean).slice(0, 10),
    isbn: isbn ? lerIsbn(isbn) : null,
    editora: texto(entrada.editora, 120) || null,
    ano: inteiro(entrada.ano, 1, 3000),
    formato: entrada.formato === 'ebook' || entrada.formato === 'audiolivro' ? entrada.formato : 'fisico',
    areaSecundariaId,
    subareaSecundariaId: areaSecundariaId ? texto(entrada.subareaSecundariaId, 80) || null : null,
    capa: /^https:\/\//.test(texto(entrada.capa, 600)) || ehFoto(texto(entrada.capa, 600)) ? texto(entrada.capa, 600) : null,
    estado: entrada.estado === 'lendo' || entrada.estado === 'lido' || entrada.estado === 'abandonado' ? entrada.estado : 'quero-ler',
  };
}
