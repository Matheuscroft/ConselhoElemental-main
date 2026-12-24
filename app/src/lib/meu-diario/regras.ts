/**
 * Meu diário (ADR-036): páginas de escrita livre, e um lugar que mostra junto o que a pessoa já escreveu nos outros módulos. O que é dos
 * outros é só lido na hora: nada é copiado. Assunto íntimo começa desligado. Nada paga ponto, é interpretado ou sai do app. Puro.
 * O "Diário do Aprendiz" (`lib/diario`) é outra coisa: as missões de quem começa.
 */
import { diarioDoAltar, type RegistroDoAltar } from '@/lib/altar/tipos';
import type { NotaDoCeu } from '@/lib/astrologia/diario';
import type { RegistroDaEnfermaria } from '@/lib/enfermaria/tipos';
import type { Livro } from '@/lib/leitura/livros';
import type { ItemDoLiceu } from '@/lib/liceu/tipos';
import { ID_DO_DIARIO, LIMITES, itensDaLista, type ItemDeLista, type PaginaDoDiario, type RegistroDasListas } from '@/lib/listas/tipos';
import type { RegistroMare } from '@/lib/mare/registros';
import type { Leitura } from '@/lib/oraculo/leitura';
import type { RegistroDeSono } from '@/lib/repouso/noites';
import { ehSonho } from '@/lib/repouso/sonhos';

export const ROTA_DO_DIARIO = '/diario';
export const rotaDaPagina = (id: string) => `${ROTA_DO_DIARIO}?pagina=${encodeURIComponent(id)}`;
export const ROTA_DOS_REUNIDOS = `${ROTA_DO_DIARIO}?aba=reunidos`;
export const TEXTO_DA_PAGINA = 20_000;

export type Pagina = ItemDeLista & { pagina: PaginaDoDiario };
export const paginasDe = (registros: readonly RegistroDasListas[]): Pagina[] => itensDaLista(registros, ID_DO_DIARIO).filter((item): item is Pagina => !!item.pagina)
  .sort((a, b) => b.pagina.dia.localeCompare(a.pagina.dia) || b.pagina.criada.localeCompare(a.pagina.criada));

const DIA = /^\d{4}-\d{2}-\d{2}$/;
export interface EntradaDePagina { titulo?: string; texto: string; dia: string }
/** `nome` é o título ou, sem ele, o começo do texto: é assim que a página aparece nas listas. */
export function conferirPagina(entrada: EntradaDePagina, hoje: string, criada: string): Pick<ItemDeLista, 'nome'> & { pagina: PaginaDoDiario } {
  const texto = entrada.texto.replace(/\s+$/, ''), titulo = entrada.titulo?.replace(/\s+/g, ' ').trim().slice(0, LIMITES.nome);
  if (!texto.trim()) throw new Error('Escreva alguma coisa.');
  if (texto.length > TEXTO_DA_PAGINA) throw new Error('Esta página está cheia. Continue em outra.');
  if (!DIA.test(entrada.dia) || Number.isNaN(Date.parse(`${entrada.dia}T12:00:00Z`))) throw new Error('Confira o dia.');
  if (entrada.dia > hoje) throw new Error('Esse dia ainda não chegou.');
  return { nome: titulo || comeco(texto), pagina: { texto, dia: entrada.dia, criada, ...(titulo ? { titulo } : {}) } };
}
/** A primeira linha, cortada numa palavra inteira. */
export function comeco(texto: string, limite: number = LIMITES.nome): string {
  const linha = texto.trim().split('\n')[0].replace(/\s+/g, ' ').trim();
  if (linha.length <= limite) return linha;
  const corte = linha.slice(0, limite - 1), espaco = corte.lastIndexOf(' ');
  return `${corte.slice(0, espaco > limite / 2 ? espaco : undefined)}…`;
}
/** O que mostrar embaixo do nome na lista: com título, o começo do texto; sem ele, o que vem depois da primeira linha. */
export const previa = ({ pagina }: Pick<Pagina, 'pagina'>) => (pagina.titulo ? pagina.texto : pagina.texto.trim().split('\n').slice(1).join(' ')).replace(/\s+/g, ' ').trim().slice(0, 160);

