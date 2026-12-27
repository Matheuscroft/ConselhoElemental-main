/** A escada das coisas, na ficha do Hermetismo: seis degraus que se tocam, um aberto por vez. `/altar?compendio=hermetismo&degrau=plantas` já abre nele. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DEGRAUS, TEXTOS_DA_ESCADA } from '@/lib/altar/guias/escada';

const SINAIS: Readonly<Record<string, ReactNode>> = {
  deus: <><circle cx={12} cy={12} r={4} />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M12 2V5.4" transform={`rotate(${i * 45} 12 12)`} />)}</>,
  anjos: <><circle cx={12} cy={5.5} r={2.2} /><path d="M12 9V20M12 10C8 6.5 4 7 2.5 9.5C4 15 8.5 16.5 12 15.5M12 10C16 6.5 20 7 21.5 9.5C20 15 15.5 16.5 12 15.5" /></>,
  gente: <><circle cx={12} cy={5} r={2.6} /><path d="M12 8V15M5.5 10.5L12 9.5L18.5 10.5M8 21.5L12 15L16 21.5" /></>,
  bichos: <><ellipse cx={12} cy={16} rx={4.6} ry={3.8} /><ellipse cx={5.4} cy={11} rx={1.7} ry={2.3} /><ellipse cx={9.6} cy={7} rx={1.7} ry={2.5} /><ellipse cx={14.4} cy={7} rx={1.7} ry={2.5} /><ellipse cx={18.6} cy={11} rx={1.7} ry={2.3} /></>,
  plantas: <path d="M12 21.5V9M12 14C7 14 4.5 11 4.5 6.5C9.5 6.5 12 9.5 12 14ZM12 11C12 6.5 14.5 3.5 19.5 3.5C19.5 8 17 11 12 11Z" />,
  pedras: <path d="M7 4H17L21.5 9.5L12 21L2.5 9.5ZM2.5 9.5H21.5M7 4L9 9.5L12 21L15 9.5L17 4" />,
};

export function EscadaDasCoisas() {
  const [params] = useSearchParams(), pedido = DEGRAUS.find(item => item.id === params.get('degrau')), lugar = useRef<HTMLElement>(null);
  const [id, setId] = useState(pedido?.id ?? 'gente'), degrau = DEGRAUS.find(item => item.id === id)!;
  useEffect(() => { if (pedido) lugar.current?.scrollIntoView({ block: 'start' }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <section ref={lugar} className="ds-moldura" aria-labelledby="escada-titulo">
    <h2 id="escada-titulo" className="ds-titulo-ornado">A escada das coisas</h2>
    <p>{TEXTOS_DA_ESCADA.abertura}</p>
    <div className="escada" role="group" aria-label="Escolher o degrau">{DEGRAUS.map((item, i) => <button key={item.id} type="button" aria-pressed={item.id === id} style={{ '--degrau': i } as CSSProperties} onClick={() => setId(item.id)}>
      <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{SINAIS[item.id]}</svg><span>{item.nome}</span>
    </button>)}</div>
    <div role="status" className="elemental-hoje">
      <h3>{degrau.nome}</h3><p className="altar-frase">{degrau.tema}</p>
      <dl><div><dt>O que se dizia</dt><dd>{degrau.diziam}</dd></div><div><dt>Em você</dt><dd>{degrau.emVoce}</dd></div><div><dt>Observe em você</dt><dd>{degrau.observe}</dd></div></dl>
      {degrau.atalho && <nav className="compendio-ligacoes" aria-label={`Mais sobre ${degrau.nome.toLowerCase()}`}><Link className="ds-elo" to={degrau.atalho.para}>{degrau.atalho.rotulo}</Link></nav>}
    </div>
    <dl><div><dt>De onde vem</dt><dd>{TEXTOS_DA_ESCADA.origem}</dd></div><div><dt>Até onde vai</dt><dd>{TEXTOS_DA_ESCADA.cuidado}</dd></div><div><dt>O que não está nela</dt><dd>{TEXTOS_DA_ESCADA.fora}</dd></div></dl>
    <p className="liceu-nota">{TEXTOS_DA_ESCADA.deOnde}</p>
    <p className="compendio-fontes"><a className="ds-elo" href={TEXTOS_DA_ESCADA.fonte.url} target="_blank" rel="noreferrer noopener">{TEXTOS_DA_ESCADA.fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a></p>
  </section>;
}
