import { Link } from 'react-router-dom';
import { ArrowUpRight, Vault } from 'lucide-react';
import { useEscolha } from '@/components/cofre/privacidade';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { chaveDe } from '@/lib/cofre/datas';
import { emReais } from '@/lib/cofre/dinheiro';
import { proximos, visaoDoMes } from '@/lib/cofre/saldo';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { MiniCofre } from './miniaturas/Miniaturas';
import { useAppStore } from '@/stores/appStore';

const curto = (chave: string) => `${chave.slice(8, 10)}/${chave.slice(5, 7)}`;

/**
 * O Cofre no painel do Santuário: o que vence a seguir. O Santuário fica à vista, então os valores só aparecem
 * para quem ligou isso no Cofre (e nunca com "ocultar valores" ligado).
 */
export function CartaoCofre({ tamanho }: { tamanho: TamanhoCartao }) {
  const { now } = useLiveDate();
  const hoje = chaveDe(now);
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos);
  const mostrar = useEscolha('cofre:valores-no-santuario'), oculto = useEscolha('cofre:ocultar-valores');
  const vindo = proximos(itens, lancamentos, hoje);
  const primeiro = vindo[0];
  const comValores = mostrar && !oculto;
  const sobra = comValores ? visaoDoMes(itens, lancamentos, hoje).sobra : null;
  const quando = primeiro && (primeiro.atrasado ? 'atrasada' : primeiro.dia === hoje ? 'hoje' : `em ${curto(primeiro.dia)}`);
  const principal = primeiro ? primeiro.nome : itens.length ? 'Nada a vencer' : 'Comece pelo saldo';
  const resumo = primeiro ? `${quando}${comValores ? `, ${emReais(primeiro.valor, false)}` : ''}` : itens.length ? 'nos próximos 7 dias' : 'e pelas suas contas';
  const restantes = vindo.slice(1, tamanho === '2x2' ? 4 : 2);
  /** Sem nada cadastrado, o cartão vira um convite: texto quieto e um sinal de mais. */
  const vazio = itens.length === 0;

  return <div className="sp-corpo sp-cofre" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>
    <header className="sp-cabeca"><Vault size={20} aria-hidden="true" className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/cofre" aria-label={`Cofre: ${principal}, ${resumo}.`}>Cofre</Link></h3>
      {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
    </header>
    {tamanho === '1x1' ? <><span className="sp-canto-baixo sp-mini-canto"><MiniCofre oculto={!comValores} /></span>
      <p className="sp-valor" data-texto><strong>{principal}</strong><small>{resumo}</small></p></>
      : <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini"><MiniCofre oculto={!comValores} /></span>
        <div className="sp-treino-texto"><strong>{principal}</strong><small>{resumo}</small></div></div>}
    {tamanho !== '1x1' && restantes.map(item => <p key={item.id} className="sp-nota">{item.nome}, {item.atrasado ? 'atrasada' : curto(item.dia)}{comValores ? `, ${emReais(item.valor, false)}` : ''}</p>)}
    {tamanho !== '1x1' && sobra !== null && <p className="sp-nota">Sobra no mês: {emReais(sobra, false)}</p>}
  </div>;
}
