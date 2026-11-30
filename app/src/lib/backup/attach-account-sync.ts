import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { ACCOUNT_BINDING_KEY } from './account-binding';
import { ACCOUNT_INTENT_KEY } from './account-intent';
import { STORE_KEYS } from './progress-backup';
import { LOCAL_PROGRESS_MODE_KEY } from './progress-mode';
import { RESTORE_JOURNAL_KEY } from './restore-journal';
import type { LiveAccountSync } from './account-live-sync';

/** Each save sends the whole archive, so a burst of edits becomes one save after a short quiet. */
export const SAVE_DELAY_MS = 5_000;
/** Coming back to the app pulls what the other device did, right away. */
const RETURN_DELAY_MS = 600;
/** While the app is on screen, the account is checked for other devices' changes. */
export const PULL_INTERVAL_MS = 60_000;

/** Loaded only after the exclusive pre-bootstrap handoff has accepted the document. */
export function attachAccountSync(sync: LiveAccountSync, surface: Window = window) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  const clear = () => { if (timer !== undefined) { clearTimeout(timer); timer = undefined; } };
  const schedule = (delay = SAVE_DELAY_MS) => {
    if (disposed || ['blocked','stopped'].includes(sync.getSnapshot().status)) return;
    clear(); timer = setTimeout(() => { timer = undefined; void sync.flush(); }, delay);
  };
  const uncore = useAppStore.subscribe((next, before) => {
    // Runtime ticks are excluded from the archive: do not debounce/recheck the
    // whole account every second while a user is concentrating.
    if (Object.entries(next).some(([key, value]) => key !== 'timer' && value !== before[key as keyof typeof before])) schedule();
  }), unfitness = useWorkoutStore.subscribe(() => schedule());
  const unstatus = sync.subscribe(() => {
    const status = sync.getSnapshot().status;
    if (['blocked','stopped'].includes(status)) clear();
    else if (status === 'idle') schedule();
  });
  const external = (event: StorageEvent) => {
    // Another tab of this app follows this one and edits the same progress
    // (mount-follower-app.ts): load its write here and send it with the next save.
    if (event.key === STORE_KEYS.core) { void useAppStore.persist?.rehydrate(); schedule(); return; }
    if (event.key === STORE_KEYS.fitness) { void useWorkoutStore.persist?.rehydrate(); schedule(); return; }
    // The link to the account changed elsewhere: this session no longer owns it.
    if (event.key === null || [ACCOUNT_BINDING_KEY,ACCOUNT_INTENT_KEY,ACCOUNT_RESOLUTION_KEY,LOCAL_PROGRESS_MODE_KEY,RESTORE_JOURNAL_KEY].includes(event.key)) {
      clear(); sync.invalidate();
    }
  };
  const visible = () => surface.document.visibilityState === 'visible';
  const back = () => { if (visible()) schedule(RETURN_DELAY_MS); };
  // A real reconnect sends what was done offline and brings what changed elsewhere.
  const online = () => { if (disposed) return; clear(); void sync.flush(); };
  const pagehide = () => { dispose(); };
  const poll = setInterval(() => { if (!disposed && visible() && timer === undefined) void sync.flush(); }, PULL_INTERVAL_MS);
  // Outside a browser (tests, tools) the poll must not keep the process alive.
  (poll as unknown as { unref?: () => void }).unref?.();
  surface.addEventListener('storage',external); surface.addEventListener('focus',back); surface.addEventListener('online',online); surface.addEventListener('pagehide',pagehide);
  surface.document.addEventListener('visibilitychange',back);
  // Store persist wrappers may notify before writing; the debounce reads only later.
  schedule(RETURN_DELAY_MS);
  function dispose() {
    if (disposed) return; disposed = true; clear(); clearInterval(poll); uncore(); unfitness(); unstatus();
    surface.removeEventListener('storage',external); surface.removeEventListener('focus',back); surface.removeEventListener('online',online); surface.removeEventListener('pagehide',pagehide);
    surface.document.removeEventListener('visibilitychange',back);
    sync.stop();
  }
  return dispose;
}
