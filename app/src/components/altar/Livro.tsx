/** O livro de feitiços (ADR-031, seção 15), em `/altar?livro=…`: vazio é a lista, `materiais` é o que a pessoa tem, e o resto é um feitiço. */
import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ListPlus, Pencil, Play, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FEITICOS, PARA_QUE, comoRitual, feiticoPorId, nomeDoParaQue, type Feitico } from '@/lib/altar/feiticos';
import { SEMPRE_TEM, desenhoDoMaterial, nomeDoMaterial, oQueFalta, temEmCasa } from '@/lib/altar/materiais';
import { elementosDosPassos, feiticosDe, minutosDosPassos, nomeDoPasso, type Ritual } from '@/lib/altar/tipos';
import { ID_DO_MERCADO } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { FazerRitual } from './FazerRitual';
import { FolhaDoRitual, type Rascunho } from './FolhaDoRitual';
import { Marca } from './Marca';
import { MATERIAIS_DO_LIVRO, MeusMateriais } from './Materiais';
import { SelosDosElementos } from './comum';
import { fazer } from './fazer';

const para = (id: string) => `/altar?livro=${encodeURIComponent(id)}`;
const paraEditar = (feitico: Feitico): Rascunho => ({ feitico: true, modelo: { ...feitico, intencao: nomeDoParaQue(feitico.paraQue) } });

export default function Livro({ aberto }: { aberto: string }) {
  const itens = useAppStore(state => state.altarItens), meu = feiticosDe(itens).find(item => item.id === aberto), pronto = feiticoPorId(aberto);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null), [fazendo, setFazendo] = useState<Ritual | null>(null), ir = useNavigate();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [aberto]);
  return <>
    {aberto === 'materiais' ? <MeusMateriais /> : meu || pronto ? <Pagina key={aberto} ritual={meu ?? comoRitual(pronto!)} pronto={meu ? undefined : pronto} aoFazer={setFazendo} aoEditar={setRascunho} /> : <Indice aoEditar={setRascunho} />}
    {rascunho && <FolhaDoRitual rascunho={rascunho} aoCriar={novo => ir(para(novo.id))} aoFechar={() => setRascunho(null)} />}
    {fazendo && <FazerRitual key={fazendo.id} ritual={fazendo} aoFechar={() => setFazendo(null)} />}
  </>;
}

function Indice({ aoEditar }: { aoEditar: (rascunho: Rascunho) => void }) {
  const itens = useAppStore(state => state.altarItens), [filtro, setFiltro] = useState<string | null>(null), tem = temEmCasa(itens);
  const meus = feiticosDe(itens), daqui = meus.filter(item => !item.guardado && (!filtro || item.intencao === filtro)), guardados = meus.filter(item => item.guardado), prontos = FEITICOS.filter(item => !filtro || nomeDoParaQue(item.paraQue) === filtro);
  return <>
    <nav className="ds-trilha" aria-label="Navegação do livro"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Livro de feitiços</h1><p>Gestos pequenos com uma intenção. Use os prontos ou escreva os seus.</p>
      <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoEditar({ feitico: true })}><Plus size={16} aria-hidden="true" />Novo feitiço</button><Link className="ds-botao" data-tipo="secundario" to={MATERIAIS_DO_LIVRO}>Meus materiais</Link></div>
    </header>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Para quê">{PARA_QUE.map(item => <button key={item.id} type="button" aria-pressed={filtro === item.nome} onClick={() => setFiltro(filtro === item.nome ? null : item.nome)}>{item.nome}</button>)}</div>
    {(!filtro || daqui.length > 0) && <section className="ds-moldura" aria-labelledby="livro-meus"><h2 id="livro-meus" className="ds-titulo-ornado">Seus feitiços</h2>
      {!meus.length && <p className="liceu-nota altar-quieto">Nenhum ainda. Escreva um, ou abra um pronto e mude como quiser.</p>}
      {daqui.length > 0 && <ul className="livro-lista">{daqui.map(item => <Cartao key={item.id} id={item.id} nome={item.nome} linha={item.intencao} materiais={item.materiais} tem={tem} marca={item.marca} />)}</ul>}
      {!filtro && guardados.length > 0 && <details className="altar-grupo"><summary>Guardados <small>{guardados.length}</small></summary><ul className="livro-lista">{guardados.map(item => <Cartao key={item.id} id={item.id} nome={item.nome} linha={item.intencao} materiais={item.materiais} tem={tem} marca={item.marca} />)}</ul></details>}
    </section>}
    <section className="ds-moldura" aria-labelledby="livro-prontos"><h2 id="livro-prontos" className="ds-titulo-ornado">Prontos</h2>
      <ul className="livro-lista">{prontos.map(item => <Cartao key={item.id} id={item.id} nome={item.nome} linha={item.resumo} materiais={item.materiais} tem={tem} />)}</ul></section>
    <p className="liceu-nota altar-quieto">São costumes simples, escritos para o app: não falam por nenhuma tradição nem prometem resultado. Um feitiço feito entra no diário e vale como um ritual.</p>
  </>;
}

