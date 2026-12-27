import { DayCloser } from '@/components/progress/DayCloser';
import { CarregadorDeFeriados } from '@/components/oficio/useCalendarioLocal';
import { AgendaDosAvisos } from '@/components/avisos/AgendaDosAvisos';
import { AppUpdateNotice } from '@/components/updates/AppUpdateNotice';
import { ActiveTimerBar } from '@/components/elemental/ActiveTimerBar';
import { FitnessRoot } from '@/pages/fitness/FitnessRoot';
import { ActiveFitnessSession } from '@/pages/fitness/ActiveFitnessSession';
import { WorkoutPreview } from '@/pages/fitness/WorkoutPreview';
import { WorkoutSummary } from '@/pages/fitness/WorkoutSummary';
import { lazy, Suspense, useContext, useEffect, useSyncExternalStore } from 'react';
import { LocalizacaoAoEntrar } from '@/components/temporal/LocalizacaoAoEntrar';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from '@/components/ui/sonner';
import { RestoredLocalNotice } from '@/components/backup/RestoredLocalNotice';
import { Onboarding } from '@/pages/Onboarding';
import {
  Rituais,
  Invocar,
  Grimorio,
  Panorama,
  Lua,
  Estacoes,
  Ciclos,
  Jornadas,
  GrandesObras,
  Forja,
  Pilares,
  PilarArea,
  YogaPoseDetail,
  CalisteniaExerciseDetail,
  CassinoArcano,
  Mapa,
  TemporalWeekPage,
  TemporalMonthPage,
  TemporalYearPage,
  TemporalCalendarPage,
} from '@/pages';
import { retryImages } from '@/lib/offline/retry-images';
import './App.css';
import { HorizonteDoModulo } from '@/components/layout/HorizonteDoModulo';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { FimDaTransicao } from '@/components/motion/TransicaoDePagina';
import { ProvedorDeProgresso } from '@/components/feedback/ProvedorDeProgresso';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { PerguntaDaMesa } from '@/components/botica/PerguntaDaMesa';
import type { AccountSyncView } from '@/lib/backup/account-live-sync';
import { qaBypassAuth } from '@/lib/dev/qa-bypass';
import { PrimeiroAcesso } from '@/components/entry/PrimeiroAcesso';
import { AplicarFocoInicial } from '@/components/entry/AplicarFocoInicial';
import { EntryWelcome } from '@/components/entry/EntryWelcome';
import { AccountWorkspace } from '@/components/backup/AccountWorkspace';
import { FigurasGaleria } from '@/lib/dev/figuras-galeria';
import { FigurasTira } from '@/lib/dev/figuras-tira';
import '@/components/backup/restore-workspace.css';

