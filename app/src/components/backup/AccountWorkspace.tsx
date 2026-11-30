import { EntryArtwork, EntryBrand } from '@/components/entry/EntryVisuals';
import { connectCurrentAccountProgress, receiveReviewedAccountProgress, resumeAccountConnection } from '@/lib/backup/connect-account-progress';
import { uniteAccountProgress } from '@/lib/backup/unite-account-progress';
import './account-journey.css';
import './acesso-conta.css';
import { ACCOUNT_RESOLUTION_KEY } from '@/lib/backup/account-resolution-key';
import { accountErrorCode } from '@/lib/backup/account-auth-messages';
import { accessAccount, resendAccountConfirmation, validAccountAccess, validAccountEmail, type AccountAccessMode } from '@/lib/backup/account-access';
import { takeOAuthReturn, type AccountReturnNotice, type AccountOAuthReturn } from '@/lib/backup/account-return';
import { ACCOUNT_OAUTH_LABELS, completeAccountOAuth, oauthPkceOptions, oauthReturnFailure, startAccountOAuth, type AccountOAuthProvider } from '@/lib/backup/account-oauth';
import { inspectAccountResolution, resumeAccountResolution, type AccountResolution } from '@/lib/backup/account-resolution';
import { reviewAccountVersions } from '@/lib/backup/account-conflict';
import type { LiveAccountSession } from '@/lib/backup/account-live-sync';
import { ACCOUNT_BINDING_KEY, inspectAccountBinding, type AccountBinding } from '@/lib/backup/account-binding';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ArrowLeft, Eye, EyeOff, LoaderCircle, MailCheck } from 'lucide-react';
import { readWorkspaceBaseline } from '@/lib/backup/workspace-preview';
import { STORE_KEYS, type ProgressSnapshot } from '@/lib/backup/progress-backup';
import { ACCOUNT_INTENT_KEY, inspectAccountIntent, type AccountIntent } from '@/lib/backup/account-intent';
import { createSupabaseAccountTransport } from '@/lib/backup/account-transport';
import { ACCOUNT_TRANSFER_WRITES_RELEASED } from '@/lib/backup/account-release';
import { ACCOUNT_ACCESS_RELEASED } from '@/lib/backup/account-access-release';
import { RESTORE_JOURNAL_KEY } from '@/lib/backup/restore-journal';
import { LOCAL_PROGRESS_MODE_KEY } from '@/lib/backup/progress-mode';
import { ACCOUNT_TAB_ACCESS_KEY } from '@/lib/backup/account-resume-entry';
import { accountAccessStorage, saveRememberChoice, takeRememberChoice } from '@/lib/backup/account-access-storage';
import { StoredProgressAuditError } from '@/lib/backup/stored-progress';
import type { ProgressIssue } from '@/lib/backup/critical-progress';
import { applyStoredProgressRepair, planStoredProgressRepair, settleStoredProgressRepair, STORED_PROGRESS_REPAIR_KEY, type StoredProgressRepairPlan, type StoredProgressRepairSummary } from '@/lib/backup/stored-progress-repair';
type Session = ReturnType<typeof import('@/lib/backup/account-session').createAccountReviewSession>;

type StoredRecord = Record<string, unknown>;
const storedRecord = (value: unknown): value is StoredRecord => !!value && typeof value === 'object' && !Array.isArray(value);
const storedListCount = (value: unknown) => Array.isArray(value) ? value.filter(item => !storedRecord(item) || !item.parentId).length : 0;
const storedXp = (value: unknown) => {
  if (!storedRecord(value)) return 0;
  return ['xp_earth','xp_fire','xp_water','xp_air'].reduce((sum,key) => {
    const amount = value[key];
    return sum + (typeof amount === 'number' && Number.isFinite(amount) ? amount : 0);
  }, 0);
};
function summarizeLocalJourney(snapshot: ProgressSnapshot | null | undefined) {
  const unavailable = { profiles: 0, tasks: 0, habits: 0, xp: 0, sessions: 0, activeName: 'Resumo indisponível', activeTasks: 0, activeHabits: 0, activeXp: 0, empty: false, activeEmpty: false, available: false };
  if (!snapshot || !storedRecord(snapshot.stores) || !storedRecord(snapshot.stores.core) || !storedRecord(snapshot.stores.fitness)
    || !storedRecord(snapshot.stores.core.state) || !storedRecord(snapshot.stores.fitness.state)) return unavailable;
  const core = snapshot.stores.core.state, fitness = snapshot.stores.fitness.state;
  const names = new Map<string,string>(), profiles = new Map<string,StoredRecord>();
  if (Array.isArray(core.accounts)) for (const account of core.accounts) if (storedRecord(account) && typeof account.id === 'string') {
    names.set(account.id, typeof account.name === 'string' && account.name.trim() ? account.name.trim() : 'Perfil sem nome');
  }
  if (storedRecord(core.accountDataById)) for (const [id,data] of Object.entries(core.accountDataById)) if (storedRecord(data)) profiles.set(id,data);
  const activeId = typeof core.currentAccountId === 'string' ? core.currentAccountId : 'local';
  profiles.set(activeId,core);
  for (const id of names.keys()) if (!profiles.has(id)) profiles.set(id,{});
  const values = [...profiles.values()];
  const tasks = values.reduce((sum,profile)=>sum+storedListCount(profile.tasks),0);
  const habits = values.reduce((sum,profile)=>sum+storedListCount(profile.habits),0);
  const xp = values.reduce((sum,profile)=>sum+storedXp(profile.user),0);
  const activityRows = ['actions','executionLogs','projects','quests','drafts','cycleSequences','commitments'] as const;
  const otherActivity = values.reduce((sum,profile)=>sum+activityRows.reduce((part,key)=>part+storedListCount(profile[key]),0),0);
  const fitnessRows = (container: unknown, key: string) => storedRecord(container)
    ? Object.values(container).reduce<number>((sum,data)=>sum+(storedRecord(data)&&Array.isArray(data[key])?data[key].length:0),0) : 0;
  const sessions = fitnessRows(fitness.accountDataById,'sessions') + fitnessRows(fitness.nativeDataById,'nativeHistory');
  const active = profiles.get(activeId) ?? core;
  const activeTasks = storedListCount(active.tasks), activeHabits = storedListCount(active.habits), activeXp = storedXp(active.user);
  return { profiles: profiles.size, tasks, habits, xp, sessions, activeName: names.get(activeId) ?? (activeId === 'local' ? 'Progresso sem perfil' : 'Perfil ativo'), activeTasks, activeHabits, activeXp,
    empty: tasks + habits + xp + sessions + otherActivity === 0, activeEmpty: activeTasks + activeHabits + activeXp === 0, available: true };
}

