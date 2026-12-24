import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { AccountConnectionCard } from '@/components/backup/AccountConnectionCard';
import { AccountSyncDot, useAccountSyncIndicator } from '@/components/backup/AccountSyncStatus';
import { ChevronDown, ChevronRight, Images } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { MomentosCopia } from '@/components/momentos/MomentosCopia';
import React from 'react';
import { ElementalTopBar, AccountSeal } from './ElementalTopBar';
import { AllRoutesSheet } from './AllRoutesSheet';
import './elemental-topbar.css';
import { useNavigate, useLocation } from 'react-router-dom';
import { useWeekStartsOnPreference } from '@/lib/temporal';
import { SANCTUARY_CITIES, useSanctuaryCityPreference } from '@/lib/temporal/sanctuary-city';
import { useSigno } from '@/components/sanctuary/useSigno';

const ELEMENTO_DA_AURA: Record<string, string> = {
  fogo: 'Fogo', terra: 'Terra', ar: 'Ar', agua: 'Água',
};
import {
  getGoogleCalendarConnectUrl,
  getGoogleCalendarConnection,
  isGoogleCalendarIntegrationEnabled,
} from '@/services/googleCalendarIntegration';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { signoDoCeu } from '@/components/elemental/glifos-ceu';
import { CampoDeData } from '@/components/ui/CampoDeData';