/** As páginas do mesmo dia e mês de outros anos. */
export const nesteDia = (paginas: readonly Pagina[], hoje: string) => paginas.filter(({ pagina }) => pagina.dia.slice(5) === hoje.slice(5) && pagina.dia.slice(0, 4) < hoje.slice(0, 4)).slice(0, 3);

/** Para quando a página fica em branco. São convites: nada depende da resposta. */
export const CONVITES: readonly string[] = [
  'O que ficou do seu dia?', 'O que você quer lembrar daqui a um ano?', 'O que você aprendeu esta semana?', 'O que está ocupando sua cabeça?', 'O que foi bom hoje, mesmo pequeno?',
  'O que você diria a um amigo que estivesse no seu lugar?', 'O que você está adiando, e por quê?', 'Quem você gostaria de agradecer?', 'O que mudou em você nos últimos meses?', 'O que você quer deixar para trás?',
  'Descreva um lugar onde você se sente bem.', 'Qual é a próxima coisa que você espera com vontade?',
];

// ── reunidos ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export type OrigemDoTrecho = 'diario' | 'livros' | 'cursos' | 'sonhos' | 'mare' | 'ceu' | 'taro' | 'altar' | 'sessoes';
/** `intima`: só aparece quando a pessoa liga. */
export const ORIGENS: ReadonlyArray<{ id: OrigemDoTrecho; nome: string; intima?: true }> = [
  { id: 'diario', nome: 'Diário' }, { id: 'livros', nome: 'Livros' }, { id: 'cursos', nome: 'Cursos' },
  { id: 'sonhos', nome: 'Sonhos', intima: true }, { id: 'mare', nome: 'Maré', intima: true }, { id: 'ceu', nome: 'Céu', intima: true }, { id: 'taro', nome: 'Tarô', intima: true }, { id: 'altar', nome: 'Altar', intima: true }, { id: 'sessoes', nome: 'Sessões de saúde', intima: true },
];
export const ORIGENS_DE_INICIO: readonly OrigemDoTrecho[] = ORIGENS.filter(origem => !origem.intima).map(origem => origem.id);
export const nomeDaOrigem = (id: OrigemDoTrecho) => ORIGENS.find(origem => origem.id === id)!.nome;
/** O que veio guardado no aparelho, sem nada que o app não conheça. */
export function lerOrigens(bruto: unknown): OrigemDoTrecho[] {
  if (!Array.isArray(bruto)) return [...ORIGENS_DE_INICIO];
  return ORIGENS.map(origem => origem.id).filter(id => bruto.includes(id));
}

