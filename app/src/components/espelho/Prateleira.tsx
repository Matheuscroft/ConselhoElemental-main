import { useMemo, useState } from 'react';
import { Archive, Landmark, ListPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { VALIDADES_EM_MESES, duracaoReal, produtoVisivel, situacaoDoProduto, tipoDeProduto, tiposVisiveis } from '@/lib/espelho/prateleira';
import { FUNCIONOU, produtosDe, type AjustesDoEspelho, type Funcionou, type Produto } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { emCentavos, reais } from './Servicos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

const SEM = 'nenhum';
const faltando = (faltam: number) => faltam < 0 ? 'deve ter acabado' : faltam === 0 ? 'acaba hoje, pela sua conta' : faltam === 1 ? 'acaba amanhã, pela sua conta' : `dá para mais ${faltam} dias, pela sua conta`;

/** A aba Prateleira: os produtos, o pote aberto de cada um, a validade depois de aberto e a lista de compras. Só registra. */
export function Prateleira({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens);
  const todos = useMemo(() => produtosDe(itens).filter(item => produtoVisivel(item, ajustes.interruptores)), [itens, ajustes]);
  const [editando, setEditando] = useState<Produto | 'novo' | null>(null), [abrindo, setAbrindo] = useState<Produto | null>(null);
  const [mostrarArquivados, setMostrarArquivados] = useState(false);
  const ativos = todos.filter(item => !item.arquivado), arquivados = todos.filter(item => item.arquivado), compras = ativos.filter(item => item.naLista);
  return <>
    {compras.length > 0 && <section className="ds-moldura" aria-labelledby="espelho-compras">
      <h2 id="espelho-compras" className="ds-titulo-ornado">Lista de compras</h2>
      <ul className="liceu-lista liceu-fios">{compras.map(item => <li key={item.id} className="espelho-linha">
        <div>
          <strong className={item.funcionou === 'nao' ? 'espelho-riscado' : undefined}>{item.nome}</strong>
          <small>{item.funcionou === 'nao' ? `Você marcou que não funcionou${item.nota ? `: ${item.nota}` : ''}` : tipoDeProduto(item.tipo)?.nome}</small>
        </div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Tirar ${item.nome} da lista de compras`} onClick={() => useAppStore.getState().porNaListaDeCompras(item.id, false)}>Tirar</button>
      </li>)}</ul>
    </section>}
    <section className="ds-moldura" aria-labelledby="espelho-prateleira">
      <h2 id="espelho-prateleira" className="ds-titulo-ornado">Prateleira</h2>
      {ativos.length ? <ul className="liceu-lista liceu-fios">{ativos.map(item => <li key={item.id}><LinhaDoProduto produto={item} aoAbrir={() => setAbrindo(item)} aoEditar={() => setEditando(item)} /></li>)}</ul>
        : <div className="ds-convite"><p>Nada na prateleira ainda. Guarde o protetor, o shampoo ou o perfume para saber quando abriu e quando está acabando.</p></div>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo={ativos.length ? 'secundario' : 'primario'} onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo produto</button>
        {arquivados.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setMostrarArquivados(!mostrarArquivados)}><Archive size={16} aria-hidden="true" />{mostrarArquivados ? 'Esconder' : 'Ver'} arquivados ({arquivados.length})</button>}
      </div>
      {mostrarArquivados && <ul className="liceu-lista liceu-fios">{arquivados.map(item => <li key={item.id} className="espelho-linha">
        <div><strong>{item.nome}</strong><small>Arquivado · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarProduto(item.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>
    {editando && <FolhaDoProduto produto={editando === 'novo' ? null : editando} ajustes={ajustes} aoFechar={() => setEditando(null)} />}
    {abrindo && <FolhaDoPote produto={abrindo} aoFechar={() => setAbrindo(null)} />}
  </>;
}

function LinhaDoProduto({ produto, aoAbrir, aoEditar }: { produto: Produto; aoAbrir: () => void; aoEditar: () => void }) {
  const [historico, setHistorico] = useState(false), [erro, setErro] = useState('');
  const hoje = dailyDateKey(new Date()), situacao = situacaoDoProduto(produto, hoje), real = duracaoReal(produto);
  const potes = [...produto.potes].sort((a, b) => b.aberto.localeCompare(a.aberto));
  return <div className="espelho-manutencao" data-estado={situacao.vencido ? 'atrasado' : situacao.perto ? 'hoje' : undefined}>
    <div>
      <strong>{produto.nome}</strong>
      <small>{[tipoDeProduto(produto.tipo)?.nome, produto.ativo, produto.funcionou ? `funcionou: ${FUNCIONOU.find(item => item.id === produto.funcionou)!.rotulo.toLowerCase()}` : null].filter(Boolean).join(' · ')}</small>
      {situacao.aberto ? <small>Aberto em {dataCurta(situacao.aberto.aberto)}{situacao.faltam !== null ? ` · ${faltando(situacao.faltam)}` : ''}</small> : <small>Nenhum pote aberto</small>}
      {situacao.validade && <small>{situacao.vencido ? `Passou da validade depois de aberto em ${dataCurta(situacao.validade)}` : `Bom depois de aberto até ${dataCurta(situacao.validade)}`}</small>}
      {real !== null && <small>Pelos seus potes, um dura uns {real} dias.</small>}
      {produto.nota && <small>{produto.nota}</small>}
    </div>
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`${situacao.aberto ? 'Abri outro' : 'Abri um'}: ${produto.nome}`} onClick={aoAbrir}>{situacao.aberto ? 'Abri outro' : 'Abri um'}</button>
      {situacao.aberto && <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Acabou: ${produto.nome}`} onClick={() => setErro(tentar(() => useAppStore.getState().acabarPote(produto.id)))}>Acabou</button>}
      {!produto.naLista && <button type="button" className="ds-botao" data-tipo={situacao.perto ? 'secundario' : 'fantasma'} aria-label={`Pôr na lista: ${produto.nome}`} onClick={() => useAppStore.getState().porNaListaDeCompras(produto.id, true)}><ListPlus size={16} aria-hidden="true" />Pôr na lista</button>}
      {potes.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={historico} aria-label={`Potes: ${produto.nome}`} onClick={() => setHistorico(!historico)}>Potes</button>}
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar ${produto.nome}`} onClick={aoEditar}><Pencil size={16} aria-hidden="true" /></button>
    </div>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {historico && <ul className="espelho-historico" aria-label={`Potes de ${produto.nome}`}>{potes.map(pote => <li key={pote.id}>
      <span>{dataCurta(pote.aberto)} até {pote.acabou ? dataCurta(pote.acabou) : 'agora'}{pote.preco ? ` · ${reais(pote.preco)}` : ''}</span>
      {pote.preco && !pote.noCofre ? <button type="button" className="ds-elo" onClick={() => setErro(tentar(() => useAppStore.getState().lancarPoteNoCofre(produto.id, pote.id)))}><Landmark size={14} aria-hidden="true" />Lançar no Cofre</button>
        : pote.noCofre ? <small>No Cofre</small> : null}
      <button type="button" className="ds-elo" aria-label={`Apagar o pote de ${dataCurta(pote.aberto)}`} onClick={() => { if (window.confirm('Apagar este pote?')) useAppStore.getState().removerPote(produto.id, pote.id); }}>Apagar</button>
    </li>)}</ul>}
  </div>;
}

/** "Abri um": quando abriu e, se quiser, quanto custou (para poder lançar no Cofre). */
function FolhaDoPote({ produto, aoFechar }: { produto: Produto; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), [dia, setDia] = useState(hoje), [preco, setPreco] = useState(''), [erro, setErro] = useState('');
  const salvar = () => {
    const valor = emCentavos(preco);
    if (Number.isNaN(valor)) { setErro('Informe um valor válido.'); return; }
    const falha = tentar(() => useAppStore.getState().abrirPote(produto.id, dia, valor));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>Abri: {produto.nome}</SheetTitle><SheetDescription>A validade depois de aberto e a previsão de fim contam deste dia.</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Quando abriu</span><CampoDeData rotulo="Quando abriu" value={dia} max={hoje} required onChange={setDia} /></label>
        <label className="ds-campo"><span>Quanto custou (opcional)</span><input value={preco} onChange={e => setPreco(e.target.value)} inputMode="decimal" placeholder="35,00" /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Registrar</button>
      </form>
    </SheetContent>
  </Sheet>;
}

function FolhaDoProduto({ produto, ajustes, aoFechar }: { produto: Produto | null; ajustes: AjustesDoEspelho; aoFechar: () => void }) {
  const tipos = tiposVisiveis(ajustes.interruptores);
  const [nome, setNome] = useState(produto?.nome ?? ''), [tipo, setTipo] = useState(produto?.tipo ?? tipos[0].id);
  const [ativo, setAtivo] = useState(produto?.ativo ?? ''), [validade, setValidade] = useState(produto?.validadeMeses ? String(produto.validadeMeses) : SEM);
  const [dura, setDura] = useState(produto?.duracaoDias ? String(produto.duracaoDias) : ''), [funcionou, setFuncionou] = useState<Funcionou | undefined>(produto?.funcionou);
  const [nota, setNota] = useState(produto?.nota ?? ''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      const entrada = { nome, tipo, ativo, validadeMeses: validade === SEM ? null : Number(validade), duracaoDias: dura.trim() ? Number(dura) : null, funcionou: funcionou ?? null, nota };
      if (produto) useAppStore.getState().updateProduto(produto.id, entrada); else useAppStore.getState().addProduto(entrada);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>{produto ? 'Ajustar o produto' : 'Novo produto'}</SheetTitle><SheetDescription>Só o que você quiser lembrar. O app não diz se um produto combina com outro.</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={80} placeholder="Protetor da manhã" /></label>
        <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo" value={tipo} onChange={setTipo} opcoes={tipos.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
        <label className="ds-campo"><span>Ativo principal (opcional)</span><input value={ativo} onChange={e => setAtivo(e.target.value)} maxLength={80} /></label>
        <label className="ds-campo"><span>Validade depois de aberto</span><Seletor rotulo="Validade depois de aberto" value={validade} onChange={setValidade}
          opcoes={[{ valor: SEM, rotulo: 'Não sei' }, ...VALIDADES_EM_MESES.map(meses => ({ valor: String(meses), rotulo: `${meses}M (${meses} meses)` }))]} /><small>O número no desenho do potinho aberto, na embalagem.</small></label>
        <label className="ds-campo"><span>Um pote costuma durar quantos dias (opcional)</span><input type="number" inputMode="numeric" min={1} max={1095} value={dura} onChange={e => setDura(e.target.value)} placeholder="60" /></label>
        <fieldset className="ds-campo"><legend>Funcionou?</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Funcionou?">
            {FUNCIONOU.map(opcao => <button key={opcao.id} type="button" aria-pressed={funcionou === opcao.id} onClick={() => setFuncionou(funcionou === opcao.id ? undefined : opcao.id)}>{opcao.rotulo}</button>)}
          </div></fieldset>
        <label className="ds-campo"><span>Nota (opcional)</span><textarea value={nota} onChange={e => setNota(e.target.value)} maxLength={300} rows={2} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {produto && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarProduto(produto.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>}
          {produto && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => {
            if (!window.confirm('Tirar este produto e os potes dele?')) return;
            useAppStore.getState().removerProduto(produto.id); aoFechar();
          }}><Trash2 size={16} aria-hidden="true" />Tirar</button>}
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}
