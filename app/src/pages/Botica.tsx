import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { CalendarCheck, ChevronDown, X, ArrowLeft, Pill, Search, Archive, ArchiveRestore, Check, Clock, ClipboardCopy, FileText, Flame, MoreHorizontal, PauseCircle, PencilLine, Play, Plus, Printer, SkipForward, Undo2 } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { useAppStore } from '@/stores/appStore';
import { findBoticaHabit } from '@/stores/app/botica';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import {
  CATEGORIAS, descreverCompostos, adesaoDosDias, previsaoDoFrasco, pausaDoItem, pausadoAgora, situacaoDaValidade, usosRecentes, textoDasDoses, resumoDeAdesao, buscarItens, dosesDoDia, estoqueDe, formaDe, readBoticaSettings, unidadeDe, situacaoDoEstoque,
  type ItemBotica, verboDe,
} from '@/lib/botica/itens';
import { horariosNoDia, momentoDoPlano, planoDaDose } from '@/lib/botica/fases';
import { entradaDe, movimentoDeEstoque, rascunhoDe, rascunhoNovo, type Rascunho } from '@/lib/botica/assistente';
import { listaParaMedico } from '@/lib/botica/lista';
import { PilulaIcone } from '@/components/botica/PilulaIcone';
import { RoloDeHora } from '@/components/botica/RoloDeHora';
import { AssistenteItem } from '@/components/botica/AssistenteItem';
import { AvisosDePush } from '@/components/botica/AvisosDePush';
import { PorNaLista } from '@/components/listas/PorNaLista';
import { Abas } from '@/components/ui/Abas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Dica } from '@/components/ui/Dica';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { NOME_DA_BOTICA, SUBTITULO_DA_BOTICA } from '@/lib/botica/nome';
import { dateToInput } from '@/lib/temporal/recurrence';
import { areaHref } from '@/components/elemental/navigation';
import './botica.css';

const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';
const num = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const rotuloDose = (item: ItemBotica, dose: number) => `${num(dose)} ${unidadeDe(item.forma, dose)}`;

