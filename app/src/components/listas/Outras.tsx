import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, ChevronRight, Pencil, Plus, ScrollText, Trash2 } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diaFalado } from '@/lib/listas/regras';
import { retratoDaLista } from '@/lib/listas/retratos';
import { ID_DO_MERCADO, LIMITES, MODELOS_DE_LISTA, itensDaLista, listasDe, type ItemDeLista, type Lista } from '@/lib/listas/tipos';
import { diaDoEncargo } from '@/lib/temporal/dia-do-encargo';
import { useAppStore } from '@/stores/appStore';
import { tirarComVolta } from './desfazer';
import { Emprestados } from './Emprestados';
import { ParaDoar } from './ParaDoar';
import { ListaDeCompras } from './ListaDeCompras';
import { MalaAberta, MalaDeViagem, aoTirarMala } from './Mala';
import { Acrescentar, Folha, LinhaDeMarcar } from './pecas';
import { Retrato } from './Retrato';

/** O que já mora em outro módulo não é copiado para cá: a página só leva até lá. */
const EM_OUTROS_MODULOS = [
  { nome: 'Faxina da casa', onde: 'Morada', rota: '/morada', sigilo: 'morada' },
  { nome: 'Ideias de presente e de rolê', onde: 'Laços', rota: '/lacos', sigilo: 'lacos' },
  { nome: 'O que quero ver, jogar ou visitar', onde: 'Arcádia', rota: '/arcadia?aba=fila', sigilo: 'arcadia' },
  { nome: 'Livros que quero ler', onde: 'Biblioteca', rota: '/biblioteca', sigilo: 'livro' },
  { nome: 'Contas a pagar', onde: 'Cofre', rota: '/cofre', sigilo: 'cofre' },
];

