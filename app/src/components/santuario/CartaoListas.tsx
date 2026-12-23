import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { useFontesDasListas } from '@/components/listas/fontes';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { itensComPedidos } from '@/lib/listas/origens';
import { diaDaCompra, diaFalado, resumoDoMercado } from '@/lib/listas/regras';
import { ID_DO_MERCADO, listaPorId } from '@/lib/listas/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';
import { MiniListas } from './miniaturas/MiniListas';

/** O atalho das Listas no Santuário: quantos itens faltam no mercado e o dia da compra. Nunca nomes, desejos ou preços. */
export function CartaoListas({ tamanho }: { tamanho: TamanhoCartao }) {
  const registros = useAppStore(state => state.listasItens), tasks = useAppStore(state => state.tasks), hoje = dailyDateKey(new Date()), fontes = useFontesDasListas();
  const quantos = itensComPedidos(registros, ID_DO_MERCADO, fontes).filter(item => !item.marcado).length, compra = diaDaCompra(listaPorId(registros, ID_DO_MERCADO), tasks);
  const vazio = !quantos, nome = resumoDoMercado(quantos), detalhe = compra && !compra.feito && compra.dia ? `Compras: ${diaFalado(compra.dia, hoje)}` : '';

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="listas" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/listas" aria-label={`Listas: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Listas</Link></h3>
  </header>;
  const mini = <MiniListas cheia={!vazio} />, corpo = { className: 'sp-corpo sp-listas', 'data-tamanho': tamanho, 'data-vazio': vazio ? '' : undefined };
  if (tamanho === '1x1') return <div {...corpo}>{cabeca}
    <span className="sp-canto-baixo sp-listas-canto">{mini}</span>
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div {...corpo}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini">{mini}</span>
      <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div></div></div>;
}
