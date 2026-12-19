import { useState } from 'react';
import { proximaData } from '@/lib/cofre/datas';
import { situacaoDaDivida } from '@/lib/cofre/dividas';
import { paraCampo } from '@/lib/cofre/dinheiro';
import { LIMITE_DO_NOME, REPETICOES, type EntradaDeItem } from '@/lib/cofre/itens';
import { hojeLocal, vencimentos } from '@/lib/cofre/saldo';
import type { ItemDoCofre, Repeticao, TipoDeItem } from '@/lib/cofre/tipos';
import { useAppStore } from '@/stores/appStore';
import { CampoDeValor, Formulario, Janela, exigirValor } from './Janelas';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';

type TipoDaJanela = Exclude<TipoDeItem, 'goal'>;
export const NOME_DO_TIPO: Record<TipoDaJanela, { novo: string; editar: string; exemplo: string }> = {
  income: { novo: 'Nova entrada', editar: 'Editar entrada', exemplo: 'Salário' },
  bill: { novo: 'Nova conta', editar: 'Editar conta', exemplo: 'Internet' },
  subscription: { novo: 'Nova assinatura', editar: 'Editar assinatura', exemplo: 'Música' },
  debt: { novo: 'Nova dívida', editar: 'Editar dívida', exemplo: 'Empréstimo' },
};

interface Rascunho {
  nome: string; valor: string; repeticao: Repeticao; primeira: string; estimado: boolean; categoria: string; cobradaEm: string;
  testeAte: string; estado: '' | 'pausada' | 'cancelada'; tipo: 'parcelada' | 'saldo'; restantes: string; saldo: string; juros: string;
}

function rascunhoDe(item: ItemDoCofre | undefined): Rascunho {
  const hoje = hojeLocal();
  if (!item) return { nome: '', valor: '', repeticao: 'mensal', primeira: hoje, estimado: false, categoria: '', cobradaEm: '', testeAte: '', estado: '', tipo: 'parcelada', restantes: '', saldo: '', juros: '' };
  const { cofreItens, cofreLancamentos } = useAppStore.getState();
  // Numa dívida, o formulário mostra o que falta a partir do próximo vencimento em aberto.
  const situacao = item.kind === 'debt' ? situacaoDaDivida(item, cofreLancamentos, hoje) : null;
  const emAberto = item.kind === 'debt' ? vencimentos(cofreItens, cofreLancamentos, hoje, `${Number(hoje.slice(0, 4)) + 1}${hoje.slice(4)}`).find(v => v.item.id === item.id && !v.pagamento) : undefined;
  return {
    nome: item.nome, valor: paraCampo(item.valor), repeticao: item.repeticao,
    primeira: (item.kind === 'debt' ? emAberto?.vencimento : proximaData(item, hoje)) ?? item.primeira,
    estimado: !!item.estimado, categoria: item.categoria ?? '', cobradaEm: item.cobradaEm ?? '', testeAte: item.testeAte ?? '', estado: item.estado ?? '',
    tipo: item.tipo ?? 'parcelada', restantes: situacao?.parcelas != null ? String(situacao.parcelas) : '',
    saldo: item.tipo === 'saldo' && situacao ? paraCampo(situacao.falta) : '', juros: item.juros ? String(item.juros).replace('.', ',') : '',
  };
}

