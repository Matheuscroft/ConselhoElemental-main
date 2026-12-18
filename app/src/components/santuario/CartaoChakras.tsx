import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { noSantuario } from '@/lib/chakras/santuario';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/** Os Chakras no painel do Santuário: o gesto do foco ou um convite. Nada do que a pessoa respondeu aparece aqui. */
export function CartaoChakras({ tamanho }: { tamanho: TamanhoCartao }) {
  const guardado = useAppStore(state => state.leiturasDosChakras);
  const { titulo, detalhe } = noSantuario(guardado);
  return <div className="sp-corpo" data-tamanho={tamanho}>
    <header className="sp-cabeca"><ArcaneIcon name="chakras" size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/chakras" aria-label={`Chakras: ${titulo}. ${detalhe}`}>Chakras</Link></h3>
      {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
    </header>
    <p className="sp-valor" data-texto><span className="sp-sete" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
      <strong>{titulo}</strong>{tamanho !== '1x1' && <small>{detalhe}</small>}</p>
  </div>;
}
