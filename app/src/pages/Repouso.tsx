import { useEffect, useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Flame, Check, Minus, Moon, PencilLine, Plus, Settings2, Sunrise, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { Lua } from '@/components/repouso/Lua';
import { LuasDoMes } from '@/components/repouso/LuasDoMes';
import { RelogioDaNoite } from '@/components/repouso/RelogioDaNoite';
import { RegistroDeSono } from '@/components/repouso/RegistroDeSono';
import { SonoCurto } from '@/components/repouso/SonoCurto';
import { AvisosDePush } from '@/components/botica/AvisosDePush';
import { useAvisosDoAparelho } from '@/components/botica/useAvisosDoAparelho';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { Abas } from '@/components/ui/Abas';
import { Dica } from '@/components/ui/Dica';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { gravarHoraDeDormir, lerHoraDeDormir } from '@/lib/push/dormir';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import {
  AREA_SONO, BASE_DO_REPOUSO, DIAS_PARA_TRAS, NOITES_PARA_APOIO, PASSO_DA_META, QUALIDADES, abaixoDaMeta, bateuAMeta, chaveDoDia, cochilosDoDia,
  dataDaChave, diasAntes, duracao, faixaDaMeta, horaLocal, idadeEm, metaEm, noiteDoDia, sugerirProfissional, lerRepouso, ultimosDias,
  periodo, type RegistroDeSono as Registro, type TipoDeSono,
} from '@/lib/repouso/noites';
import { deitada, deitar, levantar, minutoDoDia, ritmo } from '@/lib/repouso/relogio';
import { useZodiacPreference } from '@/lib/sanctuary/zodiac';
import { repousoNosCiclos } from '@/stores/app/repouso';
import { useAppStore } from '@/stores/appStore';
import './repouso.css';

const CHAVE_DO_SONO_CURTO = 'ce:repouso:sono-curto';
const CHAVE_DO_APOIO = 'ce:repouso:apoio';
const ler = (chave: string) => { try { return localStorage.getItem(chave); } catch { return null; } };
const gravar = (chave: string, valor: string) => { try { localStorage.setItem(chave, valor); } catch { /* sem armazenamento: vale só nesta visita */ } };
const rotuloDoDia = (chave: string, hoje: string) => chave === hoje ? 'Hoje' : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** O módulo Repouso (ADR-010): a noite de cada dia, a meta, as noites abaixo dela e o que o sono curto faz. */
export function Repouso() {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const registros = useAppStore(state => state.sleepEntries), habits = useAppStore(state => state.habits), user = useAppStore(state => state.user);
  const { removeSono, removeAllSono, setMetaDoSono, putRepousoInCycles, takeRepousoOutOfCycles } = useAppStore.getState();
  const { birthDate } = useZodiacPreference();
  const agora = new Date(), hoje = chaveDoDia(agora);
  const pedido = params.get('dia');
  const selecionado = pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido) && pedido <= hoje ? pedido : hoje;
  const [fimDaFaixa, setFimDaFaixa] = useState(() => dataDaChave(selecionado));
  // Vindo dos Ciclos: abre a noite daquele dia. Um dia antigo sem registro não abre, para não gravar por engano em hoje.
  const [form, setForm] = useState<{ tipo: TipoDeSono; editando?: Registro; inicial?: { dormiu: string; acordou: string }; dia?: string; daVela?: boolean } | null>(() => {
    if (params.get('registrar') !== '1') return null;
    const editando = noiteDoDia(useAppStore.getState().sleepEntries, selecionado);
    return editando || selecionado >= chaveDoDia(diasAntes(new Date(), DIAS_PARA_TRAS)) ? { tipo: 'noite', editando } : null;
  });
  const [rascunho, setRascunho] = useState<{ dia: string; dormiu: string; acordou: string } | null>(null);
  const [apagar, setApagar] = useState<Registro | 'todos' | null>(null), [mensagem, setMensagem] = useState('');
  const [deitouEm, setDeitouEm] = useState(() => deitada());
  // A vela queima com a tela aberta: redesenha a cada minuto enquanto ela está acesa.
  const [, setTique] = useState(0);
  useEffect(() => {
    if (!deitouEm) return;
    const relogio = setInterval(() => setTique(n => n + 1), 60_000);
    return () => clearInterval(relogio);
  }, [deitouEm]);
  const [ajustes, setAjustes] = useState(false);
  const [lembrar, setLembrar] = useState(() => lerHoraDeDormir());
  const definirLembrete = (hora: string) => { gravarHoraDeDormir(hora); setLembrar(hora); };
  const avisos = useAvisosDoAparelho(lembrar);
  const aba = params.get('aba') === 'historico' ? 'historico' as const : 'noite' as const;
  const [curtoDispensado, setCurtoDispensado] = useState(() => ler(CHAVE_DO_SONO_CURTO) !== null);
  const [curtoAberto, setCurtoAberto] = useState(false);
  const [apoioDispensadoEm, setApoioDispensadoEm] = useState(() => ler(CHAVE_DO_APOIO));

  const settings = lerRepouso(user.repouso);
  const idade = idadeEm(birthDate ?? settings.nascimento, hoje), faixa = faixaDaMeta(idade), meta = metaEm(settings, birthDate, hoje);
  const ciclo = repousoNosCiclos(habits);
  const noite = noiteDoDia(registros, selecionado), cochilos = cochilosDoDia(registros, selecionado), noiteDeHoje = noiteDoDia(registros, hoje);
  const podeRegistrar = selecionado >= chaveDoDia(diasAntes(agora, DIAS_PARA_TRAS));
  const semana = abaixoDaMeta(registros, agora, 7), mes = abaixoDaMeta(registros, agora, 30);
  const apoio = sugerirProfissional(registros, hoje) && (!apoioDispensadoEm || apoioDispensadoEm < chaveDoDia(diasAntes(agora, NOITES_PARA_APOIO)));
  const mostrarCurto = curtoAberto || (!curtoDispensado && mes.noites.length > 0);

  const faixaDeDias = Array.from({ length: 7 }, (_, i) => diasAntes(fimDaFaixa, 6 - i));
  const escolher = (chave: string) => setParams(chave === hoje ? {} : { dia: chave }, { replace: true });
  const irParaAba = (nova: 'noite' | 'historico') => setParams({ ...(selecionado === hoje ? {} : { dia: selecionado }), ...(nova === 'historico' ? { aba: nova } : {}) }, { replace: true });
  const mover = (dias: number) => { const novo = diasAntes(fimDaFaixa, -dias); setFimDaFaixa(chaveDoDia(novo) > hoje ? new Date() : novo); };
  const fechar = (dia?: string) => {
    setForm(null);
    if (dia && form?.daVela) { levantar(); setDeitouEm(null); }
    if (!dia) { if (params.get('registrar')) escolher(selecionado); return; }
    escolher(dia); setFimDaFaixa(new Date());
    const salvo = noiteDoDia(useAppStore.getState().sleepEntries, dia);
    setMensagem(form?.tipo === 'cochilo' ? 'Cochilo guardado.'
      : !bateuAMeta(salvo) ? `Noite guardada. Faltaram ${duracao((salvo?.metaMinutos ?? 0) - (salvo?.minutos ?? 0))} para a meta.`
      : ciclo ? `Noite guardada: +${BASE_DO_REPOUSO} de Terra no ciclo.` : 'Noite guardada.');
  };

  if (form) return <AppLayout><div className="elemental-system repouso">
    <RegistroDeSono tipo={form.tipo} dia={form.dia ?? selecionado} editando={form.editando} inicial={form.inicial} aoFechar={fechar} />
  </div></AppLayout>;

  const linha = (registro: Registro) => <li key={registro.id}>
    <div className="repouso-registro-cabeca">
      {registro.tipo === 'noite' ? <Moon size={18} aria-hidden="true" /> : <Sunrise size={18} aria-hidden="true" />}
      <p><strong>{registro.tipo === 'noite' ? 'Noite' : 'Cochilo'} de {duracao(registro.minutos)}</strong>
        <small>{horaLocal(registro.inicio)} às {horaLocal(registro.fim)}{registro.origem === 'manual' ? '' : ' · pulseira'}</small></p>
      <button type="button" className="ds-elo" aria-label={`Editar ${registro.tipo}`} onClick={() => setForm({ tipo: registro.tipo, editando: registro })}><PencilLine size={18} aria-hidden="true" /></button>
      <button type="button" className="ds-elo" aria-label={`Apagar ${registro.tipo}`} onClick={() => setApagar(registro)}><Trash2 size={18} aria-hidden="true" /></button>
    </div>
    {(registro.qualidade !== null || registro.latenciaMinutos !== null || registro.despertares !== null) && <p className="repouso-fichas">
      {registro.qualidade !== null && <span>{QUALIDADES[registro.qualidade - 1]}</span>}
      {registro.latenciaMinutos !== null && <span>Dormiu em {registro.latenciaMinutos} min</span>}
      {registro.despertares !== null && <span>Acordou {registro.despertares} {registro.despertares === 1 ? 'vez' : 'vezes'}</span>}
    </p>}
    {registro.nota && <p className="repouso-nota">{registro.nota}</p>}
  </li>;

  const acordei = () => {
    if (!deitouEm) return;
    const fim = new Date();
    if (fim.getTime() - deitouEm.getTime() < 10 * 60_000) { setMensagem('A vela mal acendeu. Toque em Acordei quando tiver dormido.'); return; }
    setForm({ tipo: noiteDeHoje ? 'cochilo' : 'noite', dia: hoje, daVela: true, inicial: { dormiu: horaLocal(deitouEm.toISOString()), acordou: horaLocal(fim.toISOString()) } });
  };
  const metaDoDia = noite?.metaMinutos ?? meta;
  // O que o dedo marcou no relógio e ainda não foi salvo.
  const marcado = rascunho?.dia === selecionado ? rascunho : null;
  const quando = marcado && periodo(selecionado, marcado.dormiu, marcado.acordou);
  const previa = quando ? { ...quando, minutos: Math.max(0, Math.round((quando.fim.getTime() - quando.inicio.getTime()) / 60_000) - (noite?.latenciaMinutos ?? 0)) } : null;
  const salvarRascunho = () => {
    if (!marcado) return;
    const entrada = { tipo: 'noite' as const, dia: selecionado, dormiu: marcado.dormiu, acordou: marcado.acordou,
      qualidade: noite?.qualidade ?? null, latenciaMinutos: noite?.latenciaMinutos ?? null, despertares: noite?.despertares ?? null, nota: noite?.nota ?? '' };
    try {
      if (noite) useAppStore.getState().updateSono(noite.id, entrada); else useAppStore.getState().addSono(entrada);
      setRascunho(null); setMensagem(noite ? 'Noite corrigida.' : 'Noite registrada.');
    } catch (falha) { setMensagem(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };
  const despertar = deitouEm ? new Date(deitouEm.getTime() + meta * 60_000) : null;
  const queimado = deitouEm ? Math.min(1, (agora.getTime() - deitouEm.getTime()) / 60_000 / meta) : 0;
  // Vindo do histórico: volta para a aba da noite já no dia escolhido.
  const abrirDia = (chave: string) => { setFimDaFaixa(dataDaChave(chave)); escolher(chave); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const costume = ritmo(ultimosDias(registros, agora, 30).flatMap(item => item.noite ? [item.noite] : []));
  const situacao = !noite ? (selecionado === hoje ? 'A noite de hoje espera o registro.' : 'Sem registro neste dia.')
    : bateuAMeta(noite) ? 'Lua cheia: meta batida.' : `Faltaram ${duracao(metaDoDia - noite.minutos)} para a lua encher.`;

  return <AppLayout>
    <div className="elemental-system repouso">
      <nav aria-label="Navegação do Repouso"><Link className="ds-elo" to={areaHref('terra', AREA_SONO)}><ArrowLeft size={16} aria-hidden="true" />Sono &amp; Recuperação</Link></nav>
      <header className="repouso-topo">
        <div><h1>Repouso</h1>
          <p>Seu sono, noite a noite.</p></div>
        <button type="button" className="repouso-engrenagem" aria-label="Ajustes do Repouso" onClick={() => setAjustes(true)}><Settings2 size={20} aria-hidden="true" /></button>
      </header>
      <Abas base={id} rotulo="Seções do Repouso" ativa={aba} aoMudar={irParaAba} abas={[{ id: 'noite', rotulo: 'Noite' }, { id: 'historico', rotulo: 'Histórico' }]} />
      <p className="repouso-mensagem" role="status">{mensagem}</p>
      {aba === 'noite' ? <div role="tabpanel" aria-labelledby={`${id}-aba-noite`}>
      <Dica chave="repouso-vela">Ao deitar, toque em “Vou dormir”. De manhã, “Acordei” preenche os horários.</Dica>

      <section aria-labelledby={`${id}-dias`} className="repouso-dias">
        <h2 id={`${id}-dias`} className="sr-only">Dias</h2>
        <div className="repouso-faixa">
          <button type="button" className="ds-elo" aria-label="Mostrar sete dias anteriores" onClick={() => mover(-7)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <ol>{faixaDeDias.map(data => {
            const chave = chaveDoDia(data), doDia = noiteDoDia(registros, chave);
            return <li key={chave}><button type="button" disabled={chave > hoje} aria-pressed={chave === selecionado} onClick={() => escolher(chave)}
              aria-label={`${rotuloDoDia(chave, hoje)}${doDia ? `, ${duracao(doDia.minutos)}${bateuAMeta(doDia) ? ', meta batida' : ''}` : ', sem registro'}`}>
              <small aria-hidden="true">{data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small>
              <Lua fracao={doDia ? doDia.minutos / (doDia.metaMinutos ?? meta) : null} cheia={bateuAMeta(doDia)} />
              <b aria-hidden="true">{data.getDate()}</b></button></li>;
          })}</ol>
          <button type="button" className="ds-elo" aria-label="Mostrar próximos sete dias" disabled={chaveDoDia(fimDaFaixa) >= hoje} onClick={() => mover(7)}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </section>

      {deitouEm && despertar && <aside className="repouso-vela" aria-label="Vela da noite">
        <p><Flame size={18} aria-hidden="true" className="repouso-chama" />Vela acesa desde {horaLocal(deitouEm.toISOString())}. {queimado >= 1 ? 'A meta já se completou.' : `A meta se completa às ${horaLocal(despertar.toISOString())}.`}</p>
        <span className="repouso-pavio" aria-hidden="true"><i style={{ inlineSize: `${queimado * 100}%` }} /></span>
        <div className="repouso-acoes">
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={acordei}><Sunrise size={16} aria-hidden="true" />Acordei</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { levantar(); setDeitouEm(null); }}>Apagar a vela</button>
        </div>
      </aside>}

      <section aria-labelledby={`${id}-dia`} className="repouso-palco">
        <div className="repouso-palco-cabeca">
          <h2 id={`${id}-dia`}>{rotuloDoDia(selecionado, hoje)}</h2>
          {selecionado !== hoje && <button type="button" className="ds-elo" onClick={() => { setFimDaFaixa(new Date()); escolher(hoje); }}>Ir para hoje</button>}
        </div>
        <RelogioDaNoite key={`${selecionado}-${noite?.id ?? ''}`} minutos={previa?.minutos ?? noite?.minutos ?? 0} meta={metaDoDia}
          inicio={previa ? minutoDoDia(previa.inicio) : noite ? minutoDoDia(new Date(noite.inicio)) : null}
          fim={previa ? minutoDoDia(previa.fim) : noite ? minutoDoDia(new Date(noite.fim)) : null}
          rotulo={rotuloDoDia(selecionado, hoje)} legenda={noite ? `Dormiu ${duracao(noite.minutos)}, das ${horaLocal(noite.inicio)} às ${horaLocal(noite.fim)}` : 'Sem registro'}
          costume={costume} aoAjustar={noite || podeRegistrar ? (dormiu, acordou) => { setRascunho({ dia: selecionado, dormiu, acordou }); setMensagem(''); } : undefined} />
        {previa && <div className="repouso-rascunho">
          <button type="button" className="ds-botao" data-tipo="primario" onClick={salvarRascunho}><Check size={16} aria-hidden="true" />{noite ? 'Salvar correção' : 'Salvar a noite'}</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setRascunho(null)}>Cancelar</button>
        </div>}
        {!previa && <p className="repouso-situacao" data-meta={noite ? (bateuAMeta(noite) ? 'sim' : 'nao') : undefined}>{situacao}</p>}
        {podeRegistrar
          ? <div className="repouso-acoes">
            {!noite && !previa && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setForm({ tipo: 'noite' })}><Plus size={16} aria-hidden="true" />Registrar a noite</button>}
            {selecionado === hoje && !deitouEm && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { deitar(); setDeitouEm(new Date()); setMensagem(''); }}><Moon size={16} aria-hidden="true" />Vou dormir</button>}
            <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setForm({ tipo: 'cochilo' })}><Plus size={16} aria-hidden="true" />Cochilo</button>
          </div>
          : <p className="repouso-dica">Dá para registrar até {DIAS_PARA_TRAS} dias atrás.</p>}
      </section>

      {(noite || cochilos.length > 0) && <ul className="repouso-lista">{noite && linha(noite)}{cochilos.map(linha)}</ul>}

      {apoio && <aside className="repouso-aviso" aria-label="Um cuidado">
        <p><strong>Faz um tempo que as noites não têm sido boas.</strong> Se isso se repete ou atrapalha o seu dia, vale conversar com um profissional de saúde.</p>
        <button type="button" className="ds-elo" onClick={() => { gravar(CHAVE_DO_APOIO, hoje); setApoioDispensadoEm(hoje); }}>Agora não</button>
      </aside>}

      {!ciclo && <button type="button" className="ds-elo repouso-sem-ciclo" onClick={() => setAjustes(true)}>Fora dos Ciclos: registrar não soma pontos</button>}
      </div> : <div role="tabpanel" aria-labelledby={`${id}-aba-historico`}>
      <section aria-labelledby={`${id}-barras`}>
        <div className="ds-secao"><h2 id={`${id}-barras`}>Últimos 30 dias</h2></div>
        <LuasDoMes registros={registros} meta={meta} escolhido={selecionado} aoEscolher={abrirDia} />
        <p className="repouso-dica">Lua cheia é meta batida.</p>
        {costume && <dl className="repouso-ritmo" aria-label={`Seu ritmo nos últimos 30 dias`}>
          <div><dt>Média</dt><dd>{duracao(costume.media)}</dd></div>
          <div><dt>Costuma dormir</dt><dd>{costume.dorme}</dd></div>
          <div><dt>Costuma acordar</dt><dd>{costume.acorda}</dd></div>
        </dl>}
      </section>

      <section aria-labelledby={`${id}-curtas`}>
        <div className="ds-secao"><h2 id={`${id}-curtas`}>Noites abaixo da meta</h2></div>
        <div className="repouso-marcos">{([['Últimos 7 dias', semana], ['Últimos 30 dias', mes]] as const).map(([titulo, resumo]) =>
          <div key={titulo} className="repouso-marco">
            <small>{titulo}</small>
            <b>{resumo.registradas === 0 ? '–' : resumo.noites.length}</b>
            <p>{resumo.registradas === 0 ? 'sem noites registradas'
              : resumo.noites.length === 0 ? `nenhuma, em ${resumo.registradas} ${resumo.registradas === 1 ? 'registrada' : 'registradas'}`
                : `de ${resumo.registradas} · faltaram ${duracao(resumo.faltou)}`}</p>
          </div>)}</div>
        {mes.noites.length > 0 && <ul className="repouso-curtas">{mes.noites.map(item => <li key={item.dia}>
          <button type="button" className="ds-elo" onClick={() => { setFimDaFaixa(dataDaChave(item.dia)); escolher(item.dia); }} aria-label={`Abrir ${rotuloDoDia(item.dia, hoje)}`}>{item.dia === hoje ? 'Hoje' : dataDaChave(item.dia).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')}</button>
          <span>{duracao(item.minutos)} · faltaram {duracao(item.faltou)}</span></li>)}</ul>}
        {mostrarCurto
          ? <SonoCurto aoDispensar={() => { gravar(CHAVE_DO_SONO_CURTO, hoje); setCurtoDispensado(true); setCurtoAberto(false); }} />
          : <button type="button" className="ds-elo" onClick={() => setCurtoAberto(true)}>O que o sono curto faz</button>}
      </section>

      </div>}

      {/* Sempre montado: desligar o lembrete também precisa chegar ao servidor. */}
      <AvisosDePush avisos={avisos} oculto={!lembrar || aba !== 'noite'} aoAvisar={texto => setMensagem(texto)} explicacao="Ligue para receber o lembrete de dormir com o app fechado." />

      <Sheet open={ajustes} onOpenChange={setAjustes}>
        <SheetContent side="bottom" className="elemental-system repouso repouso-folha">
          <SheetHeader><SheetTitle>Ajustes do sono</SheetTitle><SheetDescription>Meta, lembrete, Ciclos e seus dados.</SheetDescription></SheetHeader>
      <section aria-labelledby={`${id}-meta`}>
        <div className="ds-secao"><h2 id={`${id}-meta`}>Meta</h2></div>
        <div className="repouso-meta">
          <button type="button" className="ds-elo" aria-label="Diminuir 15 minutos" disabled={meta <= faixa.minimo} onClick={() => setMetaDoSono(meta - PASSO_DA_META)}><Minus size={18} aria-hidden="true" /></button>
          <output aria-live="polite"><b>{duracao(meta)}</b><small>por noite</small></output>
          <button type="button" className="ds-elo" aria-label="Aumentar 15 minutos" disabled={meta >= faixa.maximo} onClick={() => setMetaDoSono(meta + PASSO_DA_META)}><Plus size={18} aria-hidden="true" /></button>
        </div>
        <span className="repouso-trilho" aria-hidden="true"><i style={{ inlineSize: `${(meta - faixa.minimo) / Math.max(1, faixa.maximo - faixa.minimo) * 100}%` }} /></span>
        <p className="repouso-dica">Recomendado {idade === null ? 'para adultos' : `na sua idade (${faixa.rotulo})`}: {duracao(faixa.minimo)} a {duracao(faixa.maximo)}. Vale para as próximas noites.</p>
        {idade === null && <p className="repouso-dica">Informe sua data de nascimento no menu do topo para a faixa certa.</p>}
        <p className="repouso-fontes">Fontes: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/" target="_blank" rel="noreferrer">AASM/SRS 2015 (adultos)</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/27250809/" target="_blank" rel="noreferrer">AASM 2016 (crianças e adolescentes)</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/29073412/" target="_blank" rel="noreferrer">National Sleep Foundation 2015 (faixa máxima)</a></p>
      </section>

      <section aria-labelledby={`${id}-lembrete`}>
        <div className="ds-secao"><h2 id={`${id}-lembrete`}>Lembrete de dormir</h2>
          {lembrar && <button type="button" className="ds-elo" onClick={() => definirLembrete('')}>Desligar</button>}</div>
        {lembrar ? <CarrosselDeHora rotulo="Hora de dormir" value={lembrar} onChange={definirLembrete} />
          : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => definirLembrete(costume?.dorme ?? '22:30')}><Moon size={16} aria-hidden="true" />Lembrar de dormir</button>}
        {lembrar && <p className="repouso-dica">O aviso só chega com as notificações ligadas neste aparelho, na aba Noite.</p>}
      </section>
      <section aria-label="Ciclos">
      <div className="repouso-ciclos">
        <p>{ciclo ? 'O Sono da noite está nos Ciclos.' : 'Fora dos Ciclos o registro funciona, mas não soma pontos.'}</p>
        {ciclo
          ? <button type="button" className="ds-elo" onClick={() => { takeRepousoOutOfCycles(); setMensagem('O Sono da noite saiu dos Ciclos. Registrar continua funcionando, sem pontos.'); }}>Tirar dos Ciclos</button>
          : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { putRepousoInCycles(); setMensagem('O Sono da noite entrou nos Ciclos. Cada noite que bater a meta soma pontos de Terra.'); }}>Colocar nos Ciclos</button>}
      </div>

      </section>
      {registros.length > 0 && <section aria-labelledby={`${id}-dados`}>
        <h2 id={`${id}-dados`}>Seus dados</h2>
        <p className="repouso-dica">Os registros são seus, e as notas nunca aparecem em aviso.</p>
        <button type="button" className="ds-elo" onClick={() => setApagar('todos')}><Trash2 size={16} aria-hidden="true" />Apagar todos os registros</button>
      </section>}
        </SheetContent>
      </Sheet>
    </div>

    <AlertDialog open={apagar !== null} onOpenChange={aberto => { if (!aberto) setApagar(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{apagar === 'todos' ? 'Apagar todos os registros de sono?' : 'Apagar este registro?'}</AlertDialogTitle>
          <AlertDialogDescription>{apagar === 'todos'
            ? 'Noites, cochilos, notas e a data de nascimento guardada pelo módulo saem deste aparelho e da sua conta. Os pontos dessas noites saem junto. Não dá para desfazer.'
            : 'O registro sai deste aparelho e da sua conta. Se a noite tinha batido a meta, os pontos dela saem junto. Não dá para desfazer.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => {
            if (apagar === 'todos') { removeAllSono(); setMensagem('Todos os registros foram apagados.'); }
            else if (apagar) { removeSono(apagar.id); setMensagem('Registro apagado.'); }
            setApagar(null);
          }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

export default Repouso;
