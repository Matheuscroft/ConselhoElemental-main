import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import '@/pages/biblioteca.css';

/** Em Ciclos, o ciclo de leitura mostra a página e abre a Biblioteca. */
export function LeituraDoCiclo({ habit }: { habit: Habit }) {
  const books = useAppStore(state => state.books);
  const livro = books.find(item => item.id === habit.sourceRefId);
  return <div className="biblioteca-ciclo">
    {livro && <span>Página {livro.paginaAtual} de {livro.paginas}</span>}
    <Link className="ds-elo" to="/biblioteca">Abrir Biblioteca<ArrowUpRight size={16} aria-hidden="true" /></Link>
  </div>;
}
