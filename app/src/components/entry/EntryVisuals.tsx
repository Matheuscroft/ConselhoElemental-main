import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArcaneIcon, ElementIcon } from '@/components/elemental/ArcaneIcon';
import { FundoSantuario } from '@/components/entry/FundoSantuario';
import { ORDEM_DO_ALTAR } from '@/lib/sanctuary/altar';
import type { ElementId } from '@/types';
// This path loads the foundation but not the motion tokens nor the button that debuts in the entry.
import '@/styles/elemental-motion.css';
import '@/styles/botao-ceu.css';
import './entry.css';
import './cena-de-entrada.css';

/** De quanto em quanto um elemento passa a vez ao outro enquanto a conta abre, em milissegundos. */
const VEZ = 720;

/**
 * A moldura do acesso e da recuperação: o mesmo altar das boas-vindas atrás, a noite subindo até a altura do texto e o
 * conteúdo pousado embaixo. Com `abrindo`, os quatro elementos acendem um depois do outro em volta do mago: é a espera
 * acontecendo na própria pintura, sem barra inventada.
 */
export function CenaDeEntrada({ modo, abrindo = false, children }: { modo: string; abrindo?: boolean; children: ReactNode }) {
  const cenaRef = useRef<HTMLDivElement>(null);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (!abrindo) return;
    const relogio = window.setInterval(() => setVez((v) => v + 1), VEZ);
    return () => window.clearInterval(relogio);
  }, [abrindo]);
  const elemento = ORDEM_DO_ALTAR[vez % ORDEM_DO_ALTAR.length];
  return <div className="entrada" data-botao="ceu" data-modo={modo} data-abrindo={abrindo || undefined} ref={cenaRef}>
    <FundoSantuario cenaRef={cenaRef} enquadre="alto" chegada={false} foco={abrindo ? elemento : null} />
    {children}
  </div>;
}

/** Um recado escrito pelo app: "e-mail" fica inteiro na linha, sem quebrar no hífen. Uma peça só, porque o quadro é uma grade. */
export function Recado({ children }: { children: string }) {
  return <span>{children.split(/(e-mail)/i).map((parte, i) => i % 2 ? <span key={i} className="entrada-inteira">{parte}</span> : parte)}</span>;
}

export function EntryBrand() {
  return <a className="entry-brand" href="/?progresso=inicio" aria-label="Conselho Elemental — início">
    <ArcaneIcon name="santuario" size={34} />
    <span>Conselho<span>Elemental</span></span>
  </a>;
}

/** Existing artwork; a quiet introduction, with no artificial progress or animation loop. */
export function EntryArtwork({ welcome = false, elements: showElements = true }: { welcome?: boolean; elements?: boolean }) {
  const elements: ElementId[] = ['terra', 'fogo', 'agua', 'ar'];
  return <aside className={`entry-artwork ${welcome ? 'entry-artwork-welcome' : ''}`} aria-label="Os quatro elementos da sua jornada">
    <div className="entry-portrait" aria-hidden="true">
      <div className="entry-halo" />
      <img className="entry-character" src="/sanctuary/elemental-body-v1.png" alt="" loading={welcome ? 'eager' : 'lazy'} width={296} height={420} />
      {elements.map(element => <img className={`entry-orb entry-orb-${element}`} key={element} src={`/sanctuary/elements/${element}-v1.webp`} alt="" loading={welcome ? 'eager' : 'lazy'} width={88} height={88} />)}
    </div>
    {showElements && <dl className="entry-elements">
      {elements.map((element, index) => <div key={element} style={{ color: `var(--element-${element})` }}>
        <dt><ElementIcon element={element} size={20} />{['Terra', 'Fogo', 'Água', 'Ar'][index]}</dt>
        <dd>{['Sua base', 'Sua iniciativa', 'Suas conexões', 'Seu conhecimento'][index]}</dd>
      </div>)}
    </dl>}
  </aside>;
}
