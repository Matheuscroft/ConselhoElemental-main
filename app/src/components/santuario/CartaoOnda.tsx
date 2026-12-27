import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { DesenhoDoVicio } from '@/components/enfermaria/DesenhoDoVicio';
import { ROTA_DOS_VICIOS } from '@/lib/enfermaria/vicios';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/** Só existe para quem acompanha um vício e pediu o cartão (ADR-041). Não diz o quê, nem quantos dias: a tela pode estar à vista. */
export function CartaoOnda({ tamanho }: { tamanho: TamanhoCartao }) {
  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="enfermaria" size={22} className="sp-sigilo" /><h3><Link className="sp-esticado" to={ROTA_DOS_VICIOS}>A onda</Link></h3></header>;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}<span className="sp-canto-baixo sp-mini-canto"><DesenhoDoVicio de="onda" size={50} /></span><p className="sp-valor" data-texto><strong>Ela passa</strong></p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini"><DesenhoDoVicio de="onda" size={tamanho === '2x2' ? 100 : 60} /></span><div className="sp-treino-texto"><strong>Ela passa</strong><small>Toque quando vier</small></div></div></div>;
}
