import { useEffect, useState, type CSSProperties } from 'react';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { CycleSigil } from '@/components/cycles/CycleSigil';
import { Contagem } from '@/components/motion/Contagem';
import type { ElementId } from '@/types';
import './treino-uau.css';

const FAISCAS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/**
 * The flourish for a finished session: the element's sigil lights, a ring of
 * sparks leaves it and the XP counts up. It is only the face of the receipt
 * that already exists below it; the reward is computed elsewhere. Opening an
 * old summary from the history shows the same seal, still (`fresca` false).
 */
const NOMES: Record<ElementId, string> = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar' };

export function TreinoCelebracao({ elemento = 'terra', xp, fresca, formatarXp, detalhe, recordes = 0, partes }: {
  elemento?: ElementId;
  /** Real XP of the session, or null when there is none to show. */
  xp: number | null;
  fresca: boolean;
  /** Same formatter the receipt uses, so both read alike. */
  formatarXp: (valor: number) => string;
  detalhe?: string;
  /** Records broken in this session; only counted, the list stays in its own card. */
  recordes?: number;
  /** Luta praticada com o elemento (ADR-031): para onde foram os pontos. */
  partes?: readonly { elementId: ElementId; xp: number }[];
}) {
  // Counted in tenths so one decimal of XP is never rounded away.
  const final = xp === null ? 0 : Math.round(xp * 10);
  const [alvo, setAlvo] = useState(0);
  useEffect(() => {
    const quadro = requestAnimationFrame(() => setAlvo(final));
    return () => cancelAnimationFrame(quadro);
  }, [final]);
  const mostrar = fresca ? alvo : final;

  const ganhou = xp !== null && xp > 0;
  const apoio = recordes > 0
    ? (recordes === 1 ? 'E uma marca nova para guardar.' : `E ${recordes} marcas novas para guardar.`)
    : partes ? 'A Terra guarda o treino; o resto foi com você.' : ganhou ? 'Cada bloco concluído fortalece a Terra em você.' : 'Sessão registrada no seu histórico.';

  return <section className="treino-celebra ds-pane treino-entra" data-element={elemento} data-fresca={fresca} aria-label="Treino concluído">
    <span className="treino-celebra-selo" aria-hidden="true">
      {fresca && <span className="treino-celebra-anel" />}
      {fresca && FAISCAS.map((i) => <i key={i} style={{ '--faisca': i } as CSSProperties} />)}
      <CycleSigil element={elemento} size="card" filled />
    </span>
    <h2 className="treino-celebra-titulo">Treino concluído</h2>
    {ganhou && <p className="treino-celebra-xp">
      <span className="treino-celebra-xp-valor">+{fresca ? <Contagem valor={mostrar} beat="conjure" formatar={(valor) => formatarXp(valor / 10)} /> : formatarXp(xp)}</span>
      <span className="treino-celebra-xp-rotulo">XP</span>
    </p>}
    {ganhou && <ul className="treino-celebra-chips" aria-label="Elementos ganhos">
      {(partes ?? [{ elementId: elemento, xp }]).map((parte) => <li key={parte.elementId} data-element={parte.elementId}><ElementIcon element={parte.elementId} size={22} />{NOMES[parte.elementId]} +{formatarXp(parte.xp)}</li>)}
    </ul>}
    <p className="treino-celebra-nota">{apoio}</p>
    {detalhe && <p className="treino-celebra-nota">{detalhe}</p>}
  </section>;
}
