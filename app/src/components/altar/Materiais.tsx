/** Os materiais do Altar (ADR-031, seção 15): a escolha num feitiço ou ritual, o que separar antes de começar e o que a pessoa tem em casa. */
import { useState } from 'react';
import { ArrowLeft, Check, Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GRUPOS_DE_MATERIAL, LETRAS_DO_MATERIAL, MATERIAIS, MATERIAIS_POR_RITUAL, SEMPRE_TEM, buscarMateriais, desenhoDoMaterial, doCatalogo, lerMaterial, materiaisDe, nomeDoMaterial, oQueFalta, temEmCasa, type GrupoDeMaterial, type ItemDoCatalogo } from '@/lib/altar/materiais';
import { useAppStore } from '@/stores/appStore';
import { fazer } from './fazer';

export const MATERIAIS_DO_LIVRO = '/altar?livro=materiais';
const NOTA: Partial<Record<GrupoDeMaterial, string>> = {
  pedras: 'Não deixe pedra em água de beber, e não lixe nem quebre: o pó faz mal.',
  ervas: 'Nada aqui é para comer ou beber. Algumas são tóxicas ou irritam a pele: veja o cuidado no Compêndio, e deixe longe de criança e bicho.',
};

function Pecas({ itens, escolhidos, aoAlternar }: { itens: readonly ItemDoCatalogo[]; escolhidos: ReadonlySet<string>; aoAlternar: (material: string) => void }) {
  return <ul className="altar-materiais">{itens.map(item => <li key={item.id}><button type="button" aria-pressed={escolhidos.has(item.id)} onClick={() => aoAlternar(item.id)}><img src={item.desenho} alt="" loading="lazy" /><span>{item.nome}</span>{escolhidos.has(item.id) && <Check size={16} aria-hidden="true" />}</button></li>)}</ul>;
}

/** O catálogo com busca. O que não está nele, a pessoa escreve. */
function Catalogo({ escolhidos, aoAlternar, sem }: { escolhidos: ReadonlySet<string>; aoAlternar: (material: string) => void; sem?: string }) {
  const [busca, setBusca] = useState(''), digitado = busca.trim(), achados = buscarMateriais(busca).filter(item => item.id !== sem), novo = digitado && lerMaterial(digitado), conhecido = !novo || !!doCatalogo(novo) || escolhidos.has(novo);
  const usar = () => { if (!novo) return; if (!escolhidos.has(novo)) aoAlternar(novo); setBusca(''); };
  return <div className="altar-catalogo">
    <label className="ds-campo"><span>Buscar ou escrever outro</span><input type="search" value={busca} maxLength={LETRAS_DO_MATERIAL} placeholder="Vela, ametista, concha" enterKeyHint="done" onChange={e => setBusca(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); usar(); } }} /></label>
    {digitado ? <>
      {achados.length > 0 && <Pecas itens={achados} escolhidos={escolhidos} aoAlternar={aoAlternar} />}
      {!conhecido && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={usar}><Plus size={16} aria-hidden="true" />Incluir “{digitado}”</button></div>}
    </> : GRUPOS_DE_MATERIAL.map((grupo, i) => { const daqui = MATERIAIS.filter(item => item.grupo === grupo.id && item.id !== sem); return <details key={grupo.id} className="altar-grupo" open={!i}><summary>{grupo.nome} <small>{daqui.length}</small></summary>{NOTA[grupo.id] && <p className="liceu-nota">{NOTA[grupo.id]}</p>}<Pecas itens={daqui} escolhidos={escolhidos} aoAlternar={aoAlternar} /></details>; })}
  </div>;
}

