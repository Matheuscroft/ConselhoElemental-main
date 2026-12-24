import { useContext, useEffect } from 'react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { EVENTO_DOS_AVISOS } from '@/lib/push/dormir';
import { avisosConfigurados, enviarAvisos, estadoDoPush, pushSuportado } from '@/lib/push/push-client';
import { useAppStore } from '@/stores/appStore';

const AO_ABRIR_MS = 8000;
const DEPOIS_DE_MUDAR_MS = 3000;

/**
 * Mantém no servidor a agenda de avisos deste aparelho, em qualquer tela: ao abrir o app, quando algo muda e quando ele volta à
 * frente ou vai para o fundo. Não desenha nada e não faz nada enquanto os avisos estão desligados neste aparelho.
 */
export function AgendaDosAvisos() {
  const conta = useContext(AccountConnectionContext)?.account ?? null;
  useEffect(() => {
    if (!conta || !avisosConfigurados() || !pushSuportado()) return;
    let espera = 0, ultima = '', parou = false, enviando = false, deNovo = false;
    const enviar = async () => {
      window.clearTimeout(espera); espera = 0;
      if (enviando) { deNovo = true; return; }
      enviando = true;
      try {
        if (await estadoDoPush() !== 'ligado') { ultima = ''; return; }
        const { agendaDoAparelho } = await import('./agenda-do-aparelho');
        const agenda = agendaDoAparelho(), assinatura = JSON.stringify(agenda.rotas);
        if (parou || assinatura === ultima) return;
        await enviarAvisos(conta, agenda);
        ultima = assinatura;
      } catch { /* sem rede: a próxima mudança ou a próxima abertura tenta de novo */ }
      finally { enviando = false; if (deNovo && !parou) { deNovo = false; marcar(); } }
    };
    // Uma espera já marcada não é adiada: muitas mudanças seguidas viram um envio só, sem ficar para nunca.
    const marcar = (ms = DEPOIS_DE_MUDAR_MS) => { if (!espera) espera = window.setTimeout(() => void enviar(), ms); };
    const mudou = () => marcar();
    const aoTrocar = () => { if (document.visibilityState === 'visible') marcar(); else if (espera) void enviar(); };
    marcar(AO_ABRIR_MS);
    const soltar = useAppStore.subscribe(mudou);
    window.addEventListener(EVENTO_DOS_AVISOS, mudou);
    document.addEventListener('visibilitychange', aoTrocar);
    return () => {
      parou = true; window.clearTimeout(espera); soltar();
      window.removeEventListener(EVENTO_DOS_AVISOS, mudou); document.removeEventListener('visibilitychange', aoTrocar);
    };
  }, [conta]);
  return null;
}
