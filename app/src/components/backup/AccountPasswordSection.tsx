import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import type { LiveAccountSync } from '@/lib/backup/account-live-sync';
import { MIN_PASSWORD_LENGTH } from '@/lib/backup/account-password';
import './account-delete.css';

/**
 * "Trocar senha" inside "Minha conta" (Matheus, 30/11/2026), not only through the
 * e-mail link on the sign-in screen. When Supabase asks for a recent
 * confirmation, it e-mails a code and the same panel asks for it.
 */
export function AccountPasswordSection({ sync }: { sync: Pick<LiveAccountSync, 'changePassword'> }) {
  const [open, setOpen] = useState(false), [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('');
  const [code, setCode] = useState(''), [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false);
  const valid = password.length >= MIN_PASSWORD_LENGTH && password === confirmation && (!codeSent || code.trim().length > 0);
  function close() { setOpen(false); setPassword(''); setConfirmation(''); setCode(''); setCodeSent(false); setError(''); }
  async function save() {
    if (!valid || busy) return;
    setBusy(true); setError('');
    try {
      const result = await sync.changePassword(password, codeSent ? code : undefined);
      if (result === 'code-sent') { setCodeSent(true); return; }
      close(); setDone(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível trocar a senha agora. A senha não mudou.'); }
    finally { setBusy(false); }
  }
  if (!open) return <>
    <button type="button" className="ds-botao account-delete-open" data-tipo="fantasma" onClick={() => { setDone(false); setOpen(true); }}><KeyRound size={16} aria-hidden="true" />Trocar senha</button>
    {done && <p role="status" className="account-password-done">Senha trocada. Use a nova senha na próxima vez que entrar com e-mail.</p>}
  </>;
  return <form className="account-delete account-password" aria-labelledby="account-password-title" onSubmit={event => { event.preventDefault(); void save(); }}>
    <h3 id="account-password-title">Trocar senha</h3>
    <p>Se você entra com Google, isto cria uma senha para entrar também com e-mail.</p>
    <label htmlFor="account-new-password">Nova senha</label>
    <input id="account-new-password" type="password" name="new-password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} value={password} disabled={busy} onChange={event => setPassword(event.target.value)} />
    <label htmlFor="account-new-password-confirmation">Confirme a nova senha</label>
    <input id="account-new-password-confirmation" type="password" name="new-password-confirmation" autoComplete="new-password" value={confirmation} disabled={busy} onChange={event => setConfirmation(event.target.value)} />
    <small>Use pelo menos {MIN_PASSWORD_LENGTH} caracteres.{confirmation && confirmation !== password ? ' As senhas ainda não coincidem.' : ''}</small>
    {codeSent && <>
      <p role="status">Enviamos um código para o seu e-mail. Digite-o para confirmar a troca.</p>
      <label htmlFor="account-password-code">Código do e-mail</label>
      <input id="account-password-code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} disabled={busy} onChange={event => setCode(event.target.value)} />
    </>}
    {error && <p role="alert" className="account-delete-error">{error}</p>}
    <div className="account-delete-actions" data-curto="">
      <button type="submit" className="ds-botao" data-tipo="primario" data-ocupado={busy || undefined} disabled={!valid || busy}>{busy ? 'Salvando…' : codeSent ? 'Confirmar código' : 'Salvar nova senha'}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" disabled={busy} onClick={close}>Cancelar</button>
    </div>
  </form>;
}
