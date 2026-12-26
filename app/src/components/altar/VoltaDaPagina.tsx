import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { portaDaPagina, type PaginaId } from '@/lib/altar/explorar';

/** De volta para a porta de onde a página saiu. Sem porta (o som, as listas, O que é magia), volta para Explorar. */
export function VoltaDaPagina({ pagina }: { pagina: PaginaId }) {
  const porta = portaDaPagina(pagina);
  return <Link className="ds-elo" to={porta ? `/altar?porta=${porta.id}` : '/altar?aba=explorar'}><ArrowLeft size={16} aria-hidden="true" />{porta ? porta.nome : 'Explorar'}</Link>;
}
