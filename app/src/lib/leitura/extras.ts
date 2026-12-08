/** Meta do ano e tempo de audiolivro (ADR-006, fase 3). Nada aqui dá pontos. Puro. */
import type { Livro } from './livros';

export const terminado = (livro: Pick<Livro, 'estado' | 'paginas' | 'paginaAtual'>) => livro.estado === 'lido' || livro.paginaAtual >= livro.paginas;

/**
 * Anota o dia em que a leitura atual terminou (ao marcar "Lido" ou chegar à última página) e tira a
 * anotação se a mudança for desfeita. Livro cadastrado já lido não conta: não se sabe quando foi.
 */
export function acertarConclusao(antes: Livro, depois: Livro, dia: string): Livro {
  const era = terminado(antes), ficou = terminado(depois), volta = depois.volta ?? 0;
  if (era === ficou) return depois;
  const outras = (depois.concluidoEm ?? []).filter(item => item.volta !== volta);
  // Começar uma releitura deixa de estar terminado, mas a leitura anterior continua contada.
  const concluidoEm = ficou ? [...outras, { volta, dia }] : outras;
  return { ...depois, concluidoEm };
}

/** Leituras terminadas no ano; uma releitura conta de novo. */
export const leiturasNoAno = (books: readonly Livro[], ano: number) =>
  books.reduce((total, livro) => total + (livro.concluidoEm ?? []).filter(item => item.dia.startsWith(`${ano}-`)).length, 0);

const horas = (minutos: number) => minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`;

/** "3 h 20 min de 10 h ouvidos", pela porcentagem em que está; `null` sem a duração. */
export function tempoDeAudio(livro: Pick<Livro, 'formato' | 'duracaoMin' | 'paginas' | 'paginaAtual'>): string | null {
  if (livro.formato !== 'audiolivro' || !livro.duracaoMin) return null;
  return `${horas(Math.round(livro.duracaoMin * livro.paginaAtual / livro.paginas))} de ${horas(livro.duracaoMin)} ouvidos`;
}
