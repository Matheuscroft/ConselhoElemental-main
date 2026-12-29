/** A geomancia no Oráculo (ADR-031, seção 43): risca na hora, ou marca o que saiu no papel. Com figuras, mostra a leitura; a ficha abre numa folha. */
import { useState } from 'react';
import { Areia, FolhaDaFigura, LeituraDaTerra, Pontos } from '@/components/altar/Geomancia';
import { FIGURAS, figuraPorCodigo, type FiguraDaTerra, type QuantasFiguras } from '@/lib/oraculo/figuras-da-terra';

export default function GeomanciaNoOraculo({ figuras, aoTerminar }: { figuras: readonly string[]; /** `noApp` quando os pontos foram riscados aqui. */ aoTerminar?: (figuras: string[], noApp: boolean) => void }) {
  const [quantas, setQuantas] = useState<QuantasFiguras>(1), [marcadas, setMarcadas] = useState<string[]>([]), [lendo, setLendo] = useState<FiguraDaTerra>();
  const marcar = (codigo: string) => { const agora = [...marcadas, codigo]; setMarcadas(agora); if (agora.length === quantas) aoTerminar?.(agora, false); };
  if (figuras.length) return <><LeituraDaTerra codigos={figuras} aoAbrir={setLendo} />{lendo && <FolhaDaFigura figura={lendo} aoFechar={() => setLendo(undefined)} />}</>;
  return <>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Quantas figuras">{([1, 4] as const).map(n => <button key={n} type="button" aria-pressed={quantas === n} onClick={() => { setQuantas(n); setMarcadas([]); }}>{n === 1 ? 'Uma figura' : 'O escudo, com quatro'}</button>)}</div>
    <p className="orac-nota">Risque cada faixa sem contar, tocando ou arrastando.</p>
    <Areia key={quantas} quantas={quantas} aoTerminar={codigos => aoTerminar?.(codigos, true)} />
    <details className="orac-ja-tirei"><summary>Já risquei no papel</summary>
      {quantas > 1 && <p className="orac-nota" role="status">{marcadas.length ? `${marcadas.map(codigo => figuraPorCodigo(codigo)!.nome).join(', ')}. ` : ''}Toque nas quatro, na ordem em que saíram.{marcadas.length > 0 && <> <button type="button" className="ds-elo" onClick={() => setMarcadas(marcadas.slice(0, -1))}>Desfazer a última</button></>}</p>}
      <div className="geo-escolher" role="group" aria-label="Figuras">{FIGURAS.map(item => <button key={item.id} type="button" aria-label={item.nome} onClick={() => marcar(item.codigo)}><Pontos codigo={item.codigo} /><small aria-hidden="true">{item.nome}</small></button>)}</div>
    </details>
  </>;
}
