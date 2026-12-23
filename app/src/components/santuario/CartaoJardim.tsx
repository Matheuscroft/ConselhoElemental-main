import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { cuidadosPerto, regaDoDia } from '@/lib/jardim/rega';
import { plantasDe } from '@/lib/jardim/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/** O atalho do Jardim no Santuário: quem pede água ou cuidado hoje (ADR-029). */
export function CartaoJardim({ tamanho }: { tamanho: TamanhoCartao }) {
  const itens = useAppStore(state => state.jardimItens), registros = useAppStore(state => state.jardimRegistros), hoje = dailyDateKey(new Date());
  const vazio = !plantasDe(itens).some(planta => !planta.guardada), regas = regaDoDia(itens, registros, hoje).faltam, cuidados = cuidadosPerto(itens, registros, hoje);
  const nome = vazio ? 'Nenhuma planta ainda' : regas.length ? `${regas.length} ${regas.length === 1 ? 'planta' : 'plantas'} para olhar` : cuidados.length ? cuidados[0].cuidado.titulo : 'Tudo cuidado hoje';
  const nomes = (regas.length ? regas : cuidados.slice(0, 1)).map(linha => linha.planta.nome), cabem = tamanho === '1x1' ? 1 : 3;
  const detalhe = [nomes.slice(0, cabem).join(', ') + (nomes.length > cabem ? ` e mais ${nomes.length - cabem}` : ''), regas.length && cuidados.length && tamanho !== '1x1' ? `${cuidados.length} ${cuidados.length === 1 ? 'cuidado' : 'cuidados'}` : ''].filter(Boolean).join(' · ');

  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>
    <header className="sp-cabeca"><ArcaneIcon name="jardim" size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/jardim" aria-label={`Jardim: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Jardim</Link></h3>
    </header>
    {tamanho === '1x1' ? <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p>
      : <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div>}
  </div>;
}