export interface Trecho { id: string; origem: OrigemDoTrecho; dia: string; titulo?: string; texto: string; rota: string }
export interface FontesDoDiario {
  listasItens: readonly RegistroDasListas[]; books: readonly Livro[]; liceuItens: readonly ItemDoLiceu[]; sleepEntries: readonly RegistroDeSono[]; mares: readonly RegistroMare[];
  diarioDoCeu: readonly NotaDoCeu[]; leiturasDoOraculo: readonly Leitura[]; altarRegistros: readonly RegistroDoAltar[]; saudeRegistros: readonly RegistroDaEnfermaria[];
}
const COLHER: Record<OrigemDoTrecho, (fontes: FontesDoDiario) => (Omit<Trecho, 'origem' | 'texto'> & { texto?: string })[]> = {
  diario: ({ listasItens }) => paginasDe(listasItens).map(({ id, pagina }) => ({ id, dia: pagina.dia, titulo: pagina.titulo, texto: pagina.texto, rota: rotaDaPagina(id) })),
  livros: ({ books }) => books.flatMap(livro => [...(livro.aprendizados ?? []).map(item => ({ item, texto: item.texto })), ...(livro.citacoes ?? []).map(item => ({ item, texto: `“${item.texto}”` }))]
    .map(({ item, texto }) => ({ id: item.id, dia: item.dia, titulo: item.pagina ? `${livro.titulo}, p. ${item.pagina}` : livro.titulo, texto, rota: '/biblioteca' }))),
  cursos: ({ liceuItens }) => {
    const cursos = new Map(liceuItens.flatMap(item => item.kind === 'curso' ? [[item.id, item.nome] as const] : [])), disciplinas = new Map(liceuItens.flatMap(item => item.kind === 'disciplina' ? [[item.id, item] as const] : []));
    return liceuItens.flatMap(item => {
      const disciplina = item.kind === 'anotacao' ? disciplinas.get(item.paiId) : undefined;
      if (item.kind !== 'anotacao' || !disciplina) return [];
      return [{ id: item.id, dia: item.dia, titulo: disciplina.oculta ? cursos.get(disciplina.cursoId) ?? disciplina.nome : disciplina.nome, texto: item.texto, rota: `/liceu/${encodeURIComponent(disciplina.cursoId)}` }];
    });
  },
  sonhos: ({ sleepEntries }) => sleepEntries.filter(ehSonho).map(({ id, dia, sonho }) => ({ id, dia, texto: sonho.lembrou ? sonho.texto : '', rota: `/repouso?aba=sonhos&dia=${dia}` })),
  mare: ({ mares }) => mares.map(({ id, dia, nota }) => ({ id, dia, texto: nota, rota: `/mare?dia=${dia}` })),
  ceu: ({ diarioDoCeu }) => diarioDoCeu.map(({ id, dia, texto }) => ({ id, dia, texto, rota: '/astrolabio' })),
  taro: ({ leiturasDoOraculo }) => leiturasDoOraculo.flatMap(({ id, dia, tiragem, anotacao, revisita }) => [
    { id, dia, titulo: tiragem.nome, texto: anotacao, rota: '/oraculo' }, { id: `${id}:revisita`, dia: revisita?.respondidaEm?.slice(0, 10) ?? dia, titulo: `${tiragem.nome}, depois`, texto: revisita?.resposta, rota: '/oraculo' }]),
  altar: ({ altarRegistros }) => diarioDoAltar(altarRegistros).flatMap(item => item.kind === 'palpite' ? [{ id: item.id, dia: item.dia, titulo: 'Palpite', texto: item.texto, rota: '/altar?aba=diario' }] : [
    { id: item.id, dia: item.dia, titulo: item.nome, texto: item.nota, rota: '/altar?aba=diario' }, { id: `${item.id}:retorno`, dia: item.retorno?.dia ?? item.dia, titulo: `${item.nome}, depois`, texto: item.retorno?.texto, rota: '/altar?aba=diario' }]),
  sessoes: ({ saudeRegistros }) => saudeRegistros.flatMap(item => item.kind === 'nota' && 'sessaoDe' in item ? [{ id: item.id, dia: item.dia, texto: [item.ficou, item.combinado && `Combinado: ${item.combinado}`].filter(Boolean).join('\n'), rota: `/enfermaria/sessoes/${encodeURIComponent(item.sessaoDe)}` }] : []),
};
const simples = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** O que foi escrito nos lugares escolhidos, do mais novo para o mais antigo. O que a pessoa não ligou nem é lido. */
export function reunir(fontes: FontesDoDiario, origens: readonly OrigemDoTrecho[], busca = ''): Trecho[] {
  const procura = simples(busca.trim());
  return origens.flatMap(origem => COLHER[origem](fontes).flatMap(({ texto, ...resto }) => texto?.trim() ? [{ ...resto, origem, texto: texto.trim() }] : []))
    .filter(trecho => !procura || simples(`${trecho.titulo ?? ''} ${trecho.texto}`).includes(procura)).sort((a, b) => b.dia.localeCompare(a.dia));
}
export const acharPaginas = (paginas: readonly Pagina[], busca: string) => { const procura = simples(busca.trim()); return procura ? paginas.filter(({ pagina }) => simples(`${pagina.titulo ?? ''} ${pagina.texto}`).includes(procura)) : [...paginas]; };
