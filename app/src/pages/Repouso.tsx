import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Minus, PencilLine, Plus, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { Barras } from '@/components/repouso/Barras';
import { RegistroDeSono } from '@/components/repouso/RegistroDeSono';
import { SonoCurto } from '@/components/repouso/SonoCurto';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import {
  AREA_SONO, BASE_DO_REPOUSO, DIAS_PARA_TRAS, NOITES_PARA_APOIO, PASSO_DA_META, QUALIDADES, abaixoDaMeta, bateuAMeta, chaveDoDia, cochilosDoDia,
  dataDaChave, diasAntes, duracao, faixaDaMeta, horaLocal, idadeEm, metaEm, noiteDoDia, sugerirProfissional, lerRepouso,
  type RegistroDeSono as Registro, type TipoDeSono,
} from '@/lib/repouso/noites';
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
  const [form, setForm] = useState<{ tipo: TipoDeSono; editando?: Registro } | null>(() => {
    if (params.get('registrar') !== '1') return null;
    const editando = noiteDoDia(useAppStore.getState().sleepEntries, selecionado);
    return editando || selecionado >= chaveDoDia(diasAntes(new Date(), DIAS_PARA_TRAS)) ? { tipo: 'noite', editando } : null;
  });
  const [apagar, setApagar] = useState<Registro | 'todos' | null>(null), [mensagem, setMensagem] = useState('');
  const [periodoDasBarras, setPeriodo] = useState<7 | 30>(7);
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
  const mover = (dias: number) => { const novo = diasAntes(fimDaFaixa, -dias); setFimDaFaixa(chaveDoDia(novo) > hoje ? new Date() : novo); };
  const fechar = (dia?: string) => {
    setForm(null);
    if (!dia) { if (params.get('registrar')) escolher(selecionado); return; }
    escolher(dia); setFimDaFaixa(new Date());
    const salvo = noiteDoDia(useAppStore.getState().sleepEntries, dia);
    setMensagem(form?.tipo === 'cochilo' ? 'Cochilo guardado.'
      : !bateuAMeta(salvo) ? `Noite guardada. Faltaram ${duracao((salvo?.metaMinutos ?? 0) - (salvo?.minutos ?? 0))} para a meta.`
      : ciclo ? `Noite guardada. Meta batida: +${BASE_DO_REPOUSO} de Terra no ciclo.` : 'Noite guardada. Meta batida.');
  };

  if (form) return <AppLayout><div className="elemental-system repouso">
    <RegistroDeSono tipo={form.tipo} dia={selecionado} editando={form.editando} aoFechar={fechar} />
  </div></AppLayout>;

  const linha = (registro: Registro) => <li key={registro.id}>
    <div><strong>{registro.tipo === 'noite' ? 'Noite' : 'Cochilo'}: {duracao(registro.minutos)}</strong>
      <small>{horaLocal(registro.inicio)} às {horaLocal(registro.fim)} · {registro.origem === 'manual' ? 'informado por você' : 'pulseira'}</small>
      {registro.tipo === 'noite' && registro.metaMinutos !== null && <small data-meta={bateuAMeta(registro) ? 'sim' : 'nao'}>{bateuAMeta(registro) ? `Bateu a meta de ${duracao(registro.metaMinutos)}` : `Faltaram ${duracao(registro.metaMinutos - registro.minutos)} para a meta de ${duracao(registro.metaMinutos)}`}</small>}
      {registro.qualidade !== null && <small>Qualidade: {QUALIDADES[registro.qualidade - 1].toLowerCase()}</small>}
      {registro.latenciaMinutos !== null && <small>Pegou no sono em {registro.latenciaMinutos} min</small>}
      {registro.despertares !== null && <small>Acordou {registro.despertares} {registro.despertares === 1 ? 'vez' : 'vezes'}</small>}
      {registro.nota && <p className="repouso-nota">{registro.nota}</p>}</div>
    <div className="repouso-acoes">
      <button type="button" className="ds-elo" onClick={() => setForm({ tipo: registro.tipo, editando: registro })}><PencilLine size={16} aria-hidden="true" />Editar</button>
      <button type="button" className="ds-elo" onClick={() => setApagar(registro)}><Trash2 size={16} aria-hidden="true" />Apagar</button>
    </div></li>;

  return <AppLayout>
    <div className="elemental-system repouso">
      <nav aria-label="Navegação do Repouso"><Link className="ds-elo" to={areaHref('terra', AREA_SONO)}><ArrowLeft size={16} aria-hidden="true" />Sono &amp; Recuperação</Link></nav>
      <header className="repouso-topo">
        <h1>Repouso</h1>
        <p>{noiteDeHoje ? `Esta noite: ${duracao(noiteDeHoje.minutos)}. Sua meta é ${duracao(meta)}.` : `A noite de hoje ainda sem registro. Sua meta é ${duracao(meta)}.`}</p>
        <div className="repouso-acoes">
          {ciclo
            ? <button type="button" className="ds-elo" onClick={() => { takeRepousoOutOfCycles(); setMensagem('O Sono da noite saiu dos Ciclos. Registrar continua funcionando, sem pontos.'); }}>Tirar dos Ciclos</button>
            : <button type="button" className="ds-botao" onClick={() => { putRepousoInCycles(); setMensagem('O Sono da noite entrou nos Ciclos. Cada noite que bater a meta soma pontos de Terra.'); }}>Colocar nos Ciclos</button>}
        </div>
        {!ciclo && <p className="repouso-dica">Fora dos Ciclos o registro funciona, mas não soma pontos.</p>}
      </header>

      {apoio && <aside className="repouso-aviso" aria-label="Um cuidado">
        <p><strong>Faz um tempo que as noites não têm sido boas.</strong> Se isso se repete ou atrapalha o seu dia, vale conversar com um profissional de saúde.</p>
        <button type="button" className="ds-elo" onClick={() => { gravar(CHAVE_DO_APOIO, hoje); setApoioDispensadoEm(hoje); }}>Agora não</button>
      </aside>}

      <section aria-labelledby={`${id}-dias`}>
        <div className="ds-secao"><h2 id={`${id}-dias`}>Dias</h2>
          {selecionado !== hoje && <button type="button" className="ds-elo" onClick={() => { setFimDaFaixa(new Date()); escolher(hoje); }}>Voltar para hoje</button>}</div>
        <div className="repouso-faixa">
          <button type="button" className="ds-elo" aria-label="Mostrar sete dias anteriores" onClick={() => mover(-7)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <ol>{faixaDeDias.map(data => {
            const chave = chaveDoDia(data), doDia = noiteDoDia(registros, chave);
            return <li key={chave}><button type="button" disabled={chave > hoje} aria-pressed={chave === selecionado} onClick={() => escolher(chave)}
              aria-label={`${rotuloDoDia(chave, hoje)}${doDia ? `, ${duracao(doDia.minutos)}${bateuAMeta(doDia) ? ', meta batida' : ''}` : ', sem registro'}`}>
              <small aria-hidden="true">{data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small>
              <b aria-hidden="true">{data.getDate()}</b>
              <span aria-hidden="true" data-meta={doDia ? (bateuAMeta(doDia) ? 'sim' : 'nao') : undefined}>{doDia ? duracao(doDia.minutos) : '–'}</span></button></li>;
          })}</ol>
          <button type="button" className="ds-elo" aria-label="Mostrar próximos sete dias" disabled={chaveDoDia(fimDaFaixa) >= hoje} onClick={() => mover(7)}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </section>

      <section aria-labelledby={`${id}-dia`}>
        <div className="ds-secao"><h2 id={`${id}-dia`}>{rotuloDoDia(selecionado, hoje)}</h2></div>
        <p className="repouso-mensagem" role="status">{mensagem}</p>
        {noite || cochilos.length
          ? <ul className="repouso-lista">{noite && linha(noite)}{cochilos.map(linha)}</ul>
          : <p className="repouso-dica">Nenhum registro neste dia.</p>}
        {podeRegistrar
          ? <div className="repouso-acoes">
            {!noite && <button type="button" className="ds-botao" onClick={() => setForm({ tipo: 'noite' })}><Plus size={16} aria-hidden="true" />Registrar a noite</button>}
            <button type="button" className="ds-elo" onClick={() => setForm({ tipo: 'cochilo' })}><Plus size={16} aria-hidden="true" />Cochilo</button>
          </div>
          : <p className="repouso-dica">Dá para registrar até {DIAS_PARA_TRAS} dias atrás.</p>}
      </section>

      <section aria-labelledby={`${id}-barras`}>
        <div className="ds-secao"><h2 id={`${id}-barras`}>{periodoDasBarras === 7 ? 'Semana' : 'Mês'}</h2>
          <button type="button" className="ds-elo" onClick={() => setPeriodo(periodoDasBarras === 7 ? 30 : 7)}>Ver {periodoDasBarras === 7 ? 'o mês' : 'a semana'}</button></div>
        <Barras registros={registros} dias={periodoDasBarras} />
        <p className="repouso-dica">A linha é a meta de cada noite.</p>
      </section>

      <section aria-labelledby={`${id}-curtas`}>
        <div className="ds-secao"><h2 id={`${id}-curtas`}>Noites abaixo da meta</h2></div>
        {([['Últimos 7 dias', semana], ['Últimos 30 dias', mes]] as const).map(([titulo, resumo]) =>
          <p key={titulo} className="repouso-total"><strong>{titulo}:</strong> {resumo.registradas === 0 ? 'sem noites registradas.'
            : resumo.noites.length === 0 ? `nenhuma, em ${resumo.registradas} ${resumo.registradas === 1 ? 'registrada' : 'registradas'}.`
              : `${resumo.noites.length} de ${resumo.registradas}, faltando ${duracao(resumo.faltou)} ao todo.`}</p>)}
        {mes.noites.length > 0 && <ul className="repouso-curtas">{mes.noites.map(item => <li key={item.dia}>
          <button type="button" className="ds-elo" onClick={() => { setFimDaFaixa(dataDaChave(item.dia)); escolher(item.dia); }}>{rotuloDoDia(item.dia, hoje)}</button>
          <span>{duracao(item.minutos)} de {duracao(item.metaMinutos)} · faltaram {duracao(item.faltou)}</span></li>)}</ul>}
        {mostrarCurto
          ? <SonoCurto aoDispensar={() => { gravar(CHAVE_DO_SONO_CURTO, hoje); setCurtoDispensado(true); setCurtoAberto(false); }} />
          : <button type="button" className="ds-elo" onClick={() => setCurtoAberto(true)}>O que o sono curto faz</button>}
      </section>

      <section aria-labelledby={`${id}-meta`}>
        <div className="ds-secao"><h2 id={`${id}-meta`}>Meta</h2></div>
        <div className="repouso-meta">
          <button type="button" className="ds-elo" aria-label="Diminuir 15 minutos" disabled={meta <= faixa.minimo} onClick={() => setMetaDoSono(meta - PASSO_DA_META)}><Minus size={18} aria-hidden="true" /></button>
          <output aria-live="polite">{duracao(meta)} por noite</output>
          <button type="button" className="ds-elo" aria-label="Aumentar 15 minutos" disabled={meta >= faixa.maximo} onClick={() => setMetaDoSono(meta + PASSO_DA_META)}><Plus size={18} aria-hidden="true" /></button>
        </div>
        <p className="repouso-dica">Recomendado {idade === null ? 'para adultos' : `na sua idade (${faixa.rotulo})`}: de {duracao(faixa.minimo)} a {duracao(faixa.maximo)}. Não dá para ficar abaixo disso. Vale para as próximas noites.</p>
        <p className="repouso-dica">{idade === null
          ? 'Sem data de nascimento no perfil, a faixa é a de adulto. Informe a sua no menu do topo.'
          : 'Sua data de nascimento é guardada na conta quando você usa o módulo, para a meta valer em todos os aparelhos.'}</p>
        <p className="repouso-fontes">Fontes: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/" target="_blank" rel="noreferrer">AASM/SRS 2015 (adultos)</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/27250809/" target="_blank" rel="noreferrer">AASM 2016 (crianças e adolescentes)</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/29073412/" target="_blank" rel="noreferrer">National Sleep Foundation 2015 (faixa máxima)</a></p>
      </section>

      {registros.length > 0 && <section aria-labelledby={`${id}-dados`}>
        <h2 id={`${id}-dados`}>Seus dados</h2>
        <p className="repouso-dica">Os registros são seus, e as notas nunca aparecem em aviso.</p>
        <button type="button" className="ds-elo" onClick={() => setApagar('todos')}><Trash2 size={16} aria-hidden="true" />Apagar todos os registros</button>
      </section>}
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
