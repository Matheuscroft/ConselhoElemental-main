import { progressStorage } from '@/lib/storage/progress-storage';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { LiveAccountSync } from '@/lib/backup/account-live-sync';
import { wipeThisDevice } from '@/lib/backup/account-delete';
import './account-delete.css';

/**
 * "Excluir minha conta" (Matheus, 30/11/2026: "depois de excluir apaga tudo"):
 * the account and everything stored in it on the server, then this device's
 * progress, access and photos. Two steps: open, then confirm with a box ticked.
 */
export function AccountDeleteSection({ sync, wipe = () => wipeThisDevice({ localStorage: progressStorage(), sessionStorage: window.sessionStorage, indexedDB: window.indexedDB }), leave = () => window.location.replace('/') }: {
  sync: Pick<LiveAccountSync, 'deleteAccount'>;
  wipe?: () => Promise<void>;
  leave?: () => void;
}) {
  const [open, setOpen] = useState(false), [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function remove() {
    if (!understood || busy) return;
    setBusy(true); setError('');
    try { await sync.deleteAccount(); }
    catch (reason) { setBusy(false); setError(reason instanceof Error ? reason.message : 'Não foi possível excluir a conta agora. Nada foi excluído.'); return; }
    // The account is gone; whatever this device fails to forget, it no longer syncs anywhere.
    try { await wipe(); } catch { /* the next step still leaves the account screen */ }
    leave();
  }
  if (!open) return <button type="button" className="ds-botao account-delete-open" data-tipo="fantasma" onClick={() => setOpen(true)}><Trash2 size={16} aria-hidden="true" />Excluir minha conta</button>;
  return <section className="account-delete" aria-labelledby="account-delete-title">
    <h3 id="account-delete-title">Excluir minha conta</h3>
    <p>Apaga para sempre a sua conta, todo o progresso salvo nela e o que está guardado neste aparelho (atividades, XP, treinos e fotos). Não dá para desfazer.</p>
    <p>Nos outros aparelhos o app deixa de sincronizar e pede para entrar de novo.</p>
    <label className="account-delete-consent"><input type="checkbox" checked={understood} disabled={busy} onChange={event => setUnderstood(event.target.checked)} />Entendo que tudo será apagado, sem volta.</label>
    {error && <p role="alert" className="account-delete-error">{error}</p>}
    <div className="account-delete-actions" data-curto="">
      <button type="button" className="ds-botao" data-tipo="secundario" disabled={busy} onClick={() => { setOpen(false); setUnderstood(false); setError(''); }}>Manter a conta</button>
      <button type="button" className="ds-botao" data-tipo="perigo" disabled={!understood || busy} onClick={() => void remove()}>{busy ? 'Excluindo…' : 'Excluir para sempre'}</button>
    </div>
  </section>;
}
