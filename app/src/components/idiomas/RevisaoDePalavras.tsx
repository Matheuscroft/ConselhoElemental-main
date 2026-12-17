import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { Janela } from './pecas';
import { TelaCheia } from './TelaCheia';
import { tocarConquista, tocarPonto, vibrarDeLeve } from '@/lib/audio';
import type { Palavra } from '@/lib/idiomas/conveniencia';
import type { Idioma } from '@/lib/idiomas/idiomas';
import { DURATION } from '@/lib/motion/motion';
import { useAppStore } from '@/stores/appStore';

const reduzido = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Quanto a carta precisa andar para valer como resposta. */
const VALE = 96;

/** As palavras do dia numa fila fixa, uma carta por vez: toque para virar, arraste ou escolha. Não muda pontos. */
export function RevisaoDePalavras({ idioma, aberta, fila, aoFechar }: { idioma: Idioma; aberta: boolean; fila: readonly string[]; aoFechar: () => void }) {
  const [indice, setIndice] = useState(0), [virada, setVirada] = useState(false), [lembradas, setLembradas] = useState<readonly string[]>([]);
  const [puxada, setPuxada] = useState(0), [solta, setSolta] = useState(true), [saida, setSaida] = useState<1 | -1 | null>(null);
  const gesto = useRef<{ x: number; y: number; anda: boolean } | null>(null), arrastou = useRef(false), relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(relogio.current), []);
  const cartas = fila.map(id => (idioma.palavras ?? []).find(item => item.id === id)).filter((item): item is Palavra => !!item);
  const atual = cartas[indice], acabou = indice >= cartas.length, lingua = idioma.codigo ?? undefined;

  const responder = (lembrou: boolean) => {
    if (!atual || saida !== null) return;
    vibrarDeLeve(); tocarPonto('ar', lembrou ? 5 : 1);
    setSolta(true); setSaida(lembrou ? 1 : -1);
    relogio.current = setTimeout(() => {
      useAppStore.getState().revisarPalavra(idioma.id, atual.id, lembrou);
      if (lembrou) setLembradas(antes => [...antes, atual.id]);
      if (indice + 1 >= cartas.length) tocarConquista();
      setIndice(indice + 1); setVirada(false); setSaida(null); setPuxada(0);
    }, reduzido() ? 0 : DURATION.reveal);
  };
  const pegar = (evento: PointerEvent) => { arrastou.current = false; if (virada && saida === null) gesto.current = { x: evento.clientX, y: evento.clientY, anda: false }; };
  const puxar = (evento: PointerEvent) => {
    const g = gesto.current;
    if (!g) return;
    const dx = evento.clientX - g.x, dy = evento.clientY - g.y;
    if (!g.anda) { if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) return; g.anda = true; arrastou.current = true; evento.currentTarget.setPointerCapture(evento.pointerId); setSolta(false); }
    setPuxada(dx);
  };
  const largar = () => { const g = gesto.current; gesto.current = null; if (!g?.anda) return; setSolta(true); if (Math.abs(puxada) >= VALE) responder(puxada > 0); else setPuxada(0); };
  const x = saida !== null ? saida * 480 : puxada, esquecidas = cartas.filter(item => !lembradas.includes(item.id));

  return <TelaCheia aberta={aberta} aoFechar={aoFechar} titulo={`Rever palavras de ${idioma.nome}`} topo={<><p aria-live="polite">{acabou ? 'Revisão feita' : `${indice + 1} de ${cartas.length}`}</p>
    <span className="idi-trilho" aria-hidden="true">{cartas.map((item, i) => <i key={item.id} data-feito={i < indice ? '' : undefined} data-vez={i === indice ? '' : undefined} />)}</span></>}>
    {acabou ? <div className="idi-fim">{cartas.length <= 12 && <div className="idi-fim-janelas" aria-hidden="true">{cartas.map((item, i) => <span key={item.id} style={{ '--i': i } as React.CSSProperties}><Janela estado={lembradas.includes(item.id) ? 'domino' : 'nao-vi'} tamanho={26} /></span>)}</div>}<strong>{lembradas.length} de {cartas.length}</strong><p>{esquecidas.length ? 'O resto volta amanhã.' : 'Você lembrou de todas. Elas voltam mais tarde.'}</p>
      {esquecidas.length > 0 && <ul className="idi-lista">{esquecidas.map(item => <li key={item.id}><span><strong lang={lingua}>{item.termo}</strong><small>{item.traducao || 'Sem tradução'}</small></span></li>)}</ul>}
      <button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}>Concluir</button></div>
      : <div className="idi-revisao-palco" onKeyDown={evento => { if (virada && (evento.key === 'ArrowRight' || evento.key === 'ArrowLeft')) { evento.preventDefault(); responder(evento.key === 'ArrowRight'); } }}>
        <div className="idi-baralho">
          {[3, 2, 1].filter(passo => indice + passo < cartas.length).map(passo => <i key={indice + passo} className="idi-carta-fundo" style={{ '--p': passo, '--lado': passo % 2 ? 1 : -1 } as React.CSSProperties} aria-hidden="true" />)}
          {atual && <div key={atual.id} className="idi-carta-gesto" data-solta={solta ? '' : undefined} style={{ translate: `${x}px`, rotate: `${x / 26}deg`, opacity: saida !== null ? 0 : 1 }} onPointerDown={pegar} onPointerMove={puxar} onPointerUp={largar} onPointerCancel={largar}>
            <button type="button" className="idi-carta" data-virada={virada ? '' : undefined} aria-label={virada ? `${atual.termo}: ${atual.traducao || 'sem tradução'}. Esconder` : `${atual.termo}. Mostrar a tradução`} onClick={() => { if (arrastou.current) { arrastou.current = false; return; } vibrarDeLeve(); setVirada(v => !v); }}>
              <span className="idi-carta-face" aria-hidden="true"><strong lang={lingua}>{atual.termo}</strong><small>Toque para virar</small></span>
              <span className="idi-carta-face" data-verso="" aria-hidden="true"><small lang={lingua}>{atual.termo}</small><strong>{atual.traducao || 'Sem tradução'}</strong>{atual.exemplo && <em lang={lingua}>{atual.exemplo}</em>}</span>
            </button>
            {puxada !== 0 && <span className="idi-carta-sinal" data-sim={puxada > 0 ? '' : undefined} style={{ opacity: Math.min(1, Math.abs(puxada) / VALE) }} aria-hidden="true">{puxada > 0 ? <Check size={22} /> : <RotateCcw size={22} />}{puxada > 0 ? 'Lembrei' : 'Ainda não'}</span>}
          </div>}
        </div>
        <footer className="idi-cheia-pe">{virada ? <div className="idi-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder(false)}>Ainda não</button><button type="button" className="ds-botao" data-tipo="primario" onClick={() => responder(true)}>Lembrei</button></div>
          : <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setVirada(true)}>Mostrar</button>}
          <p className="idi-nota">{virada ? 'Ou arraste a carta para o lado do botão.' : 'Tente lembrar antes de virar.'}</p></footer>
      </div>}
  </TelaCheia>;
}
