import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { esquecerPulso, registrarPulso, type PulsoDoMago } from '@/lib/personagem/pulso';
import { chaveDoRetrato, desisteDoRetrato, estadoDoRetrato, guardaRetrato, type ComDetalhes } from '@/lib/personagem/retrato';
import type { Palco } from '@/lib/personagem3d/palco';
import type { Quadro } from '@/lib/personagem3d/quadros';
import { useRetrato } from './useRetrato';
import './mago.css';

interface Props {
  escolhas: ComDetalhes;
  quadro: Quadro;
  rotulo: string;
  className?: string;
  /** A tela em volta conduz o corpo (Santuário). Sem isto, a pessoa é vista livremente: girar, chegar perto, olhar de cima. */
  junto?: boolean;
}

/** Largura do contorno que os orbes leem. A foto tem três vezes mais. */
const CONTORNO = 260;
/** Quanto cada toque no botão chega perto. */
const PASSO = 1.8;

/**
 * A pessoa criada em 3D, viva: o mesmo modelo da criação, sem fundo, na pose do lugar. A foto guardada aparece enquanto ele
 * acorda. Se o aparelho não conseguir, `useRetrato` passa a dizer `null` e a tela volta para o `Mago`.
 */
export function Figura({ escolhas, quadro, rotulo, className, junto = false }: Props) {
  const alvo = useRef<HTMLDivElement>(null), palco = useRef<Palco | null>(null);
  const [vivo, setVivo] = useState(false), [perto, setPerto] = useState(1);
  const retrato = useRetrato(escolhas, quadro), foto = retrato && retrato !== 'fazendo' ? retrato.url : null;
  const chave = chaveDoRetrato(escolhas, quadro);

  useEffect(() => {
    const no = alvo.current;
    if (!no || !chave) return;
    let montado = true, p: Palco | null = null;
    const pequena = document.createElement('canvas'), g = pequena.getContext('2d', { willReadFrequently: true });
    const contornos = new Map<number, NonNullable<PulsoDoMago['contorno']>>();
    const pulso: PulsoDoMago = { t: 0, giroY: 0 };
    const desiste = () => { if (montado) desisteDoRetrato(chave); };
    void Promise.all([import('@/lib/personagem3d/palco'), import('@/lib/personagem3d/opcoes')]).then(async ([{ Palco: Classe }, { fichaInicial }]) => {
      if (!montado) return;
      const ficha = fichaInicial(escolhas);
      p = palco.current = new Classe(no, {
        aoFalhar: desiste,
        aoAproximar: (k) => { if (montado) setPerto(k); },
        aoInclinar: (abre, sobe) => {
          no.parentElement?.style.setProperty('--chao-abre', abre.toFixed(3));
          no.parentElement?.style.setProperty('--chao-sobe', `${-sobe.toFixed(1)}px`);
        },
        aoMontar: (montando) => { if (!montando && montado) setVivo(true); },
        ...(junto && g ? {
          aoVirar: (passo, tela, c) => {
            const ja = contornos.get(passo);
            if (ja) { pulso.contorno = ja; return false; }
            const w = CONTORNO, h = Math.round((w * c.h * tela.height) / (c.w * tela.width));
            if (pequena.width !== w || pequena.height !== h) { pequena.width = w; pequena.height = h; }
            g.clearRect(0, 0, w, h);
            g.drawImage(tela, c.x * tela.width, c.y * tela.height, c.w * tela.width, c.h * tela.height, 0, 0, w, h);
            const px = g.getImageData(0, 0, w, h).data, alfa = new Uint8Array(w * h);
            for (let i = 0; i < alfa.length; i++) alfa[i] = px[i * 4 + 3];
            contornos.set(passo, pulso.contorno = { alfa, w, h });
            return true;
          },
        } : {}),
      }, { quadro, junto, olhaEm: junto ? no.closest<HTMLElement>('.ep-orbit') ?? no : undefined });
      pulso.empurra = (rad) => p?.empurra(rad);
      if (junto) registrarPulso(no, pulso);
      await p.mostraFicha(ficha);
      if (!montado || estadoDoRetrato(chave) !== 'fazendo') return;
      const nova = await p.fotografa(ficha, quadro);
      if (nova) guardaRetrato(chave, nova);
    }).catch(desiste);
    return () => { montado = false; setVivo(false); setPerto(1); esquecerPulso(no); palco.current = null; p?.fim(); };
    // a chave resume a pessoa inteira
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, quadro, junto]);

  const teclas = (e: KeyboardEvent) => {
    const p = palco.current;
    if (!p || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') p.gira(-0.35);
    else if (e.key === 'ArrowRight') p.gira(0.35);
    else if (e.key === 'Home') p.frente();
    else if (e.key === '+' || e.key === '=') p.vezes(PASSO);
    else if (e.key === '-') p.vezes(1 / PASSO);
    // por inteiro, as setas de cima e de baixo continuam rolando a página
    else if (!((e.key === 'ArrowUp' || e.key === 'ArrowDown') && p.percorre(e.key === 'ArrowUp' ? 0.2 : -0.2))) return;
    e.preventDefault();
  };
  const pessoa = (
    <div ref={alvo} className={`pessoa-viva ${className ?? ''}`} data-quadro={quadro} data-vivo={vivo || undefined} data-junto={junto || undefined} data-perto={perto > 1 || undefined} role="img" aria-label={rotulo} {...(junto ? {} : { tabIndex: 0, onKeyDown: teclas })}>
      {foto ? <img src={foto} alt="" draggable={false} /> : null}
    </div>
  );
  if (junto) return pessoa;
  return <>
    {pessoa}
    <div className="pessoa-viva-lentes" role="group" aria-label="Distância" hidden={!vivo}>
      <button type="button" className="ds-botao" data-tipo="secundario" data-curto aria-label="Chegar perto" disabled={perto >= 5} onClick={() => palco.current?.vezes(PASSO)}><ZoomIn aria-hidden="true" /></button>
      <button type="button" className="ds-botao" data-tipo="secundario" data-curto aria-label="Afastar" disabled={perto <= 1} onClick={() => palco.current?.vezes(1 / PASSO)}><ZoomOut aria-hidden="true" /></button>
    </div>
  </>;
}
