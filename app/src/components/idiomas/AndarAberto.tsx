import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Layers, MoreHorizontal, PanelsTopLeft, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useSaidaComVolta } from './desfazer';
import { Folha } from './Folha';
import { FolhaDoTopico } from './FolhaDoTopico';
import { EscolhaDoEstado, Fichas, Janela } from './pecas';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ESTADOS_DO_TOPICO, TRILHAS, estadoDe, niveisDe, topicosDe, type EstadoDoTopico, type Idioma, type TopicoDoIdioma } from '@/lib/idiomas/idiomas';
import type { Trilha } from '@/lib/idiomas/mapa';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { andaresDe } from '@/lib/idiomas/torre';
import { useAppStore } from '@/stores/appStore';

/** Um andar por dentro: os tópicos do nível, por trilha e por estado. Tocar num tópico abre a folha dele. */
export function AndarAberto({ idioma, nivel, aoIr, aoEstudar }: { idioma: Idioma; nivel: string; aoIr: (nivel: string | null) => void; aoEstudar: (topicoId: string) => void }) {
  const [trilha, setTrilha] = useState<Trilha | 'todas'>('todas'), [estado, setEstado] = useState<EstadoDoTopico | null>(null);
  const [aberto, setAberto] = useState<string | null>(null), [novo, setNovo] = useState(false), [lote, setLote] = useState(false);
  const { marcarTopicos, restaurarMarcas, removeTopico, ocultarTopico } = useAppStore.getState();
  const { saindo, apagar } = useSaidaComVolta(id => removeTopico(idioma.id, id));

  const andares = andaresDe(idioma), posicao = andares.findIndex(item => item.nivel === nivel), andar = andares[posicao];
  const topicos = andar.topicos.filter(item => !saindo.includes(item.id)), escondidos = topicosDe(idioma).filter(item => item.nivel === nivel && item.oculto);
  const trilhas = TRILHAS.filter(item => topicos.some(topico => topico.trilha === item.id));
  const daTrilha = topicos.filter(item => trilha === 'todas' || item.trilha === trilha), visiveis = daTrilha.filter(item => !estado || estadoDe(idioma, item.id) === estado);
  const quantos = (qual: EstadoDoTopico) => daTrilha.filter(item => estadoDe(idioma, item.id) === qual).length;
  const grupos = trilhas.filter(item => visiveis.some(topico => topico.trilha === item.id));
  const doLote = `${trilha === 'todas' ? 'Todo o andar' : TRILHAS.find(item => item.id === trilha)!.nome} ${andar.rotulo}`;

  const marcarLote = (como: EstadoDoTopico) => {
    const antes = idioma.marcas, ids = daTrilha.map(item => item.id);
    marcarTopicos(idioma.id, ids, como); setLote(false);
    toast(`${ids.length} ${ids.length === 1 ? 'tópico' : 'tópicos'}: ${ESTADOS_DO_TOPICO.find(item => item.id === como)!.nome.toLowerCase()}.`, { action: { label: 'Desfazer', onClick: () => restaurarMarcas(idioma.id, antes) } });
  };
  const linha = (topico: TopicoDoIdioma) => { const dele = estadoDe(idioma, topico.id); return <li key={topico.id}><button type="button" onClick={() => setAberto(topico.id)}>
    <Janela estado={dele} /><span><strong lang={topico.proprio ? undefined : idioma.codigo ?? undefined}>{topico.nome}</strong>{topico.resumo && <small>{topico.resumo}</small>}</span>
    <span className="sr-only">{ESTADOS_DO_TOPICO.find(item => item.id === dele)!.nome}</span></button></li>; };

  return <section className="idi-andar" aria-labelledby="idi-andar-nome">
    <nav aria-label="Navegação da torre"><button type="button" className="ds-elo" onClick={() => aoIr(null)}><ArrowLeft size={16} aria-hidden="true" />Torre de {idioma.nome}</button></nav>
    <header className="ds-topo-guia idi-topo">
      <h1 id="idi-andar-nome">{andar.rotulo}</h1><p>{andar.conta.total ? `${andar.conta.domino} de ${andar.conta.total} janelas acesas` : 'Ainda sem janelas'}{andar.meta ? ' · sua meta' : ''}</p>
      <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Acrescentar tópico em ${andar.rotulo}`} onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Tópico</button>
        {topicos.length > 0 && <DropdownMenu><DropdownMenuTrigger className="ds-botao" data-tipo="secundario" aria-label="Mais opções do andar"><MoreHorizontal size={16} aria-hidden="true" />Mais</DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="idi-menu"><DropdownMenuItem onSelect={() => setLote(true)}><PanelsTopLeft aria-hidden="true" />Marcar vários de uma vez</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}</div>
    </header>

    {topicos.length > 0 && <>
      {trilhas.length > 1 && <Fichas rolar unica rotulo="Trilha" itens={[{ id: 'todas' as const, nome: 'Tudo' }, ...trilhas]} ligadas={[trilha]} aoTocar={setTrilha} />}
      <div className="idi-legenda" role="group" aria-label="Mostrar só um estado">{(['domino', 'estudando', 'revisar', 'nao-vi'] as const).map(item => <button key={item} type="button" aria-pressed={estado === item} onClick={() => setEstado(atual => atual === item ? null : item)}>
        <Janela estado={item} tamanho={12} /><span>{ESTADOS_DO_TOPICO.find(outro => outro.id === item)!.nome}</span><b>{quantos(item)}</b></button>)}</div>
    </>}

    {!topicos.length ? <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><Layers size={26} /></i><p>Este andar está vazio. Acrescente os tópicos, por exemplo pelo índice do livro que você usa.</p><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setNovo(true)}>Acrescentar um tópico</button></div>
      : !visiveis.length ? <p className="idi-vazio">Nenhum tópico assim neste andar.</p>
        : grupos.map(grupo => <section key={grupo.id} aria-label={grupo.nome}>{grupos.length > 1 && <h2 className="idi-grupo">{grupo.nome}</h2>}<ul className="idi-lista">{visiveis.filter(item => item.trilha === grupo.id).map(linha)}</ul></section>)}

    {escondidos.length > 0 && <details className="idi-abre"><summary>{escondidos.length} {escondidos.length === 1 ? 'escondido' : 'escondidos'}<ChevronDown size={18} aria-hidden="true" /></summary>
      <ul className="idi-lista idi-lista-livros">{escondidos.map(item => <li key={item.id}><span><strong>{item.nome}</strong></span><button type="button" className="ds-elo" aria-label={`Mostrar ${item.nome}`} onClick={() => ocultarTopico(idioma.id, item.id, false)}>Mostrar</button></li>)}</ul></details>}

    <nav className="idi-vizinhos" aria-label="Outros andares">
      {andares[posicao - 1] ? <button type="button" className="ds-elo" onClick={() => aoIr(andares[posicao - 1].nivel)}><ArrowDown size={16} aria-hidden="true" />{andares[posicao - 1].rotulo}</button> : <span />}
      {andares[posicao + 1] && <button type="button" className="ds-elo" onClick={() => aoIr(andares[posicao + 1].nivel)}>{andares[posicao + 1].rotulo}<ArrowUp size={16} aria-hidden="true" /></button>}</nav>

    <FolhaDoTopico idioma={idioma} topico={topicos.find(item => item.id === aberto) ?? null} aoFechar={() => setAberto(null)} aoEstudar={aoEstudar} aoRemover={topico => { setAberto(null); apagar(topico.id, 'Tópico removido.'); }} />
    <Folha aberta={lote} aoFechar={() => setLote(false)} titulo={doLote} descricao={`${daTrilha.length} tópicos. Para quem já sabe, ou quer recomeçar. Não dá pontos.`} mostrarDescricao><EscolhaDoEstado rotulo="Marcar todos como" estado={null} aoMudar={marcarLote} /></Folha>
    <Folha aberta={novo} aoFechar={() => setNovo(false)} titulo="Novo tópico" descricao={`Uma janela sua na torre de ${idioma.nome}.`} mostrarDescricao><NovoTopico idioma={idioma} nivel={nivel} trilha={trilha === 'todas' ? 'gramatica' : trilha} aoSalvar={onde => { setNovo(false); if (onde !== nivel) aoIr(onde); }} /></Folha>
  </section>;
}

function NovoTopico({ idioma, nivel, trilha, aoSalvar }: { idioma: Idioma; nivel: string; trilha: Trilha; aoSalvar: (nivel: string) => void }) {
  const [entrada, setEntrada] = useState({ nome: '', trilha, nivel }), [erro, setErro] = useState('');
  return <form className="idi-form" onSubmit={evento => { evento.preventDefault(); try { useAppStore.getState().addTopico(idioma.id, entrada); aoSalvar(entrada.nivel); } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); } }}>
    <label className="idi-campo ds-campo"><span>Nome</span><input required maxLength={120} value={entrada.nome} onChange={evento => setEntrada({ ...entrada, nome: evento.target.value })} /></label>
    <section><h3>Trilha</h3><Fichas unica rotulo="Trilha" itens={TRILHAS} ligadas={[entrada.trilha]} aoTocar={qual => setEntrada({ ...entrada, trilha: qual })} /></section>
    <section><h3>Andar</h3><Fichas unica rotulo="Andar" itens={niveisDe(idioma).map(item => ({ id: item, nome: rotuloDoNivel(idioma.escala, item) }))} ligadas={[entrada.nivel]} aoTocar={qual => setEntrada({ ...entrada, nivel: qual })} /></section>
    {erro && <p className="idi-erro" role="alert">{erro}</p>}
    <div className="idi-salvar"><button type="submit" className="ds-botao" data-tipo="primario">Acrescentar</button></div>
  </form>;
}