const Laboratorio = lazy(() => import('@/pages/Laboratorio'));
const Hidratacao = lazy(() => import('@/pages/Hidratacao'));
const CriarPersonagem = lazy(() => import('@/pages/CriarPersonagem'));
const Botica = lazy(() => import('@/pages/Botica'));
const Mare = lazy(() => import('@/pages/Mare'));
const Repouso = lazy(() => import('@/pages/Repouso'));
const Caldeirao = lazy(() => import('@/pages/Caldeirao'));
const Oficio = lazy(() => import('@/pages/Oficio'));
const Cofre = lazy(() => import('@/pages/Cofre'));
const Chakras = lazy(() => import('@/pages/Chakras'));
const Biblioteca = lazy(() => import('@/pages/Biblioteca'));
const Idiomas = lazy(() => import('@/pages/Idiomas'));
const Lacos = lazy(() => import('@/pages/Lacos'));
const Arcadia = lazy(() => import('@/pages/Arcadia'));
const Enfermaria = lazy(() => import('@/pages/Enfermaria'));
const EnfermariaCiclo = lazy(() => import('@/pages/EnfermariaCiclo'));
const EnfermariaVicios = lazy(() => import('@/pages/EnfermariaVicios'));
const EnfermariaBoca = lazy(() => import('@/pages/EnfermariaBoca'));
const EnfermariaProblema = lazy(() => import('@/pages/EnfermariaProblema'));
const Viagem = lazy(() => import('@/pages/Viagem'));
const EnfermariaSessoes = lazy(() => import('@/pages/EnfermariaSessoes'));
const Atelie = lazy(() => import('@/pages/Atelie'));
const AtelieArte = lazy(() => import('@/pages/AtelieArte'));
const Morada = lazy(() => import('@/pages/Morada'));
const Espelho = lazy(() => import('@/pages/Espelho'));
const Listas = lazy(() => import('@/pages/Listas'));
const Documentos = lazy(() => import('@/pages/Documentos'));
const Carreira = lazy(() => import('@/pages/Carreira'));
const Negocio = lazy(() => import('@/pages/Negocio'));
const MeuDiario = lazy(() => import('@/pages/MeuDiario'));
const Jardim = lazy(() => import('@/pages/Jardim'));
const Bestiario = lazy(() => import('@/pages/Bestiario'));
const Altar = lazy(() => import('@/pages/Altar'));
const Sopro = lazy(() => import('@/pages/Sopro'));
const Corpos = lazy(() => import('@/pages/Corpos'));
const LacosAno = lazy(() => import('@/pages/LacosAno'));
const LacosComunidade = lazy(() => import('@/pages/LacosComunidade'));
const LacosFicha = lazy(() => import('@/pages/LacosFicha'));
const Liceu = lazy(() => import('@/pages/Liceu'));
const LiceuCurso = lazy(() => import('@/pages/LiceuCurso'));
const IdiomaDetalhe = lazy(() => import('@/pages/IdiomaDetalhe'));
const Oraculo = lazy(() => import('@/pages/Oraculo'));
const Astrolabio = lazy(() => import('@/pages/Astrolabio'));
const Orbitas = lazy(() => import('@/pages/Orbitas'));
const ElementalPreview = lazy(() => import('@/pages/ElementalPreview'));
const PilarElemento = lazy(() => import('@/pages/PilarElemento'));
const DespertarRota = lazy(() => import('@/components/sanctuary/DespertarRota'));
const signedOutView: Readonly<AccountSyncView> = Object.freeze({ status: 'stopped', message: 'Entre para continuar.' });
const subscribeSignedOut = () => () => {};
const getSignedOutView = () => signedOutView;

function AccountEntryRedirect() {
  useEffect(() => {
    window.location.replace('/auth');
  }, []);
  return <div className="min-h-screen bg-transparent text-white grid place-items-center"><p className="text-white/70">Abrindo acesso à conta...</p></div>;
}

function ProtectedRoute() {
  const accountSync = useContext(AccountConnectionContext);
  const accountView = useSyncExternalStore(accountSync?.subscribe ?? subscribeSignedOut, accountSync?.getSnapshot ?? getSignedOutView, getSignedOutView);
  // Dev-only and opt-in: see src/lib/dev/qa-bypass.ts. Placed after the hooks so
  // the rules of hooks hold, and before every redirect so it skips them all.
  if (qaBypassAuth()) return <><LocalizacaoAoEntrar /><Outlet /></>;

  if (accountSync && accountView.status !== 'stopped') {
    return <><LocalizacaoAoEntrar /><Outlet /></>;
  }

  return <AccountEntryRedirect />;
}

function PublicAuthRoute() {
  const accountSync = useContext(AccountConnectionContext);
  const accountView = useSyncExternalStore(accountSync?.subscribe ?? subscribeSignedOut, accountSync?.getSnapshot ?? getSignedOutView, getSignedOutView);

  if (accountSync && accountView.status !== 'stopped') return <Navigate to="/santuario" replace />;
  return <AccountEntryRedirect />;
}

