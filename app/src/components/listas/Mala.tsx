import { useMemo, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { Backpack, BriefcaseBusiness, ChevronRight, Luggage, Pencil, Plus, Snowflake, Trash2, TreePalm, Undo2 } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { itensDaMala, itensDoModelo, malaPronta, modelosDeMala, resumoDaMala, viagensDe, type ModeloDeMala } from '@/lib/listas/mala';
import { quantidadeEscrita } from '@/lib/listas/regras';
import { LIMITES, itensDaLista, type ItemDeLista, type Lista } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { tirarComVolta } from './desfazer';
import { Acrescentar, Folha, LinhaDeMarcar } from './pecas';

const ICONES: Record<string, typeof Luggage> = { 'mala:praia': TreePalm, 'mala:trabalho': BriefcaseBusiness, 'mala:fim-de-semana': Backpack, 'mala:frio': Snowflake };

/** Mala de viagem (ADR-028, fase 3), na aba Outras: as malas em andamento e os modelos de onde elas saem. Nada paga. */
export function MalaDeViagem({ aoAbrir }: { aoAbrir: (id: string) => void }) {
  const registros = useAppStore(state => state.listasItens), modelos = useMemo(() => modelosDeMala(registros), [registros]), viagens = useMemo(() => viagensDe(registros), [registros]);
  const [escolhido, setEscolhido] = useState<ModeloDeMala | null>(null), [criando, setCriando] = useState(false);
  return <section className="ds-moldura" aria-labelledby="listas-mala">
    <h2 id="listas-mala" className="ds-titulo-ornado">Mala de viagem</h2>
    {viagens.length > 0 && <ul className="liceu-lista liceu-fios">{viagens.map(viagem => { const { total, dentro, texto } = resumoDaMala(viagem, itensDaLista(registros, viagem.id)); return <li key={viagem.id}><button type="button" className="listas-abrir" onClick={() => aoAbrir(viagem.id)}>
      <span className="li-selo"><Luggage size={24} aria-hidden="true" /></span>
      <span className="listas-nome"><strong>{viagem.titulo}</strong><small>{texto}</small>{dentro > 0 && <i className="li-fio" aria-hidden="true" style={{ '--feito': dentro / total } as CSSProperties} />}</span><ChevronRight size={18} aria-hidden="true" /></button></li>; })}</ul>}
    <p className="liceu-nota">Vai viajar? Escolha um modelo para fazer a mala.</p>
    <div className="ds-fichas" data-colunas="2" role="group" aria-label="Modelos de mala">{modelos.map(modelo => { const Icone = ICONES[modelo.id] ?? Luggage; return <button key={modelo.id} type="button" aria-haspopup="dialog" onClick={() => setEscolhido(modelo)}><Icone size={26} aria-hidden="true" />{modelo.titulo}</button>; })}</div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setCriando(true)}><Plus size={16} aria-hidden="true" />Novo modelo</button></div>
    {escolhido && <FolhaDoModelo modelo={escolhido} aoFechar={() => setEscolhido(null)} aoAbrir={aoAbrir} />}
    {criando && <NovoModelo aoFechar={() => setCriando(false)} aoAbrir={aoAbrir} />}
  </section>;
}

/** O modelo escolhido: o que vai nele, o nome da viagem e o atalho para ajustar. */
function FolhaDoModelo({ modelo, aoFechar, aoAbrir }: { modelo: ModeloDeMala; aoFechar: () => void; aoAbrir: (id: string) => void }) {
  const registros = useAppStore(state => state.listasItens), itens = itensDoModelo(registros, modelo.id), [nome, setNome] = useState(''), [erro, setErro] = useState(''), loja = useAppStore.getState;
  return <Folha titulo={modelo.titulo} descricao={itens.length ? `${itens.length} ${itens.length === 1 ? 'item' : 'itens'} no modelo` : 'O modelo ainda está vazio.'} aoFechar={aoFechar}>
    {itens.length > 0 && <p className="liceu-nota">{itens.map(item => [quantidadeEscrita(item), item.nome].filter(Boolean).join(' ')).join(' · ')}</p>}
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); setErro(tentar(() => aoAbrir(loja().fazerMala(modelo.id, nome).id))); }}>
      <label className="ds-campo"><span>Nome da viagem (opcional)</span><input value={nome} maxLength={LIMITES.titulo} autoComplete="off" placeholder="Ubatuba em janeiro" onChange={evento => setNome(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario"><Luggage size={18} aria-hidden="true" />Fazer a mala</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setErro(tentar(() => aoAbrir(loja().ajustarModeloDeMala(modelo.id).id)))}><Pencil size={16} aria-hidden="true" />Ajustar o modelo</button>
      </div>
    </form>
  </Folha>;
}

function NovoModelo({ aoFechar, aoAbrir }: { aoFechar: () => void; aoAbrir: (id: string) => void }) {
  const [nome, setNome] = useState(''), [erro, setErro] = useState('');
  return <Folha titulo="Novo modelo" descricao="Dê o nome e depois escreva o que vai nele." aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); setErro(tentar(() => aoAbrir(useAppStore.getState().criarModeloDeMala(nome).id))); }}>
      <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.titulo} autoComplete="off" placeholder="Acampamento" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Criar modelo</button></div>
    </form>
  </Folha>;
}

