import { useId, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Archive, ArchiveRestore, Check, Clock, ClipboardCopy, FileText, PauseCircle, PencilLine, Play, Plus, SkipForward, Undo2 } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { CampoHora } from '@/components/cycles/CampoHora';
import { RecurrenceEditor, resumoDaAgenda, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { useAppStore } from '@/stores/appStore';
import { findBoticaHabit } from '@/stores/app/botica';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import {
  AREA_PADRAO, CATEGORIAS, adesaoDosDias, previsaoDoFrasco, pausadoAgora, situacaoDaValidade, resumoDeAdesao, FORMAS, buscarItens, duracaoEmDias, fimPorDuracao, totalDeDoses, dosesDoDia, estoqueDe, formaDe, readBoticaSettings, unidadeDe, situacaoDoEstoque,
  type CategoriaBotica, type EntradaItem, type FormaBotica, type ItemBotica,
} from '@/lib/botica/itens';
import { listaParaMedico } from '@/lib/botica/lista';
import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import { dateToInput } from '@/lib/temporal/recurrence';
import { areaHref } from '@/components/elemental/navigation';
import './botica.css';

const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';
const num = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
/** Para onde o item vai: "Reconhecido como Suplemento: aparece em Nutrição › Suplementação". */
function destinoDe(categoria: CategoriaBotica) {
  const { areaId, subareaId } = AREA_PADRAO[categoria];
  const area = AREAS_WITH_SUBAREAS.find(item => item.id === areaId);
  const sub = area?.subareas.find(item => item.id === subareaId);
  return `Vai para ${area?.name ?? 'sua área'} › ${sub?.name ?? ''}. A área segue a categoria que você escolher.`;
}
const rotuloDose = (item: ItemBotica, dose: number) => `${num(dose)} ${unidadeDe(item.forma, dose)}`;

interface Rascunho {
  nome: string; principioAtivo: string; concentracao: string; forma: FormaBotica; categoria: CategoriaBotica; necessario: boolean;
  horarios: { id?: string; hora: string; dose: string }[]; agenda: RecurrenceEditorValue; inicio: string; fim: string; avisoDias: string; instrucoes: string; validade: string;
  /** Duração em dias; vazio quando a data final foi escolhida direto ou não há fim. */
  duracao: string;
}
const rascunhoNovo = (): Rascunho => ({
  nome: '', principioAtivo: '', concentracao: '', forma: 'comprimido', categoria: 'remedio', necessario: false,
  horarios: [{ hora: '08:00', dose: '1' }], agenda: { type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } },
  inicio: dateToInput(new Date()), fim: '', avisoDias: '7', instrucoes: '', validade: '', duracao: '',
});
const rascunhoDe = (item: ItemBotica): Rascunho => ({
  nome: item.nome, principioAtivo: item.principioAtivo ?? '', concentracao: item.concentracao ?? '', forma: item.forma, categoria: item.categoria, necessario: item.necessario,
  horarios: item.horarios.map(h => ({ id: h.id, hora: h.hora, dose: String(h.dose) })), agenda: { type: item.recurrenceType, config: { ...item.recurrenceConfig } },
  inicio: item.inicio, fim: item.fim ?? '', avisoDias: String(item.avisoDias), instrucoes: item.instrucoes ?? '', validade: item.validade ?? '',
  duracao: item.fim ? String(duracaoEmDias(item.inicio, item.fim) ?? '') : '',
});
const entradaDe = (r: Rascunho): EntradaItem => ({
  nome: r.nome, principioAtivo: r.principioAtivo, concentracao: r.concentracao, forma: r.forma, categoria: r.categoria, necessario: r.necessario,
  horarios: r.necessario ? [] : r.horarios.map(h => ({ ...(h.id ? { id: h.id } : {}), hora: h.hora, dose: Number(h.dose.replace(',', '.')) })),
  recurrenceType: r.agenda.type, recurrenceConfig: r.agenda.config, inicio: r.inicio, ...(r.fim ? { fim: r.fim } : {}), avisoDias: Number(r.avisoDias), ...(r.validade ? { validade: r.validade } : {}),
  instrucoes: r.instrucoes,
});

