import { Link } from 'react-router-dom';
import { encontrosEmOrdem } from '@/lib/altar/circulos';
import { quandoEm } from './quando';
import { participaDeCirculo, useCirculos } from './useCirculos';

/** Na aba Hoje, só para quem já está num círculo. Sem rede ou sem nada marcado, some em silêncio. */
export function ProximoEncontro() {
  const { circulos } = useCirculos(participaDeCirculo()), agora = Date.now();
  const proximos = (circulos ?? []).flatMap(circulo => encontrosEmOrdem(circulo, agora).aVir.slice(0, 1).map(encontro => ({ circulo, encontro }))).sort((a, b) => Date.parse(a.encontro.quando) - Date.parse(b.encontro.quando)).slice(0, 3);
  if (!proximos.length) return null;
  return <section className="ds-moldura" aria-labelledby="altar-em-grupo">
    <h2 id="altar-em-grupo" className="ds-titulo-ornado">Em grupo</h2>
    <ul className="liceu-lista liceu-fios">{proximos.map(({ circulo, encontro }) => <li key={encontro.id}><Link className="altar-pratica" to={`/altar?grupo=${circulo.id}`}><strong>{encontro.ritual.nome}</strong><small>{circulo.nome} · {quandoEm(encontro.quando)}</small></Link></li>)}</ul>
  </section>;
}
export default ProximoEncontro;
