/** As três listas de uma festa (ADR-019, fase 3): convidados, o que falta e o gasto. O valor mora no Cofre. */
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useEscolha } from '@/components/cofre/privacidade';
import { emReais, lerCentavos } from '@/lib/cofre/dinheiro';
import { dataCurta } from '@/lib/lacos/datas';
import { pessoasDe, type Momento, type RespostaDoConvite } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { criarEncargoDaFesta, useLacos } from './comum';

const RESPOSTAS: { id: RespostaDoConvite; nome: string }[] = [
  { id: 'convidei', nome: 'Convidei' }, { id: 'vai', nome: 'Vai' }, { id: 'talvez', nome: 'Talvez' }, { id: 'nao', nome: 'Não vai' },
];

const guardar = (momento: Momento, parte: Partial<Momento>) => useAppStore.getState().guardarMomentoDoLacos({ ...momento, ...parte });

function Convidados({ momento }: { momento: Momento }) {
  const { itens } = useLacos(), [nome, setNome] = useState('');
  const pessoas = pessoasDe(itens), lista = momento.convidados ?? [];
  const nomeDe = (c: (typeof lista)[number]) => pessoas.find(p => p.id === c.pessoaId)?.apelido ?? c.nome ?? '';
  const livres = pessoas.filter(p => !p.guardada && !lista.some(c => c.pessoaId === p.id));
  const somar = (parte: { pessoaId: string } | { nome: string }) => guardar(momento, { convidados: [...lista, { id: crypto.randomUUID(), resposta: 'convidei', ...parte }] });
  // Só conta como encontro quem está em "Com quem": isto leva para lá quem respondeu que ia.
  const foram = momento.situacao === 'aconteceu' ? lista.flatMap(c => c.resposta === 'vai' && c.pessoaId && !momento.pessoas.includes(c.pessoaId) ? [c.pessoaId] : []) : [];
  const vao = lista.filter(c => c.resposta === 'vai').length;
  return <section className="lacos-cartao">
    <h2>Convidados</h2>
    {lista.length === 0 ? <p className="lacos-nota">Quem você vai chamar? Vale alguém do Laços ou só um nome.</p> : <p className="lacos-nota">{lista.length} na lista, {vao} {vao === 1 ? 'confirmado' : 'confirmados'}.</p>}
    <ul className="lacos-lista">{lista.map(c => <li key={c.id} className="lacos-linha">
      <span>{nomeDe(c)}</span>
      <select aria-label={`Resposta de ${nomeDe(c)}`} value={c.resposta} onChange={e => guardar(momento, { convidados: lista.map(outro => outro.id === c.id ? { ...outro, resposta: e.target.value as RespostaDoConvite } : outro) })}>
        {RESPOSTAS.map(r => <option key={r.id} value={r.id}>{r.nome}</option>)}
      </select>
      <button type="button" className="lacos-icone" aria-label={`Tirar: ${nomeDe(c)}`} onClick={() => guardar(momento, { convidados: lista.filter(outro => outro.id !== c.id) })}><X size={18} aria-hidden="true" /></button>
    </li>)}</ul>
    {livres.length > 0 && <select aria-label="Convidar alguém do Laços" value="" onChange={e => { if (e.target.value) somar({ pessoaId: e.target.value }); }}>
      <option value="">Convidar alguém do Laços…</option>
      {livres.map(p => <option key={p.id} value={p.id}>{p.apelido}</option>)}
    </select>}
    <form className="lacos-somar" onSubmit={evento => { evento.preventDefault(); if (!nome.trim()) return; somar({ nome: nome.trim() }); setNome(''); }}>
      <input aria-label="Só um nome" placeholder="Ou só um nome" value={nome} maxLength={40} onChange={e => setNome(e.target.value)} />
      <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Convidar"><Plus size={20} aria-hidden="true" /></button>
    </form>
    {foram.length > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => guardar(momento, { pessoas: [...momento.pessoas, ...foram] })}>Contar quem foi como encontro</button>}
  </section>;
}

