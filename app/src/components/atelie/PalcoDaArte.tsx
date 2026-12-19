import { useState } from 'react';
import { dataCurta, tempo, tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { aulasDoDia } from '@/lib/liceu/grade';
import { PAPEIS_NO_EVENTO, TIPOS_DE_EVENTO, eventosDe, obrasDe, type Arte, type Esforco, type Evento, type PapelNoEvento, type TipoDeEvento } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

const nomeDe = <T extends { id: string; nome?: string }>(lista: readonly T[], id: string) => lista.find(item => item.id === id)?.nome ?? id;
const ESFORCOS = ['1 · leve', '2', '3 · médio', '4 · pesado', '5 · muito pesado'];

/** O Palco de uma arte (ADR-022, fase 3): eventos como encargos, ensaios ligados e as aulas de hoje que o Liceu paga. Nada de prêmio ou público paga. */
export function PalcoDaArte({ arte }: { arte: Arte }) {
  const itens = useAppStore(state => state.atelieItens), tarefas = useAppStore(state => state.tasks), liceu = useAppStore(state => state.liceuItens);
  const registros = useAppStore(state => state.atelieRegistros), oficios = useAppStore(state => state.workJobs);
  const quests = useAppStore(state => state.quests), projetos = useAppStore(state => state.projects);
  const hoje = dailyDateKey(new Date());
  const [erro, setErro] = useState(''), [editando, setEditando] = useState<string | null>(null), [oficioEscolhido, setOficioEscolhido] = useState('');
  const [titulo, setTitulo] = useState(''), [tipo, setTipo] = useState<TipoDeEvento>('apresentacao'), [dia, setDia] = useState(hoje), [hora, setHora] = useState('');
  const [local, setLocal] = useState(''), [papel, setPapel] = useState<PapelNoEvento>('solo'), [minutos, setMinutos] = useState('60'), [esforco, setEsforco] = useState(String(arte.esforco));
  const [obras, setObras] = useState<ReadonlySet<string>>(new Set()), [projetoId, setProjetoId] = useState(''), [foiTrabalho, setFoiTrabalho] = useState(false);
  const loja = useAppStore.getState();
  const eventos = eventosDe(itens, arte.id), minhasObras = obrasDe(itens, arte.id);
  const aulas = aulasDoDia(liceu, hoje).filter(aula => aula.disciplina.arteId === arte.id);
  const ativos = oficios.filter(oficio => !oficio.encerramento);
  const oficioDoLancamento = ativos.find(oficio => oficio.id === oficioEscolhido) ?? ativos[0];
  const pedeOficio = eventos.some(evento => evento.foiTrabalho && !evento.turnoId);
  const concluido = (evento: Evento) => !!evento.encargoId && !!tarefas.find(task => task.id === evento.encargoId)?.isCompleted;
  const ensaios = (id: string) => registros.filter(registro => registro.kind === 'sessao' && registro.eventoId === id).reduce((soma, registro) => soma + registro.minutos, 0);

  const limpar = () => { setEditando(null); setTitulo(''); setLocal(''); setHora(''); setObras(new Set()); setProjetoId(''); setFoiTrabalho(false); setMinutos('60'); setEsforco(String(arte.esforco)); };
  const editar = (evento: Evento) => {
    setEditando(evento.id); setTitulo(evento.titulo); setTipo(evento.tipo); setDia(evento.dia); setHora(evento.hora ?? ''); setLocal(evento.local ?? ''); setPapel(evento.papel);
    setMinutos(String(evento.minutos)); setEsforco(String(evento.esforco)); setObras(new Set(evento.obraIds ?? [])); setProjetoId(evento.projetoId ?? ''); setFoiTrabalho(!!evento.foiTrabalho);
  };
  const alternar = (id: string) => setObras(antes => { const depois = new Set(antes); if (depois.has(id)) depois.delete(id); else depois.add(id); return depois; });
  const enviar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const entrada = { titulo, tipo, dia, hora: hora || undefined, local: local || undefined, papel, minutos: Number(minutos), esforco: Number(esforco) as Esforco, obraIds: [...obras], foiTrabalho, projetoId: projetoId || undefined };
    const falha = tentar(() => editando ? loja.updateEvento(editando, entrada) : loja.addEvento(arte.id, entrada));
    setErro(falha);
    if (!falha) limpar();
  };

  return <div className="liceu atelie liceu-form">
    {aulas.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }} aria-label="Aulas de hoje">{aulas.map(aula => <li key={aula.id} className="liceu-linha">
      <span>Aula de hoje: {aula.disciplina.oculta ? aula.curso.nome : `${aula.disciplina.nome} · ${aula.curso.nome}`} · {aula.horario.inicio}, {tempo(aula.minutos)}</span>
      <small>Paga no Liceu</small>
    </li>)}</ul>}

    {pedeOficio && ativos.length > 1 && <label>Lançar no ofício<select value={oficioDoLancamento.id} onChange={e => setOficioEscolhido(e.target.value)}>
      {ativos.map(oficio => <option key={oficio.id} value={oficio.id}>{oficio.profissao.texto}{oficio.empresa ? ` · ${oficio.empresa}` : ''}</option>)}</select></label>}
    {eventos.length === 0 && <p className="liceu-nota">Nenhum evento marcado. Um show, uma mostra ou um recital entra aqui como encargo, com a data.</p>}
    <ul className="liceu-lista">{eventos.map(item => {
      const feito = concluido(item), passou = item.dia < hoje, preparo = ensaios(item.id);
      const noOficio = !!item.turnoId;
      return <li key={item.id} className="liceu-aula">
        <span><strong>{item.titulo}</strong><small> · {TIPOS_DE_EVENTO.find(t => t.id === item.tipo)?.nome} · {dataCurta(item.dia)}{item.hora ? ` ${item.hora}` : ''}{item.local ? ` · ${item.local}` : ''} · {PAPEIS_NO_EVENTO.find(p => p.id === item.papel)?.nome}</small>
          {(item.obraIds?.length ?? 0) > 0 && <small> · {item.obraIds!.map(id => minhasObras.find(o => o.id === id)?.titulo).filter(Boolean).join(', ')}</small>}
          {preparo > 0 && <small> · ensaios: {tempo(preparo)}</small>}
          {item.projetoId && <small> · em {quests.find(q => q.id === item.projetoId)?.title ?? projetos.find(p => p.id === item.projetoId)?.title ?? 'Grande Obra'}</small>}
          {item.foiTrabalho && <small> · foi trabalho{noOficio ? `, lançado em ${nomeDe(oficios.map(o => ({ id: o.id, nome: o.profissao.texto })), item.oficioId ?? '')}` : ', paga no Ofício'}</small>}
          {feito && <small> · concluído</small>}
          {!feito && !item.foiTrabalho && passou && <small> · passou, falta concluir</small>}
        </span>
        <div className="liceu-marcas">
          {!item.foiTrabalho && !feito && item.encargoId && <button type="button" onClick={() => setErro(tentar(() => loja.completeTask(item.encargoId!, item.minutos)))}>Concluir</button>}
          {!item.foiTrabalho && feito && item.encargoId && <button type="button" onClick={() => loja.uncompleteTask(item.encargoId!)}>Desfazer</button>}
          {item.foiTrabalho && !noOficio && ativos.length > 0 && <button type="button" onClick={() => setErro(tentar(() => loja.lancarEventoNoOficio(item.id, oficioDoLancamento.id)))}>Lançar no Ofício</button>}
          {!feito && !noOficio && <button type="button" onClick={() => editar(item)}>Editar</button>}
          <button type="button" aria-label={`Apagar ${item.titulo}`} onClick={() => { if (window.confirm(`Apagar "${item.titulo}"?`)) setErro(tentar(() => loja.removerEvento(item.id))); }}>Apagar</button>
        </div>
      </li>;
    })}</ul>

    <form className="liceu-form" onSubmit={enviar}>
      <label>Evento<input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} placeholder="Recital de fim de ano, Mostra do bairro…" /></label>
      <div className="liceu-duas">
        <label>Tipo<select value={tipo} onChange={e => setTipo(e.target.value as TipoDeEvento)}>{TIPOS_DE_EVENTO.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></label>
        <label>Seu papel<select value={papel} onChange={e => setPapel(e.target.value as PapelNoEvento)}>{PAPEIS_NO_EVENTO.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
      </div>
      <div className="liceu-duas">
        <label>Dia<input type="date" value={dia} onChange={e => setDia(e.target.value)} /></label>
        <label>Hora (opcional)<input type="time" value={hora} onChange={e => setHora(e.target.value)} /></label>
      </div>
      <label>Local (opcional)<input value={local} onChange={e => setLocal(e.target.value)} maxLength={160} /></label>
      <div className="liceu-duas">
        <label>Tempo de palco (min)<input inputMode="numeric" value={minutos} onChange={e => setMinutos(e.target.value)} /></label>
        <label>Esforço<select value={esforco} onChange={e => setEsforco(e.target.value)}>{ESFORCOS.map((rotulo, i) => <option key={rotulo} value={i + 1}>{rotulo}</option>)}</select></label>
      </div>
      {minhasObras.length > 0 && <fieldset><legend>Obras apresentadas</legend>{minhasObras.map(obra =>
        <label key={obra.id}><input type="checkbox" checked={obras.has(obra.id)} onChange={() => alternar(obra.id)} /> {obra.titulo}</label>)}</fieldset>}
      <label><input type="checkbox" checked={foiTrabalho} onChange={e => setFoiTrabalho(e.target.checked)} /> Foi trabalho (show pago, aula dada, encomenda): paga no Ofício, não aqui</label>
      {!foiTrabalho && (quests.length > 0 || projetos.length > 0) && <label>Dentro de uma Grande Obra ou Jornada (opcional)<select value={projetoId} onChange={e => setProjetoId(e.target.value)}>
        <option value="">Nenhuma</option>
        {projetos.map(p => <option key={p.id} value={p.id}>Grande Obra · {p.title}</option>)}
        {quests.map(q => <option key={q.id} value={q.id}>Jornada · {q.title}</option>)}
      </select></label>}
      {foiTrabalho && ativos.length === 0 && <p className="liceu-nota">Cadastre um ofício para lançar esse evento como trabalho.</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">{editando ? 'Salvar evento' : 'Marcar evento'}</button>
        {editando && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={limpar}>Cancelar</button>}
      </div>
    </form>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
