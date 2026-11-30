import { ACCOUNT_TAB_ACCESS_KEY } from './lib/backup/account-resume-entry';
import { accountAccessStorage } from './lib/backup/account-access-storage';
import { connectSavedAccountAccess, inspectSavedAccountAccess } from './lib/backup/resume-account-session';
import { hasExclusiveProgressSession } from './lib/backup/progress-startup';
import { isRestoredLocalDocument } from './lib/backup/progress-mode';
import { mountAccountApp } from './mount-account-app';
import { ACCOUNT_BINDING_KEY } from './lib/backup/account-binding';

/** Loaded under the exclusive progress lease; failures never fall through to App. */
const etapa=(p:number)=>{try{(window as unknown as {__abertura?:(p:number)=>void}).__abertura?.(p);}catch{/* the opening scene is only decoration */}};

/** This device's link and saved access, checked offline; the connection itself happens later, in the background. */
export async function savedAccountConnection(){
  if(!isRestoredLocalDocument())throw new Error('Confira o vínculo local.');
  const access=accountAccessStorage(undefined,window);
  const config={url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY};
  // Offline-capable: the app opens on this device's data and connects in the background.
  const saved=await inspectSavedAccountAccess({config,origin:window.location.origin,storage:window.localStorage,accessStorage:access,isExclusive:hasExclusiveProgressSession});
  const connect=()=>connectSavedAccountAccess({config,origin:window.location.origin,accessStorage:access,userId:saved.userId,
    bindingRaw:()=>window.localStorage.getItem(ACCOUNT_BINDING_KEY)??saved.bindingRaw,isCurrent:hasExclusiveProgressSession});
  return {identity:{userId:saved.userId,bindingRaw:saved.bindingRaw},connect};
}

export async function mountAccountResume(root: HTMLElement) {
  // The record stays wherever it was saved (this tab or this device); reads cover both.
  etapa(32);
  const access=accountAccessStorage(undefined,window);
  try {
    const config={url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY};
    if(window.localStorage.getItem(ACCOUNT_BINDING_KEY)!==null){
      const connection=await savedAccountConnection();
      etapa(62);
      await mountAccountApp(root,connection);
    }else{
      const {resumeAuthenticatedAccountSession}=await import('./lib/backup/resume-authenticated-account');
      const session=await resumeAuthenticatedAccountSession({config,origin:window.location.origin,accessStorage:access,isCurrent:hasExclusiveProgressSession});
      etapa(62);
      try{const {mountAuthenticatedAccountApp}=await import('./mount-authenticated-account-app');await mountAuthenticatedAccountApp(root,session);}
      catch(error){session.dispose();throw error;}
    }
  }catch{
    // Use DOM/textContent, never render credentials or server error strings.
    // Full navigation releases this document's lease before another workspace.
    const main=document.createElement('main');main.className='restore-workspace';
    const title=document.createElement('h1');title.textContent='Confira seu acesso';title.tabIndex=-1;
    const message=document.createElement('p');message.textContent='A retomada não foi concluída. Suas atividades e tentativas pendentes continuam neste navegador. Entre para conferir as versões.';
    const link=document.createElement('a');link.href='/?progresso=conta';link.textContent='Conferir conta e progresso';
    const forget=document.createElement('button');forget.type='button';forget.textContent='Esquecer acesso salvo';
    forget.onclick=()=>{
      try{
        // Explicit action: clears this device and this tab. A restore may already have rotated the saved pair.
        access.removeItem(ACCOUNT_TAB_ACCESS_KEY);
        if(access.getItem(ACCOUNT_TAB_ACCESS_KEY)!==null)throw new Error();
        window.location.assign('/?progresso=conta');
      }catch{message.textContent='Não foi possível esquecer este acesso. Abra a conferência da conta; seu progresso não foi alterado.';}
    };
    main.append(title,message,link,forget);root.replaceChildren(main);title.focus({preventScroll:true});
  }
}
