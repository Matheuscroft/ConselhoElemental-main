import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { capaDaPagina, paginaDoAltar, type PaginaId, type Ponte, type Porta } from '@/lib/altar/explorar';
import { DesenhoDaPorta } from './DesenhoDaPorta';

/** A porta como medalha. `apagada`: fora da ponte que se vê no céu, mas ainda abre. */
export const Medalha = ({ porta, apagada, conta, style }: { porta: Porta; apagada?: boolean; conta?: number; style?: CSSProperties }) =>
  <Link className="porta" data-porta={porta.id} data-apagada={apagada || undefined} style={style} to={`/altar?porta=${porta.id}`}><span className="porta-medalha"><DesenhoDaPorta id={porta.id} /></span><strong>{porta.curto}</strong>{conta !== undefined && <small>{conta} tradições</small>}</Link>;

/** As páginas com desenho, como capas. */
export const Capas = ({ ids }: { ids: readonly PaginaId[] }) => <ul className="capas">{ids.map(id => { const pagina = paginaDoAltar(id); return <li key={id}><Link to={pagina.para}><img src={capaDaPagina(id)} alt="" width={480} height={360} loading="lazy" decoding="async" /><strong>{pagina.nome}</strong><small>{pagina.texto}</small></Link></li>; })}</ul>;

export const Pontes = ({ pontes, rotulo }: { pontes: readonly Ponte[]; rotulo: string }) => <nav className="pontes" aria-label={rotulo}>{pontes.map(ponte => <Link key={ponte.id} to={`/altar?ponte=${ponte.id}`}><DesenhoDaPorta id={ponte.id} />{ponte.nome}</Link>)}</nav>;
