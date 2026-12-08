/**
 * Busca de um livro pelo ISBN (ADR-006): dados na BrasilAPI, capa na Open Library quando a primeira não
 * traz. A pessoa sempre confere o que veio (os autores costumam vir com os tradutores) e escolhe o gênero.
 * O `fetch` é injetado, para testar sem rede.
 */
import { lerIsbn, type EntradaLivro } from './livros.ts';

type Buscar = (url: string, init?: { method?: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

const texto = (value: unknown): string | undefined => typeof value === 'string' && value.trim() ? value.trim() : undefined;
const inteiro = (value: unknown): number | undefined => typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;

export const capaDaOpenLibrary = (isbn: string) => `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`;

/** O que a BrasilAPI respondeu, como preenchimento do formulário. */
export function lerRespostaDaBrasilApi(resposta: unknown, isbn: string): EntradaLivro | null {
  if (!resposta || typeof resposta !== 'object') return null;
  const dados = resposta as Record<string, unknown>;
  const titulo = texto(dados.title);
  if (!titulo) return null;
  const subtitulo = texto(dados.subtitle);
  return {
    isbn,
    titulo: subtitulo ? `${titulo}: ${subtitulo}` : titulo,
    autores: Array.isArray(dados.authors) ? dados.authors.map(texto).filter((autor): autor is string => !!autor) : [],
    editora: texto(dados.publisher) ?? null,
    ano: inteiro(dados.year) ?? null,
    paginas: inteiro(dados.page_count),
    formato: dados.format === 'DIGITAL' ? 'ebook' : 'fisico',
    capa: texto(dados.cover_url) ?? null,
  };
}

/**
 * `null`: nenhum registro para esse ISBN (cadastro manual). Lança com mensagem para a pessoa quando o
 * número está errado ou a busca falhou.
 */
export async function buscarPorIsbn(digitado: string, buscar: Buscar = (url, init) => fetch(url, init)): Promise<EntradaLivro | null> {
  const isbn = lerIsbn(digitado);
  if (!isbn) throw new Error('Confira o ISBN: o número não fecha.');
  const indisponivel = 'A busca não respondeu. Tente de novo ou cadastre à mão.';
  const resposta = await buscar(`https://brasilapi.com.br/api/isbn/v1/${isbn}`).catch(() => { throw new Error(indisponivel); });
  if (resposta.status === 404) return null;
  if (!resposta.ok) throw new Error(indisponivel);
  const livro = lerRespostaDaBrasilApi(await resposta.json(), isbn);
  if (livro && !livro.capa) {
    // Sem capa a Open Library responde 404; uma falha aqui só deixa o livro sem capa.
    const capa = await buscar(capaDaOpenLibrary(isbn), { method: 'HEAD' }).catch(() => null);
    if (capa?.ok) livro.capa = capaDaOpenLibrary(isbn);
  }
  return livro;
}
