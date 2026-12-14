import { GLIFOS_SIGNO, SIGNOS_CEU } from '@/components/elemental/glifos-ceu';
import type { Posicao } from '@/lib/astrologia/astros';
import type { Aspecto, CorpoComAspecto } from '@/lib/astrologia/aspectos';
import type { Angulos } from '@/lib/astrologia/casas';
import type { PontoExtra } from '@/lib/astrologia/pontos';
import { elementoDoSigno, volta } from '@/lib/astrologia/zodiaco';
import { GLIFOS_DOS_ASTROS, GLIFOS_DOS_PONTOS } from './glifos-astros';
import { itemDoAscendente, itemDoAspecto, itemDoAstro, itemDoMeioDoCeu, itemDoPontoExtra, type Item } from './itens';
import { CENTRO, espalhar, pontoDaRoda } from './roda-geometria';

interface Props {
  astros: readonly (Posicao & { casa?: number | null; signosPossiveis?: [number, number] | null })[];
  aspectos: readonly (Aspecto<CorpoComAspecto> & { incerto?: boolean })[];
  /** Quíron, Lilith, Nodos e Parte da Fortuna: desenhados junto dos astros; só Quíron e Lilith têm linhas de aspecto. */
  pontos?: readonly PontoExtra[];
  /** Nulo no céu de hoje e no mapa sem a hora: sem casas e com Áries à esquerda. */
  angulos: Angulos | null;
  descricao: string;
  itemDe?: typeof itemDoAstro;
  onAbrir: (item: Item) => void;
}

const glifo = (d: string, [x, y]: [number, number], tamanho: number, classe: string) =>
  <path d={d} className={classe} transform={`translate(${x - tamanho / 2} ${y - tamanho / 2}) scale(${tamanho / 24})`} />;

const linha = (classe: string, [x1, y1]: [number, number], [x2, y2]: [number, number]) =>
  <line className={classe} x1={x1} y1={y1} x2={x2} y2={y2} />;

function fatia(de: number, base: number, externo: number, interno: number): string {
  const a = pontoDaRoda(de, base, externo), b = pontoDaRoda(de + 30, base, externo);
  const c = pontoDaRoda(de + 30, base, interno), d = pontoDaRoda(de, base, interno);
  return `M${a} A${externo} ${externo} 0 0 0 ${b} L${c} A${interno} ${interno} 0 0 1 ${d}Z`;
}

/**
 * A roda é a vista de relance: o que ela mostra está escrito nas listas, que são o caminho do teclado e do
 * leitor de tela. Por isso os toques aqui são só um atalho.
 */