const cap = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export function Botica() {
  const id = useId();
  const user = useAppStore(state => state.user);
  const habits = useAppStore(state => state.habits);
  const store = useAppStore();
  const settings = useMemo(() => readBoticaSettings(user.botica), [user.botica]);
  const hoje = new Date(), chave = dailyDateKey(hoje);
  const [busca, setBusca] = useState('');
  /** A dose recém-tomada: por um instante o frasco tomba e derrama (Pour); some sozinho. */
  const [recem, setRecem] = useState<string | null>(null);
  useEffect(() => { if (!recem) return; const t = window.setTimeout(() => setRecem(null), 1300); return () => window.clearTimeout(t); }, [recem]);
  const [aviso, setAviso] = useState({ texto: '', erro: false });
  /** `receitaId`: o item novo nasce de uma receita da Enfermaria e volta ligado a ela (ADR-020, fase 2). */
  const [edicao, setEdicao] = useState<{ id?: string; rascunho: Rascunho; receitaId?: string } | null>(null);
  const [compra, setCompra] = useState<{ itemId: string; valor: string; validade: string } | null>(null);
  const [ajuste, setAjuste] = useState<{ itemId: string; valor: string } | null>(null);
  const [outroHorario, setOutroHorario] = useState<{ itemId: string; doseId: string; hora: string } | null>(null);
  const [verArquivados, setVerArquivados] = useState(false);
  const [lista, setLista] = useState<string | null>(null);
  const [janela, setJanela] = useState<7 | 30>(7);
  const [diaSel, setDiaSel] = useState<string>('');
  const [params, setParams] = useSearchParams();
  const aba = params.get('aba') === 'meus' ? 'meus' as const : 'hoje' as const;
  const navegar = useNavigate();
  // Vindo de "Cadastrar na Botica" numa receita: o endereço leva só o id dela, e o assistente abre uma vez.
  const receitaPedida = params.get('receita');
  const receitaExiste = useAppStore(state => Boolean(receitaPedida && state.saudeRegistros.some(r => r.id === receitaPedida && r.kind === 'receita')));
  useEffect(() => {
    if (!receitaPedida) return;
    if (receitaExiste) setEdicao({ rascunho: rascunhoNovo(), receitaId: receitaPedida });
    setParams(atual => { const proximo = new URLSearchParams(atual); proximo.delete('receita'); return proximo; }, { replace: true });
  }, [receitaPedida, receitaExiste, setParams]);
  const tira = useRef<HTMLDivElement>(null);
  const abridor = useRef<HTMLElement | null>(null);

  const agir = (acao: () => void, texto: string) => {
    try { acao(); setAviso({ texto, erro: false }); } catch (error) { setAviso({ texto: erroDe(error), erro: true }); }
  };
  const entradasDe = (itemId: string) => findBoticaHabit(habits, itemId)?.dailyEntries ?? [];
  const entradas = new Map(settings.itens.map(item => [item.id, entradasDe(item.id)]));
  const doses = dosesDoDia(settings, entradas, hoje, chave);
  const tomadas = doses.filter(d => d.estado === 'tomada').length;
  const vazio = settings.itens.length === 0;
  const proxima = doses.filter(d => d.estado === 'pendente').sort((a, b) => a.horario.hora.localeCompare(b.horario.hora))[0];
  const historico = adesaoDosDias(settings, entradas, hoje, janela);
  /** Dias seguidos sem dose esquecida (do mais recente para trás). Dia sem dose não quebra nem soma; hoje ainda pendente não quebra. */
  const sequencia = (() => {
    let dias = 0;
    for (const d of historico) {
      if (d.doses.length === 0) continue;
      if (d.esquecidas > 0) break;
      if (d.pendentes > 0) continue;
      dias += 1;
    }
    return dias;
  })();
  const adesao = resumoDeAdesao(historico);
  const dia = historico.find(d => d.dateKey === diaSel) ?? historico[0];
  // Um erro de validação pertence à janela: não fica na página depois que ela abre ou fecha.
  const janelaFechada = edicao === null;
  useEffect(() => { setAviso(atual => atual.erro ? { texto: '', erro: false } : atual); }, [janelaFechada]);
  useEffect(() => { if (tira.current) tira.current.scrollLeft = tira.current.scrollWidth; }, [janela, aba]);
  /** Quem está nos dias de pausa no dia aberto, e quando volta. */
  const emDescanso = settings.itens.flatMap(item => { const fase = pausaDoItem(item, dia.data); return fase?.emPausa ? [{ item, volta: fase.muda }] : []; });
  const diaMes = (chaveDia: string) => chaveDia.split('-').slice(1).reverse().join('/');
  const [rolo, setRolo] = useState<string | null>(null);
  const visiveis = buscarItens(settings.itens.filter(item => verArquivados || !item.arquivado), busca);


  /** "Comprei" soma ao estoque; "Ajustar" recebe o que há de verdade e lança só a diferença (o histórico não é reescrito). */
  const acoesEstoque = (item: ItemBotica, estoque: number | null) => {
    const unidade = formaDe(item.forma).plural;
    if (compra?.itemId === item.id) return <form className="botica-inline" data-curto="" onSubmit={event => { event.preventDefault(); agir(() => { store.addBoticaPurchase(item.id, Number(compra.valor.replace(',', '.')), undefined, compra.validade || undefined); setCompra(null); }, 'Compra registrada.'); }}>
      <label className="ds-campo"><span>Quantidade comprada ({unidade})</span><input inputMode="decimal" required value={compra.valor} onChange={event => setCompra({ ...compra, valor: event.target.value })} /></label>
      <label className="ds-campo"><span>Validade (opcional)</span><CampoDeData rotulo="Validade da embalagem nova" value={compra.validade} onChange={validade => setCompra({ ...compra, validade })} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario">Registrar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setCompra(null)}>Cancelar</button></form>;
    if (ajuste?.itemId === item.id) return <form className="botica-inline" data-curto="" onSubmit={event => {
      event.preventDefault();
      const real = Number(ajuste.valor.replace(',', '.'));
      if (!Number.isFinite(real) || real < 0) { setAviso({ texto: 'Informe quanto há de verdade, zero ou mais.', erro: true }); return; }
      const diferenca = Math.round((real - (estoque ?? 0)) * 1000) / 1000;
      if (diferenca === 0) { setAjuste(null); setAviso({ texto: 'O estoque já estava certo.', erro: false }); return; }
      agir(() => { store.adjustBoticaStock(item.id, diferenca); setAjuste(null); }, `Estoque ajustado para ${num(real)} ${unidadeDe(item.forma, real)}.`);
    }}>
      <label className="ds-campo"><span>Quanto há de verdade ({unidade})</span><input inputMode="decimal" required value={ajuste.valor} onChange={event => setAjuste({ ...ajuste, valor: event.target.value })} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario">Ajustar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAjuste(null)}>Cancelar</button></form>;
    return <span className="botica-acoes">
      <button type="button" className="ds-elo" onClick={() => setCompra({ itemId: item.id, valor: '', validade: '' })}><Plus size={16} aria-hidden="true" />Comprei</button>
      <button type="button" className="ds-elo" onClick={() => setAjuste({ itemId: item.id, valor: estoque !== null ? String(Math.max(0, estoque)) : '' })}><PencilLine size={16} aria-hidden="true" />Ajustar estoque</button>
    </span>;
  };

  /** Salva o item e, se a pessoa informou quanto tem, lança o estoque. Devolve o texto do erro, ou nada quando deu certo. */
  const salvar = (): string | void => {
    if (!edicao) return;
    try {
      const salvo = store.saveBoticaItem(entradaDe(edicao.rascunho), edicao.id);
      const movimento = movimentoDeEstoque(edicao.rascunho, !edicao.id);
      if (movimento?.tipo === 'compra') store.addBoticaPurchase(salvo.id, movimento.quantidade);
      else if (movimento) store.adjustBoticaStock(salvo.id, movimento.quantidade);
      if (edicao.receitaId) { store.ligarItemNaReceita(edicao.receitaId, salvo.id); setEdicao(null); navegar('/enfermaria?aba=papeis'); return; }
      setEdicao(null); setAviso({ texto: `${salvo.nome} salvo.`, erro: false });
    } catch (error) { return erroDe(error); }
  };
  const campo = (patch: Partial<Rascunho>) => setEdicao(atual => atual && { ...atual, rascunho: { ...atual.rascunho, ...patch } });
  const abrirEdicao = (item: ItemBotica) => {
    const estoque = estoqueDe(item, settings, entradasDe(item.id).map(e => ({ ...e, itemId: item.id })));
    setEdicao({ id: item.id, rascunho: rascunhoDe(item, estoque, settings.lancamentos.some(l => l.itemId === item.id)) });
  };

  return <AppLayout>
    <div className="elemental-system botica bot-pagina">
      <nav className="botica-voltar" aria-label={`Navegação de ${NOME_DA_BOTICA}`}>
        <Link className="ds-elo" to={areaHref('terra', 'area-saude-fisica')}><ArrowLeft size={16} aria-hidden="true" />Saúde Física</Link>
        <Link className="ds-elo" to="/ciclos">Ver em Ciclos</Link>
      </nav>
      <header className="ds-topo-guia">
        <h1>{NOME_DA_BOTICA}</h1>
        <p><span className="bot-rotulo">{SUBTITULO_DA_BOTICA}</span>Cada um na sua hora, sem esquecer nenhum.</p>
        {!vazio && <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEdicao({ rascunho: rascunhoNovo() })}><Plus size={16} aria-hidden="true" />Novo item</button></div>}
      </header>

      {!vazio ? <>
      <div className="bot-hoje" data-completo={doses.length > 0 && tomadas === doses.length || undefined}>
        <span key={tomadas} className="bot-anel" style={{ '--parte': `${doses.length ? Math.round((tomadas / doses.length) * 100) : 0}%` } as React.CSSProperties} aria-hidden="true"><b>{tomadas}/{doses.length}</b></span>
        <div>
          <strong>{doses.length === 0 ? 'Nada para hoje' : tomadas === doses.length ? 'Tudo tomado hoje' : `${tomadas} de ${doses.length} ${doses.length === 1 ? 'dose' : 'doses'} hoje`}</strong>
          {sequencia >= 2 && <span className="bot-sequencia"><Flame size={14} aria-hidden="true" />{sequencia} dias seguidos sem esquecer</span>}
          <small>{proxima ? `Próxima: ${proxima.item.nome} às ${proxima.horario.hora}` : doses.length === 0 ? 'Cadastre um item com horário.' : 'Nenhuma dose pendente.'}</small>
        </div>
      </div>

      <Abas base={id} rotulo={`Seções de ${NOME_DA_BOTICA}`} ativa={aba} aoMudar={nova => setParams(nova === 'meus' ? { aba: nova } : {}, { replace: true })} abas={[{ id: 'hoje', rotulo: 'Hoje' }, { id: 'meus', rotulo: 'Meus elixires' }]} />
      <p className="botica-mensagem" role={aviso.erro && !edicao ? 'alert' : 'status'} data-erro={aviso.erro || undefined}>{aviso.texto}</p>
      {aba === 'hoje' && <div role="tabpanel" aria-labelledby={`${id}-aba-hoje`} className="bot-painel">

      <section className="ds-moldura" aria-labelledby={`${id}-hoje`}>
        <h2 id={`${id}-hoje`} className="ds-titulo-ornado">{dia.ehHoje ? 'Hoje' : dia.data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}</h2>
        <p className="bot-secao-nota">{dia.doses.length ? `${dia.tomadas}/${dia.doses.length}` : 'Nada agendado'}</p>
        {dia.doses.length === 0 ? <div className="ds-convite">
          <i className="ds-convite-medalhao" aria-hidden="true"><CalendarCheck size={26} /></i>
          <p>{!dia.ehHoje ? 'Nenhuma dose neste dia.' : emDescanso.length ? 'Nenhuma dose para hoje.' : 'Nenhuma dose para hoje. Cadastre um item com horário abaixo.'}</p>
          {dia.ehHoje && !emDescanso.length && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setEdicao({ rascunho: rascunhoNovo() })}><Plus size={16} aria-hidden="true" />Novo item</button>}
        </div> : <ol className="botica-doses">{dia.doses.map(dose => {
          const { item, horario } = dose;
          const marcada = dose.estado === 'tomada' || dose.estado === 'pulada';
          const agivel = !item.arquivado && !pausadoAgora(item);
          const quandoDe = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number), quando = new Date(dia.data); quando.setHours(h, m, 0, 0); return quando; };
          return <li key={`${item.id}:${horario.id}`} className="ds-linha botica-dose" data-estado={dose.estado} data-recem={recem === `${item.id}:${horario.id}` || undefined}>
            <span className="bot-dose-corpo"><span className="bot-frasco"><PilulaIcone forma={item.forma} aparencia={item.aparencia} nome={item.nome} tamanho={40} /></span><span className="bot-dose-texto"><strong>{item.nome}</strong> <small>{horario.hora} · {rotuloDose(item, horario.dose)}</small>
              {(() => {
                const plano = momentoDoPlano(item, dia.dateKey), antes = plano?.mudouHoje ? plano.anterior?.horarios.find(h => h.id === horario.id)?.dose : undefined;
                return antes !== undefined && antes !== horario.dose && <small className="botica-marco bot-dose-nova" role="status">Dose nova {dia.ehHoje ? 'hoje' : 'neste dia'}: antes, {rotuloDose(item, antes)}</small>;
              })()}
              {dia.ehHoje && situacaoDaValidade(item, hoje)?.vencida && <small className="botica-marco" role="status">Embalagem vencida: confira antes de {verboDe(item.forma).infinitivo}</small>}
              {dose.estado === 'tomada' && dose.registradaEm && <small className="botica-marco">{cap(verboDe(item.forma).passado)} às {hora(dose.registradaEm)}</small>}
              {dose.estado === 'pulada' && <small className="botica-marco">Pulada</small>}
              {dose.estado === 'esquecida' && <small className="botica-marco">Não {verboDe(item.forma).passado}</small>}
            </span></span>
            <span className="botica-acoes">
              {marcada ? <button type="button" className="ds-elo" aria-label={`Desfazer ${item.nome} das ${horario.hora}`} onClick={() => agir(() => store.undoBoticaDose(item.id, horario.id, dia.data), 'Registro desfeito.')}><Undo2 size={16} aria-hidden="true" />Desfazer</button>
                : agivel ? <>
                  <button type="button" className="ds-botao" data-tipo={dia.ehHoje && proxima?.item.id === item.id && proxima.horario.id === horario.id ? 'primario' : 'secundario'} onClick={() => { agir(() => { store.takeBoticaDose(item.id, horario.id, dia.data, dia.ehHoje ? undefined : quandoDe(horario.hora)); toast(`${item.nome} marcado.`, { action: { label: 'Desfazer', onClick: () => agir(() => store.undoBoticaDose(item.id, horario.id, dia.data), 'Registro desfeito.') } }); }, `${item.nome} marcado.`); setRecem(`${item.id}:${horario.id}`); }}><Check size={16} aria-hidden="true" />{verboDe(item.forma).eu}</button>
                  <button type="button" className="ds-elo" aria-expanded={outroHorario?.doseId === horario.id} onClick={() => setOutroHorario(atual => atual?.doseId === horario.id ? null : { itemId: item.id, doseId: horario.id, hora: horario.hora })}><Clock size={16} aria-hidden="true" />Outro horário</button>
                  <button type="button" className="ds-elo" onClick={() => agir(() => store.skipBoticaDose(item.id, horario.id, dia.data), 'Dose pulada. Não conta como tomada.')}><SkipForward size={16} aria-hidden="true" />Pular</button>
                </> : <small>{item.arquivado ? 'Item arquivado' : 'Item pausado'}</small>}
            </span>
            {outroHorario?.doseId === horario.id && <form className="botica-inline" data-curto="" onSubmit={event => {
              event.preventDefault();
              agir(() => { store.takeBoticaDose(item.id, horario.id, dia.data, quandoDe(outroHorario.hora)); setOutroHorario(null); }, `${item.nome} marcado às ${outroHorario.hora}.`);
            }}><div className="bot-tomei-as"><span>{verboDe(item.forma).eu} às</span><RoloDeHora rotulo={`Hora da dose de ${item.nome}`} value={outroHorario.hora} onChange={hora => setOutroHorario({ ...outroHorario, hora })} /></div><button type="submit" className="ds-botao" data-tipo="secundario">Registrar</button></form>}
          </li>;
        })}</ol>}
        {emDescanso.length > 0 && <ul className="bot-descanso" aria-label="Em dias de pausa">{emDescanso.map(({ item, volta }) => <li key={item.id}>
          <PauseCircle size={16} aria-hidden="true" /><span><strong>{item.nome}</strong> em dias de pausa. Volta em {diaMes(volta)}.</span></li>)}</ul>}
      </section>

      <section className="ds-moldura" aria-labelledby={`${id}-dias`}>
        <h2 id={`${id}-dias`} className="ds-titulo-ornado">Dias</h2>
        <div className="bot-periodo ds-fichas ds-fichas--linha" role="group" aria-label="Período">
          {([7, 30] as const).map(dias => <button key={dias} type="button" aria-pressed={janela === dias} onClick={() => setJanela(dias)}>{dias} dias</button>)}
        </div>
        <div className="botica-tira" ref={tira}>
          {[...historico].reverse().map(d => {
            const estado = d.doses.length === 0 ? 'vazio' : d.esquecidas > 0 ? 'esquecida' : d.pendentes > 0 ? 'pendente' : d.puladas > 0 ? 'pulada' : 'ok';
            const nome = d.ehHoje ? 'Hoje' : d.data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
            const resumo = d.doses.length === 0 ? 'sem dose' : `${d.tomadas} de ${d.doses.length} doses tomadas${d.esquecidas ? `, ${d.esquecidas} não ${d.esquecidas === 1 ? 'tomada' : 'tomadas'}` : ''}`;
            return <button key={d.dateKey} type="button" className="botica-cartao" data-estado={estado} aria-pressed={d.dateKey === dia.dateKey}
              aria-label={`${d.ehHoje ? 'Hoje' : d.data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}: ${resumo}`}
              onClick={() => { setDiaSel(d.dateKey); setOutroHorario(null); }}>
              <small>{nome}</small><strong>{d.data.getDate()}</strong><span>{d.doses.length ? `${d.tomadas}/${d.doses.length}` : '–'}</span>
            </button>;
          })}
        </div>
        {adesao.vencidas > 0 && <p className="botica-adesao-resumo"><strong>{Math.round((adesao.taxa ?? 0) * 100)}%</strong> das doses tomadas nos últimos {janela} dias: {adesao.tomadas} de {adesao.vencidas}
          {adesao.puladas > 0 && ` · ${adesao.puladas} ${adesao.puladas === 1 ? 'pulada' : 'puladas'}`}{adesao.esquecidas > 0 && ` · ${adesao.esquecidas} ${adesao.esquecidas === 1 ? 'esquecida' : 'esquecidas'}`}</p>}
      </section>

      </div>}
      {aba === 'meus' && <div role="tabpanel" aria-labelledby={`${id}-aba-meus`} className="bot-painel">
      <Dica chave="elixires-rolo">Toque num item para abrir a agenda, o estoque e as ações.</Dica>
      <section className="ds-moldura" aria-labelledby={`${id}-itens`}>
        <h2 id={`${id}-itens`} className="ds-titulo-ornado">Itens</h2>
        {settings.itens.length > 0 && <div className="botica-filtros">
          <div className="ds-campo" data-tipo="busca"><Search aria-hidden="true" /><input type="search" aria-label="Buscar por nome ou princípio ativo" placeholder="Buscar por nome ou princípio ativo…" value={busca} onChange={event => setBusca(event.target.value)} /></div>
          <label><input type="checkbox" checked={verArquivados} onChange={event => setVerArquivados(event.target.checked)} /> Mostrar arquivados</label>
        </div>}
        {visiveis.length === 0 ? <div className="ds-convite">
            <i className="ds-convite-medalhao" aria-hidden="true">{settings.itens.length ? <Search size={26} /> : <Pill size={26} />}</i>
            <p>{settings.itens.length ? 'Nada encontrado.' : 'Nenhum item ainda. "Novo item" cadastra um remédio, suplemento ou cuidado.'}</p>
            {!settings.itens.length && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setEdicao({ rascunho: rascunhoNovo() })}><Plus size={16} aria-hidden="true" />Novo item</button>}
          </div>
          : <ul className="botica-itens">{visiveis.map(item => {
            const estoque = estoqueDe(item, settings, entradasDe(item.id).map(e => ({ ...e, itemId: item.id })));
            const semCompras = !settings.lancamentos.some(l => l.itemId === item.id);
            const sit = semCompras ? null : situacaoDoEstoque(item, estoque, hoje, entradasDe(item.id));
            const usos = settings.usos.filter(u => u.itemId === item.id && u.dateKey === chave);
            return <li key={item.id} className="botica-item" data-arquivado={item.arquivado || undefined}>
              <button type="button" className="bot-abrir" aria-expanded={rolo === item.id} onClick={() => setRolo(rolo === item.id ? null : item.id)}>
                <span className="bot-item-id"><span className="bot-frasco"><PilulaIcone forma={item.forma} aparencia={item.aparencia} nome={item.nome} tamanho={40} /></span><span className="bot-dose-texto"><strong>{item.nome}</strong>
                <small>{[descreverCompostos(item), formaDe(item.forma).rotulo, CATEGORIAS.find(c => c.valor === item.categoria)?.rotulo].filter(Boolean).join(' · ')}</small>
                {sit && (sit.avisar || sit.acabou) && <span className="bot-selo" role="status">{sit.acabou ? 'Acabou: repor' : sit.diasRestantes !== null ? `Repor em ${sit.diasRestantes} ${sit.diasRestantes === 1 ? 'dia' : 'dias'}` : 'Repor logo'}</span>}</span></span>
                <ChevronDown size={18} aria-hidden="true" />
              </button>
              {pausadoAgora(item) && <p className="botica-aviso-item" role="status">Pausado: sem doses na rotina até retomar.</p>}
              {(() => {
                const fase = pausaDoItem(item, hoje);
                return fase && <p className="botica-validade">{fase.emPausa ? `Dia ${fase.dia} de ${fase.de} de pausa. Volta em ${diaMes(fase.muda)}.` : `Dia ${fase.dia} de ${fase.de}. Pausa a partir de ${diaMes(fase.muda)}.`}</p>;
              })()}
              {(() => {
                const plano = item.arquivado || pausadoAgora(item) ? null : momentoDoPlano(item, chave);
                return plano && <p className="botica-validade">Dose {plano.numero} de {plano.total}: {textoDasDoses(plano.atual.horarios, item.forma)}{plano.atual.ate && ` até ${diaMes(plano.atual.ate)}`}.{plano.proximo && ` Depois, ${textoDasDoses(plano.proximo.horarios, item.forma)}.`}</p>;
              })()}
              {(() => {
                const val = situacaoDaValidade(item, hoje);
                if (!val || item.arquivado) return null;
                const quando = (item.validade ?? '').split('-').reverse().join('/');
                return <p className="botica-validade" data-aviso={val.avisar || undefined} role={val.avisar ? 'status' : undefined}>
                  {val.vencida ? `Embalagem vencida em ${quando}. Confira antes de usar.` : val.dias === 0 ? `A embalagem vence hoje (${quando}).` : val.avisar ? `A embalagem vence em ${val.dias} ${val.dias === 1 ? 'dia' : 'dias'} (${quando}).` : `Validade: ${quando}.`}</p>;
              })()}
              {item.necessario && !item.arquivado && <div className="botica-inline" data-curto="">
                <button type="button" className="ds-elo" onClick={() => agir(() => { store.useBoticaAsNeeded(item.id, 1, hoje); }, `Uso de ${item.nome} registrado.`)}><Plus size={16} aria-hidden="true" />Usei agora (1 {unidadeDe(item.forma, 1)})</button>
                {usos.length > 0 && <small>{usos.length} {usos.length === 1 ? 'uso' : 'usos'} hoje · <button type="button" className="ds-elo" onClick={() => agir(() => store.undoBoticaUse(usos[usos.length - 1].id), 'Último uso desfeito.')}>Desfazer o último</button></small>}
              </div>}
              {rolo === item.id && <div className="bot-rolo"><span className="bot-eixo" aria-hidden="true" /><div className="bot-rolo-folha"><div className="bot-rolo-texto">
              <p className="botica-agenda">{item.necessario ? 'Quando necessário' : `${resumoDaAgenda({ type: item.recurrenceType, config: item.recurrenceConfig })} · ${horariosNoDia(item, chave).map(h => `${h.hora} (${rotuloDose(item, h.dose)})`).join(', ')}`}</p>
              {planoDaDose(item).length > 1 && <ol className="bot-plano" aria-label="Plano da dose">{planoDaDose(item).map(trecho => <li key={trecho.de} aria-current={trecho.de <= chave && (!trecho.ate || chave <= trecho.ate) ? 'step' : undefined}>
                <span>{trecho.ate ? `${diaMes(trecho.de)} a ${diaMes(trecho.ate)}` : `A partir de ${diaMes(trecho.de)}`}</span><strong>{textoDasDoses(trecho.horarios, item.forma)}</strong></li>)}</ol>}
              {item.instrucoes && <p className="botica-instrucoes">{item.instrucoes}</p>}
              {sit ? <div className="botica-estoque" data-aviso={sit.avisar || sit.acabou || undefined}>
                <span><strong>Estoque: {num(sit.estoque)} {unidadeDe(item.forma, sit.estoque)}</strong>{sit.diasRestantes !== null && <small>Dura cerca de {sit.diasRestantes} {sit.diasRestantes === 1 ? 'dia' : 'dias'}</small>}{sit.ateOFim && <small>Dá até o fim do tratamento</small>}</span>
                {sit.diasRestantes !== null && <span className="bot-nivel" style={{ '--nivel': `${Math.min(100, Math.round((sit.diasRestantes / 30) * 100))}%` } as React.CSSProperties} aria-hidden="true" />}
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
                {!item.arquivado && <PorNaLista origem={{ modulo: 'botica', id: item.id }} nome={item.nome} />}
                <div className="bot-rolo-acoes">
                  <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Editar ${item.nome}`} onClick={() => abrirEdicao(item)}><PencilLine size={16} aria-hidden="true" />Editar</button>
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild><button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Mais ações de ${item.nome}`}><MoreHorizontal size={20} aria-hidden="true" /></button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="elemental-system ds-menu">
                      {!item.necessario && !item.arquivado && <DropdownMenuItem onSelect={() => agir(() => store.setBoticaItemPaused(item.id, !pausadoAgora(item)), pausadoAgora(item) ? 'Tratamento retomado.' : 'Tratamento pausado. As doses saem da rotina até você retomar.')}>
                        {pausadoAgora(item) ? <Play size={16} aria-hidden="true" /> : <PauseCircle size={16} aria-hidden="true" />}{pausadoAgora(item) ? 'Retomar' : 'Pausar'}</DropdownMenuItem>}
                      <DropdownMenuItem onSelect={() => agir(() => store.setBoticaItemArchived(item.id, !item.arquivado), item.arquivado ? 'Item reativado.' : 'Item arquivado; o histórico fica.')}>
                        {item.arquivado ? <ArchiveRestore size={16} aria-hidden="true" /> : <Archive size={16} aria-hidden="true" />}{item.arquivado ? 'Reativar' : 'Arquivar'}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div></div><span className="bot-eixo" aria-hidden="true" /></div>}
            </li>;
          })}</ul>}
      </section>

      {settings.itens.length > 0 && <section className="ds-moldura" aria-labelledby={`${id}-medico`}>
        <h2 id={`${id}-medico`} className="ds-titulo-ornado">Lista para o médico</h2>
        <div className="ds-topo-acoes">
          <button type="button" className="ds-botao" data-tipo="secundario" aria-expanded={lista !== null} onClick={() => {
            if (lista !== null) { setLista(null); return; }
            const periodo = resumoDeAdesao(adesaoDosDias(settings, entradas, hoje, 30));
            setLista(listaParaMedico(settings.itens, dateToInput(hoje), item => resumoDaAgenda({ type: item.recurrenceType, config: item.recurrenceConfig }),
              { dias: 30, tomadas: periodo.tomadas, vencidas: periodo.vencidas }, { dias: 30, vezes: usosRecentes(settings, hoje, 30) }));
          }}><FileText size={16} aria-hidden="true" />{lista !== null ? 'Fechar' : 'Montar lista'}</button></div>
        {lista !== null && <>
          <p className="botica-limites">Texto montado neste aparelho com o que você cadastrou. Nada é enviado: imprima ou copie e cole onde quiser.</p>
          <pre className="botica-lista bot-receita" tabIndex={0} aria-label="Lista de remédios, suplementos e cuidados">{lista}</pre>
          <div className="bot-lista-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Imprimir</button>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => {
            const copiar = navigator.clipboard?.writeText(lista);
            if (!copiar) { setAviso({ texto: 'Este navegador não deixou copiar. Selecione o texto e copie.', erro: true }); return; }
            copiar.then(() => setAviso({ texto: 'Lista copiada.', erro: false }), () => setAviso({ texto: 'Não foi possível copiar. Selecione o texto e copie.', erro: true }));
          }}><ClipboardCopy size={16} aria-hidden="true" />Copiar</button></div>
          {createPortal(<pre className="bot-impresso" aria-hidden="true">{lista}</pre>, document.body)}</>}
      </section>}

      </div>}
      {aba === 'meus' && <div className="ds-moldura bot-push"><AvisosDePush aoAvisar={(texto, erro) => setAviso({ texto, erro })} /></div>}
      </> : <section className="ds-convite" aria-labelledby={`${id}-convite`}>
        <i className="ds-convite-medalhao" aria-hidden="true"><Pill size={26} /></i>
        <h2 id={`${id}-convite`}>Seus elixires começam aqui</h2>
        <p>Cadastre um remédio, suplemento ou cuidado, com horário e dose. O app lembra a hora, conta o estoque e avisa antes de acabar.</p>
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setEdicao({ rascunho: rascunhoNovo() })}><Plus size={18} aria-hidden="true" />Cadastrar o primeiro item</button>
      </section>}

      <DialogPrimitive.Root open={Boolean(edicao)} onOpenChange={aberto => { if (!aberto) setEdicao(null); }}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="botica-veu" />
          {/* Fora da página, no corpo do documento: leva as mesmas classes para manter o estilo do módulo. */}
          <DialogPrimitive.Content className="elemental-system botica botica-modal ds-folha" aria-describedby={undefined}
            onInteractOutside={event => event.preventDefault()}
            onOpenAutoFocus={() => { abridor.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
            onCloseAutoFocus={event => { event.preventDefault(); abridor.current?.focus(); }}>
      {edicao && <>
        <DialogPrimitive.Title className="botica-sr">{edicao.id ? 'Editar item' : 'Novo item'}</DialogPrimitive.Title>
        <AssistenteItem rascunho={edicao.rascunho} editando={Boolean(edicao.id)} aoMudar={campo} aoSalvar={salvar} aoCancelar={() => setEdicao(null)} />
      </>}
          <DialogPrimitive.Close className="botica-fechar" aria-label="Fechar sem salvar"><X size={18} aria-hidden="true" /></DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <p className="botica-limites">Aqui você registra o que foi prescrito ou escolhido por você. Não sugere dose, não confere interação entre remédios e não substitui orientação médica ou da bula.</p>
    </div>
  </AppLayout>;
}

export default Botica;