/** A aba Outras: as listas que a pessoa criou e os atalhos das que moram em outros módulos. */
export function Outras({ aoAbrir, ver }: { aoAbrir: (id: string) => void; /** A seção pedida pelo endereço. */ ver?: string | null }) {
  const registros = useAppStore(state => state.listasItens), [criando, setCriando] = useState(false);
  const listas = useMemo(() => listasDe(registros).filter(lista => lista.id !== ID_DO_MERCADO && lista.tipo !== 'mala'), [registros]);
  const prontos = MODELOS_DE_LISTA.filter(modelo => modelo.titulo);
  const conta = (lista: Lista) => { const itens = itensDaLista(registros, lista.id), feitos = itens.filter(item => item.marcado).length, faltam = itens.length - feitos; return { total: itens.length, feitos, texto: `${lista.tipo === 'compras' ? 'Compras' : 'Lista livre'} · ${faltam ? `${faltam} ${faltam === 1 ? 'item' : 'itens'}` : itens.length ? 'tudo marcado' : 'vazia'}` }; };
  return <>
    <section className="ds-moldura" aria-labelledby="listas-suas">
      <h2 id="listas-suas" className="ds-titulo-ornado">Suas listas</h2>
      {listas.length ? <ul className="liceu-lista liceu-fios">{listas.map(lista => { const { total, feitos, texto } = conta(lista); return <li key={lista.id}><button type="button" className="listas-abrir" onClick={() => aoAbrir(lista.id)}>
        <span className="li-selo">{lista.tipo === 'livre' ? <ScrollText size={24} aria-hidden="true" /> : <Retrato qual={retratoDaLista(lista)} />}</span>
        <span className="listas-nome"><strong>{lista.titulo}</strong><small>{texto}</small>{feitos > 0 && <i className="li-fio" aria-hidden="true" style={{ '--feito': feitos / total } as CSSProperties} />}</span><ChevronRight size={18} aria-hidden="true" /></button></li>; })}</ul>
        : <><div className="ds-convite"><p>Toque num modelo para começar, ou crie a sua.</p></div>
          <ul className="li-basico" data-colunas="3" aria-label="Modelos: toque para criar a lista">{prontos.map(modelo => <li key={modelo.id}><button type="button" aria-label={`Criar a lista ${modelo.titulo}`} onClick={() => aoAbrir(useAppStore.getState().criarListaPessoal(modelo).id)}><Retrato qual={retratoDaLista(modelo)} />{modelo.titulo}</button></li>)}</ul></>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setCriando(true)}><Plus size={16} aria-hidden="true" />{listas.length ? 'Nova lista' : 'Criar a minha'}</button></div>
    </section>
    <MalaDeViagem aoAbrir={aoAbrir} />
    <Emprestados focar={ver === 'emprestados'} />
    <ParaDoar focar={ver === 'doar'} />
    <section className="ds-moldura" aria-labelledby="listas-modulos">
      <h2 id="listas-modulos" className="ds-titulo-ornado">Em outros módulos</h2>
      <ul className="liceu-lista liceu-fios">{EM_OUTROS_MODULOS.map(item => <li key={item.rota}><Link className="listas-abrir" to={item.rota}>
        <span className="li-selo"><ArcaneIcon name={item.sigilo} size={26} /></span>
        <span className="listas-nome"><strong>{item.nome}</strong><small>{item.onde}</small></span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}</ul>
    </section>
    {criando && <NovaLista jaTem={listas.map(lista => lista.titulo)} aoFechar={() => setCriando(false)} aoCriar={id => { setCriando(false); aoAbrir(id); }} />}
  </>;
}

const primeiro = (jaTem: readonly string[]) => MODELOS_DE_LISTA.find(modelo => !jaTem.includes(modelo.titulo))!;
function NovaLista({ jaTem, aoFechar, aoCriar }: { /** Os nomes que já existem: a folha abre num modelo que falta. */ jaTem: readonly string[]; aoFechar: () => void; aoCriar: (id: string) => void }) {
  const [modelo, setModelo] = useState(() => primeiro(jaTem).id), [titulo, setTitulo] = useState(() => primeiro(jaTem).titulo), campo = useRef<HTMLInputElement>(null), [erro, setErro] = useState('');
  const escolher = (id: string) => { setModelo(id); const novo = MODELOS_DE_LISTA.find(item => item.id === id)!.titulo; setTitulo(novo); if (!novo) campo.current?.focus(); };
  const criar = () => setErro(tentar(() => aoCriar(useAppStore.getState().criarListaPessoal({ titulo, tipo: MODELOS_DE_LISTA.find(item => item.id === modelo)!.tipo }).id)));
  return <Folha titulo="Nova lista" descricao="Comece por um modelo ou dê o seu nome." aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); criar(); }}>
      <div className="ds-fichas listas-modelos" role="group" aria-label="Tipo de lista">{MODELOS_DE_LISTA.map(item => <button key={item.id} type="button" aria-pressed={item.id === modelo} onClick={() => escolher(item.id)}>
        {item.tipo === 'livre' ? <ScrollText size={34} aria-hidden="true" /> : <Retrato qual={item.id === 'compras' ? 'saco' : retratoDaLista({ titulo: item.titulo })} />}<span>{item.titulo || (item.tipo === 'livre' ? 'Lista livre' : 'Outra de compras')}</span><small>{item.dica}</small></button>)}</div>
      <label className="ds-campo"><span>Nome</span><input ref={campo} value={titulo} maxLength={LIMITES.titulo} placeholder="Coisas para lembrar" onChange={evento => setTitulo(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Criar lista</button></div>
    </form>
  </Folha>;
}

/** Uma lista aberta pela aba Outras, com a volta, o nome e o tirar. */
export function ListaAberta({ lista, aoVoltar, aoAbrir }: { lista: Lista; aoVoltar: () => void; aoAbrir: (id: string) => void }) {
  const [renomeando, setRenomeando] = useState(false), [nome, setNome] = useState(lista.titulo), [erro, setErro] = useState(''), [confirmar, janela] = useConfirmar();
  return <>
    <div className="listas-cabeca">
      <button type="button" className="ds-elo" onClick={aoVoltar}><ArrowLeft size={16} aria-hidden="true" />Outras listas</button>
      <span>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Mudar o nome de ${lista.titulo}`} onClick={() => { setNome(lista.titulo); setErro(''); setRenomeando(true); }}><Pencil size={16} aria-hidden="true" /></button>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Tirar a lista ${lista.titulo}`} onClick={() => confirmar({
          ...(lista.tipo === 'mala' ? aoTirarMala(lista) : { titulo: `Tirar "${lista.titulo}"?`, texto: 'A lista e os itens dela saem. O que já virou encargo continua em Encargos, menos o dia de compra ainda aberto.', acao: 'Tirar a lista' }),
          aoConfirmar: () => { aoVoltar(); useAppStore.getState().removerListaPessoal(lista.id); },
        })}><Trash2 size={16} aria-hidden="true" /></button>
      </span>
    </div>
    {lista.tipo === 'mala' ? <MalaAberta key={lista.id} lista={lista} aoAbrir={aoAbrir} aoVoltar={aoVoltar} /> : lista.tipo === 'compras' ? <ListaDeCompras key={lista.id} lista={lista} /> : <ListaLivre key={lista.id} lista={lista} />}
    {renomeando && <Folha titulo="Mudar o nome" descricao="Como você chama esta lista." aoFechar={() => setRenomeando(false)}>
      <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => useAppStore.getState().renomearListaPessoal(lista.id, nome)); setErro(falha); if (!falha) setRenomeando(false); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.titulo} onChange={evento => setNome(evento.target.value)} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div>
      </form>
    </Folha>}
    {janela}
  </>;
}