export function Roda({ astros, pontos = [], aspectos, angulos, descricao, itemDe = itemDoAstro, onAbrir }: Props) {
  const base = angulos?.ascendente ?? 0;
  const desenhados = espalhar([...astros, ...pontos].map(corpo => corpo.longitude));
  const onde = new Map<string, number>([...astros, ...pontos].map(corpo => [corpo.id, corpo.longitude]));

  return <figure className="astro-roda">
    <svg viewBox="0 0 360 360" role="img" aria-label={descricao}>
      <circle className="astro-roda-disco" cx={CENTRO} cy={CENTRO} r="177" />
      {Array.from({ length: 12 }, (_, signo) => <g key={signo}>
        <path className="astro-roda-signo" data-elemento={elementoDoSigno(signo)} d={fatia(signo * 30, base, 176, 148)} />
        {glifo(GLIFOS_SIGNO[SIGNOS_CEU[signo]].traco, pontoDaRoda(signo * 30 + 15, base, 162), 17, 'astro-roda-glifo-signo')}
      </g>)}
      {/* A graduação do limbo, de 5 em 5 graus. */}
      {Array.from({ length: 72 }, (_, i) => <g key={i}>{linha('astro-roda-grau', pontoDaRoda(i * 5, base, 148), pontoDaRoda(i * 5, base, i % 2 ? 145 : 143))}</g>)}
      <circle className="astro-roda-aro" cx={CENTRO} cy={CENTRO} r="148" />
      <circle className="astro-roda-aro" cx={CENTRO} cy={CENTRO} r="96" />

      {angulos?.cuspides.map((cuspide, i) => {
        const proxima = angulos.cuspides[(i + 1) % 12];
        const meio = cuspide + volta(proxima - cuspide) / 2;
        const [x, y] = pontoDaRoda(meio, base, 105);
        const eixo = i % 3 === 0;
        return <g key={i}>
          {linha(eixo ? 'astro-roda-eixo' : 'astro-roda-cuspide', pontoDaRoda(cuspide, base, 96), pontoDaRoda(cuspide, base, 148))}
          <text className="astro-roda-casa" fontSize={9} x={x} y={y}>{i + 1}</text>
        </g>;
      })}

      {aspectos.filter(aspecto => aspecto.tipo !== 'conjuncao').map(aspecto => <g key={`${aspecto.a}-${aspecto.b}`} className="astro-roda-toque" onClick={() => onAbrir(itemDoAspecto(aspecto))}>
        {linha('astro-roda-alvo', pontoDaRoda(onde.get(aspecto.a)!, base, 96), pontoDaRoda(onde.get(aspecto.b)!, base, 96))}
        <line
          className="astro-roda-aspecto" data-tipo={aspecto.tipo} data-incerto={aspecto.incerto || undefined}
          x1={pontoDaRoda(onde.get(aspecto.a)!, base, 96)[0]} y1={pontoDaRoda(onde.get(aspecto.a)!, base, 96)[1]}
          x2={pontoDaRoda(onde.get(aspecto.b)!, base, 96)[0]} y2={pontoDaRoda(onde.get(aspecto.b)!, base, 96)[1]}
        />
      </g>)}

      {astros.map((astro, i) => {
        const ponto = pontoDaRoda(desenhados[i], base, 127);
        const destaque = astro.id === 'sol' || astro.id === 'lua';
        return <g key={astro.id} className="astro-roda-toque" data-destaque={destaque || undefined} onClick={() => onAbrir(itemDe(astro))}>
          {linha('astro-roda-marca', pontoDaRoda(astro.longitude, base, 148), pontoDaRoda(desenhados[i], base, 138))}
          <circle className="astro-roda-alvo-astro" cx={ponto[0]} cy={ponto[1]} r="11" />
          {glifo(GLIFOS_DOS_ASTROS[astro.id], ponto, destaque ? 17 : 15, 'astro-roda-glifo')}
          {astro.retrogrado && <text className="astro-roda-retro" fontSize={7.5} x={ponto[0] + 8} y={ponto[1] + 8}>R</text>}
        </g>;
      })}

      {pontos.map((extra, i) => {
        const onde = desenhados[astros.length + i];
        const ponto = pontoDaRoda(onde, base, 127);
        return <g key={extra.id} className="astro-roda-toque" data-extra onClick={() => onAbrir(itemDoPontoExtra(extra))}>
          {linha('astro-roda-marca', pontoDaRoda(extra.longitude, base, 148), pontoDaRoda(onde, base, 138))}
          <circle className="astro-roda-alvo-astro" cx={ponto[0]} cy={ponto[1]} r="11" />
          {glifo(GLIFOS_DOS_PONTOS[extra.id], ponto, 14, 'astro-roda-glifo')}
          {extra.retrogrado && <text className="astro-roda-retro" fontSize={7.5} x={ponto[0] + 8} y={ponto[1] + 8}>R</text>}
        </g>;
      })}

      {angulos && [['Asc', angulos.ascendente, itemDoAscendente] as const, ['MC', angulos.meioDoCeu, itemDoMeioDoCeu] as const].map(([rotulo, longitude, item]) => {
        const [x, y] = pontoDaRoda(longitude, base, 82);
        return <g key={rotulo} className="astro-roda-toque" onClick={() => onAbrir(item(longitude))}>
          {linha('astro-roda-ponteiro', pontoDaRoda(longitude, base, 90), pontoDaRoda(longitude, base, 176))}
          <circle className="astro-roda-selo" cx={x} cy={y} r="11" />
          <text className="astro-roda-angulo" fontSize={8.5} x={x} y={y}>{rotulo}</text>
        </g>;
      })}
    </svg>
  </figure>;
}