/** Uma mala aberta: o modelo, que só se ajusta, ou a mala de uma viagem, que se marca na ida e de novo na volta. */
export function MalaAberta({ lista, aoAbrir, aoVoltar }: { lista: Lista; aoAbrir: (id: string) => void; aoVoltar: () => void }) {
  const registros = useAppStore(state => state.listasItens), itens = useMemo(() => itensDaLista(registros, lista.id), [registros, lista.id]), mostrados = itensDaMala(lista, itens);
  const [editando, setEditando] = useState<ItemDeLista | null>(null), [confirmar, janela] = useConfirmar(), loja = useAppStore.getState, { pronta, dentro, texto } = resumoDaMala(lista, itens);
  const ajustar = (item: ItemDeLista) => <button type="button" className="li-quanto" aria-label={`Ajustar ${item.nome}`} onClick={() => setEditando(item)}>{quantidadeEscrita(item) || <Pencil size={15} aria-hidden="true" />}</button>;
  const virar = () => { loja().virarMala(lista.id, true); toast('Agora é a volta: confira o que você levou.', { action: { label: 'Desfazer', onClick: () => loja().virarMala(lista.id, false) } }); };
  const terminar = () => confirmar({ titulo: 'Terminar a viagem?', texto: 'Esta mala sai das suas listas. O modelo continua para a próxima.', acao: 'Terminar', aoConfirmar: () => { aoVoltar(); loja().removerListaPessoal(lista.id); } });
  return <section className="ds-moldura" aria-labelledby="listas-mala-aberta">
    <h2 id="listas-mala-aberta" className="ds-titulo-ornado">{lista.titulo}</h2>
    <p className="liceu-nota">{lista.modelo ? 'Este é o modelo. Mudar aqui não muda as malas já feitas.' : lista.volta ? 'Na volta: só o que você levou. Marque o que já está na mala.' : 'Marque o que já está na mala.'}</p>
    <Acrescentar lista={lista} exemplo="5 camisetas" />
    {!lista.modelo && mostrados.length > 0 && <div className="li-conta" data-tudo={pronta ? '' : undefined}><p role="status">{texto}</p></div>}
    {!mostrados.length ? <div className="ds-convite"><p>Nada aqui ainda. Escreva o primeiro item ou cole vários, um por linha.</p></div>
      : lista.modelo ? <ul className="liceu-lista liceu-fios">{mostrados.map(item => <li key={item.id} className="listas-ordem"><span>{item.nome}</span>{ajustar(item)}
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Tirar ${item.nome}`} onClick={() => tirarComVolta([item])}><Trash2 size={16} aria-hidden="true" /></button></li>)}</ul>
        : <ul className="liceu-lista liceu-fios">{mostrados.map(item => <LinhaDeMarcar key={item.id} nome={item.nome} marcado={!!item.marcado} aoMarcar={() => loja().marcarItemDaLista(item.id, !item.marcado)}>{ajustar(item)}</LinhaDeMarcar>)}</ul>}
    <div className="liceu-acoes liceu-acoes-centro">
      {lista.modelo ? mostrados.length > 0 && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoAbrir(loja().fazerMala(lista.id).id)}><Luggage size={18} aria-hidden="true" />Fazer a mala</button>
        : lista.volta ? <>
          <button type="button" className="ds-botao" data-tipo={pronta ? 'primario' : 'secundario'} onClick={terminar}>Terminar a viagem</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => loja().virarMala(lista.id, false)}><Undo2 size={16} aria-hidden="true" />Voltar para a ida</button>
        </> : dentro > 0 && <button type="button" className="ds-botao" data-tipo={pronta ? 'primario' : 'secundario'} onClick={virar}>Conferir na volta</button>}
    </div>
    {editando && <FolhaDoItem item={editando} aoFechar={() => setEditando(null)} />}
    {janela}
  </section>;
}

function FolhaDoItem({ item, aoFechar }: { item: ItemDeLista; aoFechar: () => void }) {
  const [nome, setNome] = useState(item.nome), [quantos, setQuantos] = useState(item.quantidade ? String(item.quantidade).replace('.', ',') : ''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      const quantidade = quantos.trim() ? Number(quantos.replace(',', '.')) : undefined;
      if (quantidade !== undefined && !(quantidade > 0)) throw new Error('Informe uma quantidade válida.');
      useAppStore.getState().updateItemDaLista(item.id, { nome, quantidade, unidade: item.unidade, nota: item.nota });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Folha titulo="Ajustar o item" descricao="O nome e quantos levar." aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={evento => setNome(evento.target.value)} /></label>
      <label className="ds-campo"><span>Quantos (opcional)</span><input value={quantos} inputMode="decimal" autoComplete="off" placeholder="5" onChange={evento => { setQuantos(evento.target.value); setErro(''); }} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { tirarComVolta([item]); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Tirar da mala</button>
      </div>
    </form>
  </Folha>;
}

/** O que dizer ao tirar uma mala pelo alto da tela. O modelo pronto volta a ser como veio. */
export const aoTirarMala = (lista: Lista) => !lista.modelo ? { titulo: `Tirar "${lista.titulo}"?`, texto: 'A mala desta viagem sai. O modelo continua.', acao: 'Tirar a mala' }
  : malaPronta(lista.id) ? { titulo: 'Voltar ao modelo original?', texto: 'As mudanças que você fez neste modelo somem. As malas já feitas continuam.', acao: 'Voltar ao original' }
    : { titulo: `Apagar o modelo "${lista.titulo}"?`, texto: 'As malas já feitas com ele continuam.', acao: 'Apagar o modelo' };
