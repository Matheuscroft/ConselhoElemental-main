import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { formatTime } from '@/constants';
import { apagarRelogio, chaveDoRelogio, lerRelogios, ligarRelogio, pausarRelogio, segundosDoRelogio, type Relogio, type Relogios } from '@/lib/atelie/relogios';

/** O mesmo formato em todos os cronômetros do app: 09:03, 1:23:01. */
export const relogio = (segundos: number) => formatTime(Math.max(0, Math.floor(segundos)));

const CHAVE = 'atelie:relogios';
const buscar = (): Relogios => { try { return lerRelogios(localStorage.getItem(CHAVE)); } catch { return {}; } };
let todos: Relogios | null = null;
const ouvintes = new Set<() => void>();
const agoraTodos = () => (todos ??= buscar());
const avisar = () => ouvintes.forEach(ouvinte => ouvinte());
const trocar = (novos: Relogios) => {
  if (novos === todos) return;
  todos = novos;
  try { if (Object.keys(novos).length) localStorage.setItem(CHAVE, JSON.stringify(novos)); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: o relógio segue na tela */ }
  avisar();
};
const deOutraAba = (evento: StorageEvent) => { if (evento.key === CHAVE || evento.key === null) { todos = null; avisar(); } };
const assinar = (ouvinte: () => void) => {
  if (!ouvintes.size) window.addEventListener('storage', deOutraAba);
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); if (!ouvintes.size) window.removeEventListener('storage', deOutraAba); };
};

/** Todos os relógios guardados, para dizer o que ficou em andamento. */
export const useRelogios = () => useSyncExternalStore(assinar, agoraTodos, agoraTodos);

/** Uma arte tirada leva os relógios dela. */
export const esquecerRelogios = (arteId: string) => trocar((['sessao', 'blocos', 'croqui'] as const).reduce((mapa, tipo) => apagarRelogio(mapa, chaveDoRelogio(tipo, arteId)), agoraTodos()));

/** Um relógio do Ateliê, guardado no aparelho: fechar a janela não perde o tempo, e ele continua até ser pausado. */
export function useRelogio(chave: string) {
  const guardado = useRelogios()[chave] as Relogio | undefined, rodando = guardado?.desde != null;
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => { if (!rodando) return; const passo = window.setInterval(() => setAgora(Date.now()), 500); return () => window.clearInterval(passo); }, [rodando]);
  const segundos = segundosDoRelogio(guardado, agora);
  return {
    segundos, rodando, guardado,
    /** Os segundos deste instante, para registrar sem esperar o próximo passo. */ lerAgora: () => segundosDoRelogio(agoraTodos()[chave], Date.now()),
    ligar: () => { setAgora(Date.now()); trocar(ligarRelogio(agoraTodos(), chave, Date.now())); },
    pausar: () => { setAgora(Date.now()); trocar(pausarRelogio(agoraTodos(), chave, Date.now())); },
    zerar: () => trocar(apagarRelogio(agoraTodos(), chave)),
    /** Volta a zero e guarda os blocos ou as poses para a próxima. */ recomecar: () => { const antes = agoraTodos()[chave]; if (antes) trocar({ ...agoraTodos(), [chave]: { ...antes, antes: 0, desde: null } }); },
    /** Guarda junto o que foi escolhido (atividade, blocos, poses). */ anotar: (extra: Partial<Omit<Relogio, 'antes' | 'desde'>>) => trocar({ ...agoraTodos(), [chave]: { ...(agoraTodos()[chave] ?? { antes: 0, desde: null }), ...extra } }),
  };
}

/** O sino das trocas. O iPhone só deixa tocar o que foi aberto por um toque: `preparar` vai no botão de começar. */
export function useSino() {
  const contexto = useRef<AudioContext | null>(null);
  useEffect(() => () => { void contexto.current?.close(); contexto.current = null; }, []);
  const preparar = () => {
    const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!contexto.current && Classe) contexto.current = new Classe();
    if (contexto.current?.state === 'suspended') void contexto.current.resume();
  };
  const tocar = (hz: number, duracao = .9) => {
    const som = contexto.current; if (!som || som.state !== 'running') return;
    for (const [vezes, volume] of [[1, .3], [2.76, .1]] as const) {
      const oscilador = som.createOscillator(), ganho = som.createGain(), quando = som.currentTime;
      oscilador.frequency.value = hz * vezes; ganho.gain.setValueAtTime(volume, quando); ganho.gain.exponentialRampToValueAtTime(.001, quando + duracao);
      oscilador.connect(ganho).connect(som.destination); oscilador.start(quando); oscilador.stop(quando + duracao + .02);
    }
  };
  return { preparar, tocar };
}
