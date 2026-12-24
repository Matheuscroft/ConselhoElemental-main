/** O fundo vivo do ritual. Sem WebGL fica a cor de cada cena, que está na folha de estilo. */
import { useEffect, useRef } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { voltaDaLua, type Cena, type CenaId } from '@/lib/altar/cena';
import { montarCena, type CenaViva } from './cena-ritual';

/** `sopro`: de -1 (vazio) a 1 (cheio), na respiração guiada. `luzes`: o que se junta no fecho; vale o da entrada. */
export function CenaDoRitual({ cena, luzes, sopro }: { cena: Cena; luzes: readonly CenaId[]; sopro: number }) {
  const lugar = useRef<HTMLDivElement>(null), viva = useRef<CenaViva | null>(null), parado = useMotionPreference(), [hemisferio] = useHemisphereView(), sul = hemisferio === 'south', inicio = useRef({ cena, luzes });
  useEffect(() => { inicio.current = { cena, luzes }; });
  useEffect(() => {
    const caixa = lugar.current!, tela = document.createElement('canvas'), palco = caixa.parentElement!;
    caixa.append(tela);
    viva.current = montarCena(tela, { luzes: inicio.current.luzes, lua: sul ? 1 - voltaDaLua(Date.now()) : voltaDaLua(Date.now()), parado, aoPerder: () => { viva.current = null; tela.remove(); } });
    if (!viva.current) tela.remove(); else viva.current.ir(inicio.current.cena.id, inicio.current.cena.apagada);
    const tocar = (evento: PointerEvent) => viva.current?.tocar(evento.clientX, evento.clientY);
    palco.addEventListener('pointerdown', tocar);
    return () => { palco.removeEventListener('pointerdown', tocar); viva.current?.desmontar(); viva.current = null; tela.remove(); };
  }, [parado, sul]);
  useEffect(() => { viva.current?.ir(cena.id, cena.apagada); }, [cena.id, cena.apagada]);
  useEffect(() => { viva.current?.sopro(sopro); }, [sopro]);
  return <div ref={lugar} className="altar-ritual-cena" aria-hidden="true" />;
}
