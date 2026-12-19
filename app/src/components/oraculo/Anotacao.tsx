import { useEffect, useRef, useState } from 'react';
import { LIMITES } from '@/lib/oraculo/leitura';

const ESPERA_PARA_GRAVAR = 800;

/** Grava sozinha: depois de uma pausa na digitação, ao sair do campo, da tela ou do app. */
export function Anotacao({ rotulo, valor = '', aoMudar, linhas = 2 }: { rotulo: string; valor?: string; aoMudar: (texto: string) => void; linhas?: number }) {
  const [texto, setTexto] = useState(valor);
  const gravar = () => { if (texto.trim() !== valor) aoMudar(texto); };
  useEffect(() => {
    if (texto.trim() === valor) return undefined;
    const espera = setTimeout(() => aoMudar(texto), ESPERA_PARA_GRAVAR);
    return () => clearTimeout(espera);
  }, [texto, valor, aoMudar]);
  const pendente = useRef<(() => void) | null>(null);
  useEffect(() => { pendente.current = texto.trim() === valor ? null : () => aoMudar(texto); });
  useEffect(() => {
    const gravarPendente = () => { pendente.current?.(); pendente.current = null; };
    const aoEsconder = () => { if (document.visibilityState === 'hidden') gravarPendente(); };
    document.addEventListener('visibilitychange', aoEsconder);
    return () => { document.removeEventListener('visibilitychange', aoEsconder); gravarPendente(); };
  }, []);
  return <label className="orac-campo ds-campo"><span>{rotulo}</span>
    <textarea rows={linhas} maxLength={LIMITES.anotacao} value={texto} onChange={event => setTexto(event.target.value)} onBlur={gravar} /></label>;
}
