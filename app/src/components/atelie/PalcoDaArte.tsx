import { useState } from 'react';
import { dataCurta, tempo, tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { aulasDoDia } from '@/lib/liceu/grade';
import { PAPEIS_NO_EVENTO, TIPOS_DE_EVENTO, eventosDe, obrasDe, type Arte, type Esforco, type Evento, type PapelNoEvento, type TipoDeEvento } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { useConfirmar } from '@/components/morada/useConfirmar';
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
  const [pedir, confirmacao] = useConfirmar();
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

    {pedeOficio && ativos.length > 1 && <label className="ds-campo"><span>Lançar no ofício</span><Seletor rotulo="Lançar no ofício" value={oficioDoLancamento.id} onChange={setOficioEscolhido}
      opcoes={ativos.map(oficio => ({ valor: oficio.id, rotulo: `${oficio.profissao.texto}${oficio.empresa ? ` · ${oficio.empresa}` : ''}` }))} /></label>}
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
        <div className="liceu-acoes" data-curto="">
          {!item.foiTrabalho && !feito && item.encargoId && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setErro(tentar(() => loja.completeTask(item.encargoId!, item.minutos)))}>Concluir</button>}
          {!item.foiTrabalho && feito && item.encargoId && <button type="button" className="ds-elo" onClick={() => loja.uncompleteTask(item.encargoId!)}>Desfazer</button>}
          {item.foiTrabalho && !noOficio && ativos.length > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setErro(tentar(() => loja.lancarEventoNoOficio(item.id, oficioDoLancamento.id)))}>Lançar no Ofício</button>}
          {!feito && !noOficio && <button type="button" className="ds-elo" onClick={() => editar(item)}>Editar</button>}
          <button type="button" className="ds-elo" aria-label={`Apagar ${item.titulo}`} onClick={() => pedir({ titulo: `Apagar "${item.titulo}"?`, texto: item.encargoId ? 'O encargo dele sai junto. Não dá para desfazer.' : 'Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => setErro(tentar(() => loja.removerEvento(item.id))) })}>Apagar</button>
        </div>
      </li>;
    })}</ul>

    <form className="liceu-form" onSubmit={enviar}>
      <label className="ds-campo"><span>Evento</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} placeholder="Recital de fim de ano, Mostra do bairro…" /></label>
      <div className="liceu-duas">
        <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo" value={tipo} onChange={valor => setTipo(valor as TipoDeEvento)} opcoes={TIPOS_DE_EVENTO.map(t => ({ valor: t.id, rotulo: t.nome }))} /></label>
        <label className="ds-campo"><span>Seu papel</span><Seletor rotulo="Seu papel" value={papel} onChange={valor => setPapel(valor as PapelNoEvento)} opcoes={PAPEIS_NO_EVENTO.map(p => ({ valor: p.id, rotulo: p.nome }))} /></label>
      </div>
      <div className="liceu-duas">
        <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" value={dia} required onChange={setDia} /></label>
        <label className="ds-campo"><span>Hora (opcional)</span><CarrosselDeHora rotulo="Hora (opcional)" opcional value={hora} onChange={setHora} /></label>
      </div>
      <label className="ds-campo"><span>Local (opcional)</span><input value={local} onChange={e => setLocal(e.target.value)} maxLength={160} /></label>
      <div className="liceu-duas">
        <label className="ds-campo"><span>Tempo de palco (min)</span><input inputMode="numeric" value={minutos} onChange={e => setMinutos(e.target.value)} /></label>
        <label className="ds-campo"><span>Esforço</span><Seletor rotulo="Esforço" value={String(esforco)} onChange={setEsforco} opcoes={ESFORCOS.map((rotulo, i) => ({ valor: String(i + 1), rotulo }))} /></label>
      </div>
      {minhasObras.length > 0 && <fieldset><legend>Obras apresentadas</legend>{minhasObras.map(obra =>
        <label key={obra.id}><input type="checkbox" checked={obras.has(obra.id)} onChange={() => alternar(obra.id)} /> {obra.titulo}</label>)}</fieldset>}
      <label className="liceu-linha atelie-trabalho"><input type="checkbox" checked={foiTrabalho} onChange={e => setFoiTrabalho(e.target.checked)} /><span>Foi trabalho (show pago, aula dada, encomenda): paga no Ofício, não aqui</span></label>
      {!foiTrabalho && (quests.length > 0 || projetos.length > 0) && <label className="ds-campo"><span>Dentro de uma Grande Obra ou Jornada (opcional)</span><Seletor rotulo="Dentro de uma Grande Obra ou Jornada (opcional)" value={projetoId} onChange={setProjetoId}
        opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...projetos.map(p => ({ valor: p.id, rotulo: `Grande Obra · ${p.title}` })), ...quests.map(q => ({ valor: q.id, rotulo: `Jornada · ${q.title}` }))]} /></label>}
      {foiTrabalho && ativos.length === 0 && <p className="liceu-nota">Cadastre um ofício para lançar esse evento como trabalho.</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">{editando ? 'Salvar evento' : 'Marcar evento'}</button>
        {editando && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={limpar}>Cancelar</button>}
      </div>
    </form>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {confirmacao}
  </div>;
}
