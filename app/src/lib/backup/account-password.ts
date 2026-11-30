/** The part of the Supabase client used to change the password of the signed-in account. */
export interface PasswordClient {
  auth: {
    updateUser: (attributes: { password: string; nonce?: string }) => PromiseLike<{ data: { user: { id: string } | null }; error: { code?: string; message?: string } | null }>;
    reauthenticate: () => PromiseLike<{ error: unknown }>;
  };
}

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Changes the password of the signed-in account, inside the app (Matheus,
 * 30/11/2026). For an account that only used Google it creates one, so e-mail
 * and password work too. When the project asks for a recent confirmation
 * ("secure password change"), Supabase e-mails a code: the first call returns
 * 'code-sent' and the second call carries that code as `nonce`.
 */
export async function changeAccountPassword(client: PasswordClient, userId: string, password: string, nonce?: string): Promise<'changed' | 'code-sent'> {
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres na nova senha.`);
  const code = nonce?.trim();
  let result;
  try { result = await client.auth.updateUser(code ? { password, nonce: code } : { password }); }
  catch { throw new Error('Sem conexão com a conta. A senha não mudou; tente de novo com internet.'); }
  if (!result.error) {
    if (result.data.user?.id !== userId) throw new Error('Não foi possível confirmar a troca. Entre de novo e confira a senha.');
    return 'changed';
  }
  switch (result.error.code) {
    case 'reauthentication_needed': {
      let sent;
      try { sent = await client.auth.reauthenticate(); } catch { sent = { error: true }; }
      if (sent.error) throw new Error('Não foi possível enviar o código de confirmação agora. A senha não mudou.');
      return 'code-sent';
    }
    case 'reauthentication_not_valid': throw new Error('Código inválido ou vencido. Peça outro e tente de novo.');
    case 'same_password': throw new Error('A nova senha precisa ser diferente da atual.');
    case 'weak_password': throw new Error('Essa senha é fraca. Use mais caracteres, misturando letras, números ou símbolos.');
    default: throw new Error('Não foi possível trocar a senha agora. A senha não mudou.');
  }
}
