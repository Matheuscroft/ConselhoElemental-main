import { CenaDeEntrada, EntryBrand, Recado } from '@/components/entry/EntryVisuals';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, MailCheck } from 'lucide-react';
import type { RecoveryEntry } from '@/lib/backup/account-recovery-entry';
import type { createPasswordRecovery } from '@/lib/backup/account-recovery';
import { accountErrorCode } from '@/lib/backup/account-auth-messages';

export function AccountRecoveryWorkspace({ entry }: { entry: RecoveryEntry }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [confirm, setConfirm] = useState('');
  const [cooldownUntil, setCooldownUntil] = useState(0), [clock, setClock] = useState(Date.now());
  const [showPassword, setShowPassword] = useState(false), [showConfirm, setShowConfirm] = useState(false);
  const [verified, setVerified] = useState<{ email: string } | null>(null);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState(''), [errorCode, setErrorCode] = useState<string | null>(null), [done, setDone] = useState(false);
  const session = useRef<ReturnType<typeof createPasswordRecovery> | null>(null), working = useRef(false), alive = useRef(true), heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    alive.current = true;
    if (entry.kind === 'callback') exchange();
    return () => { alive.current = false; session.current?.dispose(); session.current = null; };
  // Recovery credentials are one-time; mount this isolated root without StrictMode replay.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (cooldownUntil <= clock) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil, clock]);
  async function run(action: () => Promise<void>) {
    if (working.current) return;
    working.current = true; setBusy(true); setError(''); setErrorCode(null); setMessage('');
    try { await action(); } catch (reason) { if (alive.current) { setError(reason instanceof Error ? reason.message : 'Não foi possível conferir o acesso.'); setErrorCode(accountErrorCode(reason)); } }
    finally { working.current = false; if (alive.current) setBusy(false); }
  }
  async function open() {
    if (session.current) return session.current;
    const { createPasswordRecovery } = await import('@/lib/backup/account-recovery');
    if (!alive.current) throw new Error('A página foi encerrada.');
    const next = createPasswordRecovery({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY, origin: window.location.origin, locks: navigator.locks });
    session.current = next; return next;
  }
  function request() { if (cooldownUntil > Date.now()) return; void run(async () => {
    const next = await open();
    const result = await next.request(email); if (alive.current) { setMessage(result); setCooldownUntil(Date.now() + 60_000); setClock(Date.now()); }
  }); }
  function exchange() { void run(async () => {
    const credentials = entry.takeCredentials();
    if (!credentials) throw new Error('O link já foi conferido. Solicite outro se precisar.');
    const next = await open();
    const result = await next.exchange(credentials); if (alive.current) setVerified(result);
  }); }
  function update() {
    if (password !== confirm || password.length < 8) return;
    const value = password; setPassword(''); setConfirm('');
    void run(async () => {
      const next = session.current;
      if (!next || !verified) throw new Error('Valide seu link novamente.');
      const result = await next.update(value);
      next.dispose(); if (session.current === next) session.current = null;
      if (alive.current) { setDone(true); setVerified(null); setMessage(result.logoutConfirmed ? 'Senha atualizada. Entre novamente para acessar sua jornada.' : 'Senha atualizada. A saída no servidor não pôde ser confirmada; a sessão temporária deste formulário foi descartada.'); }
    });
  }
  // The link is checked on its own when it opens; a later request for another one keeps the form on screen.
  const conferindo = entry.kind === 'callback' && !verified && !done && !error && !email;
  const [title, lead] = done ? ['Senha nova pronta', 'Sua jornada espera por você.']
    : verified ? ['Crie sua nova senha', `Conta conferida: ${verified.email || 'e-mail validado no servidor'}.`]
    : conferindo ? ['Conferindo o link', 'Só um instante.']
    : ['Recupere seu acesso', 'Seu progresso continua como está.'];
  /** Quantos segundos faltam para poder pedir outro link. */
  const falta = Math.max(0, Math.ceil((cooldownUntil - clock) / 1000));
  const falha = error ? <div className="entrada-erro" role="alert"><p>{error}</p>{errorCode && <p>código: {errorCode}</p>}</div> : null;
  return <CenaDeEntrada modo="recuperar" abrindo={conferindo}>
    <a className="entry-skip" href="#recovery-title">Ir para a recuperação</a>
    <div className="entrada-topo"><EntryBrand /><a className="entry-top-link" href="/auth"><ArrowLeft size={16} aria-hidden="true" />Voltar ao acesso</a></div>
    <main className="entrada-corpo" aria-labelledby="recovery-title">
    <header className="ds-topo-guia"><h1 id="recovery-title" ref={heading} tabIndex={-1}>{title}</h1><p>{lead}</p></header>
    {done ? <section className="ds-moldura entrada-cartao" aria-label={title}>
      <p className="entrada-aviso" role="status" aria-live="polite"><MailCheck size={20} aria-hidden="true" /><Recado>{message}</Recado></p>
      <a className="ds-botao" data-tipo="primario" href="/?progresso=conta">Entrar com a nova senha</a></section>
    : verified ? <section className="ds-moldura entrada-cartao" aria-label={title}>
      <form aria-busy={busy} onSubmit={event => { event.preventDefault(); update(); }}>
        <div className="ds-campo"><label htmlFor="recovery-password">Nova senha</label><div className="entrada-senha"><input id="recovery-password" enterKeyHint="next" autoCapitalize="none" autoCorrect="off" spellCheck={false} name="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} required value={password} aria-describedby="recovery-help" disabled={busy} onChange={event => setPassword(event.target.value)} /><button type="button" aria-label={showPassword ? 'Ocultar nova senha' : 'Mostrar nova senha'} onClick={()=>setShowPassword(!showPassword)} disabled={busy}>{showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button></div>
          <small id="recovery-help" className="entrada-nota">Pelo menos 8 caracteres.</small></div>
        <div className="ds-campo"><label htmlFor="recovery-confirmation">Repita a nova senha</label><div className="entrada-senha"><input id="recovery-confirmation" enterKeyHint="done" autoCapitalize="none" autoCorrect="off" spellCheck={false} name="new-password-confirmation" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" minLength={8} required value={confirm} disabled={busy} onChange={event => setConfirm(event.target.value)} /><button type="button" aria-label={showConfirm ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'} onClick={()=>setShowConfirm(!showConfirm)} disabled={busy}>{showConfirm ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button></div>
          {confirm && password !== confirm && <small className="entrada-nota" role="status">As senhas ainda não coincidem.</small>}</div>
        <button type="submit" className="ds-botao" data-tipo="primario" data-ocupado={busy || undefined} disabled={busy || password.length < 8 || password !== confirm}>Salvar nova senha</button>
      </form>{falha}</section>
    : conferindo ? <section className="ds-moldura entrada-cartao" aria-label={title}><p className="entrada-espera" role="status">Conferindo a solicitação com segurança.</p></section>
    : <section className="ds-moldura entrada-cartao" aria-label={title}>
      {entry.kind === 'invalid' && !message && <p className="entrada-erro" role="alert">Este link não pôde ser aceito. Peça outro abaixo.</p>}
      {message ? <p className="entrada-aviso" role="status" aria-live="polite"><MailCheck size={20} aria-hidden="true" /><Recado>{message}</Recado></p> : <p>Enviamos um link para criar uma senha nova. Abra aqui ou em outro aparelho.</p>}
      <form aria-busy={busy} onSubmit={event => { event.preventDefault(); request(); }}>
        <label htmlFor="recovery-email" className="ds-campo"><span>E-mail da conta</span><input id="recovery-email" enterKeyHint="go" name="recovery-email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="voce@exemplo.com" autoComplete="email" required value={email} disabled={busy} onChange={event => setEmail(event.target.value)} /></label>
        <button type="submit" className="ds-botao" data-tipo="primario" data-ocupado={busy || undefined} disabled={busy || falta > 0 || !email.trim()}>{falta > 0 ? `Enviar novamente em ${String(Math.floor(falta / 60)).padStart(2, '0')}:${String(falta % 60).padStart(2, '0')}` : message ? 'Enviar link novamente' : 'Enviar link de recuperação'}</button>
        {message && <small className="entrada-nota">Um novo pedido substitui o link anterior.</small>}
      </form>{falha}</section>}
    <p className="sr-only" role="status" aria-live="polite">{busy && !conferindo ? 'Conferindo o acesso. Aguarde.' : ''}</p>
    <footer className="entrada-pe"><a href="/privacidade.html">Privacidade</a></footer>
  </main>
  </CenaDeEntrada>;
}
