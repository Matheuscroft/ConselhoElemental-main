import { accessEntry, shouldShowWelcome } from './lib/backup/access-entry';
import type { LiveAccountSession } from './lib/backup/account-live-sync';
import { ACCOUNT_TAB_ACCESS_KEY } from './lib/backup/account-resume-entry';
import { inspectTabAccess } from './lib/backup/account-tab-access';
import { accountAccessStorage } from './lib/backup/account-access-storage';
import { captureRecoveryEntry, isPasswordRecoveryCallback } from './lib/backup/account-recovery-entry';
import { captureAccountReturn, type AccountReturnNotice } from './lib/backup/account-return';
import { needsReminderWorkspace } from './lib/reminders/reminder-entry'
import './index.css'
import './styles/elemental-fundacao.css'
import './styles/elemental-blocos.css'
import './lib/backup/startup-screen.css'
import { startProgressSession } from './lib/backup/progress-startup'
import { showProgressStartup } from './lib/backup/startup-screen'
import { registerServiceWorker } from './lib/offline/register-service-worker'
import { FRESH_START_KEY, FRESH_START_NOTICE_KEY, freshStartStep } from './lib/backup/fresh-start'

// ── Fase 1: Força Dark Mode globalmente ────────────────────────────────
// A classe 'dark' no <html> ativa os tokens CSS do Design System Arcano
document.documentElement.classList.add('dark');

const root = document.getElementById('root')!;
const etapa=(p:number)=>{try{(window as unknown as {__abertura?:(p:number)=>void}).__abertura?.(p);}catch{/* the opening scene is only decoration */}};
etapa(14);
showProgressStartup(root);
// The app itself is kept on the device so it opens without a connection.
registerServiceWorker();
function hasValidAccountAccess() {
  const raw=accountAccessStorage(undefined,window).getItem(ACCOUNT_TAB_ACCESS_KEY),project=import.meta.env.VITE_SUPABASE_URL as string|undefined;
  if(!raw||!project)return false;
  try{inspectTabAccess(raw,window.location.origin,project);return true;}catch{return false;}
}
async function openWelcome() {
  try { const { mountEntryWelcome } = await import('./mount-entry-welcome'); mountEntryWelcome(root); }
  catch { showProgressStartup(root, 'startup-failed'); }
}
async function openRestoreWorkspace() {
  try { const { mountRestoreWorkspace } = await import('./mount-restore-workspace'); mountRestoreWorkspace(root); }
  catch { showProgressStartup(root, 'startup-failed'); }
}
async function openAccountWorkspace(notice: AccountReturnNotice = 'none') {
  try { const { mountAccountWorkspace } = await import('./mount-account-workspace'); mountAccountWorkspace(root,startAccountApp,notice); }
  catch { showProgressStartup(root, 'startup-failed'); }
}
async function openReminderWorkspace() {
  try { const { mountReminderWorkspace } = await import('./mount-reminder-workspace'); mountReminderWorkspace(root); }
  catch { showProgressStartup(root, 'startup-failed'); }
}
function startAccountApp(session: LiveAccountSession) {
  showProgressStartup(root);
  void startProgressSession({storage:()=>window.localStorage,origin:window.location.origin,locks:navigator.locks,exclusive:true,
    load:async()=>{const {mountAccountApp}=await import('./mount-account-app');await mountAccountApp(root,session);},
    blocked:reason=>{session.dispose();showProgressStartup(root,reason);},
  });
}
/** The fresh start (02/12/2026): what this device kept from before is cleared once, then sign-in. */
async function clearForFreshStart() {
  try {
    const { wipeThisDevice } = await import('./lib/backup/account-delete');
    await wipeThisDevice(window);
    window.localStorage.setItem(FRESH_START_KEY, 'done');
    try { window.sessionStorage.setItem(FRESH_START_NOTICE_KEY, '1'); } catch { /* the notice is only a courtesy */ }
    window.location.replace('/auth');
  } catch { showProgressStartup(root, 'startup-failed'); }
}
let freshStep: ReturnType<typeof freshStartStep> = 'none';
try {
  freshStep = freshStartStep(window.localStorage);
  if (freshStep === 'mark') window.localStorage.setItem(FRESH_START_KEY, 'done');
} catch { /* storage problems are shown by the usual startup checks */ }
const progressView = new URLSearchParams(window.location.search).get('progresso');
const recoveryCallback = isPasswordRecoveryCallback(window.location.href);
if (freshStep === 'clear') void clearForFreshStart();
else if (progressView === 'recuperar' || recoveryCallback) {
  try {
    const entry = captureRecoveryEntry(window.location.href, url => window.history.replaceState(null, '', url), recoveryCallback);
    void import('./mount-account-recovery').then(({ mountAccountRecovery }) => mountAccountRecovery(root, entry)).catch(() => { entry.discard(); showProgressStartup(root, 'startup-failed'); });
  } catch { showProgressStartup(root, 'startup-failed'); }
}
else {
  try {
    const notice=captureAccountReturn(window.location.href,url=>window.history.replaceState(null,'',url));
    if(notice!=='none')void openAccountWorkspace(notice);
    else if(progressView==='reparar'||window.location.pathname==='/reparar')void openRepair();
    else if(progressView==='conta')void openAccountWorkspace();
    else if(progressView==='restaurar'){
      try {
        if(hasValidAccountAccess())void openRestoreWorkspace();
        else window.location.replace('/auth');
      } catch { showProgressStartup(root,'storage-unavailable'); }
    }
    else if(progressView==='inicio')void openWelcome();
    else if(accessEntry(window.location.pathname, window.location.search)==='account')void openAccountWorkspace();
    else if(accessEntry(window.location.pathname, window.location.search)==='welcome')void openWelcome();
    else {
      let fresh=false,blocked=false;
      try { fresh=shouldShowWelcome(window.location.pathname,window.localStorage)&&!hasValidAccountAccess(); }
      catch { blocked=true;showProgressStartup(root,'storage-unavailable'); }
      if(blocked){/* protection screen already shown */}
      else if(fresh)void openWelcome();
      else void openProgress();
    }
  }catch{showProgressStartup(root,'startup-failed');}
}
/** Escape hatch for a browser that cannot open the app because its saved link to the account no longer matches it:
 *  keeps a raw copy, clears this browser only and goes to sign-in. The account is never touched. */
