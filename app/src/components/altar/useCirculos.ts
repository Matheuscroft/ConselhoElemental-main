import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { buscarCirculos, type Circulo } from '@/lib/altar/circulos';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';

/** Só neste aparelho: diz se vale perguntar ao servidor pelo próximo encontro na aba Hoje. Não guarda nome nem nada do círculo. */
const CHAVE = 'altar-em-grupo';
export const participaDeCirculo = () => { try { return localStorage.getItem(CHAVE) === 'sim'; } catch { return false; } };
const lembrar = (sim: boolean) => { try { if (sim) localStorage.setItem(CHAVE, 'sim'); else localStorage.removeItem(CHAVE); } catch { /* fica sem o atalho */ } };

/** Os círculos da conta aberta, lidos do servidor ao abrir e ao voltar para a tela. Nada fica gravado no aparelho. */
export function useCirculos(ativo = true) {
  const conta = useContext(AccountConnectionContext)?.account ?? null, [circulos, setCirculos] = useState<Circulo[] | null>(null), [erro, setErro] = useState(''), vez = useRef(0);
  // Só a última pergunta vale: uma resposta atrasada não volta a tela no tempo.
  const recarregar = useCallback((): Promise<void> => {
    if (!conta) return Promise.resolve();
    const minha = ++vez.current;
    return buscarCirculos(conta).then(
      lidos => { if (minha === vez.current) { setCirculos(lidos); setErro(''); lembrar(lidos.length > 0); } },
      falha => { if (minha === vez.current) setErro(falha instanceof Error ? falha.message : 'Não deu certo agora.'); });
  }, [conta]);
  useEffect(() => {
    if (!ativo || !conta) return;
    void recarregar();
    const voltar = () => { if (document.visibilityState === 'visible') void recarregar(); };
    document.addEventListener('visibilitychange', voltar);
    return () => document.removeEventListener('visibilitychange', voltar);
  }, [ativo, conta, recarregar]);
  return { conta, circulos, erro, recarregar };
}
