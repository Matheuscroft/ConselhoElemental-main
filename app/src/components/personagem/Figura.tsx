import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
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
  /** A tela em volta conduz o corpo (Santuário). Sem isto, o dedo e as setas giram a pessoa livremente. */
  junto?: boolean;
}

/** Largura do contorno que os orbes leem. A foto tem três vezes mais. */
const CONTORNO = 260;

/**
 * A pessoa criada em 3D, viva: o mesmo modelo da criação, sem fundo, na pose do lugar. A foto guardada aparece enquanto ele
 * acorda. Se o aparelho não conseguir, `useRetrato` passa a dizer `null` e a tela volta para o `Mago`.
 */
export function Figura({ escolhas, quadro, rotulo, className, junto = false }: Props) {
  const alvo = useRef<HTMLDivElement>(null), palco = useRef<Palco | null>(null);
  const [vivo, setVivo] = useState(false);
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
    return () => { montado = false; setVivo(false); esquecerPulso(no); palco.current = null; p?.fim(); };
    // a chave resume a pessoa inteira
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, quadro, junto]);

  const teclas = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') palco.current?.gira(-0.35);
    else if (e.key === 'ArrowRight') palco.current?.gira(0.35);
    else if (e.key === 'Home') palco.current?.frente();
    else return;
    e.preventDefault();
  };
  return (
    <div ref={alvo} className={`pessoa-viva ${className ?? ''}`} data-quadro={quadro} data-vivo={vivo || undefined} data-junto={junto || undefined} role="img" aria-label={rotulo} {...(junto ? {} : { tabIndex: 0, onKeyDown: teclas })}>
      {foto ? <img src={foto} alt="" draggable={false} /> : null}
    </div>
  );
}