async function openRepair() {
  try { const { mountDeviceRepair } = await import('./mount-device-repair'); mountDeviceRepair(root); }
  catch { showProgressStartup(root, 'startup-failed'); }
}
async function openProgress() {
  try {
    if (!hasValidAccountAccess()) {
      window.location.replace('/auth');
      return;
    }
  } catch {
    showProgressStartup(root, 'storage-unavailable');
    return;
  }
  etapa(22);
  try { if (needsReminderWorkspace(window.location.search, () => window.sessionStorage)) { await openReminderWorkspace(); return; } }
  catch { showProgressStartup(root, 'storage-unavailable'); return; }
  try {
    if (hasValidAccountAccess()) {
      await startProgressSession({storage:()=>window.localStorage,origin:window.location.origin,locks:navigator.locks,exclusive:true,
        load:async()=>{const {mountAccountResume}=await import('./mount-account-resume');await mountAccountResume(root);},
        // Already open in another tab: this one follows it instead of "Seu progresso está em uso".
        follow:async()=>{const {mountFollowerApp}=await import('./mount-follower-app');await mountFollowerApp(root,navigator.locks);},
        blocked:reason=>{if(reason==='pending-account')void openAccountWorkspace();else if(reason==='pending-restore')void openRestoreWorkspace();else showProgressStartup(root,reason);},
      });return;
    }
  } catch { showProgressStartup(root,'storage-unavailable');return; }
  window.location.replace('/auth');
}
