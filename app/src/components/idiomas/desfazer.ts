import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

/** O tempo do "Desfazer": só depois dele o item sai de verdade, ou quando a tela fecha. */
const PARA_DESFAZER = 6000;

/** Apagar com volta: o item some da tela na hora e só sai da loja quando o aviso acaba. Devolve quem está saindo. */
export function useSaidaComVolta(remover: (id: string) => void) {
  const [saindo, setSaindo] = useState<readonly string[]>([]), espera = useRef(new Map<string, ReturnType<typeof setTimeout>>()), agir = useRef(remover);
  useEffect(() => { agir.current = remover; });
  useEffect(() => { const fila = espera.current; return () => { for (const [id, relogio] of fila) { clearTimeout(relogio); agir.current(id); } fila.clear(); }; }, []);
  const voltar = (id: string) => { clearTimeout(espera.current.get(id)); espera.current.delete(id); setSaindo(atual => atual.filter(item => item !== id)); };
  const apagar = (id: string, texto: string) => {
    setSaindo(atual => [...atual, id]);
    espera.current.set(id, setTimeout(() => { agir.current(id); voltar(id); }, PARA_DESFAZER));
    toast(texto, { duration: PARA_DESFAZER, action: { label: 'Desfazer', onClick: () => voltar(id) } });
  };
  return { saindo, apagar };
}