type RemoteLook = { kind: 'looking' | 'empty' | 'legacy' | 'snapshot' | 'error' };
type Step = 'entrada' | 'abrindo' | 'ajuste' | 'antigo-sem';
const signedInNotice=(address?:string|null)=>address&&address.trim()?`Você entrou como ${address.trim()}.`:'Você entrou na sua conta.';
const GoogleIcon=()=><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.5 5.5 0 0 1-2.39 3.62v3h3.87c2.27-2.09 3.57-5.17 3.57-8.81z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.27a12 12 0 0 0 0 10.76l4-3.1z"/><path fill="#EA4335" d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.88 8.87 4.77 12 4.77z"/></svg>;
/**
 * Presentation only: where the finger is on a glass card, written to `--luz-x` and
 * `--luz-y` so the stylesheet can follow it. Nothing here reads or writes data.
 */
function acenderLuz(event: ReactPointerEvent<HTMLElement>) {
  const card = event.currentTarget, box = card.getBoundingClientRect();
  card.style.setProperty('--luz-x', `${Math.round(event.clientX - box.left)}px`);
  card.style.setProperty('--luz-y', `${Math.round(event.clientY - box.top)}px`);
  card.setAttribute('data-luz-acesa', '');
}
function apagarLuz(event: ReactPointerEvent<HTMLElement>) { event.currentTarget.removeAttribute('data-luz-acesa'); }
function soltarLuz(event: ReactPointerEvent<HTMLElement>) { if (event.pointerType !== 'mouse') apagarLuz(event); }
const luzDoDedo = { 'data-luz': '', onPointerDown: acenderLuz, onPointerMove: acenderLuz, onPointerUp: soltarLuz, onPointerLeave: apagarLuz, onPointerCancel: apagarLuz };


