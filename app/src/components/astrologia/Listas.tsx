import { useId, useState, type ReactNode } from 'react';
import type { Posicao } from '@/lib/astrologia/astros';
import type { PontoExtra } from '@/lib/astrologia/pontos';
import { ASPECTOS, type Aspecto, type CorpoComAspecto, type TipoDeAspecto } from '@/lib/astrologia/aspectos';
import { SIGNOS, textoDoGrau, grauNoSigno } from '@/lib/astrologia/zodiaco';
import { GlifoAspecto, GlifoAstro, GlifoCorpo, GlifoPonto } from './Glifos';
import { itemDoAspecto, itemDoAstro, itemDoPontoExtra, textoDoOrbe, tituloDoAspecto, type Item } from './itens';

export function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId();
  return <section className="astro-secao ds-moldura" aria-labelledby={id}><h2 id={id} className="ds-titulo-ornado">{titulo}</h2>{children}</section>;
}

type AstroDaLista = Posicao & { casa?: number | null; signosPossiveis?: [number, number] | null };

/** Cada astro numa casa de inventário: o símbolo emoldurado, o nome e onde está. "R" no selo é retrógrado. */
function Casa({ glifo, nome, longitude, retrogrado, detalhe, onClick }: { glifo: ReactNode; nome: string; longitude: number; retrogrado?: boolean; detalhe?: ReactNode; onClick: () => void }) {
  const { nome: signoNome } = grauNoSigno(longitude);
  return <li><button type="button" onClick={onClick}>
    <span className="ds-slot" aria-hidden="true">{glifo}{retrogrado && <b className="ds-slot-selo">R</b>}</span>
    <span className="astro-casa-nome">{nome}{retrogrado && <span className="sr-only">, retrógrado</span>}</span>
    <span className="astro-casa-valor">{textoDoGrau(longitude)} {signoNome}</span>
    {detalhe && <small>{detalhe}</small>}
  </button></li>;
}

export function ListaDeAstros({ astros, pontos = [], itemDe = itemDoAstro, onAbrir }: { astros: readonly AstroDaLista[]; pontos?: readonly PontoExtra[]; itemDe?: typeof itemDoAstro; onAbrir: (item: Item) => void }) {
  return <ul className="astro-casas-de-astro">{astros.map(astro => <Casa key={astro.id} glifo={<GlifoAstro astro={astro.id} size={26} />} nome={astro.nome}
    longitude={astro.longitude} retrogrado={astro.retrogrado} onClick={() => onAbrir(itemDe(astro))}
    detalhe={astro.signosPossiveis ? `mudou de signo nesse dia: ${SIGNOS[astro.signosPossiveis[0]]} ou ${SIGNOS[astro.signosPossiveis[1]]}` : astro.casa ? `casa ${astro.casa}` : undefined} />)}
  {pontos.map(ponto => <Casa key={ponto.id} glifo={<GlifoPonto ponto={ponto.id} size={26} />} nome={ponto.nome}
    longitude={ponto.longitude} retrogrado={ponto.retrogrado} onClick={() => onAbrir(itemDoPontoExtra(ponto))}
    detalhe={ponto.casa ? `casa ${ponto.casa}` : undefined} />)}</ul>;
}

const GRUPOS_DE_ASPECTO: readonly { tipos: TipoDeAspecto[]; rotulo: string }[] = [
  { tipos: ['trigono', 'sextil'], rotulo: 'Trígono e sextil: fluem' },
  { tipos: ['quadratura', 'oposicao'], rotulo: 'Quadratura e oposição: pedem ajuste' },
  { tipos: ['conjuncao'], rotulo: 'Conjunção: os dois se juntam' },
];
export const LegendaDosAspectos = () => <ul className="astro-legenda">{GRUPOS_DE_ASPECTO.map(grupo => <li key={grupo.rotulo}>
  {grupo.tipos.map(tipo => <GlifoAspecto key={tipo} tipo={tipo} />)}<span>{grupo.rotulo}</span>
</li>)}</ul>;

/** Os mais exatos primeiro (a lista já vem por orbe); o resto fica a um toque, para a página não virar um muro. */
const POUCOS_ASPECTOS = 8;

export function ListaDeAspectos({ aspectos, onAbrir }: { aspectos: readonly (Aspecto<CorpoComAspecto> & { incerto?: boolean })[]; onAbrir: (item: Item) => void }) {
  const [todos, setTodos] = useState(false);
  if (!aspectos.length) return <p className="astro-nota">Nenhum aspecto maior dentro da tolerância.</p>;
  const vistos = todos ? aspectos : aspectos.slice(0, POUCOS_ASPECTOS);
  return <><ul className="astro-lista">{vistos.map(aspecto => <li key={`${aspecto.a}-${aspecto.b}`}>
    <button type="button" onClick={() => onAbrir(itemDoAspecto(aspecto))} aria-label={`${tituloDoAspecto(aspecto)}, ${textoDoOrbe(aspecto.orbe)}${aspecto.incerto ? ', depende da hora' : ''}`}>
      <span className="astro-par"><GlifoCorpo corpo={aspecto.a} /><GlifoAspecto tipo={aspecto.tipo} /><GlifoCorpo corpo={aspecto.b} /></span>
      <span className="astro-lista-nome">{tituloDoAspecto(aspecto)}{aspecto.incerto && <small>depende da hora</small>}</span>
      <span className="astro-lista-valor"><i className="astro-traco" data-tipo={aspecto.tipo} aria-hidden="true" /><small>{ASPECTOS[aspecto.tipo].angulo}°, a {aspecto.orbe.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}°</small></span>
    </button>
  </li>)}</ul>
  {aspectos.length > POUCOS_ASPECTOS && <button type="button" className="astro-link" onClick={() => setTodos(!todos)}>{todos ? 'Mostrar menos' : `Ver todos (${aspectos.length})`}</button>}
  <LegendaDosAspectos /></>;
}
