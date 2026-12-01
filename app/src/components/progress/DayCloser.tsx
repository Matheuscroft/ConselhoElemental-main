import { useEffect } from 'react';
import { useAppStore } from '@/stores/appStore';

const EVERY_MS = 5 * 60 * 1000;

/**
 * Closes the past days (Harmonia do dia and milestones, `src/lib/domain/day-close.ts`): when the
 * app opens, when it comes back to the front and every few minutes, so a midnight passed with the
 * app open is caught too. Nothing is drawn; a day already closed is never closed again.
 */
export function DayCloser() {
  useEffect(() => {
    const close = () => { if (document.visibilityState !== 'hidden') useAppStore.getState().closePastDays(); };
    close();
    const interval = setInterval(close, EVERY_MS);
    document.addEventListener('visibilitychange', close);
    window.addEventListener('focus', close);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', close); window.removeEventListener('focus', close); };
  }, []);
  return null;
}