export function EscolhaDosMateriais({ valor, aoMudar }: { valor: readonly string[]; aoMudar: (materiais: string[]) => void }) {
  const [aberto, setAberto] = useState(false), cheio = valor.length >= MATERIAIS_POR_RITUAL;
  const alternar = (material: string) => { if (valor.includes(material)) aoMudar(valor.filter(outro => outro !== material)); else if (!cheio) aoMudar([...valor, material]); };
  return <div className="ds-campo"><span>Materiais (opcional)</span>
    {valor.length > 0 && <ul className="altar-escolhidos">{valor.map(material => <li key={material}><img src={desenhoDoMaterial(material)} alt="" /><span>{nomeDoMaterial(material)}</span><button type="button" aria-label={`Tirar ${nomeDoMaterial(material)}`} onClick={() => alternar(material)}><X size={16} aria-hidden="true" /></button></li>)}</ul>}
    {cheio && <small>Cabem {MATERIAIS_POR_RITUAL}. Tire um para trocar.</small>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}{aberto ? 'Pronto' : 'Escolher materiais'}</button></div>
    {aberto && <Catalogo escolhidos={new Set(valor)} aoAlternar={alternar} />}
  </div>;
}

/** Antes de começar: o que separar. Faltar algo não impede nada. */
export function SepareAntes({ materiais }: { materiais: readonly string[] }) {
  const tem = temEmCasa(useAppStore(state => state.altarItens)), falta = oQueFalta(materiais, tem);
  return <div className="altar-separe" role="group" aria-label="Separe antes">
    <ul>{materiais.map(material => <li key={material}><img src={desenhoDoMaterial(material)} alt="" /><small>{nomeDoMaterial(material)}</small></li>)}</ul>
    <p className="liceu-nota">Separe antes de começar.{falta.length > 0 && ' Se faltar algo, use o que tiver ou só imagine.'}</p>
  </div>;
}

/** O que a pessoa tem em casa: serve para feitiços, rituais e para a mesa do altar. */
export function MeusMateriais() {
  const itens = useAppStore(state => state.altarItens), meus = materiaisDe(itens).sort((a, b) => nomeDoMaterial(a.material).localeCompare(nomeDoMaterial(b.material), 'pt-BR')), tem = new Set(meus.map(item => item.material));
  const loja = () => useAppStore.getState();
  return <>
    <nav className="ds-trilha" aria-label="Navegação dos materiais"><Link className="ds-elo" to="/altar?livro="><ArrowLeft size={16} aria-hidden="true" />Livro de feitiços</Link></nav>
    <header className="ds-topo-guia"><h1>Materiais</h1><p>Marque o que você tem em casa. Vale para feitiços, rituais e para o altar.</p></header>
    {meus.length > 0 && <section className="ds-moldura" aria-labelledby="altar-tenho"><h2 id="altar-tenho" className="ds-titulo-ornado">O que você tem</h2>
      <ul className="liceu-lista liceu-fios">{meus.map(({ id, material, lugar }) => { const nome = nomeDoMaterial(material), grupo = doCatalogo(material)?.grupo; return <li key={id} className="altar-tenho">
        <img src={desenhoDoMaterial(material)} alt="" /><div><strong>{nome}</strong>{(grupo === 'pedras' || grupo === 'ervas') && <Link className="ds-elo" to={`/altar?compendio=${grupo}&item=${material}`} aria-label={`${nome} no Compêndio`}>Ver no Compêndio</Link>}</div>
        <div className="altar-botoes"><button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={!!lugar} aria-label={`${lugar ? 'Tirar do altar' : 'Pôr no altar'}: ${nome}`} onClick={() => fazer(() => lugar ? loja().porNaMesa(id) : loja().materialNaMesa(material))}>{lugar ? 'Tirar do altar' : 'Pôr no altar'}</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Acabou: ${nome}`} onClick={() => fazer(() => loja().terMaterial(material, false))}>Acabou</button></div>
      </li>; })}</ul></section>}
    <section className="ds-moldura" aria-labelledby="altar-todos-materiais"><h2 id="altar-todos-materiais" className="ds-titulo-ornado">Todos</h2><Catalogo sem={SEMPRE_TEM} escolhidos={tem} aoAlternar={material => fazer(() => loja().terMaterial(material, !tem.has(material)))} /></section>
  </>;
}