export function AccountWorkspace({ onStart, notice = 'none' }: { onStart?: (session: LiveAccountSession) => void; notice?: AccountReturnNotice } = {}) {
  const startsSignup=new URLSearchParams(window.location.search ?? '').get('modo') === 'cadastro' || window.location.pathname === '/cadastro';
  const [accessMode,setAccessMode]=useState<AccountAccessMode>(startsSignup ? 'signup' : 'login'),[confirmation,setConfirmation]=useState('');
  const [emailOpen,setEmailOpen]=useState(startsSignup),[signupSent,setSignupSent]=useState(false),[authSource,setAuthSource]=useState<'google'|'email'>('google');
  const [authFeedback,setAuthFeedback]=useState(notice==='oauth'?'Conferindo seu acesso…':notice==='returned'?'O link foi aberto e suas credenciais foram removidas do endereço. Entre para validar o acesso.':notice==='invalid'?'O link não pôde ser confirmado aqui. Entre ou solicite outra confirmação.':''),[authError,setAuthErrorText]=useState(''),[authCode,setAuthCode]=useState<string|null>(null);
  const setAuthError=(reason:string,code:string|null=null)=>{setAuthErrorText(reason);setAuthCode(code);};
  const [resolution,setResolution]=useState<{raw:string;journal:Readonly<AccountResolution>}|null>(null);
  const [keepConnected,setKeepConnected]=useState(true);
  const [binding,setBinding]=useState<Readonly<AccountBinding>|null>(null);
  const [pending,setPending]=useState<{raw:string;intent:AccountIntent}|null>(null);
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[userId,setUserId]=useState<string|null>(null);
  const [showPassword, setShowPassword] = useState(false), [showConfirmation, setShowConfirmation] = useState(false);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const [blocked,setBlocked]=useState(false),[repairable,setRepairable]=useState(false);
  const [blockKind,setBlockKind]=useState<'connection'|'progress'|'restore'|null>(null),[progressIssues,setProgressIssues]=useState<ProgressIssue[]>([]);
  const [progressRepair,setProgressRepair]=useState<StoredProgressRepairSummary|null>(null),[progressRepairError,setProgressRepairError]=useState(''),[repairConsent,setRepairConsent]=useState(false);
  const [ready,setReady]=useState(false);
  const [remote,setRemote]=useState<RemoteLook|null>(null),[stillLegacy,setStillLegacy]=useState(false);
  const oauthReturn=useRef<AccountOAuthReturn|null|undefined>(undefined),generation=useRef(0),job=useRef<number|null>(null),alive=useRef(true),session=useRef<Session|null>(null),identity=useRef<string|null>(null),accessRaw=useRef<string|null>(null),heading=useRef<HTMLHeadingElement>(null),emailField=useRef<HTMLInputElement>(null),repairPlan=useRef<StoredProgressRepairPlan|null>(null);
  /** Single decision point for the saved access: this device (localStorage) or this tab (sessionStorage). */
  const savedAccess=(remember?:boolean)=>accountAccessStorage(remember,window);
  const pair=()=>JSON.stringify([window.localStorage.getItem(STORE_KEYS.core),window.localStorage.getItem(STORE_KEYS.fitness)]);
  const isCurrent=(token:number)=>alive.current&&generation.current===token;
  function markBlocked(reason:unknown) {
    let restore=false;try{restore=window.localStorage.getItem(RESTORE_JOURNAL_KEY)!==null;}catch{/* storage error remains blocked */}
    const progress=reason instanceof StoredProgressAuditError;
    let planned:StoredProgressRepairPlan|null=null,repairError='';
    if(progress&&!restore)try{planned=planStoredProgressRepair(window.localStorage,window.location.origin);}catch(repairReason){repairError=repairReason instanceof Error?repairReason.message:'Estes campos precisam de revisão manual.';}
    repairPlan.current=planned;setProgressRepair(planned?.summary??null);setProgressRepairError(repairError);setRepairConsent(false);
    setReady(true);setBlocked(true);setRepairable(!restore&&!progress);setBlockKind(restore?'restore':progress?'progress':'connection');setProgressIssues(progress?reason.audit.issues:[]);
    setError(restore?'Há uma recuperação pendente que precisa ser concluída antes de conectar a conta.':progress?reason.message:'A conexão anterior deste aparelho precisa ser reiniciada. Suas atividades locais e qualquer versão já salva na conta continuam preservadas.');
  }
  async function refresh(token:number) {
    await settleStoredProgressRepair(window.localStorage,window.location.origin);
    if(window.localStorage.getItem(RESTORE_JOURNAL_KEY)!==null)throw new Error('Conclua a recuperação da restauração antes de conferir a conta.');
    const resolutionRaw=window.localStorage.getItem(ACCOUNT_RESOLUTION_KEY);
    const resolutionJournal=resolutionRaw===null?null:await inspectAccountResolution(resolutionRaw,window.location.origin);
    if(isCurrent(token))setResolution(resolutionRaw!==null&&resolutionJournal?{raw:resolutionRaw,journal:resolutionJournal}:null);
    const bindingRaw=window.localStorage.getItem(ACCOUNT_BINDING_KEY);
    const reviewedBinding=bindingRaw===null?null:await inspectAccountBinding(bindingRaw,window.location.origin);
    if(isCurrent(token))setBinding(reviewedBinding);
    const raw=window.localStorage.getItem(ACCOUNT_INTENT_KEY);
    const intent=raw===null?null:await inspectAccountIntent(raw,window.location.origin);
    // Audits this device's progress up front: data that needs repair shows the repair step, not a failed opening.
    if(raw===null&&resolutionRaw===null)readWorkspaceBaseline(window.localStorage,window.location.origin);
    if(isCurrent(token))setPending(raw!==null&&intent?{raw,intent}:null);
    if(isCurrent(token)){repairPlan.current=null;setBlocked(false);setRepairable(false);setBlockKind(null);setProgressIssues([]);setProgressRepair(null);setProgressRepairError('');setRepairConsent(false);setReady(true);}
  }
  useEffect(()=>{
    const ref=generation;alive.current=true;setReady(false);const token=++ref.current;
    void (async()=>{
      try{await refresh(token);}catch(reason){if(ref.current===token)markBlocked(reason);return;}
      if(!isCurrent(token))return;
      const returned=notice==='oauth'?(oauthReturn.current??=takeOAuthReturn()):null;
      if(returned){
        try{
          setBusy(true);
          if(!returned.code)throw oauthReturnFailure(returned.errorCode??'oauth_error');
          await finishOAuthReturn(returned.code,token);
        }catch(reason){if(ref.current===token){setAuthFeedback('');setAuthError(reason instanceof Error?reason.message:'Não foi possível concluir o retorno do provedor.',accountErrorCode(reason));}}
        finally{if(ref.current===token)setBusy(false);}
        return;
      }
      if(savedAccess().getItem(ACCOUNT_TAB_ACCESS_KEY)===null)return;
      try{
        setBusy(true);
        const {resumeAuthenticatedAccountReview}=await import('@/lib/backup/resume-authenticated-account');
        const resumed=await resumeAuthenticatedAccountReview({config:{url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY},origin:window.location.origin,accessStorage:savedAccess(),isCurrent:()=>isCurrent(token)});
        if(!isCurrent(token)){resumed.owned.dispose();return;}
        const ids:string[]=[];
        const bindingRaw=window.localStorage.getItem(ACCOUNT_BINDING_KEY);if(bindingRaw)ids.push((await inspectAccountBinding(bindingRaw,window.location.origin)).userId);
        const pendingRaw=window.localStorage.getItem(ACCOUNT_INTENT_KEY);if(pendingRaw)ids.push((await inspectAccountIntent(pendingRaw,window.location.origin)).userId);
        const resolutionRaw=window.localStorage.getItem(ACCOUNT_RESOLUTION_KEY);if(resolutionRaw)ids.push((await inspectAccountResolution(resolutionRaw,window.location.origin)).userId);
        if(ids.some(id=>id!==resumed.userId)){resumed.owned.dispose();throw new Error('O acesso salvo pertence a outra conta. Entre na conta vinculada a esta tentativa.');}
        session.current=resumed.owned;identity.current=resumed.userId;accessRaw.current=savedAccess().getItem(ACCOUNT_TAB_ACCESS_KEY);setEmail(resumed.email??'');setUserId(resumed.userId);setPassword('');
        setAuthFeedback(signedInNotice(resumed.email));
        await openJourneyShowing(token);
      }catch(reason){if(ref.current===token)setAuthError(reason instanceof Error?reason.message:'Entre novamente para validar o acesso.');}
    })()
      .finally(()=>{if(ref.current===token)setBusy(false);});
    const changed=(event:StorageEvent)=>{
      if(event.key!==null&&![STORE_KEYS.core,STORE_KEYS.fitness,ACCOUNT_INTENT_KEY,ACCOUNT_BINDING_KEY,ACCOUNT_RESOLUTION_KEY,RESTORE_JOURNAL_KEY,STORED_PROGRESS_REPAIR_KEY,LOCAL_PROGRESS_MODE_KEY].includes(event.key))return;
      const next=++ref.current;job.current=null;setReady(false);setBusy(false);setRemote(null);setStillLegacy(false);setError('');setMessage('O progresso mudou. Vamos olhar de novo.');
      void refresh(next).then(()=>{if(isCurrent(next)&&identity.current&&session.current)return openJourney(next);}).catch(reason=>{if(ref.current===next){if(identity.current)setError(reason instanceof Error?reason.message:'Não deu para abrir agora.');else markBlocked(reason);}});
    };
    window.addEventListener('storage',changed);
    return()=>{ref.current++;alive.current=false;session.current?.dispose();session.current=null;identity.current=null;window.removeEventListener('storage',changed);};
  // The isolated document owns this one subscription; callbacks bind generations.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  async function run(action:(token:number)=>Promise<void>,access=false) {
    if(!ready||job.current!==null)return;
    const token=++generation.current;job.current=token;setBusy(true);setError('');
    try{await action(token);}catch(reason){if(isCurrent(token)){if(access)setAuthError(reason instanceof Error?reason.message:'Não foi possível concluir. Preserve sua cópia local.',accountErrorCode(reason));else setError(reason instanceof Error?reason.message:'Não foi possível concluir. Preserve sua cópia local.');try{await refresh(token);}catch(refreshReason){markBlocked(refreshReason);}}}
    finally{if(job.current===token){job.current=null;if(alive.current)setBusy(false);}}
  }
  function forgetSavedAccess() {
    const raw=accessRaw.current;if(!raw)return;
    const saved=savedAccess();
    if(saved.getItem(ACCOUNT_TAB_ACCESS_KEY)!==raw)throw new Error('O acesso salvo mudou. Recarregue antes de trocar a conta.');
    saved.removeItem(ACCOUNT_TAB_ACCESS_KEY);// both this device and this tab
    if(saved.getItem(ACCOUNT_TAB_ACCESS_KEY)!==null)throw new Error('O navegador não confirmou a saída.');
    accessRaw.current=null;
  }
  /** Explicit sign-out also revokes this session on the server; the client is disposed once that settles. */
  function signOutLocal(opened:Session){
    try{void Promise.resolve(opened.client.auth.signOut({scope:'local'})).catch(()=>{}).finally(()=>opened.dispose());}
    catch{opened.dispose();}
  }
  function clearAccess(forget=false) {
    if(forget)forgetSavedAccess();
    const opened=session.current;session.current=null;identity.current=null;
    if(forget&&opened)signOutLocal(opened);else opened?.dispose();setUserId(null);setPassword('');setConfirmation('');setAuthFeedback('');setAuthError('');setRemote(null);setStillLegacy(false);
  }
  function changeAccess(mode:AccountAccessMode) {
    if(!ready||busy||job.current!==null||userId)return;
    generation.current++;clearAccess();setAccessMode(mode);setShowPassword(false);setShowConfirmation(false);setError('');setMessage('');
    window.history?.replaceState(null, '', mode === 'signup' ? '/auth?modo=cadastro' : '/auth');
  }
  function switchMode(mode:AccountAccessMode){changeAccess(mode);setEmailOpen(true);}
  function toggleEmail(){const next=!emailOpen;setEmailOpen(next);if(next)setTimeout(()=>emailField.current?.focus(),0);}
  function closeAccess() {
    if(!ready||busy||job.current!==null)return;
    generation.current++;try{clearAccess(true);setAuthFeedback('Você saiu desta conta. O progresso deste aparelho continua guardado.');}catch(reason){setAuthError(reason instanceof Error?reason.message:'Não foi possível encerrar este acesso.');}
  }
  function resetLocalConnection() {
    if(!ready||busy||!repairable)return;
    void run(async token=>{
      if(window.localStorage.getItem(RESTORE_JOURNAL_KEY)!==null)throw new Error('Conclua a recuperação pendente antes de reiniciar a conexão.');
      for(const key of [ACCOUNT_BINDING_KEY,ACCOUNT_INTENT_KEY,ACCOUNT_RESOLUTION_KEY,LOCAL_PROGRESS_MODE_KEY])window.localStorage.removeItem(key);
      savedAccess().removeItem(ACCOUNT_TAB_ACCESS_KEY);
      if([ACCOUNT_BINDING_KEY,ACCOUNT_INTENT_KEY,ACCOUNT_RESOLUTION_KEY,LOCAL_PROGRESS_MODE_KEY].some(key=>window.localStorage.getItem(key)!==null)||savedAccess().getItem(ACCOUNT_TAB_ACCESS_KEY)!==null)throw new Error('O navegador não confirmou a reinicialização. Seu progresso não foi alterado.');
      setBinding(null);setPending(null);setResolution(null);setBlocked(false);setRepairable(false);setBlockKind(null);setProgressIssues([]);
      await refresh(token);
      if(isCurrent(token))setMessage('Conexão reiniciada. Agora é só continuar.');
    });
  }
  function repairStoredProgress() {
    const plan=repairPlan.current;
    if(!ready||busy||blockKind!=='progress'||!plan||!repairConsent)return;
    void run(async token=>{
      const captured=pair();
      await applyStoredProgressRepair({origin:window.location.origin,storage:()=>window.localStorage,locks:navigator.locks,otherTabsClosed:repairConsent,isCurrent:()=>isCurrent(token)&&pair()===captured},plan);
      if(!isCurrent(token))return;
      await refresh(token);
      if(isCurrent(token))setMessage('Dados antigos corrigidos e conferidos. A atividade foi preservada como item independente; agora você pode salvar este aparelho na conta.');
    });
  }
  function authenticate(kind:AccountAccessMode){
    if(!ACCOUNT_ACCESS_RELEASED||!ready||userId||!validAccountAccess(kind,email,password,confirmation))return;
    const input={mode:kind,email,password,confirmation,origin:window.location.origin},keep=keepConnected;
    setAuthSource('email');
    void run(async token=>{
      clearAccess();
      const {createAccountReviewSession}=await import('@/lib/backup/account-session');if(!isCurrent(token))return;
      const opened=createAccountReviewSession({url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY});session.current=opened;
      try {
        const result=await accessAccount(opened.client,input,()=>isCurrent(token)&&session.current===opened);
        if(result.kind==='confirmation'){opened.dispose();session.current=null;setSignupSent(true);setAccessMode('login');window.history?.replaceState(null, '', '/auth');setAuthFeedback(result.message);return;}
        const id=result.userId;
        if((pending&&pending.intent.userId!==id)||(binding&&binding.userId!==id)||(resolution&&resolution.journal.userId!==id))throw new Error('Entre na mesma conta usada nesta tentativa para continuar.');
        const {rememberAuthenticatedAccountAccess}=await import('@/lib/backup/account-live-access');
        await rememberAuthenticatedAccountAccess(opened,{userId:id,origin:window.location.origin,project:import.meta.env.VITE_SUPABASE_URL,storage:savedAccess(keep)});
        if(!isCurrent(token)||session.current!==opened)throw new Error('O acesso mudou. Entre novamente.');
        identity.current=id;accessRaw.current=savedAccess().getItem(ACCOUNT_TAB_ACCESS_KEY);setUserId(id);setPassword('');setConfirmation('');
        setAuthFeedback(signedInNotice(input.email));
        await openJourneyShowing(token);
      }catch(reason){opened.dispose();if(session.current===opened)session.current=null;throw reason;}
    },true);
  }
  /** Social sign-in leaves for the provider; only the explicit return below creates an access. */
  function startOAuth(provider:AccountOAuthProvider){
    if(!ACCOUNT_ACCESS_RELEASED||!ready||userId)return;
    setAuthSource('google');
    void run(async token=>{
      clearAccess();
      const {createAccountReviewSession}=await import('@/lib/backup/account-session');if(!isCurrent(token))return;
      const opened=createAccountReviewSession({url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY},undefined,oauthPkceOptions(window.sessionStorage));session.current=opened;
      try{
        const url=await startAccountOAuth(opened.client,provider,{projectUrl:import.meta.env.VITE_SUPABASE_URL,storage:window.sessionStorage},()=>isCurrent(token)&&session.current===opened);
        saveRememberChoice(keepConnected,window);// only the boolean survives the provider round trip
        window.location.assign(url);
      }catch(reason){opened.dispose();if(session.current===opened)session.current=null;throw reason;}
    },true);
  }
  /** Same "authenticated access" as an e-mail login; no adoption, transfer or sync starts here. */
  async function finishOAuthReturn(code:string,token:number){
    const keep=takeRememberChoice(window);
    const {createAccountReviewSession}=await import('@/lib/backup/account-session');if(!isCurrent(token))return;
    const opened=createAccountReviewSession({url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY},undefined,oauthPkceOptions(window.sessionStorage));session.current=opened;
    try{
      const result=await completeAccountOAuth(opened.client,code,window.sessionStorage,()=>isCurrent(token)&&session.current===opened);
      const id=result.userId,ids:string[]=[];
      const bindingRaw=window.localStorage.getItem(ACCOUNT_BINDING_KEY);if(bindingRaw)ids.push((await inspectAccountBinding(bindingRaw,window.location.origin)).userId);
      const pendingRaw=window.localStorage.getItem(ACCOUNT_INTENT_KEY);if(pendingRaw)ids.push((await inspectAccountIntent(pendingRaw,window.location.origin)).userId);
      const resolutionRaw=window.localStorage.getItem(ACCOUNT_RESOLUTION_KEY);if(resolutionRaw)ids.push((await inspectAccountResolution(resolutionRaw,window.location.origin)).userId);
      if(ids.some(other=>other!==id))throw new Error('Entre na mesma conta usada nesta tentativa para continuar.');
      const {rememberAuthenticatedAccountAccess}=await import('@/lib/backup/account-live-access');
      await rememberAuthenticatedAccountAccess(opened,{userId:id,origin:window.location.origin,project:import.meta.env.VITE_SUPABASE_URL,storage:savedAccess(keep)});
      if(!isCurrent(token)||session.current!==opened)throw new Error('O acesso mudou. Entre novamente.');
      identity.current=id;accessRaw.current=savedAccess().getItem(ACCOUNT_TAB_ACCESS_KEY);setEmail(result.email??'');setUserId(id);setPassword('');setConfirmation('');
      setAuthFeedback(signedInNotice(result.email));
      await openJourneyShowing(token);
    }catch(reason){opened.dispose();if(session.current===opened)session.current=null;throw reason;}
  }
  function resend() {
    if(!ACCOUNT_ACCESS_RELEASED||!ready||userId||!validAccountEmail(email))return;
    const address=email;
    setAuthSource('email');
    void run(async token=>{
      clearAccess();
      const {createAccountReviewSession}=await import('@/lib/backup/account-session');if(!isCurrent(token))return;
      const opened=createAccountReviewSession({url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY});session.current=opened;
      try{const message=await resendAccountConfirmation(opened.client,address,window.location.origin,()=>isCurrent(token)&&session.current===opened);if(isCurrent(token))setAuthFeedback(message);}
      finally{opened.dispose();if(session.current===opened)session.current=null;}
    },true);
  }
  /** Read-only look at the account: never writes, never adopts, never connects. */
  async function lookAtAccount(token:number,again=false){
    const opened=session.current,id=identity.current;
    if(!opened||!id)return;
    const current=()=>isCurrent(token)&&session.current===opened&&identity.current===id;
    setRemote({kind:'looking'});setStillLegacy(false);setMessage('');
    try{
      const found=await accountTransport(opened,id,current).readProgress(id);
      if(!current())return;
      const kind=found&&typeof found==='object'&&'kind' in found?found.kind:null;
      if(kind==='snapshot')setRemote({kind:'snapshot'});
      else if(kind==='legacy'){setRemote({kind:'legacy'});setStillLegacy(again);}
      else if(kind==='empty')setRemote({kind:'empty'});
      else throw new Error('Resposta inesperada da conta.');
    }catch{if(current())setRemote({kind:'error'});}
  }
  function lookAgain(again=false){void run(async token=>{await openJourney(token,again);});}
  function accountTransport(opened:Session,id:string,current:()=>boolean){return createSupabaseAccountTransport(opened.client,{expectedUserId:id,currentUserId:()=>identity.current,isCurrent:current});}
  /**
   * After sign-in the device simply opens (Matheus, 30/11/2026: no screen asks to
   * compare, choose, download or confirm). What is on this device and what is in
   * the account decide the path, never a question:
   * - already linked, or a send/choice left halfway: finish it and open;
   * - account empty: this device's progress (or a new journey) goes to it;
   * - account with progress, device without: the account's progress comes here;
   * - both with progress: they are united (`unite-account-progress.ts`);
   * - account only in the old format and nothing here: explain where it is.
   * The live sync takes over from there.
   */
  /** Opening errors belong to the opening step (with "Tentar de novo"), not to the sign-in form. */
  async function openJourneyShowing(token:number){
    try{await openJourney(token);}
    catch(reason){if(isCurrent(token)){setMessage('');setError(reason instanceof Error?reason.message:'Não deu para abrir agora.');}}
  }
  async function openJourney(token:number,again=false){
    const opened=session.current,id=identity.current;
    if(!opened||!id||blocked)return;
    if(!ACCOUNT_TRANSFER_WRITES_RELEASED||!onStart){await lookAtAccount(token,again);return;}
    const current=()=>isCurrent(token)&&session.current===opened&&identity.current===id;
    const storage=window.localStorage,origin=window.location.origin;
    const context={origin,storage:()=>storage,locks:navigator.locks,otherTabsClosed:true,isCurrent:current};
    const selected=accountTransport(opened,id,current);
    setRemote({kind:'looking'});setError('');setMessage('Abrindo sua jornada…');
    let result:{bindingRaw:string};
    const resolutionRaw=storage.getItem(ACCOUNT_RESOLUTION_KEY);
    if(resolutionRaw!==null){
      const resumed=await resumeAccountResolution(context,{raw:resolutionRaw,recoveryConfirmed:true,retryConfirmed:true},selected);
      if(!current())return;
      if(resumed.outcome!=='resolved')throw new Error('A conta ainda não confirmou a última gravação. Tente de novo em instantes.');
    }
    const pendingRaw=storage.getItem(ACCOUNT_INTENT_KEY);
    if(storage.getItem(ACCOUNT_BINDING_KEY)!==null)result=await connectCurrentAccountProgress(context,{userId:id,confirmed:true},selected);
    else if(pendingRaw!==null)result=await resumeAccountConnection(context,{raw:pendingRaw,confirmed:true},selected);
    else{
      const found=await selected.readProgress(id);
      if(!current())return;
      const kind=found&&typeof found==='object'&&'kind' in found?found.kind:null;
      // Unreadable summary counts as progress: it is united, never overwritten.
      const snapshot=readWorkspaceBaseline(storage,origin).snapshot,hasLocal=!!snapshot&&!summarizeLocalJourney(snapshot).empty;
      if(kind==='snapshot'){
        if(hasLocal){setMessage('Juntando o progresso deste aparelho com o da conta…');result=await uniteAccountProgress(context,{userId:id},selected);}
        else{
          setMessage('Trazendo seu progresso para este aparelho…');
          const review=await reviewAccountVersions({origin,expectedUserId:id,storage,isCurrent:current,transport:selected});
          result=await receiveReviewedAccountProgress(context,{review,confirmed:true},selected);
        }
      }
      else if(kind==='legacy'){
        if(!hasLocal){setRemote({kind:'legacy'});setStillLegacy(again);setMessage('');return;}
        result=await connectCurrentAccountProgress(context,{userId:id,confirmed:true,legacyReplacementConfirmed:true},selected);
      }
      else if(kind==='empty'){setMessage('Salvando seu progresso na conta…');result=await connectCurrentAccountProgress(context,{userId:id,confirmed:true},selected);}
      else throw new Error('Resposta inesperada da conta.');
    }
    if(!current())throw new Error('O acesso mudou. Entre de novo para continuar.');
    const {prepareLiveAccountAccess}=await import('@/lib/backup/account-live-access');
    const handoff=await prepareLiveAccountAccess(opened,{userId:id,bindingRaw:result.bindingRaw,origin,project:import.meta.env.VITE_SUPABASE_URL,storage:savedAccess(),remember:true,email:email.trim()||undefined});
    if(!current()){handoff.dispose();throw new Error('A conexão mudou. Entre de novo para continuar.');}
    session.current=null;identity.current=null;
    try{onStart(handoff);}catch(reason){handoff.dispose();throw reason;}
  }
  function openAgain(){void run(async token=>{await openJourneyShowing(token);});}
  const showResend=signupSent||authCode==='email_not_confirmed';
  const authErrorBlock=authError?<div id="entry-auth-error" role="alert" className="restore-workspace-error"><p>{authError}</p>{authCode&&<p className="account-error-code">Código para suporte: {authCode}</p>}</div>:null;
  const step: Step = ready && blocked ? 'ajuste' : !ready || !userId ? 'entrada' : remote?.kind === 'legacy' && !busy ? 'antigo-sem' : 'abrindo';
  const spinner = busy ? <LoaderCircle className="entry-spinner" size={18} aria-hidden="true" /> : null;
  const statusLine = <p className="account-step-status" role="status" aria-live="polite">{busy ? (message || 'Aguarde, não feche esta página…') : message}</p>;
  const failure = (friendly?: string) => error ? <div role="alert" className="restore-workspace-error account-step-error"><p>{friendly ?? error}</p>{friendly && <p className="account-error-code">Detalhe para suporte: {error}</p>}</div> : null;
  const feedback = (friendly?: string) => <>{failure(friendly)}{statusLine}</>;

  // One small view per step; each returns its title, its lead sentence and its body.
  const stepAbrindo = () => ({ title: error ? 'Não deu para abrir agora' : 'Abrindo sua jornada', lead: signedInNotice(email), body: error ? <>
    {feedback('Seu progresso continua guardado neste aparelho e na conta.')}
    <button type="button" disabled={!ready||busy||!onStart} onClick={openAgain}>{spinner}Tentar de novo</button>
  </> : <p className="account-step-wait" role="status" aria-live="polite"><LoaderCircle className="entry-spinner" size={18} aria-hidden="true" />{message || 'Aguarde um instante.'}</p> });
  const stepAntigoSem = () => ({ title: 'Seu progresso está em outro aparelho', lead: 'Sua conta tem progresso de uma versão antiga do app. Ele está guardado; nada foi apagado. Para trazê-lo, use o aparelho onde você usava o app.', body: <>
    <div className="account-where">
      <h3>No aparelho onde você usava:</h3>
      <ol className="account-numbered">
        <li>Abra o app no mesmo navegador e no mesmo endereço de antes.</li>
        <li>Entre com {email.trim() || 'esta mesma conta'}.</li>
        <li>Espere o app abrir: ele salva o progresso na conta sozinho.</li>
        <li>Volte aqui e toque no botão abaixo.</li>
      </ol>
    </div>
    <button type="button" disabled={!ready||busy} onClick={()=>lookAgain(true)}>{spinner}Já fiz isso, procurar de novo</button>
    {stillLegacy && <p role="status" className="account-step-note">Ainda não encontramos. Confira se entrou com a mesma conta no outro aparelho.</p>}
    {feedback()}
    <a className="account-text-link" href="/?progresso=restaurar">Tenho um arquivo de cópia</a>
  </> });
  const stepAjuste = () => ({ title: blockKind === 'progress' ? 'Alguns dados deste aparelho precisam de ajuste' : blockKind === 'restore' ? 'Uma importação ficou pela metade' : 'Reconectar este aparelho', lead: 'Nada do seu progresso é apagado.', body: blockKind === 'progress' ? <>
    {progressRepair ? <>
      <p>{progressRepair.xpFields} {progressRepair.xpFields===1?'campo antigo de XP será completado':'campos antigos de XP serão completados'}, sem mudar os saldos válidos.</p>
      {progressRepair.legacyExperienceMoved&&<p>A experiência do formato antigo fica no elemento Terra, como o app já fazia.</p>}
      {progressRepair.orphanActions.map(action=><p key={action.path}>“{action.title}” será mantida como {action.kind} independente, com o mesmo ID, estado e histórico.</p>)}
      <p>Antes de mexer, o app guarda uma cópia exata e só conclui se tudo passar na conferência.</p>
      <label className="restore-workspace-consent"><input type="checkbox" checked={repairConsent} disabled={busy} onChange={event=>setRepairConsent(event.target.checked)}/>Fechei as outras abas e janelas deste app.</label>
      <button type="button" disabled={busy||!repairConsent} onClick={repairStoredProgress}>Ajustar e continuar</button>
    </> : <p className="restore-workspace-error">{progressRepairError || 'Estes campos precisam de revisão manual. Nada foi alterado.'}</p>}
    <details className="account-support"><summary>Detalhes para suporte</summary>
      {error && <p>{error}</p>}
      <ul>{progressIssues.slice(0,6).map((issue,index)=><li key={`${issue.path}-${index}`}><code>{issue.path}</code>: {issue.message}</li>)}</ul>
      {progressIssues.length>6&&<small>Há mais {progressIssues.length-6} ocorrências do mesmo tipo.</small>}
    </details>
    {statusLine}
  </> : blockKind === 'restore' ? <>
    <p>Uma importação ficou pela metade neste navegador. Termine-a antes de continuar.</p>
    {failure()}
    <a className="account-outline-link" href="/?progresso=restaurar">Terminar importação</a>
    {statusLine}
  </> : <>
    <p>Isto remove só os vínculos antigos deste aparelho. Atividades, XP e treinos não são apagados.</p>
    {failure()}
    <button type="button" disabled={busy||!repairable} onClick={resetLocalConnection}>Reconectar este aparelho</button>
    {statusLine}
  </> });
  const views: Record<Exclude<Step, 'entrada'>, () => { title: string; lead: string; body: ReactNode }> = { abrindo: stepAbrindo, ajuste: stepAjuste, 'antigo-sem': stepAntigoSem };
  const view = step === 'entrada' ? null : views[step]();
  const signedView = userId ? view : null;
  const entryTitle = accessMode === 'signup' ? 'Comece sua jornada' : 'Sua jornada continua';
  const entryLead = accessMode === 'signup' ? 'Crie sua conta para ver seu progresso em qualquer aparelho.' : 'Entre para ver seu progresso em qualquer aparelho.';
  return <div className="entry-shell acesso-cena" data-modo={accessMode}>
    <a className="entry-skip" href="#account-workspace-title">Ir para o acesso da conta</a>
    <div className="entry-masthead"><EntryBrand /><a className="entry-top-link" href="/santuario" hidden={!userId}><ArrowLeft size={16} aria-hidden="true" />Voltar ao app</a></div>
    <div className="entry-layout">
    <EntryArtwork elements={false} />
    <main className="restore-workspace account-workspace entry-main" aria-labelledby="account-workspace-title">
    <header><h1 id="account-workspace-title" ref={heading} tabIndex={-1}>{signedView ? signedView.title : entryTitle}</h1></header>
    <p>{signedView ? signedView.lead : entryLead}</p>
    {!ACCOUNT_ACCESS_RELEASED&&<p className="account-workspace-release" role="status">O acesso à conta ainda não está liberado nesta versão.</p>}
    {!ACCOUNT_TRANSFER_WRITES_RELEASED&&<section aria-labelledby="account-mobile"><h2 id="account-mobile">Seu progresso no celular</h2><p>Você já pode importar sua cópia completa neste aparelho, incluindo atividades, histórico e XP. Cadastro e acesso à conta são separados: envio e sincronização ainda não liberados.</p><a className="restore-workspace-back" href="/?progresso=restaurar">Importar minha cópia neste aparelho</a><p>Para validar sua conta, crie o acesso abaixo, confirme o e-mail e entre novamente. Entrar não envia nem substitui sua jornada.</p></section>}
    <section className="entry-access-card ds-glass-float acesso-cartao" {...luzDoDedo} aria-label="Acesso à conta" hidden={!!userId}>
      {authFeedback&&<p className="entry-auth-feedback" role="status" aria-live="polite"><MailCheck size={19} aria-hidden="true" /><span>{authFeedback}</span></p>}
      <div className="account-entry" hidden={!!userId}>
        <div className="account-oauth" role="group" aria-label="Entrar com Google">
          <button type="button" className="restore-workspace-secondary account-oauth-button" disabled={!ACCOUNT_ACCESS_RELEASED||!ready||busy||!!userId} onClick={()=>startOAuth('google')}><GoogleIcon/>{ACCOUNT_OAUTH_LABELS.google}</button>
        </div>
        {authSource!=='email'&&authErrorBlock}
        <div className="account-keep">
          <label className="restore-workspace-consent account-keep-connected"><input type="checkbox" name="keep-connected" checked={keepConnected} disabled={!ready||busy||!!userId} onChange={event=>setKeepConnected(event.target.checked)}/>Manter conectado neste aparelho</label>
          <small className="account-keep-connected-note">Desmarque se o aparelho não for seu.</small>
        </div>
        <p className="account-oauth-divider"><span>ou</span></p>
        <button type="button" className="restore-workspace-secondary account-email-toggle" aria-expanded={emailOpen} aria-controls="account-email-panel" disabled={busy||!!userId} onClick={toggleEmail}>Entrar com e-mail</button>
        <div id="account-email-panel" className="account-reveal" data-open={emailOpen}><div className="account-reveal-inner"><div>
          <form aria-busy={busy} onSubmit={event=>{event.preventDefault();authenticate(accessMode);}}>
        <label htmlFor="entry-email">E-mail<input id="entry-email" ref={emailField} enterKeyHint="next" type="email" name="account-email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="voce@exemplo.com" required value={email} aria-describedby={authError ? 'entry-auth-error' : undefined} disabled={!ACCOUNT_ACCESS_RELEASED||!ready||busy||!!userId} onChange={event=>setEmail(event.target.value)}/></label>
        <div><label htmlFor="entry-password">Senha</label><div className="entry-password"><input id="entry-password" enterKeyHint={accessMode==='signup'?'next':'go'} autoCapitalize="none" autoCorrect="off" spellCheck={false} type={showPassword ? 'text' : 'password'} name="account-password" autoComplete={accessMode==='signup'?'new-password':'current-password'} required minLength={accessMode==='signup'?8:undefined} value={password} aria-describedby={accessMode==='signup'?'entry-password-help':undefined} disabled={!ACCOUNT_ACCESS_RELEASED||!ready||busy||!!userId} onChange={event=>setPassword(event.target.value)}/><button type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} disabled={busy} onClick={()=>setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button></div></div>
        {accessMode==='signup'&&<>
          <div><label htmlFor="entry-confirmation">Confirme a senha</label><div className="entry-password"><input id="entry-confirmation" enterKeyHint="done" autoCapitalize="none" autoCorrect="off" spellCheck={false} type={showConfirmation ? 'text' : 'password'} name="account-password-confirmation" autoComplete="new-password" required minLength={8} value={confirmation} disabled={!ACCOUNT_ACCESS_RELEASED||!ready||busy} onChange={event=>setConfirmation(event.target.value)}/><button type="button" aria-label={showConfirmation ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'} disabled={busy} onClick={()=>setShowConfirmation(!showConfirmation)}>{showConfirmation ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button></div></div>
          <small id="entry-password-help">Use pelo menos 8 caracteres. Você pode colar uma senha do seu gerenciador.</small>{confirmation&&confirmation!==password&&<small role="status">As senhas ainda não coincidem.</small>}
        </>}
        {accessMode==='login'&&<a className="restore-workspace-back entry-recovery-link" href="/?progresso=recuperar">Esqueci minha senha</a>}
        <button type="submit" disabled={!ACCOUNT_ACCESS_RELEASED||!ready||busy||!!userId||!validAccountAccess(accessMode,email,password,confirmation)}>{busy&&<LoaderCircle className="entry-spinner" size={18} aria-hidden="true" />}{!ready ? 'Preparando acesso…' : busy ? 'Aguarde…' : accessMode==='signup'?'Criar minha conta':'Entrar'}</button>
      </form>
          {showResend&&<div className="account-resend"><button type="button" className="restore-workspace-secondary" disabled={!ACCOUNT_ACCESS_RELEASED||!ready||busy||!!userId||!validAccountEmail(email)} onClick={resend}>Reenviar confirmação de e-mail</button><small>Confira também a caixa de spam.</small></div>}
          {authSource==='email'&&authErrorBlock}
        </div></div></div>
        {accessMode==='login'?<p className="account-switch">Não tem conta? <button type="button" className="account-link-button" disabled={!ready||busy} onClick={()=>switchMode('signup')}>Criar conta com e-mail</button></p>:<p className="account-switch">Já tem conta? <button type="button" className="account-link-button" disabled={!ready||busy} onClick={()=>switchMode('login')}>Entrar</button></p>}
      </div>
    </section>
    {view && <section key={step} className="account-step ds-pane acesso-cartao" {...luzDoDedo} data-step={step} aria-labelledby={userId ? undefined : 'account-step-title'} aria-label={userId ? view.title : undefined}>
      {!userId && <h2 id="account-step-title">{view.title}</h2>}
      {view.body}
      {userId && <div className="account-step-footer">
        <button type="button" className="account-link-button" disabled={!ready||busy} onClick={()=>closeAccess()}>Sair desta conta</button>
      </div>}
    </section>}
    {!view && <><p role="status" aria-live="polite">{busy?'Aguarde, não feche esta página…':message}</p>{error&&<p role="alert" className="restore-workspace-error">{error}</p>}</>}
  </main></div>
    <footer className="entry-footer"><a href="/privacidade.html">Privacidade</a><span aria-hidden="true"> · </span><a href="/?progresso=reparar">Reparar este aparelho</a></footer>
  </div>;
}
