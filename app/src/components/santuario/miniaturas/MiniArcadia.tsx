import { Mini } from './Mini';

/** A ilha da Arcádia, fotografada do 3D do módulo, flutuando sob as sete lanternas da semana: acende a de cada dia com lazer. */
export function MiniArcadia({ dias }: { dias: readonly boolean[] }) {
  return <Mini nome="arcadia" className="mi-arcadia"><span className="ma-lanternas">{dias.map((acesa, i) => <i key={i} data-acesa={acesa ? '' : undefined} />)}</span>
    <img src="/painel/arcadia.webp" alt="" width={560} height={560} loading="lazy" decoding="async" /></Mini>;
}
