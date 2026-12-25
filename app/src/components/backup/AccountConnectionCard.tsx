import { useState, useSyncExternalStore } from 'react';
import { CloudCheck, CloudOff, CloudUpload, LogIn, UserRoundPlus } from 'lucide-react';
import type { LiveAccountSync, AccountSyncView } from '@/lib/backup/account-live-sync';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { AccountDeleteSection } from './AccountDeleteSection';
import { AccountPasswordSection } from './AccountPasswordSection';
import './account-connection.css';

const local: Readonly<AccountSyncView> = Object.freeze({ status: 'stopped', message: 'Progresso salvo somente neste aparelho.' });
const subscribeLocal = () => () => {};
const localSnapshot = () => local;
export function AccountConnectionCard({ sync, profileName }: { sync: LiveAccountSync | null; profileName: string }) {
  const view = useSyncExternalStore(sync?.subscribe ?? subscribeLocal, sync?.getSnapshot ?? localSnapshot, localSnapshot);
  const paused = ['pending','blocked','stopped'].includes(view.status);
  // A follower tab (another tab of the app leads): account actions belong to the leading tab.
  const following = view.status === 'following';
  const saved = view.status === 'saved';
  const date = view.lastSavedAt && Number.isFinite(Date.parse(view.lastSavedAt)) ? new Date(view.lastSavedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;
  const [leaving, setLeaving] = useState(false);
  /** Sends what is still on this device first (up to 5 s), so another account can sign in here afterwards. */
  async function disconnect() {
    if (!sync || leaving) return;
    setLeaving(true);
    if (globalThis.navigator?.onLine !== false) await Promise.race([sync.flush().catch(() => {}), new Promise(resolve => setTimeout(resolve, 5_000))]);
    sync.forgetAccess();
    window.location.replace('/auth');
  }
  return <section className="account-connection-card" aria-labelledby="account-connection-title">
    <header className="acc-identidade">
      <span className="account-connection-seal" data-connected={!!sync}><ArcaneIcon name="conta" size={28} /></span>
      <div className="acc-identidade-texto"><p className="account-connection-profile">{profileName}</p>{sync && view.email && <p className="account-connection-email">{view.email}</p>}</div>
      <span className="acc-estado" data-connected={!!sync}>{sync ? 'Na conta' : 'Neste aparelho'}</span>
    </header>
    <div className="acc-destaque" data-connected={!!sync}>
      <span className="acc-destaque-nuvem" aria-hidden="true">{saved ? <CloudCheck size={22} /> : <CloudUpload size={22} />}</span>
      <h2 id="account-connection-title">{sync ? 'Sua conta pessoal' : 'Leve sua jornada com você'}</h2>
      {sync ? <>
        <div role="status" aria-live="polite" className="account-connection-state" data-saved={saved}>{view.status === 'offline' || paused ? <CloudOff size={18} aria-hidden="true" /> : <CloudCheck size={18} aria-hidden="true" />}<span>{view.message}</span></div>
        {date && <small>Última versão salva: {date}</small>}
        <p>Atividades, XP, conquistas e treinos são salvos juntos. Tudo é sincronizado sozinho entre seus aparelhos, inclusive o que você fizer sem internet.</p>
        {paused && <a className="ds-botao" data-tipo="primario" href="/?progresso=conta"><LogIn size={18} aria-hidden="true" />Entrar de novo</a>}
        {following ? <small>Para sair, trocar a senha ou excluir a conta, use a outra aba aberta do app, ou feche-a e volte aqui.</small> : <>
          <button type="button" className="ds-botao" data-tipo="secundario" disabled={leaving} onClick={() => void disconnect()}>{leaving ? 'Salvando e saindo…' : 'Sair da conta'}</button>
          {!paused && <AccountPasswordSection sync={sync} />}
          {!paused && <AccountDeleteSection sync={sync} />}
        </>}
      </> : <>
        <p>Guarde sua jornada e continue em qualquer aparelho.</p>
        <a className="ds-botao" data-tipo="primario" href="/?progresso=conta&modo=cadastro"><UserRoundPlus size={20} aria-hidden="true" />Criar minha conta</a>
        <a className="ds-botao" data-tipo="secundario" href="/?progresso=conta"><LogIn size={18} aria-hidden="true" />Já tenho conta</a>
        <small>O cadastro preserva seu progresso. Se a conta já tiver progresso, os dois são juntados.</small>
      </>}
    </div>
  </section>;
}
