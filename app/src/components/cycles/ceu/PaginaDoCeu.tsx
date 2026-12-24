import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import './ceu-vivo.css';

const CEU = [{ nome: 'Lua', rota: '/lua' }, { nome: 'Estações', rota: '/estacoes' }] as const;

/**
 * A moldura comum da Lua e das Estações: o caminho de volta, o nome da página e a troca entre as duas. O instrumento e a legenda dele vêm em `cena`:
 * o céu do instrumento sobe por trás do cabeçalho até o alto da tela.
 */
export function PaginaDoCeu({ titulo, frase, className = '', cena, children }: { readonly titulo: string; readonly frase: string; readonly className?: string; readonly cena: ReactNode; readonly children: ReactNode }) {
  return <AppLayout title={titulo}>
    <div className={`elemental-system ceu-pagina ${className}`.trim()}>
      <div className="lv">
        <div className="ceu-topo">
          <nav className="ds-trilha" aria-label="Caminho">
            <Link className="ds-elo" to="/santuario"><ArrowLeft size={16} aria-hidden="true" />Santuário</Link>
            <Link className="ds-elo" to="/temporal/calendario"><CalendarDays size={16} aria-hidden="true" />Calendário</Link>
          </nav>
          <header className="ds-topo-guia"><h1>{titulo}</h1><p>{frase}</p></header>
          <nav className="abas-pagina" aria-label="O céu">{CEU.map(({ nome, rota }) => <NavLink key={rota} to={rota} end>{nome}</NavLink>)}</nav>
        </div>
        {cena}
      </div>
      {children}
    </div>
  </AppLayout>;
}
