import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { feitosNoDia } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/** O atalho do Altar no Santuário (ADR-031). Texto genérico de propósito: nunca mostra caminho, ritual, oração nem intenção. */
export function CartaoAltar({ tamanho }: { tamanho: TamanhoCartao }) {
  const feitos = useAppStore(state => feitosNoDia(state.altarRegistros, dailyDateKey(new Date())).length);
  const nome = feitos ? `${feitos} ${feitos === 1 ? 'prática' : 'práticas'} hoje` : 'Um momento seu', detalhe = feitos ? 'No seu diário' : 'Quando quiser';
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={feitos ? undefined : ''}>
    <header className="sp-cabeca"><ArcaneIcon name="altar" size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/altar" aria-label={`Altar: ${nome}. ${detalhe}.`}>Altar</Link></h3>
    </header>
    {tamanho === '1x1' ? <p className="sp-valor" data-texto><strong>{nome}</strong><small>{detalhe}</small></p>
      : <div className="sp-treino-texto"><strong>{nome}</strong><small>{detalhe}</small></div>}
  </div>;
}