interface TopBarProps {
  accountOnly?: boolean;
  title?: string;
  showBackButton?: boolean;
  rightAction?: React.ReactNode;
  lugar?: 'santuario' | 'interna';
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  accountOnly = false,
  showBackButton = false,
  rightAction,
  lugar = 'interna',
}) => {
  const sync = React.useContext(AccountConnectionContext);
  const syncIndicator = useAccountSyncIndicator(sync);
  const accountLabel = syncIndicator ? `Abrir conta. ${syncIndicator.label}` : 'Abrir conta';
  const navigate = useNavigate();
  const location = useLocation();
  const [isAccountModalOpen, setIsAccountModalOpen] = React.useState(false);
  const [routesOpen, setRoutesOpen] = React.useState(false);
  const [googleStatus, setGoogleStatus] = React.useState<
    'idle' | 'loading' | 'connected' | 'disconnected' | 'unavailable' | 'error'
  >('idle');
  const [googleEmail, setGoogleEmail] = React.useState<string | null>(null);
  const [googleStatusMessage, setGoogleStatusMessage] = React.useState<string>('');
  const { weekStartsOn, setWeekStartsOn } = useWeekStartsOnPreference();
  const { cityId: sanctuaryCityId, setCity: setSanctuaryCity } = useSanctuaryCityPreference();
  // Only the first open asks for this, and whoever already had progress never
  // saw that survey: without it here their aura would stay gold for good.
  const { profile: signo, birthDate: nascimento, setBirthDate: setNascimento } = useSigno();
  const googleConnectUrl = React.useMemo(() => getGoogleCalendarConnectUrl(), []);


  const getPageTitle = () => {
    if (title) return title;
    
    const path = location.pathname;
    const titles: Record<string, string> = {
      '/santuario': 'Santuário',
      '/rituais': 'Encargos',
      '/ciclos': 'Ciclos',
      '/jornadas': 'Jornadas',
      '/grandes-obras': 'Grandes Obras',
      '/forja': 'Forja',
      '/laboratorio': 'Laboratório',
      '/astrolabio': 'Astrolábio',
      '/astrolabio/orbitas': 'Órbitas',
      '/oraculo': 'Oráculo',
      '/cofre': 'Cofre',
      '/chakras': 'Chakras',
      '/botica': 'Elixires',
      '/mare': 'Maré',
      '/repouso': 'Repouso',
      '/idiomas': 'Idiomas',
      '/caldeirao': 'Caldeirão',
      '/liceu': 'Liceu',
      '/oficio': 'Ofício',
      '/biblioteca': 'Biblioteca',
      '/hidratacao': 'Hidratação',
      '/lacos': 'Laços',
      '/arcadia': 'Arcádia',
      '/enfermaria': 'Enfermaria',
      '/enfermaria/boca': 'Boca',
      '/atelie': 'Ateliê',
      '/morada': 'Morada',
      '/espelho': 'Espelho',
      '/listas': 'Listas',
      '/documentos': 'Documentos',
      '/jardim': 'Jardim',
      '/bestiario': 'Bestiário',
      '/altar': 'Altar',
      '/corpos': 'Corpos',
      '/lacos/ano': 'Laços',
      '/panorama': 'Panorama',
      '/lua': 'Lua',
      '/estacoes': 'Estações',
      '/cassino-arcano': 'Cassino',
      '/grimorio': 'Grimório',
      '/invocar': 'Invocar',
      '/pilares': 'Pilares',
      '/mapa': 'Mapa',
      '/temporal/semana': 'Temporal',
      '/temporal/mes': 'Temporal',
      '/temporal/ano': 'Temporal',
      '/temporal/calendario': 'Temporal',
    };
    
    return titles[path] || (path.startsWith('/pilares/') ? 'Pilares' : path.startsWith('/arcadia/') ? 'Viagem' : path.startsWith('/idiomas/') ? 'Idiomas' : path.startsWith('/liceu/') ? 'Liceu' : path.startsWith('/enfermaria/') ? 'Enfermaria' : path.startsWith('/atelie/') ? 'Ateliê' : path.startsWith('/lacos/') ? 'Laços' : 'Conselho Elemental');
  };

  // Ctrl or Cmd + K opens (and closes) the "Todas as páginas" hub from any screen. It lives here, in one place,
  // so two sheets never open at once.
  React.useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && !evento.shiftKey && evento.key.toLowerCase() === 'k') {
        evento.preventDefault();
        setRoutesOpen(aberto => !aberto);
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);

  React.useEffect(() => {
    if (!isAccountModalOpen) return;

    const loadGoogleConnection = async () => {
      if (!isGoogleCalendarIntegrationEnabled()) {
        setGoogleStatus('unavailable');
        setGoogleStatusMessage('Habilite Supabase Auth para conectar Google Agenda.');
        setGoogleEmail(null);
        return;
      }

      setGoogleStatus('loading');
      setGoogleStatusMessage('');

      try {
        const connection = await getGoogleCalendarConnection();
        if (connection?.is_active) {
          setGoogleStatus('connected');
          setGoogleEmail(connection.google_email ?? null);
          setGoogleStatusMessage('Conexao ativa.');
          return;
        }

        setGoogleStatus('disconnected');
        setGoogleEmail(null);
        setGoogleStatusMessage('Nenhuma conexao ativa encontrada.');
      } catch (error) {
        setGoogleStatus('error');
        setGoogleEmail(null);
        setGoogleStatusMessage(
          error instanceof Error ? error.message : 'Erro ao verificar conexao Google Agenda.'
        );
      }
    };

    void loadGoogleConnection();
  }, [isAccountModalOpen]);

  return (
    <>
      {accountOnly ? <button type="button" className="elemental-account-button" onClick={() => setIsAccountModalOpen(true)} aria-label={accountLabel} title={syncIndicator?.label} aria-haspopup="dialog" aria-expanded={isAccountModalOpen}><AccountSeal /><AccountSyncDot indicator={syncIndicator} /></button> : <>
        <ElementalTopBar lugar={lugar} title={getPageTitle()} onBack={showBackButton ? () => navigate(-1) : undefined} onExplore={() => setRoutesOpen(true)} exploreOpen={routesOpen}>
          {rightAction || <button type="button" className="elemental-account-button" onClick={() => setIsAccountModalOpen(true)} aria-label={accountLabel} title={syncIndicator?.label} aria-haspopup="dialog" aria-expanded={isAccountModalOpen}><AccountSeal /><AccountSyncDot indicator={syncIndicator} /></button>}
        </ElementalTopBar>
        <AllRoutesSheet open={routesOpen} onOpenChange={setRoutesOpen} />
      </>}

      <Dialog open={isAccountModalOpen} onOpenChange={setIsAccountModalOpen}>
        <DialogContent className="account-hub-dialog ds-folha" onOpenAutoFocus={event => event.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Minha conta</DialogTitle>
            <DialogDescription>
              Conta pessoal e preferências da sua jornada.
            </DialogDescription>
          </DialogHeader>

          <AccountConnectionCard sync={sync} profileName="Jornada neste aparelho" />

          <div className="acc-secoes">
          <details className="acc-secao"><summary><span className="acc-sigilo" aria-hidden="true"><ArcaneIcon name="astrolabio" size={22} /></span><span className="acc-rotulo">Preferências e integrações</span><ChevronDown className="acc-seta" size={18} aria-hidden="true" /></summary><div className="acc-secao-corpo">
          <div className="space-y-3 rounded-lg border border-white/15 p-3">
            <p className="text-sm font-medium text-white">Início da semana</p>
            <div className="inline-flex rounded-lg border border-white/20 bg-white/5 p-1 text-xs">
              <button
                type="button"
                onClick={() => setWeekStartsOn(0)}
                className={`rounded-md px-2 py-1 ${weekStartsOn === 0 ? 'bg-mystic-gold/20 text-mystic-gold' : 'text-white/70'}`}
              >
                Domingo
              </button>
              <button
                type="button"
                onClick={() => setWeekStartsOn(1)}
                className={`rounded-md px-2 py-1 ${weekStartsOn === 1 ? 'bg-mystic-gold/20 text-mystic-gold' : 'text-white/70'}`}
              >
                Segunda
              </button>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-white/15 p-3">
            <p className="text-sm font-medium text-white">Cidade do santuário</p>
            <p className="text-xs text-white/70">O sol, a lua e a estação da cena são calculados para ela.</p>
            <div className="inline-flex rounded-lg border border-white/20 bg-white/5 p-1 text-xs">
              {SANCTUARY_CITIES.map((opcao) => (
                <button
                  key={opcao.id}
                  type="button"
                  onClick={() => setSanctuaryCity(opcao.id)}
                  aria-pressed={sanctuaryCityId === opcao.id}
                  className={`rounded-md px-2 py-1 ${sanctuaryCityId === opcao.id ? 'bg-mystic-gold/20 text-mystic-gold' : 'text-white/70'}`}
                >
                  {opcao.name}
                </button>
              ))}
            </div>
            <a href="/despertar" className="inline-flex min-h-[44px] items-center text-xs text-white/70 underline underline-offset-4">
              Rever a introdução
            </a>
          </div>

          <div className="space-y-3 rounded-lg border border-white/15 p-3">
            <p className="text-sm font-medium text-white">Sua aura</p>
            <p className="text-xs text-white/70">
              O seu signo dá a cor da aura em volta do personagem, e ela cresce com o seu
              nível. A data que você põe aqui fica neste aparelho; sem ela, vale a que
              você já deu no Astrolábio, no Repouso ou no Caldeirão.
            </p>
            <div className="block text-xs text-white/70">
              <span className="mb-1 block">Data de nascimento</span>
              <CampoDeData
                rotulo="Data de nascimento"
                value={nascimento ?? ''}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(valor) => setNascimento(valor || null)}
                vazio="Sem data"
              />
            </div>
            <p className="text-xs" aria-live="polite">
              {signo ? (
                <span style={{ color: signo.colour }}>
                  {signoDoCeu(signo.icon) ? <GlifoCeu signo={signo.icon} size={16} /> : signo.icon} {signo.name} · {ELEMENTO_DA_AURA[signo.element]}
                </span>
              ) : (
                <span className="text-white/60">Sem data, a aura fica dourada.</span>
              )}
            </p>
          </div>

          <div className="space-y-3 rounded-lg border border-white/15 p-3">
            <p className="text-sm font-medium text-white">Google Agenda (beta)</p>
            <p className="text-xs text-white/70">
              {googleStatus === 'loading' && 'Verificando conexao...'}
              {googleStatus === 'connected' && (googleEmail ? `Conectado: ${googleEmail}` : 'Conectado')}
              {googleStatus === 'disconnected' && 'Desconectado'}
              {googleStatus === 'unavailable' && 'Indisponivel neste ambiente'}
              {googleStatus === 'error' && 'Falha ao carregar status'}
              {googleStatus === 'idle' && 'Aguardando verificacao'}
            </p>
            {googleStatusMessage ? <p className="text-xs text-white/60">{googleStatusMessage}</p> : null}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled
              >
                Conectar Google
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled
              >
                Sincronizar agora
              </Button>
            </div>
            {!googleConnectUrl ? (
              <p className="text-xs text-white/60">
                A conexão com a agenda ainda não está disponível neste ambiente.
              </p>
            ) : null}
          </div>
          </div></details>
          <details className="acc-secao"><summary><span className="acc-sigilo" aria-hidden="true"><Images size={22} /></span><span className="acc-rotulo">Meus momentos</span><ChevronDown className="acc-seta" size={18} aria-hidden="true" /></summary><div className="acc-secao-corpo"><MomentosCopia /></div></details>
          <button type="button" className="acc-secao acc-atalho" onClick={() => navigate('/grimorio')}>
            <span className="acc-sigilo" aria-hidden="true"><ArcaneIcon name="grimorio" size={22} /></span><span className="acc-rotulo">Abrir Grimório</span><ChevronRight className="acc-seta" size={18} aria-hidden="true" />
          </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