function Cartao({ id, nome, linha, materiais = [], tem, marca }: { id: string; nome: string; linha?: string; materiais?: readonly string[]; tem: ReadonlySet<string>; marca?: string }) {
  const falta = oQueFalta(materiais, tem).length;
  return <li><Link className="livro-cartao" to={para(id)}>
    <span className="livro-pecas" aria-hidden="true">{materiais.length ? materiais.slice(0, 3).map(material => <img key={material} src={desenhoDoMaterial(material)} alt="" loading="lazy" />) : <Marca marca={marca} />}</span>
    <span><strong>{nome}</strong>{linha && <small>{linha}</small>}{materiais.length > 0 && !falta && <small className="livro-tem"><Check size={16} aria-hidden="true" />Você tem tudo</small>}</span>
  </Link></li>;
}

function Pagina({ ritual, pronto, aoFazer, aoEditar }: { ritual: Ritual; pronto?: Feitico; aoFazer: (ritual: Ritual) => void; aoEditar: (rascunho: Rascunho) => void }) {
  const tem = temEmCasa(useAppStore(state => state.altarItens)), materiais = ritual.materiais ?? [], falta = oQueFalta(materiais, tem), minutos = minutosDosPassos(ritual.passos), modelo = pronto ?? feiticoPorId(ritual.modelo);
  const comprar = () => fazer(() => {
    const { novos } = useAppStore.getState().addItensNaLista(ID_DO_MERCADO, falta.map(nomeDoMaterial).join('\n'));
    toast(novos.length ? `${novos.length} ${novos.length === 1 ? 'item foi' : 'itens foram'} para a lista de mercado.` : 'Já estava tudo na lista de mercado.');
  });
  return <article className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do livro"><Link className="ds-elo" to="/altar?livro="><ArrowLeft size={16} aria-hidden="true" />Livro de feitiços</Link></nav>
    <header className="ds-topo-guia"><h1>{ritual.nome}</h1><p>{pronto?.resumo ?? ritual.intencao}</p>
      <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoFazer(ritual)}><Play size={16} aria-hidden="true" />Fazer</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoEditar(pronto ? paraEditar(pronto) : { ritual })}><Pencil size={16} aria-hidden="true" />{pronto ? 'Fazer do meu jeito' : 'Editar'}</button></div>
    </header>
    {modelo?.aviso && <p className="altar-nota altar-aviso">{modelo.aviso}</p>}
    {materiais.length > 0 && <section className="ds-moldura" aria-labelledby="livro-materiais"><h2 id="livro-materiais" className="ds-titulo-ornado">Materiais</h2>
      <p className="liceu-nota altar-quieto">Toque no que você já tem. Se faltar algo, use outra coisa parecida ou só imagine.</p>
      <ul className="altar-materiais">{materiais.map(material => { const sempre = material === SEMPRE_TEM; return <li key={material}><button type="button" disabled={sempre} aria-pressed={tem.has(material)} onClick={() => fazer(() => useAppStore.getState().terMaterial(material, !tem.has(material)))}><img src={desenhoDoMaterial(material)} alt="" /><span>{nomeDoMaterial(material)}</span>{tem.has(material) && <Check size={16} aria-hidden="true" />}</button></li>; })}</ul>
      {falta.length > 0 && <div className="livro-falta"><button type="button" className="ds-botao" data-tipo="secundario" onClick={comprar}><ListPlus size={16} aria-hidden="true" />Pôr o que falta na lista</button><small>Vai só o nome de cada coisa, sem dizer para quê.</small></div>}
    </section>}
    <section className="ds-moldura" aria-labelledby="livro-passos"><h2 id="livro-passos" className="ds-titulo-ornado">Como se faz</h2>
      <div className="livro-selos"><SelosDosElementos elementos={elementosDosPassos(ritual.passos)} /></div>
      {(modelo?.quando || minutos > 0) && <p className="liceu-nota altar-quieto">{[modelo?.quando && `Bom momento: ${modelo.quando}`, minutos > 0 && `${minutos} min de pausa`].filter(Boolean).join(' · ')}</p>}
      <ol className="livro-passos">{ritual.passos.map(passo => <li key={passo.id}><small>{nomeDoPasso(passo.tipo)}{passo.minutos ? `, ${passo.minutos} min` : ''}{passo.vezes ? `, ${passo.vezes} vezes` : ''}</small><p>{passo.texto}</p></li>)}</ol>
    </section>
  </article>;
}