/** Só marcar. O item que precisa de dia vira encargo, e a lista mostra se ele foi feito. */
function ListaLivre({ lista }: { lista: Lista }) {
  const registros = useAppStore(state => state.listasItens), tasks = useAppStore(state => state.tasks);
  const [editando, setEditando] = useState<ItemDeLista | null>(null), hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const linhas = itensDaLista(registros, lista.id).map(item => ({ item, tarefa: item.tarefaId ? tasks.find(task => task.id === item.tarefaId) : undefined }))
    .map(linha => ({ ...linha, feito: !!linha.item.marcado || !!linha.tarefa?.isCompleted }));
  const feitos = linhas.filter(linha => linha.feito).length;
  return <section className="li-pergaminho" aria-labelledby="listas-livre"><div className="li-papel"><div>
    <h2 id="listas-livre" className="ds-titulo-ornado">{lista.titulo}</h2>
    <Acrescentar lista={lista} exemplo="Escreva e confirme" />
    {linhas.length > 0 && <div className="li-conta" data-tudo={feitos < linhas.length ? undefined : ''}><p role="status">{feitos === linhas.length ? 'Tudo feito' : feitos ? `${feitos} de ${linhas.length} feitos` : linhas.length === 1 ? '1 item' : `${linhas.length} itens`}</p></div>}
    {linhas.length ? <ul className="liceu-lista liceu-fios">{linhas.map(({ item, tarefa, feito }) => {
      const dia = tarefa ? diaDoEncargo(tarefa) : null;
      return <LinhaDeMarcar key={item.id} nome={item.nome} detalhe={[item.nota, tarefa ? feito ? 'Encargo feito' : `Virou encargo${dia ? ` · ${diaFalado(dia, hoje)}` : ''}` : ''].filter(Boolean).join(' · ')}
        marcado={feito} travado={!!tarefa} aoMarcar={() => loja().marcarItemDaLista(item.id, !item.marcado)}>
        <button type="button" className="li-quanto" aria-label={`Ajustar ${item.nome}`} onClick={() => setEditando(item)}><Pencil size={15} aria-hidden="true" /></button>
      </LinhaDeMarcar>;
    })}</ul> : <div className="ds-convite"><p>Nada aqui ainda. Escreva o primeiro item ou cole vários, um por linha.</p></div>}
    {feitos > 0 && <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => loja().desmarcarTudo(lista.id)}>Desmarcar tudo</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => tirarComVolta(linhas.filter(linha => linha.feito).map(linha => linha.item))}><Trash2 size={16} aria-hidden="true" />Limpar marcados</button>
    </div>}
    {editando && <FolhaDoItemLivre item={editando} virou={tasks.some(task => task.id === editando.tarefaId)} aoFechar={() => setEditando(null)} />}
  </div></div></section>;
}

function FolhaDoItemLivre({ item, virou, aoFechar }: { item: ItemDeLista; virou: boolean; aoFechar: () => void }) {
  const [nome, setNome] = useState(item.nome), [nota, setNota] = useState(item.nota ?? ''), [dia, setDia] = useState(''), [erro, setErro] = useState('');
  const loja = useAppStore.getState, fazer = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); if (!falha) aoFechar(); };
  const guardar = () => loja().updateItemDaLista(item.id, { nome, nota, quantidade: item.quantidade, unidade: item.unidade });
  return <Folha titulo="Ajustar o item" descricao="Precisa de um dia? Ele pode virar um encargo." aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); fazer(guardar); }}>
      <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={evento => setNome(evento.target.value)} /></label>
      <label className="ds-campo"><span>Nota (opcional)</span><input value={nota} maxLength={LIMITES.nota} onChange={evento => setNota(evento.target.value)} /></label>
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => fazer(() => tirarComVolta([item]))}><Trash2 size={16} aria-hidden="true" />Tirar da lista</button>
      </div>
      {!virou && <div className="listas-virar">
        <div className="ds-campo"><span>Dia (opcional)</span><CampoDeData rotulo="Dia do encargo" value={dia} min={dailyDateKey(new Date())} vazio="Sem dia" onChange={setDia} /></div>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => fazer(() => { guardar(); loja().itemViraEncargo(item.id, dia || null); })}><CalendarPlus size={16} aria-hidden="true" />Virar encargo</button>
      </div>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </form>
  </Folha>;
}
