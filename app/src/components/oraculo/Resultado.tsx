import { useEffect, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp } from 'lucide-react';
import type { Posicao } from '@/lib/oraculo/tiragens';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Olho } from './Revelacao';

/** A abertura do resultado: o olho e o título grande. */
export function CabecaDoResultado({ titulo, detalhe, pergunta }: { titulo: string; detalhe: string; pergunta?: string }) {
  return <header className="orac-titulo orac-resultado">
    <Olho />
    <h2>{titulo}</h2>
    <p>{detalhe}</p>
    {pergunta && <p className="orac-pergunta">{pergunta}</p>}
  </header>;
}

/** Os dois botões que acompanham a leitura: ir à próxima posição e voltar ao alto. Vão para o body para ficarem presos à tela. */
export function Atalhos({ textos, posicoes }: { textos: RefObject<HTMLDivElement | null>; posicoes: readonly Posicao[] }) {
  const parado = useMotionPreference();
  const [desceu, setDesceu] = useState(false), [proxima, setProxima] = useState<string | null>(null);
  useEffect(() => {
    const olhar = () => {
      const secoes = [...textos.current?.querySelectorAll<HTMLElement>('[data-posicao]') ?? []];
      setDesceu(window.scrollY > 400);
      // Só aparece depois que a primeira já está em leitura.
      const comecou = !!secoes[0] && secoes[0].getBoundingClientRect().top < window.innerHeight * .4;
      setProxima(comecou ? secoes.find(secao => secao.getBoundingClientRect().top > window.innerHeight * .6)?.dataset.posicao ?? null : null);
    };
    olhar();
    window.addEventListener('scroll', olhar, { passive: true });
    return () => window.removeEventListener('scroll', olhar);
  }, [textos]);
  const comportamento = parado ? 'auto' as const : 'smooth' as const;
  const nome = posicoes.find(posicao => posicao.id === proxima)?.nome;
  return createPortal(<div className="elemental-system orac orac-atalhos">
    {nome && <button type="button" className="ds-botao" data-tipo="primario" data-curto="" onClick={() => textos.current?.querySelector(`[data-posicao="${CSS.escape(proxima!)}"]`)?.scrollIntoView({ behavior: comportamento, block: 'start' })}>{nome}</button>}
    {desceu && <button type="button" className="ds-botao orac-atalho-alto" data-tipo="secundario" data-icone="" aria-label="Voltar ao alto" onClick={() => window.scrollTo({ top: 0, behavior: comportamento })}><ArrowUp size={20} aria-hidden="true" /></button>}
  </div>, document.body);
}
