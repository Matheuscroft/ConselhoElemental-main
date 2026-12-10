import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, CookingPot } from 'lucide-react';
import { Anel, Macros } from '@/components/caldeirao/Anel';
import { useCaldeirao } from '@/components/caldeirao/useCaldeirao';
import { doDia, somar } from '@/lib/alimentacao/dia';
import { chaveDoDia } from '@/lib/repouso/noites';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import '@/pages/caldeirao.css';

/** O atalho do Caldeirão. 1×1: o anel do dia; 2×1: anel e macros; 2×2: também as refeições. */
export function CartaoCaldeirao({ tamanho }: { tamanho: TamanhoCartao }) {
  const { lancamentos, refeicoes, metaPara } = useCaldeirao();
  const hoje = chaveDoDia(new Date()), itens = doDia(lancamentos, hoje), totais = somar(itens), meta = metaPara(hoje);
  const cabeca = <header className="sp-cabeca"><CookingPot size={22} className="sp-sigilo" aria-hidden="true" />
    <h3><Link className="sp-esticado" to="/caldeirao" aria-label={`Caldeirão: ${totais.kcal} kcal hoje. Abrir para lançar.`}>Caldeirão</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const lista = <ul className="caldeirao-cartao-refeicoes">{refeicoes.filter(item => item.principal).slice(0, 4).map(refeicao => {
    const feita = itens.some(item => item.refeicaoId === refeicao.id);
    return <li key={refeicao.id} data-feita={feita ? '' : undefined}>{feita && <Check size={12} aria-hidden="true" />}{refeicao.nome}<span className="sr-only">{feita ? ', registrada' : ', sem registro'}</span></li>;
  })}</ul>;

  return <div className="sp-corpo sp-caldeirao caldeirao" data-tamanho={tamanho}>{cabeca}
    <div className="caldeirao-cartao-corpo">
      <span className="caldeirao-cartao-anel">
        <Anel totais={totais} meta={meta} tamanho={tamanho === '2x2' ? 88 : tamanho === '2x1' ? 64 : 72} />
        <small>{meta ? `de ${meta.kcal.toLocaleString('pt-BR')} kcal` : 'kcal'}</small>
      </span>
      {(tamanho === '2x1' || tamanho === '2x2') && <Macros totais={totais} meta={meta} />}
    </div>
    {(tamanho === '2x2' || tamanho === '1x2') && lista}
  </div>;
}
