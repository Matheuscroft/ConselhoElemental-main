import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Landmark, PiggyBank } from 'lucide-react';
import { toast } from 'sonner';
import { useEscolha } from '@/components/cofre/privacidade';
import { tentar } from '@/components/liceu/comum';
import { emReais, lerCentavos } from '@/lib/cofre/dinheiro';
import { situacaoDaMeta } from '@/lib/cofre/metas';
import { hojeLocal } from '@/lib/cofre/saldo';
import { metaDoDesejo } from '@/lib/listas/cofre';
import type { Desejo, Lista } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import './no-cofre.css';

const lerValor = (texto: string): number => {
  const centavos = lerCentavos(texto);
  if (!centavos || centavos < 0) throw new Error('Informe um valor válido.');
  return centavos;
};

/** "30% guardado", para a linha do desejo. Vazio sem meta ou com os valores do Cofre ocultos. */
export function useGuardado(): (desejo: Desejo) => string {
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos), oculto = useEscolha('cofre:ocultar-valores');
  return desejo => {
    const meta = oculto ? undefined : metaDoDesejo(desejo, itens);
    return meta ? `${Math.floor(situacaoDaMeta(meta, lancamentos, hojeLocal()).fracao * 100)}% guardado` : '';
  };
}

/** "Juntar para isso" (ADR-028): cria a meta no Cofre com o nome e o preço. Guardar e retirar é lá; aqui aparece só o andamento. */
export function JuntarParaIsso({ desejo }: { desejo: Desejo }) {
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos), oculto = useEscolha('cofre:ocultar-valores');
  const [perguntando, setPerguntando] = useState(false), [preco, setPreco] = useState(''), [erro, setErro] = useState('');
  const loja = useAppStore.getState, meta = metaDoDesejo(desejo, itens);
  const juntar = (valor?: () => number) => {
    const falha = tentar(() => {
      const criada = loja().juntarParaDesejo(desejo.id, valor?.());
      toast('Meta criada no Cofre.', { action: { label: 'Desfazer', onClick: () => { if (loja().cofreItens.some(item => item.id === criada.id)) loja().removeItemDoCofre(criada.id); } } });
    });
    setErro(falha);
    if (!falha) setPerguntando(false);
  };
  if (meta) {
    const { guardado, falta, fracao } = situacaoDaMeta(meta, lancamentos, hojeLocal());
    return <div className="li-meta" role="group" aria-label="Juntando para isso">
      <p><PiggyBank size={18} aria-hidden="true" /><span>{emReais(guardado, oculto)} de {emReais(meta.valor, oculto)}</span></p>
      {!oculto && <progress max={1} value={fracao} aria-label={`${Math.floor(fracao * 100)}% guardado`} />}
      <p><small>{falta === 0 ? 'Meta alcançada.' : `Faltam ${emReais(falta, oculto)}.`}</small><Link className="ds-elo" to="/cofre?ver=metas">Guardar no Cofre</Link></p>
    </div>;
  }
  if (!perguntando) return <div className="li-juntar">
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => desejo.preco ? juntar() : setPerguntando(true)}><PiggyBank size={16} aria-hidden="true" />Juntar para isso</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
  return <form className="li-valor" onSubmit={evento => { evento.preventDefault(); juntar(() => lerValor(preco)); }}>
    <label className="ds-campo"><span>Quanto custa?</span><input autoFocus value={preco} inputMode="decimal" autoComplete="off" placeholder="199,90" onChange={evento => { setPreco(evento.target.value); setErro(''); }} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario">Criar a meta</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </form>;
}

/** O total da compra, para quem quiser (ADR-028). Fica fechado, porque pular é o padrão, e a compra no cartão não entra: ela sai na fatura. */
export function TotalNoCofre({ lista }: { lista: Lista }) {
  const [total, setTotal] = useState(''), [erro, setErro] = useState(''), [lancado, setLancado] = useState(''), oculto = useEscolha('cofre:ocultar-valores');
  const registro = useAppStore(state => state.cofreLancamentos.find(item => item.id === lancado)), loja = useAppStore.getState;
  if (registro) return <p className="li-anotado" role="status"><Check size={18} aria-hidden="true" /><span>{emReais(registro.valor, oculto)} anotado no Cofre.</span>
    <button type="button" className="ds-elo" onClick={() => { loja().removeLancamento(registro.id); setLancado(''); }}>Desfazer</button></p>;
  return <details className="li-total"><summary><Landmark size={16} aria-hidden="true" />Anotar o total no Cofre</summary>
    <p className="liceu-nota">Só o que saiu do seu saldo: dinheiro, Pix ou débito. No cartão de crédito, não anote aqui: o valor sai quando você paga a fatura.</p>
    <form className="li-valor" onSubmit={evento => { evento.preventDefault(); setErro(tentar(() => setLancado(loja().anotarCompraNoCofre(lista.id, lerValor(total)).id))); }}>
      <label className="ds-campo"><span>Quanto deu?</span><input value={total} inputMode="decimal" autoComplete="off" placeholder="230,50" onChange={evento => { setTotal(evento.target.value); setErro(''); }} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario">Anotar</button>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </form>
  </details>;
}
