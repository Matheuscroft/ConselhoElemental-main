import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { proximaData } from '@/lib/cofre/datas';
import { situacaoDaDivida } from '@/lib/cofre/dividas';
import { emReais, paraCampo } from '@/lib/cofre/dinheiro';
import { fraseDoItem } from '@/lib/cofre/frase';
import { LIMITE_DO_NOME, REPETICOES, validarItem, type EntradaDeItem } from '@/lib/cofre/itens';
import { hojeLocal, vencimentos } from '@/lib/cofre/saldo';
import type { ItemDoCofre, Repeticao, TipoDeItem } from '@/lib/cofre/tipos';
import { useAppStore } from '@/stores/appStore';
import { ErroDeCampo, exigirPositivo } from './erro-de-campo';
import { CampoDeTexto, CampoDeValor, Formulario, Janela } from './Janelas';
import { useEscolha } from './privacidade';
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
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos);
  const oculto = useEscolha('cofre:ocultar-valores');
  const [r, setR] = useState(() => rascunhoDe(item));
  // Só na abertura: depois, quem abre e fecha é a pessoa.
  const [jaTemDetalhe] = useState(() => !!(r.categoria || r.testeAte || r.cobradaEm || r.juros));
  const mudar = <K extends keyof Rascunho>(campo: K, valor: Rascunho[K]) => setR(atual => ({ ...atual, [campo]: valor }));
  const faturas = itens.filter(entry => entry.kind === 'bill' && entry.id !== item?.id);
  const podeNaFatura = kind === 'subscription' || (kind === 'debt' && r.tipo === 'parcelada');
  const rotuloDaData = kind === 'income' ? 'Próximo recebimento' : kind === 'subscription' ? 'Próxima cobrança' : 'Próximo vencimento';

  /** O cadastro como vai para o Cofre, ou o erro do primeiro campo que falta. */
  const montar = (): EntradaDeItem => {
    const saldo = kind === 'debt' && r.tipo === 'saldo' ? exigirPositivo(r.saldo, 'saldo') : undefined, valor = exigirPositivo(r.valor);
    const juros = r.juros.trim() ? Number(r.juros.replace(',', '.')) : undefined;
    if (juros !== undefined && !Number.isFinite(juros)) throw new ErroDeCampo('Informe os juros como 2,5.', 'juros');
    return {
      kind, nome: r.nome, valor, repeticao: r.repeticao, primeira: r.primeira, estimado: r.estimado, categoria: r.categoria,
      cobradaEm: podeNaFatura && r.cobradaEm ? r.cobradaEm : undefined, testeAte: r.testeAte || undefined, estado: r.estado || undefined,
      ...(kind === 'debt' ? { tipo: r.tipo, juros, ...(r.tipo === 'saldo' ? { saldo } : { restantes: Number(r.restantes) }) } : {}),
    };
  };
  const frase = (() => {
    try { return fraseDoItem(validarItem({ ...montar(), nome: 'item' }, item?.id ?? 'novo', ''), lancamentos, hojeLocal(), valor => emReais(valor, oculto)); } catch { return null; }
  })();
  const salvar = () => {
    const entrada = montar();
    const { addItemDoCofre, updateItemDoCofre } = useAppStore.getState();
    if (item) updateItemDoCofre(item.id, entrada); else addItemDoCofre(entrada);
  };

  const naFatura = podeNaFatura && faturas.length > 0;
  return <Janela titulo={item ? NOME_DO_TIPO[kind].editar : NOME_DO_TIPO[kind].novo} aoFechar={aoFechar}
    descricao={item && kind !== 'debt' ? 'O que você mudar vale de hoje em diante.' : undefined}>
    <Formulario frase={frase} acao={item ? 'Salvar' : 'Adicionar'} aoSalvar={salvar} aoFechar={aoFechar}
      extra={item && <button type="button" className="ds-botao cofre-apagar" data-tipo="fantasma" onClick={() => { aoFechar(); aoApagar(); }}><Trash2 size={16} aria-hidden="true" />Apagar</button>}>
      {kind === 'debt' && <Seletor forma="trilho" rotulo="Como ela é" value={r.tipo} onChange={valor => mudar('tipo', valor as typeof r.tipo)}
        opcoes={[{ valor: 'parcelada', rotulo: 'Parcelada' }, { valor: 'saldo', rotulo: 'Saldo devedor' }]} />}
      {kind === 'debt' && r.tipo === 'saldo' && <CampoDeValor destaque nome="saldo" rotulo="Quanto você deve hoje" valor={r.saldo} aoMudar={valor => mudar('saldo', valor)} />}
      <CampoDeValor destaque={kind !== 'debt' || r.tipo === 'parcelada'} rotulo={kind === 'debt' ? (r.tipo === 'saldo' ? 'Quanto paga por mês' : 'Valor da parcela') : 'Valor'} valor={r.valor} aoMudar={valor => mudar('valor', valor)} />
      {kind === 'debt' && r.tipo === 'parcelada' && <CampoDeTexto nome="restantes" rotulo="Quantas parcelas faltam" inputMode="numeric" placeholder="Ex.: 8" value={r.restantes} aoMudar={valor => mudar('restantes', valor.replace(/\D/g, ''))} />}
      <CampoDeTexto nome="nome" rotulo="Nome" maxLength={LIMITE_DO_NOME} placeholder={`Ex.: ${NOME_DO_TIPO[kind].exemplo}`} value={r.nome} aoMudar={valor => mudar('nome', valor)} />
      {kind !== 'debt' && <label className="ds-campo"><span>Repete</span><Seletor rotulo="Repete" value={r.repeticao} onChange={valor => mudar('repeticao', valor as Repeticao)}
        opcoes={REPETICOES.map(opcao => ({ valor: opcao.id, rotulo: opcao.nome }))} /></label>}
      <label className="ds-campo"><span>{rotuloDaData}</span><CampoDeData rotulo={rotuloDaData} required value={r.primeira} onChange={valor => mudar('primeira', valor)} /></label>
      {kind === 'bill' && <label className="cofre-marcar"><input type="checkbox" checked={r.estimado} onChange={event => mudar('estimado', event.target.checked)} />O valor muda todo mês (como a luz)</label>}
      {kind === 'subscription' && item && <div className="ds-campo"><span>Situação</span><Seletor forma="trilho" rotulo="Situação" value={r.estado} onChange={valor => mudar('estado', valor as Rascunho['estado'])}
        opcoes={[{ valor: '', rotulo: 'Ativa' }, { valor: 'pausada', rotulo: 'Pausada' }, { valor: 'cancelada', rotulo: 'Cancelada' }]} /></div>}
      {kind !== 'income' && <details className="ds-dobra cofre-mais" open={jaTemDetalhe}>
        <summary>Mais detalhes (opcional)</summary>
        <div>
          {kind === 'debt' && <CampoDeTexto nome="juros" rotulo="Juros ao mês, em %" inputMode="decimal" placeholder="Ex.: 2,5" value={r.juros} aoMudar={valor => mudar('juros', valor)} />}
          {kind === 'subscription' && <label className="ds-campo"><span>Teste grátis até</span><CampoDeData rotulo="Teste grátis até" value={r.testeAte}
            onChange={valor => setR(atual => ({ ...atual, testeAte: valor, ...(valor && !item ? { primeira: valor } : {}) }))} /></label>}
          {naFatura && <label className="ds-campo"><span>Onde é cobrada</span><Seletor rotulo="Onde é cobrada" value={r.cobradaEm} onChange={valor => mudar('cobradaEm', valor)}
            opcoes={[{ valor: '', rotulo: 'Direto do meu saldo' }, ...faturas.map(fatura => ({ valor: fatura.id, rotulo: `Na fatura: ${fatura.nome}` }))]} /></label>}
          {(kind === 'subscription' || kind === 'bill') && <CampoDeTexto nome="categoria" rotulo="Categoria" maxLength={40} value={r.categoria} aoMudar={valor => mudar('categoria', valor)} />}
        </div>
      </details>}
    </Formulario>
  </Janela>;
}
