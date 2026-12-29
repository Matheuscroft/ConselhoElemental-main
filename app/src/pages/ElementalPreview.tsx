import { QuestNextSteps } from '@/components/quests/QuestNextSteps';
import { TopBar } from '@/components/layout/TopBar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { SanctuaryRituals } from '@/components/elemental/SanctuaryRituals';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ACENTO, AURA } from '@/lib/design/palette';
import { conclusoesDoApp, elementoDaSemana } from '@/lib/momentos/elemento-da-semana';
import { PrimeiroRitualCartao, ProximoCapitulo, usePrimeiroRitual } from '@/components/diario/PrimeiroRitual';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { Contagem } from '@/components/motion/Contagem';
import { useLuzDoToque } from '@/components/sanctuary/useCenaViva';
import { vidroVivo } from '@/lib/design/vidro-vivo';
import { useAppStore } from '@/stores/appStore';
import './elemental-preview.css';
import { AURA_SEM_SIGNO, Constelacao } from '@/components/sanctuary/Constelacao';
import '@/components/sanctuary/constelacao.css';
import '@/components/sanctuary/altar.css';
import { FioDaConstancia } from '@/components/sanctuary/FioDaConstancia';
import { PainelSantuario } from '@/components/santuario/PainelSantuario';
import { Recados } from '@/components/santuario/Recados';

/**
 * The whole entrance plays once per time the app is opened. Coming back to the
 * Sanctuary from another screen gets a short fade instead: a scene that
 * unfolds every single time stops being a welcome and becomes a wait.
 */
let cenaJaVista = false;

const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

function SanctuaryComposition() {
  // Existing getters read several slices; subscribe to updates from both stores.
  const { user, getLevelProgress, tasks, habits, actions } = useAppStore();
  const level = getLevelProgress();

  // The light of the scene is the element leading the person's week, read from
  // what they already finished. Nothing is written and nothing is scored.
  const [hoje] = useState(() => new Date());
  const semana = useMemo(() => elementoDaSemana(conclusoesDoApp(habits, actions), hoje).elemento, [habits, actions, hoje]);
  const luzDaSemana = {
    '--semana-acento': semana ? ACENTO[semana] : 'rgb(var(--el-gold))',
    '--semana-aura': semana ? AURA[semana] : AURA_SEM_SIGNO.colour,
  } as CSSProperties;

  const [entrada] = useState<'plena' | 'breve'>(() => (cenaJaVista ? 'breve' : 'plena'));
  useEffect(() => { cenaJaVista = true; }, []);

  const cenaRef = useRef<HTMLDivElement>(null);
  useLuzDoToque(cenaRef);
  useEffect(() => (cenaRef.current ? vidroVivo(cenaRef.current) : undefined), []);

  // With nothing waiting, creating the first ritual is the one thing to do here.
  const temPendentes = tasks.some((task) => !task.isCompleted);
  // The first-ritual card is the only gold on the screen while it exists; "Criar ritual" steps back.
  const primeiro = usePrimeiroRitual();
  const comCartao = primeiro.modo === 'sugestao' || primeiro.modo === 'concluir';
  const faltam = Math.max(0, level.xpToNextLevel - (level.xpTotal - level.xpAtLevelStart));

  return <>
    <div ref={cenaRef} className="ep-cena" data-entrada={entrada} data-primeiro={primeiro.modo ? '' : undefined} style={luzDaSemana}>
      <CapaDeAba capa="santuario" variante="difusa" titulo="Santuário" subtitulo="Seu dia e seu personagem" />
      <section className="ep-sanctuary" aria-labelledby="ep-title">
        <div className="ep-character-navigation"><Constelacao fracao={level.progressFraction} /></div>
        <div className="ep-identity">
          <h1 id="ep-title">{user.name || 'Mago Iniciante'}</h1>
          <p className="ep-level-line"><span className="ep-nivel-selo">Nível <Contagem valor={level.level} /></span></p>
          <p className="ep-level-remaining">faltam <Contagem valor={faltam} formatar={format} /> XP para o nível {level.level + 1}</p>
        </div>
      </section>
      <div className="ep-altar">
        <hr className="ds-filete alt-filete-topo" aria-hidden="true" />
        <section className="ep-next ds-pane ep-painel alt-mesa material-vidro" aria-labelledby="ep-next-heading">
          <div className="ds-secao ep-next-heading"><h2 id="ep-next-heading">A mesa do dia</h2><Link className="ds-botao ep-mola" data-tipo={temPendentes || comCartao ? 'secundario' : 'primario'} data-curto="" to="/invocar"><ArcaneIcon name="criar" size={18} />Criar encargo</Link></div>
          {comCartao ? <PrimeiroRitualCartao estado={primeiro} /> : <>
            <ProximoCapitulo estado={primeiro} />
            <SanctuaryRituals elementoDoDia={semana} />
          </>}
        </section>
      </div>
      <div className="alt-pe ds-pane ep-painel material-pedra ep-revela" data-luz>
        <QuestNextSteps />
        <hr className="ds-filete alt-filete" aria-hidden="true" />
        <FioDaConstancia />
        <hr className="ds-filete alt-filete" aria-hidden="true" />
        <Link className="ds-elo ep-all-paths" to="/mapa"><ArcaneIcon name="mapa" size={16} />Todos os caminhos</Link>
      </div>
      <Recados />
      <PainelSantuario />
    </div>
  </>;
}

export default function ElementalPreview() {
  const timerRunning = useAppStore((state) => state.timer.isRunning);
  const tickTimer = useAppStore((state) => state.tickTimer);
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(tickTimer, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, tickTimer]);

  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  return <div className="elemental-preview ep-page">
    <a className="ep-skip" href="#ep-main">Ir para o conteúdo</a>
    <TopBar lugar="santuario" />
    <main id="ep-main" ref={mainRef} tabIndex={-1} className="ep-main" aria-label="Santuário">
      <SanctuaryComposition />
    </main>
    <MobileBottomNav />
    {/* The Sanctuary already ends on "Todos os caminhos", which goes to the same map. */}
    <footer className="ep-footer" data-so=""><span>Uma jornada. Quatro elementos.</span></footer>
  </div>;
}
