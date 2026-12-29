/** O marcador das páginas longas do Altar: diz em que parte a pessoa está e abre a lista das partes. As partes são os títulos da própria página. Não guarda nada nem muda o endereço. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Folha } from '@/components/ui/Folha';
import './indice-da-pagina.css';

/** Abaixo disto a página se lê sem ajuda. */
const PARTES_MINIMAS = 3, TELAS_MINIMAS = 3.5;
/** A altura da barra do alto, com folga: a parte conta como aberta quando o título passa daqui. */
const LINHA = 150;
interface Parte { titulo: string; no: HTMLElement }

const partesDaPagina = (): Parte[] => [...document.querySelectorAll<HTMLElement>('.compendio-ficha h2.ds-titulo-ornado')]
  .filter(no => no.offsetParent && !no.closest('details:not([open])')).map(no => ({ titulo: no.textContent?.trim() ?? '', no })).filter(parte => parte.titulo);

export function IndiceDaPagina() {
  const [lugar, setLugar] = useState<{ nomes: string[]; atual: number; lido: number } | null>(null), [aberto, setAberto] = useState(false), espera = useRef(0), parado = useMotionPreference();

  useEffect(() => {
    const medir = () => {
      espera.current = 0;
      const partes = partesDaPagina(), alto = document.documentElement.scrollHeight, tela = window.innerHeight;
      const atual = partes.filter(({ no }) => no.getBoundingClientRect().top < LINHA).length - 1;
      if (partes.length < PARTES_MINIMAS || alto < tela * TELAS_MINIMAS || atual < 0) { setLugar(null); return; }
      const lido = Math.round(Math.min(1, window.scrollY / Math.max(1, alto - tela)) * 50) / 50, nomes = partes.map(parte => parte.titulo);
      setLugar(antes => antes && antes.atual === atual && antes.lido === lido && antes.nomes.join() === nomes.join() ? antes : { nomes, atual, lido });
    };
    const pedir = () => { if (!espera.current) espera.current = window.requestAnimationFrame(medir); };
    pedir();
    window.addEventListener('scroll', pedir, { passive: true }); window.addEventListener('resize', pedir);
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); window.cancelAnimationFrame(espera.current); espera.current = 0; };
  }, []);

  const ir = (indice: number) => {
    setAberto(false);
    // Espera a folha fechar: enquanto está aberta, ela prende a rolagem da página.
    window.setTimeout(() => {
      const no = partesDaPagina()[indice]?.no;
      if (!no) return;
      no.style.scrollMarginBlockStart = '96px'; no.scrollIntoView({ block: 'start', behavior: parado ? 'instant' : 'smooth' });
      no.tabIndex = -1; no.focus({ preventScroll: true });
    }, parado ? 0 : 260);
  };

  if (!lugar) return null;
  const { nomes, atual, lido } = lugar;
  return <>
    <button type="button" className="indice-marcador" style={{ '--lido': lido } as CSSProperties} aria-haspopup="dialog" aria-label={`Nesta página: ${nomes[atual]}, parte ${atual + 1} de ${nomes.length}. Ver todas.`} onClick={() => setAberto(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="9" pathLength={1} /><path d="M12 8.6 15.4 12 12 15.4 8.6 12Z" /></svg>
      <span>{nomes[atual]}</span><small>{atual + 1}/{nomes.length}</small>
    </button>
    {aberto && <Folha titulo="Nesta página" descricao="Toque para ir direto a uma parte." aoFechar={() => setAberto(false)} className="indice-folha">
      <ol>{nomes.map((nome, i) => <li key={`${i}-${nome}`}><button type="button" aria-current={i === atual ? 'true' : undefined} data-lida={i < atual || undefined} onClick={() => ir(i)}><i aria-hidden="true" /><span>{nome}</span>{i === atual && <small>Você está aqui</small>}</button></li>)}</ol>
    </Folha>}
  </>;
}
