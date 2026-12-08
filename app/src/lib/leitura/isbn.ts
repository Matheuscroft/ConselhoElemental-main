/**
 * Busca de um livro pelo ISBN (ADR-006): dados na BrasilAPI; quando ela não traz a capa, Google Books (se
 * houver a chave `VITE_GOOGLE_BOOKS_KEY`) e depois Open Library. A pessoa sempre confere o que veio (os autores costumam vir com os tradutores) e escolhe o gênero.
 * O `fetch` é injetado, para testar sem rede.
 */
import { lerIsbn, type EntradaLivro } from './livros.ts';

type Buscar = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

const texto = (value: unknown): string | undefined => typeof value === 'string' && value.trim() ? value.trim() : undefined;
const inteiro = (value: unknown): number | undefined => typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;

export const capaDaOpenLibrary = (isbn: string) => `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`;

/** A capa no Google Books; `null` sem chave, sem capa ou se a busca falhar. */
async function capaDoGoogle(isbn: string, chave: string | undefined, buscar: Buscar): Promise<string | null> {
  if (!chave) return null;
  try {
    const resposta = await buscar(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1&key=${encodeURIComponent(chave)}`);
    if (!resposta.ok) return null;
    const dados = await resposta.json() as { items?: { volumeInfo?: { imageLinks?: { thumbnail?: unknown } } }[] };
    const capa = texto(dados.items?.[0]?.volumeInfo?.imageLinks?.thumbnail);
    // O Google responde em http e com um canto "dobrado" desenhado na imagem.
    return capa ? capa.replace(/^http:/, 'https:').replace('&edge=curl', '') : null;
  } catch { return null; }
}

/** Onde procurar a capa de um ISBN. A da Open Library vai sem conferir: se não existir, a imagem falha na tela. */
export const buscarCapa = async (isbn: string, chave?: string, buscar: Buscar = url => fetch(url)): Promise<string> =>
  await capaDoGoogle(isbn, chave, buscar) ?? capaDaOpenLibrary(isbn);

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
export async function buscarPorIsbn(digitado: string, buscar: Buscar = url => fetch(url), chaveDoGoogle?: string): Promise<EntradaLivro | null> {
  const isbn = lerIsbn(digitado);
  if (!isbn) throw new Error('Confira o ISBN: o número não fecha.');
  const indisponivel = 'A busca não respondeu. Tente de novo ou cadastre à mão.';
  const resposta = await buscar(`https://brasilapi.com.br/api/isbn/v1/${isbn}`).catch(() => { throw new Error(indisponivel); });
  if (resposta.status === 404) return null;
  if (!resposta.ok) throw new Error(indisponivel);
  const livro = lerRespostaDaBrasilApi(await resposta.json(), isbn);
  // A Open Library demora vários segundos para dizer se tem a capa: o endereço vai direto e a imagem
  // carrega na tela quando chegar (sem capa ela responde 404 e o formulário tira).
  if (livro && !livro.capa) livro.capa = await buscarCapa(isbn, chaveDoGoogle, buscar);
  return livro;
}