/** Cadastro e edição de uma renda, conta, assinatura ou dívida. O que muda vale de hoje em diante. */
export function JanelaDoItem({ kind, item, aoFechar, aoApagar }: { kind: TipoDaJanela; item?: ItemDoCofre; aoFechar: () => void; aoApagar: () => void }) {
  const itens = useAppStore(state => state.cofreItens);
  const [r, setR] = useState(() => rascunhoDe(item));
  const mudar = <K extends keyof Rascunho>(campo: K, valor: Rascunho[K]) => setR(atual => ({ ...atual, [campo]: valor }));
  const faturas = itens.filter(entry => entry.kind === 'bill' && entry.id !== item?.id);
  const podeNaFatura = kind === 'subscription' || (kind === 'debt' && r.tipo === 'parcelada');
  const rotuloDaData = kind === 'income' ? 'Próximo recebimento' : kind === 'subscription' ? 'Próxima cobrança' : 'Próximo vencimento';

  const salvar = () => {
    const juros = r.juros.trim() ? Number(r.juros.replace(',', '.')) : undefined;
    if (juros !== undefined && !Number.isFinite(juros)) throw new Error('Informe os juros como 2,5.');
    const entrada: EntradaDeItem = {
      kind, nome: r.nome, valor: exigirValor(r.valor), repeticao: r.repeticao, primeira: r.primeira, estimado: r.estimado, categoria: r.categoria,
      cobradaEm: podeNaFatura && r.cobradaEm ? r.cobradaEm : undefined, testeAte: r.testeAte || undefined, estado: r.estado || undefined,
      ...(kind === 'debt' ? { tipo: r.tipo, juros, ...(r.tipo === 'saldo' ? { saldo: exigirValor(r.saldo) } : { restantes: Number(r.restantes) }) } : {}),
    };
    const { addItemDoCofre, updateItemDoCofre } = useAppStore.getState();
    if (item) updateItemDoCofre(item.id, entrada); else addItemDoCofre(entrada);
  };

  return <Janela titulo={item ? NOME_DO_TIPO[kind].editar : NOME_DO_TIPO[kind].novo} aoFechar={aoFechar}
    descricao={item && kind !== 'debt' ? 'O que você mudar vale de hoje em diante.' : undefined}>
    <Formulario acao={item ? 'Salvar' : 'Adicionar'} aoSalvar={salvar} aoFechar={aoFechar}
      extra={item && <button type="button" className="ds-botao cofre-apagar" data-tipo="perigo" onClick={() => { aoFechar(); aoApagar(); }}>Apagar</button>}>
      <label className="ds-campo"><span>Nome</span><input maxLength={LIMITE_DO_NOME} placeholder={`Ex.: ${NOME_DO_TIPO[kind].exemplo}`} value={r.nome} onChange={event => mudar('nome', event.target.value)} /></label>
      {kind === 'debt' && <div className="ds-campo"><span>Como ela é</span>
        <Seletor forma="trilho" rotulo="Como ela é" value={r.tipo} onChange={valor => mudar('tipo', valor as typeof r.tipo)}
          opcoes={[{ valor: 'parcelada', rotulo: 'Parcelada' }, { valor: 'saldo', rotulo: 'Um saldo que vou pagando' }]} /></div>}
      {kind === 'debt' && r.tipo === 'saldo' && <CampoDeValor rotulo="Quanto você deve hoje (R$)" valor={r.saldo} aoMudar={valor => mudar('saldo', valor)} />}
      <CampoDeValor rotulo={kind === 'debt' ? (r.tipo === 'saldo' ? 'Quanto paga por mês (R$)' : 'Valor da parcela (R$)') : 'Valor (R$)'} valor={r.valor} aoMudar={valor => mudar('valor', valor)} />
      {kind === 'debt' && r.tipo === 'parcelada' && <label className="ds-campo"><span>Quantas parcelas faltam</span><input inputMode="numeric" value={r.restantes} onChange={event => mudar('restantes', event.target.value.replace(/\D/g, ''))} /></label>}
      {kind === 'debt' && <label className="ds-campo"><span>Juros ao mês, em % (opcional)</span><input inputMode="decimal" placeholder="Ex.: 2,5" value={r.juros} onChange={event => mudar('juros', event.target.value)} /></label>}
      {kind !== 'debt' && <label className="ds-campo"><span>Repete</span><Seletor rotulo="Repete" value={r.repeticao} onChange={valor => mudar('repeticao', valor as Repeticao)}
        opcoes={REPETICOES.map(opcao => ({ valor: opcao.id, rotulo: opcao.nome }))} /></label>}
      <label className="ds-campo"><span>{rotuloDaData}</span><CampoDeData rotulo={rotuloDaData} required value={r.primeira} onChange={valor => mudar('primeira', valor)} /></label>
      {kind === 'bill' && <label className="cofre-marcar"><input type="checkbox" checked={r.estimado} onChange={event => mudar('estimado', event.target.checked)} />O valor muda todo mês (como a luz)</label>}
      {kind === 'subscription' && <label className="ds-campo"><span>Teste grátis até (opcional)</span><CampoDeData rotulo="Teste grátis até" value={r.testeAte}
        onChange={valor => setR(atual => ({ ...atual, testeAte: valor, ...(valor && !item ? { primeira: valor } : {}) }))} /></label>}
      {(kind === 'subscription' || kind === 'bill') && <label className="ds-campo"><span>Categoria (opcional)</span><input maxLength={40} value={r.categoria} onChange={event => mudar('categoria', event.target.value)} /></label>}
      {podeNaFatura && faturas.length > 0 && <label className="ds-campo"><span>Onde é cobrada</span><Seletor rotulo="Onde é cobrada" value={r.cobradaEm} onChange={valor => mudar('cobradaEm', valor)}
        opcoes={[{ valor: '', rotulo: 'Direto do meu saldo' }, ...faturas.map(fatura => ({ valor: fatura.id, rotulo: `Na fatura: ${fatura.nome}` }))]} /></label>}
      {kind === 'subscription' && item && <label className="ds-campo"><span>Situação</span><Seletor forma="trilho" rotulo="Situação" value={r.estado} onChange={valor => mudar('estado', valor as Rascunho['estado'])}
        opcoes={[{ valor: '', rotulo: 'Ativa' }, { valor: 'pausada', rotulo: 'Pausada' }, { valor: 'cancelada', rotulo: 'Cancelada' }]} /></label>}
    </Formulario>
  </Janela>;
}
