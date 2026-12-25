/** O desenho, a paisagem e o texto de um hexagrama (ADR-031, seção 28). Serve à página do I Ching e ao Oráculo, que abre a ficha numa folha. */
import { useState } from 'react';
import { Folha } from '@/components/ui/Folha';
import { fichaDe, hexagramaPorNumero, linhasDe, trigramasDe } from '@/lib/altar/guias/iching';
import './iching.css';

const cena = (id: string) => `/compendio/iching/cenas/${id}.webp`;

/** As seis linhas, de baixo para cima. As que mudam levam a marca antiga: um círculo na inteira e um X na partida. */
export function SeisLinhas({ numero, velhas = [] }: { numero: number; velhas?: readonly number[] }) {
  return <svg className="iching-linhas" viewBox="0 0 60 66" aria-hidden="true">{linhasDe(numero).map((inteira, i) => { const y = 60 - i * 11; return <g key={i} data-velha={velhas.includes(i) || undefined}>
    <path d={inteira ? `M4 ${y}H56` : `M4 ${y}H25M35 ${y}H56`} />
  </g>; })}</svg>;
}

/** A pintura do trigrama de cima sobre a do de baixo. */
export function Paisagem({ numero }: { numero: number }) {
  const { cima, baixo } = trigramasDe(numero);
  return <div className="iching-paisagem"><img src={cena(`cima-${cima.id}`)} alt="" width={960} height={400} decoding="async" /><img key={baixo.id} src={cena(`baixo-${baixo.id}`)} alt="" width={960} height={400} decoding="async" /></div>;
}

export function TextoDoHexagrama({ numero }: { numero: number }) {
  const ficha = fichaDe(numero);
  return <dl className="iching-texto">
    <div><dt>A imagem</dt><dd>{ficha.imagem}</dd></div>
    <div><dt>O conselho antigo</dt><dd>{ficha.conselho}</dd></div>
    <div><dt>A ideia</dt><dd>{ficha.ideia}</dd></div>
    <div><dt>Na vida real</dt><dd>{ficha.naVida}</dd></div>
    <div><dt>Observe em você</dt><dd>{ficha.observe}</dd></div>
    {ficha.cuidado && <div><dt>Cuidado</dt><dd>{ficha.cuidado}</dd></div>}
  </dl>;
}

/** A ficha por cima da tela em que se está: no Oráculo, a consulta ainda não guardada continua lá embaixo. */
export default function FolhaDoHexagrama({ numeros, aoFechar }: { numeros: readonly number[]; aoFechar: () => void }) {
  const [numero, setNumero] = useState(numeros[0]), item = hexagramaPorNumero(numero)!, { cima, baixo } = trigramasDe(numero);
  return <Folha titulo={`${item.numero}. ${item.nome}`} descricao={`${cima.nome} sobre ${baixo.nome}`} aoFechar={aoFechar}>
    <div className="iching-folha">
      {numeros.length > 1 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Escolher o hexagrama">{numeros.map((outro, i) => <button key={outro} type="button" aria-pressed={outro === numero} onClick={() => setNumero(outro)}>{i ? 'Vai para' : 'Saiu'} {outro}</button>)}</div>}
      <Paisagem numero={numero} />
      <TextoDoHexagrama numero={numero} />
    </div>
  </Folha>;
}
