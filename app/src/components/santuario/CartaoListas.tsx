import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { useFontesDasListas } from '@/components/listas/fontes';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { itensComPedidos } from '@/lib/listas/origens';
import { diaDaCompra, diaFalado, resumoDoMercado } from '@/lib/listas/regras';
import { ID_DO_MERCADO, listaPorId } from '@/lib/listas/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/** O atalho das Listas no Santuário: quantos itens faltam no mercado e o dia da compra. Nunca nomes, desejos ou preços. */
export function CartaoListas({ tamanho }: { tamanho: TamanhoCartao }) {
  const registros = useAppStore(state => state.listasItens), tasks = useAppStore(state => state.tasks), hoje = dailyDateKey(new Date()), fontes = useFontesDasListas();
  const quantos = itensComPedidos(registros, ID_DO_MERCADO, fontes).filter(item => !item.marcado).length, compra = diaDaCompra(listaPorId(registros, ID_DO_MERCADO), tasks);
  const vazio = !quantos, nome = resumoDoMercado(quantos), detalhe = compra && !compra.feito && compra.dia ? `Compras: ${diaFalado(compra.dia, hoje)}` : '';

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="listas" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/listas" aria-label={`Listas: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Listas</Link></h3>
  </header>;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div></div>;
}
