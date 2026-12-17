import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { vibrarDeLeve } from '@/lib/audio';
import { ESTADOS_DO_TOPICO, type EstadoDoTopico } from '@/lib/idiomas/idiomas';

/** Uma janela da torre: a mesma figura na torre, nas listas e nas escolhas. */
export function Janela({ estado, tamanho = 16 }: { estado: EstadoDoTopico; tamanho?: number }) {
  return <svg className="idi-janela" data-estado={estado} viewBox="0 0 16 26" width={tamanho} height={tamanho * 1.625} aria-hidden="true" focusable="false">
    <path d="M1.5 25V11Q2 5.4 8 1.4 14 5.4 14.5 11V25Z" /><path className="idi-caixilho" d="M8 2V25M1.5 14H14.5" /></svg>;
}

/** Escolhas por toque. `unica` vale como rádio; sem ela, cada uma liga e desliga. */
export function Fichas<T extends string>({ itens, ligadas, aoTocar, rotulo, unica = false, rolar = false, children }: {
  itens: ReadonlyArray<{ id: T; nome: ReactNode }>; ligadas: readonly T[]; aoTocar: (id: T) => void; rotulo: string; unica?: boolean; rolar?: boolean; children?: ReactNode;
}) {
  return <div className="idi-fichas" data-rolar={rolar ? '' : undefined} data-curtas={unica && !children && itens.length > 3 && itens.length < 8 && itens.every(item => typeof item.nome === 'string' && item.nome.length < (itens.length < 7 ? 6 : 4)) ? '' : undefined} role="group" aria-label={rotulo}>
    {itens.map(item => { const ligada = ligadas.includes(item.id); return <button key={item.id} type="button" aria-pressed={ligada} onClick={() => { vibrarDeLeve(); aoTocar(item.id); }}>
      {ligada && !unica && <Check size={16} aria-hidden="true" />}{item.nome}</button>; })}{children}</div>;
}

/** Os quatro estados de um tópico, cada um com a sua janela. */
export function EscolhaDoEstado({ estado, aoMudar, rotulo }: { estado: EstadoDoTopico | null; aoMudar: (estado: EstadoDoTopico) => void; rotulo: string }) {
  return <div className="idi-estados" role="group" aria-label={rotulo}>{ESTADOS_DO_TOPICO.map(item => <button key={item.id} type="button" aria-pressed={estado === item.id} data-estado={item.id} onClick={() => { vibrarDeLeve(); aoMudar(item.id); }}>
    <Janela estado={item.id} tamanho={18} /><span>{item.nome}</span></button>)}</div>;
}
