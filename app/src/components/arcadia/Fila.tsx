import { useState } from 'react';
import { ListPlus } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { LIMITES, TIPOS_DA_FILA, filaDe, tipoDaFila, type ItemDaFila, type TipoDaFila } from '@/lib/arcadia/tipos';
import { useAppStore } from '@/stores/appStore';
import type { Abrir } from './janela';

export function FormDaFila({ item, aoSalvar }: { item?: ItemDaFila; aoSalvar: () => void }) {
  const [titulo, setTitulo] = useState(item?.titulo ?? ''), [tipo, setTipo] = useState<TipoDaFila>(item?.tipo ?? 'filme'), [erro, setErro] = useState('');
  return <form className="arcadia-form" onSubmit={evento => {
    evento.preventDefault();
    const falha = tentar(() => useAppStore.getState().guardarNaFila({ id: item?.id, titulo, tipo }));
    setErro(falha);
    if (!falha) aoSalvar();
  }}>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Tipo">
      {TIPOS_DA_FILA.map(({ id, nome }) => <button key={id} type="button" aria-pressed={tipo === id} onClick={() => setTipo(id)}>{nome}</button>)}
    </div>
    <label className="ds-campo"><span>Nome</span><input value={titulo} maxLength={LIMITES.titulo} placeholder="O que você quer ver, jogar ou visitar" onChange={evento => { setTitulo(evento.target.value); setErro(''); }} /></label>
    {erro && <p className="arcadia-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao arcadia-principal" data-tipo="primario">{item ? 'Salvar' : 'Guardar na fila'}</button>
  </form>;
}

function Linha({ item, abrir }: { item: ItemDaFila; abrir: Abrir }) {
  const { guardarNaFila, apagarDaFila } = useAppStore.getState();
  const feito = item.situacao === 'feito';
  return <li className="arcadia-item">
    <p><strong>{item.titulo}</strong><small>{tipoDaFila(item.tipo).nome}</small></p>
    <div className="arcadia-acoes">
      {feito
        ? <button type="button" className="ds-elo" aria-label={`Voltar para a fila: ${item.titulo}`} onClick={() => guardarNaFila({ ...item, situacao: 'quero' })}>Voltar para a fila</button>
        : <button type="button" className="ds-elo" aria-label={`Registrar: ${item.titulo}`} onClick={() => abrir({ tipo: 'registrar', item })}>Registrar</button>}
      <button type="button" className="ds-elo" aria-label={`Editar: ${item.titulo}`} onClick={() => abrir({ tipo: 'fila', item })}>Editar</button>
      <button type="button" className="ds-elo" aria-label={`Apagar: ${item.titulo}`} onClick={() => abrir({
        tipo: 'confirmar', titulo: `Apagar “${item.titulo}”?`, texto: 'Sai da fila. Os momentos já registrados continuam.', rotulo: 'Apagar', aoConfirmar: () => apagarDaFila(item.id),
      })}>Apagar</button>
    </div>
  </li>;
}

/** O que a pessoa quer ver, jogar ou visitar, sozinha. Com gente, as ideias ficam no Laços. */
export function Fila({ abrir }: { abrir: Abrir }) {
  const itens = filaDe(useAppStore(state => state.arcadiaItens));
  if (!itens.length) return <div className="ds-convite">
    <span className="ds-convite-medalhao" aria-hidden="true"><ListPlus /></span>
    <p>O filme que te indicaram, o jogo parado, aquele lugar: guarde aqui para quando sobrar um tempo.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'fila' })}>Guardar o primeiro</button>
  </div>;
  const grupos = [
    { titulo: 'Em andamento', lista: itens.filter(item => item.situacao === 'andamento') },
    { titulo: 'Quero', lista: itens.filter(item => item.situacao === 'quero') },
  ];
  const feitos = itens.filter(item => item.situacao === 'feito');
  return <>
    <button type="button" className="ds-botao arcadia-principal" data-tipo="primario" onClick={() => abrir({ tipo: 'fila' })}>Guardar na fila</button>
    {grupos.map(({ titulo, lista }) => lista.length > 0 && <section key={titulo} className="ds-moldura arcadia-secao">
      <h2 className="ds-titulo-ornado">{titulo}</h2>
      <ul className="arcadia-lista">{lista.map(item => <Linha key={item.id} item={item} abrir={abrir} />)}</ul>
    </section>)}
    {feitos.length > 0 && <details className="ds-moldura arcadia-secao"><summary>Já fiz ({feitos.length})</summary>
      <ul className="arcadia-lista">{feitos.map(item => <Linha key={item.id} item={item} abrir={abrir} />)}</ul></details>}
  </>;
}
