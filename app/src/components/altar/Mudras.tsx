/** Os mudras desenhados: oito gestos em cartas, um aberto por vez. Aparece na ficha Mudra do Compêndio e nas práticas dos Chakras. Olhar não dá pontos. */
import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { MUDRAS, TEXTOS_DOS_MUDRAS, type Dedo, type FormaDaMao } from '@/lib/altar/mudras';
import './mudras.css';

type Ponto = readonly [x: number, y: number];
/** Onde cada dedo nasce e onde termina, esticado. */
const DEDOS: Readonly<Record<Dedo, { base: Ponto; ponta: Ponto }>> = {
  indicador: { base: [74, 128], ponta: [62, 50] }, medio: { base: [95, 122], ponta: [92, 30] }, anelar: { base: [116, 125], ponta: [122, 42] }, minimo: { base: [135, 136], ponta: [150, 72] },
};
const ORDEM = Object.keys(DEDOS) as Dedo[];
const reto = ({ base, ponta }: { base: Ponto; ponta: Ponto }) => `M${base} L${ponta}`;
/** O dedo sobe um pouco e volta para a palma, até `fim`. */
const dobrado = (dedo: Dedo, fim: Ponto) => { const [x, y] = DEDOS[dedo].base; return `M${x} ${y} C${x - 3} ${y - 42} ${(x + fim[0]) / 2 - 4} ${y - 40} ${fim[0]} ${fim[1]}`; };

/** Um dedo: o contorno por baixo e a cor da mão por cima. */
const Traco = ({ d, grossura = 19 }: { d: string; grossura?: number }) => <><path d={d} className="mudra-borda" strokeWidth={grossura + 3} /><path d={d} className="mudra-pele" strokeWidth={grossura} /></>;

function UmaMao({ forma }: { forma: Exclude<FormaDaMao, { duas: unknown }> }) {
  const fechados: readonly Dedo[] = 'toca' in forma ? forma.toca : [forma.dobra];
  // O encontro: ao lado da mão para o indicador, diante da palma para os outros.
  const meio = fechados.reduce((soma, dedo) => soma + DEDOS[dedo].base[0], 0) / fechados.length, soIndicador = fechados[0] === 'indicador';
  const encontro: Ponto = 'toca' in forma ? (soIndicador ? [44, 116] : [meio - 12, 152]) : [DEDOS[forma.dobra].base[0] - 6, 166];
  const polegar = 'toca' in forma
    ? (soIndicador ? `M72 186 C46 172 34 146 ${encontro}` : `M70 188 C62 170 ${encontro[0] - 22} 160 ${encontro}`)
    : `M66 188 C60 166 ${encontro[0] - 12} 150 ${encontro[0] + 14} 148`;
  const dedos = fechados.map(dedo => <Traco key={dedo} d={dobrado(dedo, [encontro[0] + ('toca' in forma && !soIndicador ? (DEDOS[dedo].base[0] - meio) * .45 : 0), encontro[1]])} />);
  return <>
    {ORDEM.filter(dedo => !fechados.includes(dedo)).map(dedo => <Traco key={dedo} d={reto(DEDOS[dedo])} />)}
    <path className="mudra-palma" d="M64 130 C62 116 146 112 146 138 C148 168 142 190 134 206 L132 236 H78 L76 210 C62 194 62 160 64 130Z" />
    {ORDEM.filter(dedo => !fechados.includes(dedo)).map(dedo => <path key={dedo} className="mudra-pele" strokeWidth={19} d={`M${DEDOS[dedo].base} L${DEDOS[dedo].base[0]} ${DEDOS[dedo].base[1] + 10}`} />)}
    <path className="mudra-linha" d="M80 176 C92 160 112 152 136 156M84 190 C98 178 116 174 132 176" />
    {'toca' in forma ? <>{dedos}<Traco d={polegar} grossura={21} /><circle className="mudra-luz" cx={encontro[0]} cy={encontro[1]} r={7} /></> : <>{dedos}<Traco d={polegar} grossura={21} /></>}
  </>;
}

const Juntas = () => <>{[1, -1].map(lado => <g key={lado} transform={lado < 0 ? 'translate(200 0) scale(-1 1)' : undefined}>
  <path className="mudra-palma" d="M100 26 C90 28 86 44 84 70 C80 104 74 130 70 158 C66 188 58 212 46 236 H100Z" />
  <path className="mudra-linha" d="M91 62 C89 96 84 126 80 152" /><Traco d="M82 182 C84 160 90 142 96 128" grossura={13} />
</g>)}<path className="mudra-borda" strokeWidth={2} d="M100 28V236" /><circle className="mudra-luz" cx={100} cy={96} r={6} /></>;

const NoColo = () => <>
  <path className="mudra-palma" d="M14 176 C40 150 84 146 124 158 C150 164 168 176 172 190 C150 214 64 222 26 204Z" />
  <path className="mudra-linha" d="M112 172 L166 188M104 184 L156 200M98 196 L138 208" />
  <path className="mudra-palma" d="M186 158 C160 132 116 128 76 140 C50 146 32 158 28 172 C50 196 136 204 174 186Z" />
  <path className="mudra-linha" d="M88 154 L34 170M96 166 L44 182M102 178 L62 190" />
  <Traco d="M44 146 C58 124 78 112 98 106" grossura={17} /><Traco d="M156 146 C142 124 122 112 102 106" grossura={17} /><circle className="mudra-luz" cx={100} cy={105} r={7} />
</>;

const Desenho = ({ forma }: { forma: FormaDaMao }) => <svg className="mudra-desenho" viewBox="0 0 200 240" aria-hidden="true">{'duas' in forma ? (forma.duas === 'juntas' ? <Juntas /> : <NoColo />) : <UmaMao forma={forma} />}</svg>;

export function Mudras() {
  const [id, setId] = useState(MUDRAS[0].id), mudra = MUDRAS.find(item => item.id === id)!;
  return <section className="ds-moldura mudras" aria-labelledby="mudras-titulo">
    <h2 id="mudras-titulo" className="ds-titulo-ornado">Os gestos das mãos</h2>
    <p>{TEXTOS_DOS_MUDRAS.abertura}</p>
    <div role="status" className="mudra-aberto"><Desenho forma={mudra.forma} /><div><h3>{mudra.nome}</h3><p className="mudra-sentido">{mudra.sentido}</p><p>{mudra.como}</p></div></div>
    <div className="mudra-cartas" role="group" aria-label="Escolher o gesto">{MUDRAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}><Desenho forma={item.forma} /><span>{item.nome}</span></button>)}</div>
    <p className="mudra-nota">{TEXTOS_DOS_MUDRAS.cuidado}</p><p className="mudra-nota">{TEXTOS_DOS_MUDRAS.chakras}</p>
    <p><a className="ds-elo" href={TEXTOS_DOS_MUDRAS.fonte.url} target="_blank" rel="noreferrer noopener">{TEXTOS_DOS_MUDRAS.fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a></p>
  </section>;
}
