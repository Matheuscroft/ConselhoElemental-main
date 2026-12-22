import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Lightbulb, Play } from 'lucide-react';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { LequeDeArtes } from '@/components/atelie/LequeDeArtes';
import { CartaoDaArte, minutosDaSemana } from '@/components/atelie/CartaoDaArte';
import { FolhaDaSessao } from '@/components/atelie/FolhaDaSessao';
import { JanelaDaArte } from '@/components/atelie/JanelaDaArte';
import { FrisoDasMusas, MedalhaoDaMusa } from '@/components/atelie/Musas';
import { SessaoAberta } from '@/components/atelie/SessaoAberta';
import { useRelogios } from '@/components/atelie/relogio';
import { ParaRevisarNoAtelie } from '@/components/atelie/PlanoDeEnsino';
import { tempo, tentar } from '@/components/liceu/comum';
import { Seletor } from '@/components/ui/Seletor';
import { chaveDoRelogio } from '@/lib/atelie/relogios';
import { sessoesDoDia } from '@/lib/atelie/registros';
import { TIPOS, artesDe, eventosDe, type Arte, type Evento } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { cicloDaArte } from '@/stores/app/atelie';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './atelie.css';

const diasAte = (hoje: string, dia: string) => Math.round((new Date(`${dia}T12:00:00`).getTime() - new Date(`${hoje}T12:00:00`).getTime()) / 86_400_000);
const quando = (dias: number) => dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`;

/**
 * O Ateliê (ADR-022, fase 5): o painel do dia. No alto o friso das musas; depois o que está marcado para hoje, a semana,
 * o próximo palco, o que pede revisão e uma ideia rápida. As artes, em cartões, ficam por último.
 */
export function Atelie() {
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros), habits = useAppStore(state => state.habits);
  const [musaEmFoco, setMusaEmFoco] = useState<string | null>(null);
  const [nova, setNova] = useState<{ tipo?: string } | null>(null), [sessao, setSessao] = useState<Arte | null>(null);
  const navigate = useNavigate();
  const relogios = useRelogios(), segundosDe = (id: string) => { const guardado = relogios[chaveDoRelogio('sessao', id)]; return guardado?.desde != null ? 1 : guardado?.antes ?? 0; };
  const artes = artesDe(itens), hoje = dailyDateKey(new Date()), semana = new Date().getDay();
  const minutosHoje = (arte: Arte) => sessoesDoDia(registros, arte.id, hoje).reduce((soma, item) => soma + item.minutos, 0);
  const deHoje = artes.filter(arte => (arte.situacao === 'praticando' && arte.dias?.includes(semana)) || minutosHoje(arte) > 0 || segundosDe(arte.id) > 0);
  const ativas = artes.filter(arte => arte.situacao === 'praticando' || minutosDaSemana(registros, arte.id) > 0);
  const proximo = artes.flatMap(arte => eventosDe(itens, arte.id).filter(evento => evento.dia >= hoje).map(evento => ({ arte, evento })))
    .sort((a, b) => a.evento.dia.localeCompare(b.evento.dia) || (a.evento.hora ?? '').localeCompare(b.evento.hora ?? ''))[0];
  const comecarPelaMusa = (musa: string) => setNova({ tipo: TIPOS.find(tipo => tipo.musa === musa)?.id });

  return <AppLayout>
    <div className="elemental-system liceu atelie">
      <nav className="ds-trilha" aria-label="Navegação do Ateliê"><Link className="ds-elo" to={areaHref('fogo', 'area-arte')}><ArrowLeft size={16} aria-hidden="true" />Arte &amp; Expressão</Link></nav>
      <header className="ds-topo-guia">
        <h1>Ateliê</h1>
        <p>As suas artes, cada uma sob uma musa: prática, estudo, criação e ensaio.</p>
      </header>
      <FrisoDasMusas artes={artes} aoAbrir={arte => navigate(`/atelie/${arte.id}`)} aoComecar={comecarPelaMusa} aoMirar={setMusaEmFoco} />
      <LequeDeArtes artes={artes} registros={registros} sequenciaDe={arte => cicloDaArte(habits, arte.id)?.streak ?? 0} musaEmFoco={musaEmFoco} aoNova={() => setNova({})} />

      {artes.length > 0 && <>
        <section className="ds-moldura" aria-labelledby="atelie-hoje">
          <h2 id="atelie-hoje" className="ds-titulo-ornado">Hoje</h2>
          {deHoje.length ? <ul className="atelie-hoje">{deHoje.map(arte => {
            const feitos = minutosHoje(arte), previstos = arte.minutos ?? 30, cumprido = feitos >= previstos;
            return <li key={arte.id}>
              <MedalhaoDaMusa musa={arte.musa} tamanho="pequeno" />
              <Link to={`/atelie/${arte.id}`}><strong>{arte.nome}</strong><small>{feitos ? `${tempo(feitos)} de ${tempo(previstos)}` : `${tempo(previstos)} previstos`}</small></Link>
              {segundosDe(arte.id) > 0 ? <SessaoAberta arte={arte} aoVoltar={() => setSessao(arte)} /> : cumprido ? <button type="button" className="ds-elo" onClick={() => setSessao(arte)}><Check size={14} aria-hidden="true" />Feito · mais uma</button>
                : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setSessao(arte)}><Play size={16} aria-hidden="true" />Começar</button>}
            </li>;
          })}</ul> : <p className="liceu-nota">Nenhuma arte marcada para hoje. Qualquer sessão registrada paga do mesmo jeito.</p>}
        </section>

        {ativas.length > 0 && <Semana artes={ativas} />}

        <div className="atelie-dupla">
          {proximo && <ProximoPalco arte={proximo.arte} evento={proximo.evento} hoje={hoje} />}
          <IdeiaRapida artes={artes} />
        </div>

        <ParaRevisarNoAtelie artes={artes} />

        {artes.length > 7 && <section className="ds-moldura" aria-labelledby="atelie-artes">
          <h2 id="atelie-artes" className="ds-titulo-ornado">Mais artes</h2>
          <ul className="liceu-lista">{artes.slice(0, -7).map(arte => <li key={arte.id}><CartaoDaArte arte={arte} itens={itens} registros={registros} sequencia={cicloDaArte(habits, arte.id)?.streak ?? 0} /></li>)}</ul>
        </section>}
      </>}
    </div>
    <JanelaDaArte aberta={!!nova} tipoInicial={nova?.tipo} aoFechar={() => setNova(null)} aoSalvar={id => { setNova(null); navigate(`/atelie/${id}`); }} />
    {sessao && <FolhaDaSessao arte={sessao} aberta rodarAoAbrir={!segundosDe(sessao.id)} aoFechar={() => setSessao(null)} />}
  </AppLayout>;
}

/** Os minutos dos últimos sete dias de cada arte, contra o que o ritmo dela pede; sem ritmo fixo, contra a que mais praticou. */
function Semana({ artes }: { artes: readonly Arte[] }) {
  const registros = useAppStore(state => state.atelieRegistros), habits = useAppStore(state => state.habits);
  const linhas = artes.map(arte => ({ arte, feitos: minutosDaSemana(registros, arte.id), meta: arte.situacao === 'praticando' && arte.dias?.length ? arte.dias.length * (arte.minutos ?? 30) : 0 }));
  const maior = Math.max(1, ...linhas.map(linha => Math.max(linha.feitos, linha.meta)));
  const melhor = Math.max(0, ...artes.map(arte => cicloDaArte(habits, arte.id)?.streak ?? 0));
  return <section className="ds-moldura" aria-labelledby="atelie-semana">
    <h2 id="atelie-semana" className="ds-titulo-ornado">Semana</h2>
    <ul className="atelie-semana">{linhas.map(({ arte, feitos, meta }) => <li key={arte.id}>
      <span>{arte.nome}</span>
      <span className="ds-medidor" data-forma="fio" data-espesso data-conquista={meta > 0 && feitos >= meta ? true : undefined} style={{ ['--medidor-valor' as string]: Math.min(1, feitos / (meta || maior)) }} aria-hidden="true" />
      <small>{meta ? `${tempo(feitos)} de ${tempo(meta)}` : feitos ? tempo(feitos) : 'nada ainda'}</small>
    </li>)}</ul>
    {melhor > 1 && <p className="liceu-nota">Sequência de {melhor} dias no ritmo.</p>}
  </section>;
}

function ProximoPalco({ arte, evento, hoje }: { arte: Arte; evento: Evento; hoje: string }) {
  const registros = useAppStore(state => state.atelieRegistros);
  const ensaios = registros.filter(registro => registro.paiId === arte.id && registro.tipo === 'ensaio' && registro.eventoId === evento.id).length;
  return <Link className="ds-moldura atelie-palco" to={`/atelie/${arte.id}`}>
    <small>Próximo palco</small>
    <strong>{quando(diasAte(hoje, evento.dia))}</strong>
    <span>{evento.titulo} · {arte.nome}</span>
    <small>{ensaios ? `${ensaios} ${ensaios === 1 ? 'ensaio feito' : 'ensaios feitos'}` : 'Nenhum ensaio ligado ainda'}</small>
  </Link>;
}

/** Uma ideia rápida, sem abrir a arte. Não paga. */
function IdeiaRapida({ artes }: { artes: readonly Arte[] }) {
  const [texto, setTexto] = useState(''), [arteId, setArteId] = useState(artes[0]?.id ?? ''), [aviso, setAviso] = useState(''), [erro, setErro] = useState('');
  const dona = artes.find(arte => arte.id === arteId) ?? artes[0];
  return <form className="ds-moldura atelie-ideia" onSubmit={evento => {
    evento.preventDefault();
    const falha = tentar(() => useAppStore.getState().addIdeia(dona.id, texto));
    setErro(falha); if (!falha) { setTexto(''); setAviso(`Guardada em ${dona.nome}.`); }
  }}>
    <label className="ds-campo"><span><Lightbulb size={14} aria-hidden="true" /> Ideia rápida</span>
      <textarea value={texto} onChange={e => { setTexto(e.target.value); setAviso(''); }} maxLength={2000} rows={2} placeholder="Uma melodia, um traço, uma fala" /></label>
    {artes.length > 1 && <Seletor rotulo="Arte da ideia" value={dona.id} onChange={setArteId} opcoes={artes.map(arte => ({ valor: arte.id, rotulo: arte.nome }))} />}
    <button type="submit" className="ds-botao" data-tipo="secundario">Guardar</button>
    {aviso && <p className="liceu-nota" role="status">{aviso}</p>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </form>;
}

export default Atelie;
