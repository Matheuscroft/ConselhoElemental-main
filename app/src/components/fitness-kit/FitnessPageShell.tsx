import './fitness-elemental.css';
import './treinos-uau.css';
import { useCenaTreinos } from './treinos-cena';
import { LayoutGrid } from 'lucide-react';
import { AllRoutesSheet } from '@/components/layout/AllRoutesSheet';
import React, { useContext, useEffect, useState } from 'react';
import { FitnessEmbeddedContext } from './FitnessEmbeddedContext';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/lib/utils';

interface FitnessPageShellProps {
  /** Execução imersiva sem navegação global. */
  fullscreen?: boolean;
  children: React.ReactNode;
  /** Fluxo de escolha mobile, centralizado como tablet também no PC. */
  focused?: boolean;
  showPageMap?: boolean;
  /** Mantido por compatibilidade; reserva espaço para a navegação global. */
  withNav?: boolean;
  /** Reserva espaço no rodapé para um CTA fixo (ex.: barra de ações). */
  withFixedAction?: boolean;
  fixedActionHeight?: number;
  /** Conteúdo sem padding lateral (heroes de largura total). */
  bleed?: boolean;
  /** Remove o espaçamento superior (hero encosta no topo da tela). */
  flushTop?: boolean;
  /** Título do cabeçalho com a HUD do app (Cinzel, tinta da Terra). Sem ele, a casca não desenha cabeçalho. */
  hudTitle?: string;
  className?: string;
}

/**
 * Casca de página do kit Health & Fitness.
 * Mobile: tela cheia no canvas escuro, respeitando safe areas.
 * Desktop: mantém a Sidebar global do app e centraliza uma coluna de ~448px.
 */
export const FitnessPageShell: React.FC<FitnessPageShellProps> = ({
  children,
  fullscreen = false,
  focused = false,
  showPageMap = true,
  withNav = false,
  withFixedAction = false,
  fixedActionHeight,
  bleed = false,
  flushTop = false,
  hudTitle,
  className,
}) => {
  const [routesOpen, setRoutesOpen] = useState(false);
  const embedded = useContext(FitnessEmbeddedContext);
  const timerRunning = useAppStore((state) => state.timer.isRunning);
  const tickTimer = useAppStore((state) => state.tickTimer);
  // The scene is for the screens of the module that live in the open; the
  // immersive execution and the embedded content keep their own calm.
  const comCena = !embedded && !fullscreen;
  const comHud = comCena && !!hudTitle;
  const { cenaRef, entrada, luz } = useCenaTreinos(comCena);

  // O AppLayout normalmente mantém o relógio do timer global; como esta casca
  // substitui o AppLayout no módulo, preservamos esse comportamento.
  useEffect(() => {
    if (!timerRunning || embedded) return undefined;
    const interval = setInterval(tickTimer, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, tickTimer, embedded]);

  if (embedded) return <>{children}</>;

  const bottomPadding = withNav
    ? 'pb-[calc(8rem+env(safe-area-inset-bottom))]'
    : withFixedAction
      ? 'pb-[calc(9rem+env(safe-area-inset-bottom))]'
      : 'pb-[calc(2.5rem+env(safe-area-inset-bottom))]';

  return (
    <div className={cn('fitness-elemental min-h-dvh font-sans text-fitness-text antialiased overflow-x-clip', focused ? 'bg-fitness-canvas' : 'bg-transparent')}>
      {!fullscreen && <Sidebar />}
      {comHud && <TopBar title={hudTitle} />}
      <AllRoutesSheet open={routesOpen} onOpenChange={setRoutesOpen} variant="fitness" />
      <main
        id="main-content"
        ref={cenaRef}
        data-entrada={comCena ? entrada : undefined}
        style={{
          ...(comCena ? luz : undefined),
          ...(withFixedAction && fixedActionHeight !== undefined ? { paddingBottom: `calc(${fixedActionHeight}px + 5.5rem + env(safe-area-inset-bottom))` } : undefined),
        }}
        className={cn(
          'relative mx-auto',
          comCena && 'tr-cena',
          fullscreen ? 'max-w-xl' : focused ? 'mx-auto max-w-xl lg:ml-72 lg:mr-0 lg:max-w-none' : 'max-w-md lg:ml-72 lg:mr-0 lg:max-w-none',
          !flushTop && (comHud ? 'pt-4' : 'pt-[calc(1.5rem+env(safe-area-inset-top))]'),
          bottomPadding,
          className
        )}
      >
        {comCena && <div className="tr-luz" aria-hidden="true" />}
        {showPageMap && <div className={focused ? 'absolute right-6 top-[calc(1.5rem+env(safe-area-inset-top))] z-10' : 'mx-auto flex w-full justify-end px-6 pb-3 md:max-w-md'}>
          <button type="button" aria-label="Mapa de páginas" onClick={() => setRoutesOpen(true)} className={cn('flex min-h-11 items-center justify-center gap-2 rounded-full text-sm text-fitness-muted hover:text-fitness-text focus-visible:ring-2 focus-visible:ring-fitness-primary', focused ? 'w-11' : 'px-3')}>
            <LayoutGrid className="h-5 w-5" aria-hidden="true" /> {!focused && 'Todas as páginas'}
          </button>
        </div>}
        <div className={cn('mx-auto w-full', focused ? 'md:max-w-xl' : 'md:max-w-md', !bleed && 'px-4')}>{children}</div>
      </main>
      {!fullscreen && <MobileBottomNav />}
    </div>
  );
};