// Uma imagem que falhou é pedida de novo, em vez de ficar quebrada. Aqui, e não em `main.tsx`: a abertura só carrega o que a conta e a restauração pedem.
retryImages();

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <HorizonteDoModulo />
      <FimDaTransicao />
      <ProvedorDeProgresso />
      <AplicarFocoInicial />
      <ActiveTimerBar />
      <AppUpdateNotice />
      <DayCloser />
      <PerguntaDaMesa />
      <CarregadorDeFeriados />
      <AgendaDosAvisos />
      <RestoredLocalNotice />
      <AnimatePresence mode="wait">
        <Routes>
          {/* Redirect root to Santuário */}
          <Route path="/" element={<Navigate to="/santuario" replace />} />

          {/* Auth */}
          <Route path="/auth" element={<PublicAuthRoute />} />
          {qaBypassAuth() ? <Route path="/qa/primeiro-acesso" element={<PrimeiroAcesso />} /> : null}
          {qaBypassAuth() ? <Route path="/qa/boas-vindas" element={<EntryWelcome />} /> : null}
          {qaBypassAuth() ? <Route path="/qa/conta" element={<AccountWorkspace notice="none" />} /> : null}
          {qaBypassAuth() ? <Route path="/qa/figuras" element={<FigurasGaleria />} /> : null}
          {qaBypassAuth() ? <Route path="/qa/figuras-tira" element={<FigurasTira />} /> : null}

          {/* Rever a introdução. O primeiro acesso roda a cena por outro
              caminho; aqui ela leva de volta ao Santuário. */}
          <Route path="/despertar" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Despertar…</p>}><DespertarRota /></Suspense>} />

          {/* Main Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/criar-personagem" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Camarim…</p>}><CriarPersonagem /></Suspense>} />
            <Route path="/santuario/classico" element={<Navigate to="/santuario" replace />} />
            <Route path="/santuario" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando Santuário…</p>}><ElementalPreview /></Suspense>} />
            <Route path="/rituais" element={<Rituais />} />
            <Route path="/ciclos" element={<Ciclos />} />
            <Route path="/jornadas" element={<Jornadas />} />
            <Route path="/grandes-obras" element={<GrandesObras />} />
            <Route path="/forja" element={<Forja />} />
            <Route path="/invocar" element={<Invocar />} />
            <Route path="/grimorio" element={<Grimorio />} />
            <Route path="/astrolabio" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Astrolábio…</p>}><Astrolabio /></Suspense>} />
            <Route path="/astrolabio/orbitas" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando as órbitas…</p>}><Orbitas /></Suspense>} />
            <Route path="/panorama" element={<Panorama />} />
            <Route path="/lua" element={<Lua />} />
            <Route path="/estacoes" element={<Estacoes />} />
            <Route path="/temporal" element={<Navigate to="/temporal/semana" replace />} />
            <Route path="/temporal/semana" element={<TemporalWeekPage />} />
            <Route path="/temporal/mes" element={<TemporalMonthPage />} />
            <Route path="/temporal/ano" element={<TemporalYearPage />} />
            <Route path="/temporal/calendario" element={<TemporalCalendarPage />} />
            <Route path="/pilares" element={<Pilares />} />
            <Route path="/pilares/:elementId" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando elemento…</p>}><PilarElemento /></Suspense>} />
            <Route path="/pilares/:elementId/:areaId" element={<PilarArea />} />
            <Route path="/treinos" element={<FitnessRoot />} />
            <Route path="/fitness" element={<FitnessRoot />} />
            <Route path="/fitness/ativo/:sessionId" element={<ActiveFitnessSession />} />
            <Route path="/treinos/painel" element={<Navigate to="/treinos?tab=health" replace />} />
            <Route path="/treinos/preview/:workoutId" element={<WorkoutPreview />} />
            <Route path="/treinos/historico" element={<Navigate to="/treinos?tab=history" replace />} />
            <Route path="/treinos/semana" element={<Navigate to="/treinos?tab=health&view=week" replace />} />
            <Route path="/treinos/insights" element={<Navigate to="/treinos?tab=health&view=insights" replace />} />
            <Route path="/mapa" element={<Mapa />} />
            <Route path="/laboratorio" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Laboratório…</p>}><Laboratorio /></Suspense>} />
            <Route path="/treinos/corpo" element={<Navigate to="/treinos?tab=body" replace />} />
            <Route path="/treinos/resumo/:sessionId" element={<WorkoutSummary />} />
            <Route path="/hidratacao" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Hidratação…</p>}><Hidratacao /></Suspense>} />
            <Route path="/botica" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando Elixires…</p>}><Botica /></Suspense>} />
            <Route path="/oficio" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Ofício…</p>}><Oficio /></Suspense>} />
            <Route path="/chakras" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando os Chakras…</p>}><Chakras /></Suspense>} />
            <Route path="/cofre" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Cofre…</p>}><Cofre /></Suspense>} />
            <Route path="/mare" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Maré…</p>}><Mare /></Suspense>} />
            <Route path="/repouso" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Repouso…</p>}><Repouso /></Suspense>} />
            <Route path="/caldeirao" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Caldeirão…</p>}><Caldeirao /></Suspense>} />
            <Route path="/biblioteca" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Biblioteca…</p>}><Biblioteca /></Suspense>} />
            <Route path="/dominios/yoga" element={<Navigate to="/fitness?modalidade=yoga" replace />} />
            <Route path="/idiomas" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando Idiomas…</p>}><Idiomas /></Suspense>} />
            <Route path="/idiomas/:idiomaId" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando Idiomas…</p>}><IdiomaDetalhe /></Suspense>} />
            <Route path="/enfermaria" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Enfermaria…</p>}><Enfermaria /></Suspense>} />
            <Route path="/enfermaria/boca" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Boca…</p>}><EnfermariaBoca /></Suspense>} />
            <Route path="/enfermaria/ciclo" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Enfermaria…</p>}><EnfermariaCiclo /></Suspense>} />
            <Route path="/enfermaria/vicios" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Enfermaria…</p>}><EnfermariaVicios /></Suspense>} />
            <Route path="/enfermaria/problema/:id" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Enfermaria…</p>}><EnfermariaProblema /></Suspense>} />
            <Route path="/enfermaria/sessoes/:id" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Enfermaria…</p>}><EnfermariaSessoes /></Suspense>} />
            <Route path="/atelie" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Ateliê…</p>}><Atelie /></Suspense>} />
            <Route path="/arcadia/viagem/:id" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a viagem…</p>}><Viagem /></Suspense>} />
            <Route path="/morada" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Morada…</p>}><Morada /></Suspense>} />
            <Route path="/bestiario" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Bestiário…</p>}><Bestiario /></Suspense>} />
            <Route path="/sopro" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Sopro…</p>}><Sopro /></Suspense>} />
            <Route path="/altar" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Altar…</p>}><Altar /></Suspense>} />
            <Route path="/corpos" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando os Corpos…</p>}><Corpos /></Suspense>} />
            <Route path="/jardim" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Jardim…</p>}><Jardim /></Suspense>} />
            <Route path="/listas" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando as Listas…</p>}><Listas /></Suspense>} />
            <Route path="/carreira" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Carreira…</p>}><Carreira /></Suspense>} />
            <Route path="/negocio" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Negócio próprio…</p>}><Negocio /></Suspense>} />
            <Route path="/diario" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Abrindo o diário…</p>}><MeuDiario /></Suspense>} />
            <Route path="/documentos" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando os Documentos…</p>}><Documentos /></Suspense>} />
            <Route path="/espelho" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Espelho…</p>}><Espelho /></Suspense>} />
            <Route path="/arcadia" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando a Arcádia…</p>}><Arcadia /></Suspense>} />
            <Route path="/atelie/:arteId" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Ateliê…</p>}><AtelieArte /></Suspense>} />
            <Route path="/lacos" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Laços…</p>}><Lacos /></Suspense>} />
            <Route path="/lacos/ano" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Laços…</p>}><LacosAno /></Suspense>} />
            <Route path="/lacos/comunidade" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Laços…</p>}><LacosComunidade /></Suspense>} />
            <Route path="/lacos/pessoa/:id" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Laços…</p>}><LacosFicha de="pessoa" /></Suspense>} />
            <Route path="/lacos/grupo/:id" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Laços…</p>}><LacosFicha de="grupo" /></Suspense>} />
            <Route path="/lacos/momento/:id" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Laços…</p>}><LacosFicha de="momento" /></Suspense>} />
            <Route path="/liceu" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Liceu…</p>}><Liceu /></Suspense>} />
            <Route path="/liceu/:cursoId" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Liceu…</p>}><LiceuCurso /></Suspense>} />
            <Route path="/oraculo" element={<Suspense fallback={<p className="p-8 text-white" data-abertura-espera="">Preparando o Oráculo…</p>}><Oraculo /></Suspense>} />
            <Route path="/dominios/yoga" element={<Navigate to="/fitness?modalidade=yoga" replace />} />
            <Route path="/dominios/yoga/:poseId" element={<YogaPoseDetail />} />
            <Route path="/dominios/calistenia" element={<Navigate to="/fitness?modalidade=calisthenics" replace />} />
            <Route path="/dominios/calistenia/:exerciseId" element={<CalisteniaExerciseDetail />} />
            {/* Fase 4: Cassino Arcano — navegação ativa, lógica na Fase 5 */}
            <Route path="/cassino-arcano" element={<CassinoArcano />} />
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/santuario" replace />} />
        </Routes>
      </AnimatePresence>
      <Toaster 
        position="top-center"
        toastOptions={{
          style: {
            background: '#101c3a',
            border: '1px solid rgb(214 176 94 / .4)',
            borderRadius: 12,
            color: 'white',
          },
          actionButtonStyle: { background: 'transparent', color: '#f0c674', fontWeight: 600, minHeight: 36 },
        }}
      />
    </BrowserRouter>
  );
}

export default App;