export function Botica() {
  const id = useId();
  const user = useAppStore(state => state.user);
  const habits = useAppStore(state => state.habits);
  const store = useAppStore();
  const settings = useMemo(() => readBoticaSettings(user.botica), [user.botica]);
  const hoje = new Date(), chave = dailyDateKey(hoje);
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState({ texto: '', erro: false });
  const [edicao, setEdicao] = useState<{ id?: string; rascunho: Rascunho } | null>(null);
  const [compra, setCompra] = useState<{ itemId: string; valor: string } | null>(null);
  const [ajuste, setAjuste] = useState<{ itemId: string; valor: string } | null>(null);
  const [outroHorario, setOutroHorario] = useState<{ itemId: string; doseId: string; hora: string } | null>(null);
  const [verArquivados, setVerArquivados] = useState(false);
  const [lista, setLista] = useState<string | null>(null);
  const [janela, setJanela] = useState<7 | 30>(7);

  const agir = (acao: () => void, texto: string) => {
    try { acao(); setAviso({ texto, erro: false }); } catch (error) { setAviso({ texto: erroDe(error), erro: true }); }
  };
  const entradasDe = (itemId: string) => findBoticaHabit(habits, itemId)?.dailyEntries ?? [];
  const entradas = new Map(settings.itens.map(item => [item.id, entradasDe(item.id)]));
  const doses = dosesDoDia(settings, entradas, hoje, chave);
  const tomadas = doses.filter(d => d.estado === 'tomada').length;
  const historico = adesaoDosDias(settings, entradas, hoje, janela);
  const adesao = resumoDeAdesao(historico);
  const visiveis = buscarItens(settings.itens.filter(item => verArquivados || !item.arquivado), busca);


  /** "Comprei" soma ao estoque; "Ajustar" recebe o que há de verdade e lança só a diferença (o histórico não é reescrito). */
  const acoesEstoque = (item: ItemBotica, estoque: number | null) => {
    const unidade = formaDe(item.forma).plural;
    if (compra?.itemId === item.id) return <form className="botica-inline" onSubmit={event => { event.preventDefault(); agir(() => { store.addBoticaPurchase(item.id, Number(compra.valor.replace(',', '.'))); setCompra(null); }, 'Compra registrada.'); }}>
      <label>Quantidade comprada ({unidade}) <input inputMode="decimal" required value={compra.valor} onChange={event => setCompra({ ...compra, valor: event.target.value })} /></label>
      <button type="submit" className="ds-elo">Registrar</button><button type="button" className="ds-elo" onClick={() => setCompra(null)}>Cancelar</button></form>;
    if (ajuste?.itemId === item.id) return <form className="botica-inline" onSubmit={event => {
      event.preventDefault();
      const real = Number(ajuste.valor.replace(',', '.'));
      if (!Number.isFinite(real) || real < 0) { setAviso({ texto: 'Informe quanto há de verdade, zero ou mais.', erro: true }); return; }
      const diferenca = Math.round((real - (estoque ?? 0)) * 1000) / 1000;
      if (diferenca === 0) { setAjuste(null); setAviso({ texto: 'O estoque já estava certo.', erro: false }); return; }
      agir(() => { store.adjustBoticaStock(item.id, diferenca); setAjuste(null); }, `Estoque ajustado para ${num(real)} ${unidadeDe(item.forma, real)}.`);
    }}>
      <label>Quanto há de verdade ({unidade}) <input inputMode="decimal" required value={ajuste.valor} onChange={event => setAjuste({ ...ajuste, valor: event.target.value })} /></label>
      <button type="submit" className="ds-elo">Ajustar</button><button type="button" className="ds-elo" onClick={() => setAjuste(null)}>Cancelar</button></form>;
    return <span className="botica-acoes">
      <button type="button" className="ds-elo" onClick={() => setCompra({ itemId: item.id, valor: '' })}><Plus size={16} aria-hidden="true" />Comprei</button>
      <button type="button" className="ds-elo" onClick={() => setAjuste({ itemId: item.id, valor: estoque !== null ? String(Math.max(0, estoque)) : '' })}><PencilLine size={16} aria-hidden="true" />Ajustar estoque</button>
    </span>;
  };

  const salvar = (event: FormEvent) => {
    event.preventDefault();
    if (!edicao) return;
    try {
      const salvo = store.saveBoticaItem(entradaDe(edicao.rascunho), edicao.id);
      setEdicao(null); setAviso({ texto: `${salvo.nome} salvo.`, erro: false });
    } catch (error) { setAviso({ texto: erroDe(error), erro: true }); }
  };
  const campo = (patch: Partial<Rascunho>) => setEdicao(atual => atual && { ...atual, rascunho: { ...atual.rascunho, ...patch } });
  const r = edicao?.rascunho;

  return <AppLayout>
    <div className="elemental-system botica">
      <nav className="botica-voltar" aria-label="Navegação da Botica">
        <Link className="ds-elo" to={areaHref('terra', 'area-saude-fisica')}><ArrowLeft size={16} aria-hidden="true" />Saúde Física</Link>
        <Link className="ds-elo" to="/ciclos">Ver em Ciclos</Link>
      </nav>
      <header className="botica-topo">
        <h1>Botica</h1>
        <p>Remédios, suplementos e cuidados, cada um na sua hora. {tomadas} de {doses.length} {doses.length === 1 ? 'dose' : 'doses'} hoje.</p>
      </header>

      <p className="botica-mensagem" role={aviso.erro ? 'alert' : 'status'} data-erro={aviso.erro || undefined}>{aviso.texto}</p>

      <section aria-labelledby={`${id}-hoje`}>
        <div className="ds-secao"><h2 id={`${id}-hoje`}>Hoje</h2><small>{doses.length ? `${tomadas}/${doses.length}` : 'Nada agendado'}</small></div>
        {doses.length === 0 ? <p className="botica-vazio">Nenhuma dose para hoje. Cadastre um item com horário abaixo.</p> : <ol className="botica-doses">{doses.map(dose => {
          const { item, horario } = dose;
          return <li key={`${item.id}:${horario.id}`} className="ds-linha botica-dose" data-estado={dose.estado}>
            <span><strong>{item.nome}</strong> <small>{horario.hora} · {rotuloDose(item, horario.dose)}</small>
              {situacaoDaValidade(item, hoje)?.vencida && <small className="botica-marco" role="status">Embalagem vencida: confira antes de tomar</small>}
              {dose.estado !== 'pendente' && dose.registradaEm && <small className="botica-marco">{dose.estado === 'tomada' ? `Tomada às ${hora(dose.registradaEm)}` : 'Pulada'}</small>}
            </span>
            <span className="botica-acoes">
              {dose.estado === 'pendente' ? <>
                <button type="button" className="ds-elo" onClick={() => agir(() => { store.takeBoticaDose(item.id, horario.id, hoje); }, `${item.nome} marcado.`)}><Check size={16} aria-hidden="true" />Tomei</button>
                <button type="button" className="ds-elo" aria-expanded={outroHorario?.doseId === horario.id} onClick={() => setOutroHorario(atual => atual?.doseId === horario.id ? null : { itemId: item.id, doseId: horario.id, hora: horario.hora })}><Clock size={16} aria-hidden="true" />Outro horário</button>
                <button type="button" className="ds-elo" onClick={() => agir(() => store.skipBoticaDose(item.id, horario.id, hoje), 'Dose pulada. Não conta como tomada.')}><SkipForward size={16} aria-hidden="true" />Pular</button>
              </> : <button type="button" className="ds-elo" aria-label={`Desfazer ${item.nome} das ${horario.hora}`} onClick={() => agir(() => store.undoBoticaDose(item.id, horario.id, hoje), 'Registro desfeito.')}><Undo2 size={16} aria-hidden="true" />Desfazer</button>}
            </span>
            {outroHorario?.doseId === horario.id && <form className="botica-inline" onSubmit={event => {
              event.preventDefault();
              const [h, m] = outroHorario.hora.split(':').map(Number), quando = new Date(hoje); quando.setHours(h, m, 0, 0);
              agir(() => { store.takeBoticaDose(item.id, horario.id, hoje, quando); setOutroHorario(null); }, `${item.nome} marcado às ${outroHorario.hora}.`);
            }}><label>Tomei às <CampoHora rotulo="Hora em que tomou" obrigatorio value={outroHorario.hora} onChange={hora => setOutroHorario({ ...outroHorario, hora })} /></label><button type="submit" className="ds-elo">Registrar</button></form>}
          </li>;
        })}</ol>}
      </section>

      <section aria-labelledby={`${id}-adesao`}>
        <div className="ds-secao"><h2 id={`${id}-adesao`}>Últimos dias</h2>
          <span className="botica-acoes" role="group" aria-label="Período">
            {([7, 30] as const).map(dias => <button key={dias} type="button" className="ds-elo" aria-pressed={janela === dias} onClick={() => setJanela(dias)}>{dias} dias</button>)}
          </span></div>
        {adesao.vencidas === 0 ? <p className="botica-vazio">Ainda não há doses vencidas neste período.</p> : <>
          <p className="botica-adesao-resumo"><strong>{Math.round((adesao.taxa ?? 0) * 100)}%</strong> das doses tomadas: {adesao.tomadas} de {adesao.vencidas}
            {adesao.puladas > 0 && ` · ${adesao.puladas} ${adesao.puladas === 1 ? 'pulada' : 'puladas'}`}{adesao.esquecidas > 0 && ` · ${adesao.esquecidas} ${adesao.esquecidas === 1 ? 'esquecida' : 'esquecidas'}`}</p>
          <ol className="botica-historico">{historico.filter(dia => dia.doses.length > 0).map(dia => <li key={dia.dateKey} className="botica-dia">
            <span className="botica-dia-data">{dia.ehHoje ? 'Hoje' : dia.data.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</span>
            <ul className="botica-dia-doses">{dia.doses.map(dose => <li key={`${dose.item.id}:${dose.horario.id}`} data-estado={dose.estado}>
              <span className="botica-marca" aria-hidden="true" />{dose.horario.hora} {dose.item.nome} <small>{{ tomada: 'tomada', pulada: 'pulada', esquecida: 'esquecida', pendente: 'ainda hoje' }[dose.estado]}</small></li>)}</ul>
          </li>)}</ol></>}
      </section>

      <section aria-labelledby={`${id}-itens`}>
        <div className="ds-secao"><h2 id={`${id}-itens`}>Itens</h2>
          <button type="button" className="ds-elo" onClick={() => setEdicao({ rascunho: rascunhoNovo() })}><Plus size={16} aria-hidden="true" />Novo item</button></div>
        {settings.itens.length > 0 && <div className="botica-filtros">
          <input type="search" aria-label="Buscar por nome ou princípio ativo" placeholder="Buscar por nome ou princípio ativo…" value={busca} onChange={event => setBusca(event.target.value)} />
          <label><input type="checkbox" checked={verArquivados} onChange={event => setVerArquivados(event.target.checked)} /> Mostrar arquivados</label>
        </div>}
        {visiveis.length === 0 ? <p className="botica-vazio">{settings.itens.length ? 'Nada encontrado.' : 'Nenhum item ainda. "Novo item" cadastra um remédio, suplemento ou cuidado.'}</p>
          : <ul className="botica-itens">{visiveis.map(item => {
            const estoque = estoqueDe(item, settings, entradasDe(item.id).map(e => ({ ...e, itemId: item.id })));
            const semCompras = !settings.lancamentos.some(l => l.itemId === item.id);
            const sit = semCompras ? null : situacaoDoEstoque(item, estoque);
            const usos = settings.usos.filter(u => u.itemId === item.id && u.dateKey === chave);
            return <li key={item.id} className="botica-item" data-arquivado={item.arquivado || undefined}>
              <div className="botica-item-topo"><div><strong>{item.nome}</strong>
                <small>{[item.principioAtivo, item.concentracao, formaDe(item.forma).rotulo, CATEGORIAS.find(c => c.valor === item.categoria)?.rotulo].filter(Boolean).join(' · ')}</small></div>
                <span className="botica-acoes">
                  <button type="button" className="ds-elo" aria-label={`Editar ${item.nome}`} onClick={() => setEdicao({ id: item.id, rascunho: rascunhoDe(item) })}><PencilLine size={16} aria-hidden="true" />Editar</button>
                  {!item.necessario && !item.arquivado && <button type="button" className="ds-elo" aria-label={`${pausadoAgora(item) ? 'Retomar' : 'Pausar'} ${item.nome}`} onClick={() => agir(() => store.setBoticaItemPaused(item.id, !pausadoAgora(item)), pausadoAgora(item) ? 'Tratamento retomado.' : 'Tratamento pausado. As doses saem da rotina até você retomar.')}>
                    {pausadoAgora(item) ? <Play size={16} aria-hidden="true" /> : <PauseCircle size={16} aria-hidden="true" />}{pausadoAgora(item) ? 'Retomar' : 'Pausar'}</button>}
                  <button type="button" className="ds-elo" aria-label={`${item.arquivado ? 'Reativar' : 'Arquivar'} ${item.nome}`} onClick={() => agir(() => store.setBoticaItemArchived(item.id, !item.arquivado), item.arquivado ? 'Item reativado.' : 'Item arquivado; o histórico fica.')}>
                    {item.arquivado ? <ArchiveRestore size={16} aria-hidden="true" /> : <Archive size={16} aria-hidden="true" />}{item.arquivado ? 'Reativar' : 'Arquivar'}</button></span></div>
              <p className="botica-agenda">{item.necessario ? 'Quando necessário' : `${resumoDaAgenda({ type: item.recurrenceType, config: item.recurrenceConfig })} · ${item.horarios.map(h => `${h.hora} (${rotuloDose(item, h.dose)})`).join(', ')}`}</p>
              {item.instrucoes && <p className="botica-instrucoes">{item.instrucoes}</p>}
              {pausadoAgora(item) && <p className="botica-aviso-item" role="status">Pausado: sem doses na rotina até retomar.</p>}
              {(() => {
                const val = situacaoDaValidade(item, hoje);
                if (!val || item.arquivado) return null;
                const quando = (item.validade ?? '').split('-').reverse().join('/');
                return <p className="botica-validade" data-aviso={val.avisar || undefined} role={val.avisar ? 'status' : undefined}>
                  {val.vencida ? `Embalagem vencida em ${quando}. Confira antes de usar.` : val.dias === 0 ? `A embalagem vence hoje (${quando}).` : val.avisar ? `A embalagem vence em ${val.dias} ${val.dias === 1 ? 'dia' : 'dias'} (${quando}).` : `Validade: ${quando}.`}</p>;
              })()}
              {item.necessario && !item.arquivado && <div className="botica-inline">
                <button type="button" className="ds-elo" onClick={() => agir(() => { store.useBoticaAsNeeded(item.id, 1, hoje); }, `Uso de ${item.nome} registrado. Não pontua.`)}><Plus size={16} aria-hidden="true" />Usei agora (1 {unidadeDe(item.forma, 1)})</button>
                {usos.length > 0 && <small>{usos.length} {usos.length === 1 ? 'uso' : 'usos'} hoje · <button type="button" className="ds-elo" onClick={() => agir(() => store.undoBoticaUse(usos[usos.length - 1].id), 'Último uso desfeito.')}>Desfazer o último</button></small>}
              </div>}
              {sit ? <div className="botica-estoque" data-aviso={sit.avisar || sit.acabou || undefined}>
                <span><strong>Estoque: {num(sit.estoque)} {unidadeDe(item.forma, sit.estoque)}</strong>{sit.diasRestantes !== null && <small> · dura cerca de {sit.diasRestantes} {sit.diasRestantes === 1 ? 'dia' : 'dias'}</small>}</span>
                {(sit.avisar || sit.acabou) && <em role="status">{sit.acabou ? 'Acabou ou foi lançado a mais: confira o estoque.' : `Falta menos de ${item.avisoDias} dias. Hora de comprar.`}</em>}
                {acoesEstoque(item, estoque)}
              </div> : semCompras && estoque !== null ? <div className="botica-estoque">
                <small>Sem estoque registrado. Use "Comprei" para começar a contar.</small>
                {acoesEstoque(item, estoque)}
              </div> : !item.arquivado && !item.necessario && !formaDe(item.forma).contavel ? (() => {
                const prev = previsaoDoFrasco(item, settings, chave);
                const dd = (k: string | null) => (k ?? '').split('-').reverse().join('/');
                return <div className="botica-estoque" data-aviso={prev.avisar || prev.passouDaMedia || undefined}>
                  <span><strong>{prev.aberto ? `Frasco aberto há ${prev.abertoHa} ${prev.abertoHa === 1 ? 'dia' : 'dias'}` : 'Nenhum frasco aberto'}</strong>
                    {prev.duracaoMedia !== null && <small> · costuma durar {prev.duracaoMedia} {prev.duracaoMedia === 1 ? 'dia' : 'dias'} ({prev.frascosMedidos} {prev.frascosMedidos === 1 ? 'frasco medido' : 'frascos medidos'})</small>}</span>
                  {prev.duracaoMedia === null && <small>Anote quando abrir um frasco e quando ele acabar. Depois do primeiro frasco, o app aprende quanto dura e avisa antes.</small>}
                  {prev.aberto && prev.acabaEm && !prev.passouDaMedia && <small>Deve acabar por volta de {dd(prev.acabaEm)}{prev.diasRestantes !== null ? ` (${prev.diasRestantes === 0 ? 'hoje' : `em ${prev.diasRestantes} ${prev.diasRestantes === 1 ? 'dia' : 'dias'}`})` : ''}.</small>}
                  {prev.avisar && <em role="status">Falta menos de {item.avisoDias} dias pela média. Hora de comprar.</em>}
                  {prev.passouDaMedia && <em role="status">Já passou da duração média: confira se o frasco acabou.</em>}
                  <span className="botica-acoes">
                    <button type="button" className="ds-elo" onClick={() => agir(() => store.openBoticaBottle(item.id), 'Frasco novo anotado.')}><Plus size={16} aria-hidden="true" />Abri um frasco novo</button>
                    {prev.aberto && <button type="button" className="ds-elo" onClick={() => agir(() => store.finishBoticaBottle(item.id), 'Anotado: o frasco acabou.')}><Check size={16} aria-hidden="true" />Acabou</button>}
                    {(prev.aberto || prev.frascosMedidos > 0) && <button type="button" className="ds-elo" onClick={() => agir(() => store.undoBoticaBottle(item.id), 'Último passo desfeito.')}><Undo2 size={16} aria-hidden="true" />Desfazer</button>}
                  </span>
                </div>;
              })() : null}
            </li>;
          })}</ul>}
      </section>

      {edicao && r && <form className="botica-form" onSubmit={salvar} aria-labelledby={`${id}-form`}>
        <h2 id={`${id}-form`}>{edicao.id ? 'Editar item' : 'Novo item'}</h2>
        <label>Nome (como você chama)<input required maxLength={60} value={r.nome} onChange={event => campo({ nome: event.target.value })} /></label>
        <label>Princípio ativo ou genérico (opcional)<input maxLength={60} value={r.principioAtivo} onChange={event => campo({ principioAtivo: event.target.value })} /></label>
        <div className="botica-form-duas">
          <label>Categoria<select value={r.categoria} onChange={event => campo({ categoria: event.target.value as CategoriaBotica })}>{CATEGORIAS.map(c => <option key={c.valor} value={c.valor}>{c.rotulo}</option>)}</select></label>
          <label>Forma<select value={r.forma} onChange={event => campo({ forma: event.target.value as FormaBotica })}>{FORMAS.map(f => <option key={f.valor} value={f.valor}>{f.rotulo}</option>)}</select></label>
        </div>
        <p className="botica-destino" role="status">{destinoDe(r.categoria)}</p>
        <label>Concentração (opcional, ex.: 500 mg)<input maxLength={40} value={r.concentracao} onChange={event => campo({ concentracao: event.target.value })} /></label>
        <label className="botica-check"><input type="checkbox" checked={r.necessario} disabled={Boolean(edicao.id)} onChange={event => campo({ necessario: event.target.checked })} /> Só quando necessário (sem agenda, não pontua)</label>
        {!r.necessario && <>
          <fieldset className="botica-horarios"><legend>Horários e dose ({formaDe(r.forma).plural})</legend>
            {r.horarios.map((h, index) => <div key={h.id ?? index} className="botica-horario">
              <CampoHora rotulo={`Horário ${index + 1}`} obrigatorio value={h.hora} onChange={hora => campo({ horarios: r.horarios.map((x, i) => i === index ? { ...x, hora } : x) })} />
              <input inputMode="decimal" aria-label={`Dose do horário ${index + 1}`} required value={h.dose} onChange={event => campo({ horarios: r.horarios.map((x, i) => i === index ? { ...x, dose: event.target.value } : x) })} />
              {r.horarios.length > 1 && <button type="button" className="ds-elo" aria-label={`Remover horário ${index + 1}`} onClick={() => campo({ horarios: r.horarios.filter((_, i) => i !== index) })}>Remover</button>}
            </div>)}
            <button type="button" className="ds-elo" onClick={() => campo({ horarios: [...r.horarios, { hora: '12:00', dose: r.horarios[0]?.dose ?? '1' }] })}><Plus size={16} aria-hidden="true" />Outro horário</button>
          </fieldset>
          <RecurrenceEditor value={r.agenda} onChange={agenda => campo({ agenda })} semHorario referenceDate={new Date(`${r.inicio}T12:00:00`)} />
          <div className="botica-form-duas">
            <label>Início<input type="date" required value={r.inicio} onChange={event => {
              const inicio = event.target.value, dias = Number(r.duracao);
              // Com duração definida, mudar o início leva a data final junto.
              campo({ inicio, ...(r.duracao && fimPorDuracao(inicio, dias) ? { fim: fimPorDuracao(inicio, dias)! } : {}) });
            }} /></label>
            <label>Duração (dias, opcional)<input type="number" inputMode="numeric" min={1} max={366} placeholder="ex.: 10" value={r.duracao} onChange={event => {
              const valor = event.target.value, fim = valor ? fimPorDuracao(r.inicio, Number(valor)) : '';
              campo({ duracao: valor, fim: fim ?? r.fim });
            }} /></label>
            <label>Termina em<input type="date" value={r.fim} min={r.inicio} onChange={event => {
              const fim = event.target.value;
              campo({ fim, duracao: fim ? String(duracaoEmDias(r.inicio, fim) ?? '') : '' });
            }} /></label>
          </div>
          {r.fim && (() => {
            const dias = duracaoEmDias(r.inicio, r.fim);
            const total = totalDeDoses({ horarios: r.horarios.map(h => ({ id: '', hora: h.hora, dose: 0 })), recurrenceType: r.agenda.type, recurrenceConfig: r.agenda.config, inicio: r.inicio, fim: r.fim, necessario: false });
            return <p className="botica-resumo-fim" role="status">{dias ? `Termina em ${r.fim.split('-').reverse().join('/')}: ${dias} ${dias === 1 ? 'dia' : 'dias'}${total !== null ? `, ${total} ${total === 1 ? 'dose' : 'doses'} no total` : ''}.` : 'A data final vem antes do início.'}</p>;
          })()}
        </>}
        {(formaDe(r.forma).contavel || !r.necessario) && <label>Avisar quando o estoque ou o frasco durar menos de (dias)<input type="number" min={1} max={90} value={r.avisoDias} onChange={event => campo({ avisoDias: event.target.value })} /></label>}
        <label>Validade da embalagem (opcional)<input type="date" value={r.validade} onChange={event => campo({ validade: event.target.value })} /></label>
        <label>Instruções curtas (opcional)<input maxLength={200} value={r.instrucoes} onChange={event => campo({ instrucoes: event.target.value })} /></label>
        <div className="botica-form-acoes"><button type="submit" className="ds-elo">Salvar</button><button type="button" className="ds-elo" onClick={() => setEdicao(null)}>Cancelar</button></div>
      </form>}

      {settings.itens.length > 0 && <section aria-labelledby={`${id}-medico`}>
        <div className="ds-secao"><h2 id={`${id}-medico`}>Lista para o médico</h2>
          <button type="button" className="ds-elo" aria-expanded={lista !== null} onClick={() => {
            if (lista !== null) { setLista(null); return; }
            const periodo = resumoDeAdesao(adesaoDosDias(settings, entradas, hoje, 30));
            setLista(listaParaMedico(settings.itens, dateToInput(hoje), item => resumoDaAgenda({ type: item.recurrenceType, config: item.recurrenceConfig }),
              { dias: 30, tomadas: periodo.tomadas, vencidas: periodo.vencidas }));
          }}><FileText size={16} aria-hidden="true" />{lista !== null ? 'Fechar' : 'Montar lista'}</button></div>
        {lista !== null && <>
          <p className="botica-limites">Texto montado neste aparelho com o que você cadastrou. Nada é enviado: copie e cole onde quiser (mensagem, e-mail, anotação).</p>
          <pre className="botica-lista" tabIndex={0} aria-label="Lista de remédios, suplementos e cuidados">{lista}</pre>
          <button type="button" className="ds-elo" onClick={() => {
            const copiar = navigator.clipboard?.writeText(lista);
            if (!copiar) { setAviso({ texto: 'Este navegador não deixou copiar. Selecione o texto e copie.', erro: true }); return; }
            copiar.then(() => setAviso({ texto: 'Lista copiada.', erro: false }), () => setAviso({ texto: 'Não foi possível copiar. Selecione o texto e copie.', erro: true }));
          }}><ClipboardCopy size={16} aria-hidden="true" />Copiar</button></>}
      </section>}

      <p className="botica-limites">A Botica registra o que foi prescrito ou escolhido por você. Não sugere dose, não confere interação entre remédios e não substitui orientação médica ou da bula.</p>
    </div>
  </AppLayout>;
}

export default Botica;
