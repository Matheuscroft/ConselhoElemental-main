import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { paraEstaHora } from '@/lib/sopro/praticas';

/** O atalho do Sopro no Santuário (ADR-039, fase 2): a prática que combina com a hora. Só aparece para quem o põe no painel. */
export function CartaoSopro({ tamanho }: { tamanho: TamanhoCartao }) {
  const [{ porque, pratica }] = useState(() => paraEstaHora(new Date().getHours())), volta = { de: { para: '/santuario', nome: 'Santuário' } };
  return <div className="sp-corpo" data-tamanho={tamanho}>
    <header className="sp-cabeca"><ArcaneIcon name="sopro" size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to={`/sopro?pratica=${pratica.id}`} state={volta} aria-label={`Sopro: ${pratica.nome}. ${porque}.`}>Sopro</Link></h3>
    </header>
    {tamanho === '1x1' ? <p className="sp-valor" data-texto><strong>{pratica.nome}</strong><small>{porque}</small></p>
      : <div className="sp-treino-texto"><strong>{pratica.nome}</strong><small>{tamanho === '2x1' ? porque : pratica.uma}</small></div>}
  </div>;
}
