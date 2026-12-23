import { useMemo, useState } from 'react';
import { Archive, Check, ListPlus, ListX, Plus, ShoppingBasket } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta } from '@/components/liceu/comum';
import type { FrascoEmCena } from '@/components/foco/cena-comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { comoEsta, naPrateleira, produtoVisivel, quemOlharPrimeiro, restaNoPote, situacaoDoProduto, tipoDeProduto, tiposVisiveis } from '@/lib/espelho/prateleira';
import { produtosDe, type AjustesDoEspelho, type Produto } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { FichaDoProduto, FolhaDoPote } from './FichaDoProduto';
import { FormularioDoProduto } from './FormularioDoProduto';
import { PrateleiraViva } from './PrateleiraViva';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import './espelho-vivo.css';

type Janela = { tipo: 'ficha' | 'pote' | 'ajustar'; id: string } | { tipo: 'novo'; produto?: string };
/** Aberto, mas sem saber quanto dura: o frasco aparece quase cheio e o texto diz que não há previsão. */
const SEM_CONTA = .8;

/** A aba Prateleira: o armário vivo com o que você usa, a lista de compras e a ficha de cada produto. Só registra. */
export function Prateleira({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens), hoje = dailyDateKey(new Date());
  const todos = useMemo(() => naPrateleira(produtosDe(itens).filter(item => produtoVisivel(item, ajustes.interruptores))), [itens, ajustes]);
  const ativos = useMemo(() => todos.filter(item => !item.arquivado).map(produto => { const situacao = situacaoDoProduto(produto, hoje); return { produto, situacao, resta: restaNoPote(produto, situacao) }; }), [todos, hoje]);
  const [naFrente, setNaFrente] = useState(() => quemOlharPrimeiro(ativos.map(item => item.produto), hoje)), [pilha, setPilha] = useState<Janela[]>([]), [rajadas, setRajadas] = useState(0), [mostrarArquivados, setMostrarArquivados] = useState(false), [comprados, setComprados] = useState<readonly string[]>([]);
  const janela = pilha.at(-1), abrir = (nova: Janela) => setPilha(antes => [...antes, nova]), voltar = () => setPilha(antes => antes.slice(0, -1)), fechar = () => setPilha([]);
  const frascos = useMemo(() => ativos.map(({ produto, situacao, resta }): FrascoEmCena => ({ id: produto.id, tipo: produto.tipo, nivel: resta ?? SEM_CONTA, vencido: situacao.vencido, naLista: !!produto.naLista })), [ativos]);
  const escolhido = Math.max(0, ativos.findIndex(item => item.produto.id === naFrente)), atual = ativos[escolhido];
  const compras = ativos.filter(item => item.produto.naLista), arquivados = todos.filter(item => item.arquivado), daJanela = janela && 'id' in janela ? todos.find(item => item.id === janela.id) : undefined;
  const lista = (id: string, dentro: boolean) => useAppStore.getState().porNaListaDeCompras(id, dentro);
  const comprei = ({ id, nome }: Produto) => {
    if (comprados.includes(id)) return;
    setComprados(antes => [...antes, id]);
    window.setTimeout(() => {
      setComprados(antes => antes.filter(outro => outro !== id));
      if (!produtosDe(useAppStore.getState().espelhoItens).some(item => item.id === id && item.naLista)) return;
      lista(id, false); toast(`${nome} saiu da lista`, { action: { label: 'Desfazer', onClick: () => lista(id, true) } });
    }, 650);
  };

  return <>
    {atual ? <section className="ev-principal" aria-labelledby="espelho-na-frente">
      <PrateleiraViva frascos={frascos} escolhido={escolhido} rajadas={rajadas} aoEscolher={qual => setNaFrente(ativos[qual]?.produto.id)} aoTocar={() => abrir({ tipo: 'ficha', id: atual.produto.id })} />
      <div className="ev-legenda" aria-live="polite">
        <h2 id="espelho-na-frente"><button type="button" onClick={() => abrir({ tipo: 'ficha', id: atual.produto.id })}>{atual.produto.nome}</button></h2>
        <p data-atencao={atual.situacao.vencido || atual.situacao.perto || undefined}>{comoEsta(atual.situacao)}{atual.situacao.validade && !atual.situacao.vencido && <small> · vale até {dataCurta(atual.situacao.validade)}</small>}</p>
      </div>
      <div className="ev-acoes">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'pote', id: atual.produto.id })}>{atual.situacao.aberto ? 'Abri outro' : 'Abri um'}</button>
        <button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={!!atual.produto.naLista} onClick={() => lista(atual.produto.id, !atual.produto.naLista)}>{atual.produto.naLista ? <ListX size={18} aria-hidden="true" /> : <ListPlus size={18} aria-hidden="true" />}{atual.produto.naLista ? 'Na lista' : 'Pôr na lista'}</button>
      </div>
    </section> : <section className="ds-moldura" aria-labelledby="espelho-prateleira-vazia">
      <h2 id="espelho-prateleira-vazia" className="ds-titulo-ornado">O que você usa?</h2>
      <p className="liceu-nota ev-centro">Guarde um produto para saber quando abriu, até quando vale e quando está acabando.</p>
      <ul className="ds-fichas ev-escolha" data-colunas="3">{tiposVisiveis(ajustes.interruptores).slice(0, 6).map(tipo => <li key={tipo.id}><button type="button" onClick={() => abrir({ tipo: 'novo', produto: tipo.id })}><Retrato produto={tipo.id} />{tipo.nome}</button></li>)}</ul>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'novo' })}><Plus size={16} aria-hidden="true" />Outro produto</button></div>
    </section>}

    {compras.length > 0 && <section className="ev-compras" aria-labelledby="espelho-compras">
      <h2 id="espelho-compras"><ShoppingBasket size={20} aria-hidden="true" />Lista de compras</h2>
      <ul>{compras.map(({ produto }) => <li key={produto.id} data-comprado={comprados.includes(produto.id) || undefined}>
        <button type="button" aria-label={`Comprei: ${produto.nome}`} onClick={() => comprei(produto)}><i><Check size={16} aria-hidden="true" /></i>
          <span><strong>{produto.nome}</strong><small>{produto.funcionou === 'nao' ? `Você marcou que não funcionou${produto.nota ? `: ${produto.nota}` : ''}` : tipoDeProduto(produto.tipo)?.nome}</small></span></button></li>)}</ul>
    </section>}

    {(ativos.length > 0 || arquivados.length > 0) && <section className="ds-moldura" aria-labelledby="espelho-prateleira">
      <h2 id="espelho-prateleira" className="ds-titulo-ornado">Tudo na prateleira</h2>
      <ul className="ev-lista ev-lista-produtos">{ativos.map(({ produto, situacao, resta }) => <li key={produto.id} data-chegou={situacao.vencido || situacao.perto || undefined}>
        <button type="button" className="ev-abrir" onClick={() => abrir({ tipo: 'ficha', id: produto.id })}>
          <Retrato produto={produto.tipo} fracao={resta ?? undefined} />
          <span><strong>{produto.nome}</strong><small>{comoEsta(situacao)}</small></span>
        </button></li>)}</ul>
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'novo' })}><Plus size={16} aria-hidden="true" />Novo produto</button>
        {arquivados.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={mostrarArquivados} onClick={() => setMostrarArquivados(!mostrarArquivados)}><Archive size={16} aria-hidden="true" />{mostrarArquivados ? 'Esconder' : 'Ver'} arquivados ({arquivados.length})</button>}
      </div>
      {mostrarArquivados && <ul className="liceu-lista liceu-fios">{arquivados.map(item => <li key={item.id} className="espelho-linha">
        <div><strong>{item.nome}</strong><small>Arquivado · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarProduto(item.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>}

    {janela?.tipo === 'novo' && <FormularioDoProduto produto={null} comecarPor={janela.produto} ajustes={ajustes} aoFechar={voltar} aoSalvar={id => { fechar(); setNaFrente(id); }} />}
    {daJanela && janela?.tipo === 'ficha' && <FichaDoProduto produto={daJanela} aoFechar={voltar} aoAbrirPote={() => abrir({ tipo: 'pote', id: daJanela.id })} aoAjustar={() => abrir({ tipo: 'ajustar', id: daJanela.id })} />}
    {daJanela && janela?.tipo === 'ajustar' && <FormularioDoProduto produto={daJanela} ajustes={ajustes} aoFechar={voltar} aoSalvar={voltar} aoTirar={fechar} />}
    {daJanela && janela?.tipo === 'pote' && <FolhaDoPote produto={daJanela} aoFechar={voltar} aoRegistrar={() => { fechar(); setNaFrente(daJanela.id); setRajadas(antes => antes + 1); }} />}
  </>;
}
