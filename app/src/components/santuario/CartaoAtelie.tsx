import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { minutosDaSemana } from '@/components/atelie/CartaoDaArte';
import { tempo } from '@/components/liceu/comum';
import { artesDe, musaDe } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/** O atalho do Ateliê no Santuário: a arte da semana, com a musa e o tempo praticado. */
export function CartaoAtelie({ tamanho }: { tamanho: TamanhoCartao }) {
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const artes = artesDe(itens).filter(arte => arte.situacao === 'praticando');
  const doTempo = artes.map(arte => ({ arte, minutos: minutosDaSemana(registros, arte.id) })).sort((a, b) => b.minutos - a.minutos)[0];
  const nome = doTempo ? doTempo.arte.nome : 'Nenhuma arte ainda';
  const detalhe = doTempo ? [doTempo.minutos ? `${tempo(doTempo.minutos)} nesta semana` : 'Nada nesta semana', musaDe(doTempo.arte.musa)?.nome].filter(Boolean).join(' · ') : '';

  /** Sem nenhuma arte, o cartão vira um convite: texto quieto e um sinal de mais. */
  const vazio = !doTempo;

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="atelie" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/atelie" aria-label={`Ateliê: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Ateliê</Link></h3>
  </header>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div>;

  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}{texto}</div>;
}
