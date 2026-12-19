/** As partes da página da pessoa que ligam o Laços a outras coisas: presentes, encargos e Astrolábio. */
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Pessoa, Presente } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { useAbrirJanela } from './comum';
import { Seletor } from '@/components/ui/Seletor';

export function Presentes({ itens, aoMudar }: { itens: Presente[]; aoMudar: (itens: Presente[]) => void }) {
  const [texto, setTexto] = useState('');
  return <>
    {itens.length === 0 && <p className="lacos-nota">Ouviu algo que daria um bom presente? Anote aqui.</p>}
    <ul className="lacos-lista">{itens.map(item => <li key={item.id} className="lacos-linha">
      <label className={item.dado ? 'lacos-marcar lacos-dado' : 'lacos-marcar'}>
        <input type="checkbox" checked={item.dado} aria-label={`Já dei: ${item.texto}`} onChange={() => aoMudar(itens.map(outro => outro.id === item.id ? { ...outro, dado: !outro.dado } : outro))} />
        <span>{item.texto}</span>{item.dado && <small>já dei</small>}
      </label>
      <button type="button" className="lacos-icone" aria-label={`Tirar: ${item.texto}`} onClick={() => aoMudar(itens.filter(outro => outro.id !== item.id))}><X size={18} aria-hidden="true" /></button>
    </li>)}</ul>
    <form className="lacos-somar" onSubmit={evento => {
      evento.preventDefault();
      if (!texto.trim()) return;
      aoMudar([...itens, { id: crypto.randomUUID(), texto: texto.trim(), dado: false }]);
      setTexto('');
    }}>
      <input className="ds-campo-controle" aria-label="Ideia de presente" placeholder="Ex.: caderno de desenho" value={texto} maxLength={120} onChange={e => setTexto(e.target.value)} />
      <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Anotar presente"><Plus size={20} aria-hidden="true" /></button>
    </form>
  </>;
}

export function Encargos({ pessoa }: { pessoa: Pessoa }) {
  const tarefas = useAppStore(state => state.tasks), abrir = useAbrirJanela();
  const dela = tarefas.filter(t => t.sourceModule === 'modulo_lacos' && t.sourceRefId === pessoa.id && !t.isCompleted);
  return <section className="ds-moldura lacos-secao">
    <h2 className="ds-titulo-ornado">Encargos</h2><div className="lacos-acao"><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'encargo', pessoaId: pessoa.id })}>Novo encargo</button></div>
    {dela.length === 0 ? <p className="lacos-nota">Nada pendente ligado a essa pessoa.</p>
      : <ul className="lacos-lista">{dela.map(t => <li key={t.id}><Link className="lacos-item" to={`/rituais?${new URLSearchParams({ view: 'lista', atividade: t.id })}`}><span><strong>{t.title}</strong></span></Link></li>)}</ul>}
  </section>;
}

/** Só a referência. Apagar num lugar não apaga no outro. */
export function NoAstrolabio({ pessoa, aoMudar }: { pessoa: Pessoa; aoMudar: (id: string | undefined) => void }) {
  const guardadas = useAppStore(state => state.pessoasDoAstrolabio);
  if (!guardadas?.length) return null;
  const ligada = guardadas.find(p => p.id === pessoa.astrolabioId);
  return <section className="ds-moldura lacos-secao">
    <h2 className="ds-titulo-ornado">No Astrolábio</h2>
    <label className="ds-campo"><span>Ligar a alguém de Relações</span>
      <Seletor rotulo="Ligar a alguém de Relações" vazio="Ninguém" value={ligada?.id ?? ''} onChange={id => aoMudar(id || undefined)}
        opcoes={[{ valor: '', rotulo: 'Ninguém' }, ...guardadas.map(p => ({ valor: p.id, rotulo: p.apelido }))]} />
    </label>
    {ligada && <Link className="ds-elo" to="/astrolabio?aba=relacoes">Abrir Relações</Link>}
  </section>;
}
