import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Aura } from '@/components/corpos/Aura';
import { CorposDoMago } from '@/components/corpos/CorposDoMago';
import { EuPorInteiro } from '@/components/corpos/EuPorInteiro';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { sombrasDe } from '@/lib/altar/sombras';
import { AREA_DO_ALTAR } from '@/lib/altar/tipos';
import { corDaMare, manchasDe, type Mancha, type Soltos } from '@/lib/corpos/aura';
import { JANELA, LUZES, SISTEMAS, corpoPorId, lerCorpos, luzDaCamada, type SistemaId } from '@/lib/corpos/corpos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { somarDias } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import './liceu.css';
import './corpos.css';

/** O que se vê por cima dos corpos é escolha deste aparelho. */
const CHAVE = 'corpos-ver';
interface Ver { chakras: boolean; marcas: boolean; cor: boolean; manchas: boolean; /** Ciclos deixados de lado, com a última vez de cada um. */ soltos: Soltos }
const PADRAO: Ver = { chakras: false, marcas: true, cor: true, manchas: true, soltos: {} };
const lerVer = (): Ver => { try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') }; } catch { return PADRAO; } };

/** Corpos (ADR-032): os corpos sutis em volta do mago, com a luz das últimas quatro semanas. Não paga e não guarda nada na conta. */
export function Corpos() {
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date()), habits = useAppStore(state => state.habits), tasks = useAppStore(state => state.tasks), registros = useAppStore(state => state.altarRegistros), itens = useAppStore(state => state.altarItens), mares = useAppStore(state => state.mares), saude = useAppStore(state => state.saudeItens), historico = useWorkoutStore(state => state.nativeHistory);
  const [sistemaId, setSistemaId] = useState<SistemaId>('quatro'), [aberta, setAberta] = useState<number | null>(null), [ver, setVer] = useState(lerVer);
  const leituras = useMemo(() => lerCorpos({
    habits, tasks, altar: registros.flatMap(item => item.kind === 'feito' && !item.apagado ? [item.dia] : []),
    treinos: historico.flatMap(item => item.status === 'completed' && item.completedAt ? [dailyDateKey(new Date(item.completedAt))] : []),
  }, somarDias(hoje, 1 - JANELA), hoje, dailyDateKey), [habits, tasks, registros, historico, hoje]);
  const sistema = SISTEMAS.find(item => item.id === sistemaId)!, integradas = sombrasDe(itens).filter(item => item.integrada && !item.guardada);
  const cor = useMemo(() => ver.cor ? corDaMare(mares, hoje) : null, [ver.cor, mares, hoje]);
  const manchas = useMemo(() => ver.manchas ? manchasDe({ habits, sombras: sombrasDe(itens), mares, saude, soltos: ver.soltos }, hoje, dailyDateKey) : [], [ver.manchas, ver.soltos, habits, itens, mares, saude, hoje]);
  const soltar = ({ id, ultima }: Mancha) => mudarVer({ soltos: { ...ver.soltos, [id]: ultima! } });
  const mudarVer = (parte: Partial<Ver>) => { const novo = { ...ver, ...parte }; setVer(novo); try { localStorage.setItem(CHAVE, JSON.stringify(novo)); } catch { /* vale só nesta visita */ } };
  const [params] = useSearchParams(), eu = params.get('eu');
  const trocar = (id: SistemaId) => { setSistemaId(id); setAberta(null); };

  useEffect(() => { window.scrollTo({ top: 0 }); }, [eu]);
  if (eu !== null) return <AppLayout>
    <div className="elemental-system liceu modulo-altar modulo-corpos">
      <nav className="ds-trilha" aria-label="Navegação de Eu por inteiro"><Link className="ds-elo" to="/corpos"><ArrowLeft size={16} aria-hidden="true" />Corpos</Link></nav>
      <EuPorInteiro key={eu} pedido={eu} leituras={leituras} />
    </div>
  </AppLayout>;

  return <AppLayout>
    <div className="elemental-system liceu modulo-corpos">
      <nav className="ds-trilha" aria-label="Navegação dos Corpos"><Link className="ds-elo" to={areaHref('agua', AREA_DO_ALTAR)}><ArrowLeft size={16} aria-hidden="true" />Espiritualidade</Link></nav>
      <header className="ds-topo-guia"><h1>Corpos</h1><p>O que está em volta de você agora, nas últimas quatro semanas.</p></header>
      <div className="ds-fichas ds-fichas--linha corpos-sistemas" role="group" aria-label="Sistema">{SISTEMAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === sistemaId} onClick={() => trocar(item.id)}>{item.nome}</button>)}</div>
      <CorposDoMago camadas={sistema.camadas.map(camada => ({ nome: camada.nome, luz: luzDaCamada(camada, leituras), elemento: camada.le.length ? corpoPorId(camada.le[0]).elemento : undefined, geometrica: sistemaId === 'quatro' && camada.le[0] === 'mental', manchada: manchas.some(mancha => camada.le.includes(mancha.corpo)) }))} aberta={aberta} chakras={ver.chakras} marcas={ver.marcas ? integradas.map(item => ({ id: item.id, elemento: item.elemento })) : []} cor={cor ? { cor: cor.cor, nome: cor.nome, fraca: cor.quando === 'ontem' } : undefined} />
      <div className="ds-fichas ds-fichas--linha corpos-sistemas" role="group" aria-label="Mostrar por cima">
        <button type="button" aria-pressed={ver.chakras} onClick={() => mudarVer({ chakras: !ver.chakras })}>Chakras</button>
        <button type="button" aria-pressed={ver.cor} onClick={() => mudarVer({ cor: !ver.cor })}>Cor da Maré</button>
        <button type="button" aria-pressed={ver.manchas} onClick={() => mudarVer({ manchas: !ver.manchas })}>Manchas</button>
        {integradas.length > 0 && <button type="button" aria-pressed={ver.marcas} onClick={() => mudarVer({ marcas: !ver.marcas })}>Marcas das sombras</button>}
      </div>
      <Link className="eu-entrada" to="/corpos?eu="><Sparkles size={22} aria-hidden="true" /><span><strong>Eu por inteiro</strong><small>Eu penso, sinto, quero, faço e sou, cada um no seu corpo</small></span><ChevronRight size={18} aria-hidden="true" /></Link>
      <section className="ds-moldura" aria-labelledby="corpos-lista">
        <h2 id="corpos-lista" className="ds-titulo-ornado">{sistema.nome === 'Quatro' ? 'Quatro corpos' : `${sistema.nome} corpos`}</h2>
        <p className="liceu-nota corpos-origem">{sistema.origem}{sistema.id === 'sete' && <><br /><Link className="ds-elo" to="/altar?teosofia=">Conhecer a Teosofia</Link></>}</p>
        <ul className="liceu-lista liceu-fios">{sistema.camadas.map((camada, i) => {
          const luz = luzDaCamada(camada, leituras), dias = camada.le.map(id => leituras.find(item => item.corpo === id)!), agora = aberta === i;
          return <li key={camada.nome}><button type="button" className="corpos-camada" data-element={camada.le.length ? corpoPorId(camada.le[0]).elemento : undefined} data-luz={luz ?? 'nada'} aria-expanded={agora} onClick={() => setAberta(agora ? null : i)}>
            <span><strong>{camada.nome}</strong><small>{luz ? LUZES[luz] : 'O app não lê'}</small></span><span>{camada.texto}</span></button>
            {agora && <div className="corpos-detalhe">{dias.length === 0 ? <p>O app não tem o que ler aqui, e tudo bem.</p> : dias.map(item => <p key={item.corpo}>{item.dias === 0 ? `Nada registrado em ${corpoPorId(item.corpo).le} nestas semanas. Isso não diz nada sobre você.` : `${item.dias} ${item.dias === 1 ? 'dia' : 'dias'} de ${JANELA}, em ${corpoPorId(item.corpo).le}.`}</p>)}</div>}
          </li>;
        })}</ul>
        <p className="liceu-nota">A luz conta só os dias em que você registrou algo no app. Não é diagnóstico, nota nem meta.</p>
      </section>
      {(ver.cor || ver.manchas) && <Aura cor={cor} manchas={manchas} verCor={ver.cor} verManchas={ver.manchas} aoSoltar={soltar} />}
      <p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to="/chakras">Abrir os Chakras</Link><Link className="ds-elo" to="/altar?aba=diario">Sombras, no Altar</Link></p>
    </div>
  </AppLayout>;
}

export default Corpos;
