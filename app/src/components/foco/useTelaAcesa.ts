import { useEffect } from 'react';

/** Mantém a tela acesa enquanto `ligada`. É só um pedido: se o aparelho negar, a vida segue. */
export function useTelaAcesa(ligada: boolean) {
  useEffect(() => {
    if (!ligada || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let sentinela: WakeLockSentinel | null = null;
    let ativo = true;
    const pedir = async () => {
      try {
        const obtida = await navigator.wakeLock.request('screen');
        if (ativo) sentinela = obtida; else void obtida.release().catch(() => undefined);
      } catch { /* the device or the battery said no */ }
    };
    const aoVoltar = () => { if (document.visibilityState === 'visible' && (!sentinela || sentinela.released)) void pedir(); };
    void pedir();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
      void sentinela?.release().catch(() => undefined);
    };
  }, [ligada]);
}