function OQueFalta({ momento }: { momento: Momento }) {
  const [texto, setTexto] = useState(''), tarefas = useAppStore(state => state.tasks);
  const lista = momento.itens ?? [];
  const trocar = (id: string, parte: Partial<(typeof lista)[number]>) => guardar(momento, { itens: lista.map(item => item.id === id ? { ...item, ...parte } : item) });
  return <section className="lacos-cartao">
    <h2>O que falta</h2>
    {lista.length === 0 && <p className="lacos-nota">Comprar, levar, reservar.</p>}
    <ul className="lacos-lista">{lista.map(item => <li key={item.id} className="lacos-ideia">
      <div className="lacos-linha">
        <label className={item.feito ? 'lacos-marcar lacos-dado' : 'lacos-marcar'}>
          <input type="checkbox" checked={item.feito} onChange={() => trocar(item.id, { feito: !item.feito })} /><span>{item.texto}</span>
        </label>
        <button type="button" className="lacos-icone" aria-label={`Tirar: ${item.texto}`} onClick={() => guardar(momento, { itens: lista.filter(outro => outro.id !== item.id) })}><X size={18} aria-hidden="true" /></button>
      </div>
      {item.encargoId && tarefas.some(t => t.id === item.encargoId) ? <Link className="ds-elo" to={`/rituais?${new URLSearchParams({ view: 'lista', atividade: item.encargoId })}`}>Ver o encargo</Link>
        : !item.feito && <button type="button" className="ds-elo" aria-label={`Virar encargo: ${item.texto}`} onClick={() => trocar(item.id, { encargoId: criarEncargoDaFesta(item.texto, momento.dia) })}>Virar encargo</button>}
    </li>)}</ul>
    <form className="lacos-somar" onSubmit={evento => {
      evento.preventDefault();
      if (!texto.trim()) return;
      guardar(momento, { itens: [...lista, { id: crypto.randomUUID(), texto: texto.trim(), feito: false }] });
      setTexto('');
    }}>
      <input aria-label="Algo que falta" placeholder="Ex.: comprar gelo" value={texto} maxLength={120} onChange={e => setTexto(e.target.value)} />
      <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Somar à lista"><Plus size={20} aria-hidden="true" /></button>
    </form>
  </section>;
}

function Gasto({ momento }: { momento: Momento }) {
  const { hoje } = useLacos(), lancamentos = useAppStore(state => state.cofreLancamentos);
  const [valor, setValor] = useState(''), [erro, setErro] = useState('');
  const oculto = useEscolha('cofre:ocultar-valores');
  const reais = (centavos: number) => emReais(centavos, oculto);
  const ligados = (momento.gastos ?? []).flatMap(id => lancamentos.find(l => l.id === id) ?? []);
  const soltos = lancamentos.filter(l => l.kind === 'out' && !l.naoAconteceu && !momento.gastos?.includes(l.id)).sort((a, b) => b.dia.localeCompare(a.dia)).slice(0, 20);
  const ligar = (id: string) => guardar(momento, { gastos: [...(momento.gastos ?? []), id] });
  return <section className="lacos-cartao">
    <h2>Gasto</h2>
    <p className="lacos-nota">Opcional. O valor fica no Cofre; aqui só a ligação. Tirar daqui não apaga lá.</p>
    <ul className="lacos-lista">{ligados.map(l => <li key={l.id} className="lacos-linha">
      <span>{reais(l.valor)}<small>{[l.descricao, dataCurta(l.dia, hoje)].filter(Boolean).join(', ')}</small></span>
      <button type="button" className="lacos-icone" aria-label={`Desligar gasto de ${reais(l.valor)}`} onClick={() => guardar(momento, { gastos: momento.gastos?.filter(id => id !== l.id) })}><X size={18} aria-hidden="true" /></button>
    </li>)}</ul>
    {ligados.length > 1 && <p>Total: {reais(ligados.reduce((soma, l) => soma + l.valor, 0))}</p>}
    <form className="lacos-somar" onSubmit={evento => {
      evento.preventDefault();
      try {
        const lido = lerCentavos(valor);
        if (!lido || lido <= 0) throw new Error('Escreva quanto foi.');
        const feito = useAppStore.getState().anotarNoCofre({ kind: 'out', valor: lido, dia: momento.dia < hoje ? momento.dia : hoje, descricao: momento.titulo || 'Festa' });
        ligar(feito.id);
        setValor(''); setErro('');
      } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para anotar.'); }
    }}>
      <input inputMode="decimal" aria-label="Quanto foi" placeholder="Quanto foi (R$)" value={valor} onChange={e => setValor(e.target.value)} />
      <button type="submit" className="ds-botao" data-tipo="secundario">Anotar no Cofre</button>
    </form>
    {erro && <p className="lacos-erro" role="alert">{erro}</p>}
    {soltos.length > 0 && <select aria-label="Ligar uma saída que já está no Cofre" value="" onChange={e => { if (e.target.value) ligar(e.target.value); }}>
      <option value="">Ligar uma saída que já está no Cofre…</option>
      {soltos.map(l => <option key={l.id} value={l.id}>{[reais(l.valor), l.descricao, dataCurta(l.dia, hoje)].filter(Boolean).join(' · ')}</option>)}
    </select>}
  </section>;
}

export function Festa({ momento }: { momento: Momento }) {
  return <><Convidados momento={momento} /><OQueFalta momento={momento} /><Gasto momento={momento} /></>;
}
