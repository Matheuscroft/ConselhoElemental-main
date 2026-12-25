import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, Gamepad2, ListPlus, MapPin, Palette, Plane, Plus, Trash2, Tv, type LucideIcon } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { LIMITES, TIPOS_DA_FILA, filaDe, tipoDaFila, type ItemDaFila, type TipoDaFila } from '@/lib/arcadia/tipos';
import { enderecoDaViagem } from '@/lib/arcadia/viagens';
import { useAppStore } from '@/stores/appStore';
import { Ingresso, IngressoRasgado, Ingressos } from './Ingressos';
import { Miniatura } from './Miniatura';
import type { Abrir } from './janela';

const ICONES: Record<TipoDaFila, LucideIcon> = { filme: Clapperboard, serie: Tv, jogo: Gamepad2, lugar: MapPin, viagem: Plane, hobby: Palette };

export function FormDaFila({ item, aoSalvar }: { item?: ItemDaFila; aoSalvar: () => void }) {
  const [titulo, setTitulo] = useState(item?.titulo ?? ''), [tipo, setTipo] = useState<TipoDaFila>(item?.tipo ?? 'filme'), [erro, setErro] = useState('');
  return <form className="arcadia-form" onSubmit={evento => {
    evento.preventDefault();
    const falha = tentar(() => useAppStore.getState().guardarNaFila({ id: item?.id, titulo, tipo }));
    setErro(falha);
    if (!falha) aoSalvar();
  }}>
    <div className="arc-previa" aria-hidden="true"><Ingresso item={{ id: 'previa', kind: 'fila', titulo: titulo.trim() || 'O que você quer', tipo, situacao: item?.situacao ?? 'quero', cadastro: '' }} /></div>
    <div className="ds-fichas" data-colunas="3" role="group" aria-label="Tipo">
      {TIPOS_DA_FILA.map(({ id, nome }) => { const Icone = ICONES[id]; return <button key={id} type="button" aria-pressed={tipo === id} onClick={() => setTipo(id)}><Icone size={22} aria-hidden="true" />{nome}</button>; })}
    </div>
    <label className="ds-campo"><span>Nome</span><input value={titulo} maxLength={LIMITES.titulo} placeholder="O que você quer ver, jogar ou visitar" onChange={evento => { setTitulo(evento.target.value); setErro(''); }} /></label>
    {erro && <p className="arcadia-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao arcadia-principal" data-tipo="primario">{item ? 'Salvar' : 'Guardar na fila'}</button>
  </form>;
}

/** A ficha de um item: o ingresso inteiro e o que dá para fazer com ele. */
export function FichaDoItem({ item, abrir, fechar }: { item: ItemDaFila; abrir: Abrir; fechar: () => void }) {
  const { guardarNaFila, apagarDaFila } = useAppStore.getState();
  return <div className="arcadia-form">
    <div className="arc-previa" aria-hidden="true"><Ingresso item={item} /></div>
    {item.situacao === 'feito'
      ? <button type="button" className="ds-botao arcadia-principal" data-tipo="primario" onClick={() => { guardarNaFila({ ...item, situacao: 'quero' }); fechar(); }}>Voltar para a fila</button>
      : <button type="button" className="ds-botao arcadia-principal" data-tipo="primario" onClick={() => abrir({ tipo: 'registrar', item })}>Registrar</button>}
    {item.tipo === 'viagem' && <Link className="ds-botao arcadia-principal" data-tipo="secundario" to={enderecoDaViagem(item.id)}><Plane size={18} aria-hidden="true" />{item.situacao === 'feito' ? 'Ver o roteiro' : 'Planejar a viagem'}</Link>}
    <div className="arcadia-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'fila', item })}>Editar</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({
        tipo: 'confirmar', titulo: `Apagar “${item.titulo}”?`, texto: item.tipo === 'viagem' ? 'Sai da fila, com o roteiro. Os momentos já registrados, a mala e a meta continuam.' : 'Sai da fila. Os momentos já registrados continuam.', rotulo: 'Apagar', aoConfirmar: () => apagarDaFila(item.id),
      })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
    </div>
  </div>;
}

const Linhas = ({ itens, abrir }: { itens: readonly ItemDaFila[]; abrir: Abrir }) => <ul className="arcadia-lista">{itens.map(item => <li key={item.id}>
  <button type="button" className="arc-linha" onClick={() => abrir({ tipo: 'verItem', item })}><Miniatura subarea={tipoDaFila(item.tipo).subarea} /><span><strong>{item.titulo}</strong><small>{tipoDaFila(item.tipo).nome}{item.situacao === 'andamento' && ' · Em andamento'}</small></span></button>
</li>)}</ul>;

/** O que a pessoa quer ver, jogar ou visitar, sozinha. Com gente, as ideias ficam no Laços. */
export function Fila({ abrir, rasgado }: { abrir: Abrir; /** O que acabou de ser concluído, para destacar o ingresso. */ rasgado?: { n: number; item: ItemDaFila } }) {
  const [qual, setQual] = useState(0);
  const itens = filaDe(useAppStore(state => state.arcadiaItens));
  if (!itens.length) return <div className="ds-convite">
    <span className="ds-convite-medalhao" aria-hidden="true"><ListPlus /></span>
    <p>O filme que te indicaram, o jogo parado, aquele lugar: guarde aqui para quando sobrar um tempo.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'fila' })}>Guardar o primeiro</button>
  </div>;
  const abertos = [...itens.filter(item => item.situacao === 'andamento'), ...itens.filter(item => item.situacao === 'quero')], feitos = itens.filter(item => item.situacao === 'feito');
  // Apagou ou concluiu o último do leque: fica o anterior.
  const escolhido = Math.min(qual, abertos.length - 1), item = abertos[escolhido];
  return <>
    <section className="ds-moldura arcadia-secao arc-fila" aria-labelledby="arcadia-na-mao">
      <h2 id="arcadia-na-mao" className="ds-titulo-ornado">Na sua mão</h2>
      <div className="arc-mao">
        {item ? <Ingressos itens={abertos} escolhido={escolhido} aoEscolher={setQual} aoAbrir={aberto => abrir({ tipo: 'verItem', item: aberto })} />
          : <p className="arcadia-nota arcadia-centro">Tudo feito por aqui. Guarde o próximo quando aparecer.</p>}
        {rasgado && <IngressoRasgado key={rasgado.n} item={rasgado.item} />}
      </div>
      {item && <p className="sr-only" role="status">{item.titulo}, {escolhido + 1} de {abertos.length}</p>}
      <div className="arcadia-duas">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'fila' })}><Plus size={18} aria-hidden="true" />Guardar</button>
        {item && <button type="button" className="ds-botao" data-tipo="primario" aria-label={`Registrar: ${item.titulo}`} onClick={() => abrir({ tipo: 'registrar', item })}>Registrar</button>}
      </div>
    </section>
    {abertos.length > 3 && <details className="ds-moldura arcadia-secao"><summary>Ver em lista ({abertos.length})</summary><Linhas itens={abertos} abrir={abrir} /></details>}
    {feitos.length > 0 && <details className="ds-moldura arcadia-secao"><summary>Já fiz ({feitos.length})</summary><Linhas itens={feitos} abrir={abrir} /></details>}
  </>;
}
