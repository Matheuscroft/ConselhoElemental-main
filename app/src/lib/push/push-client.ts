/**
 * Ligação do aparelho com o Web Push. Fica DORMENTE até existir a chave pública VAPID (`VITE_VAPID_PUBLIC_KEY`):
 * sem ela nada aparece na tela e nada é pedido ao navegador.
 *
 * Fala com o servidor pelo cliente da conta (`LiveAccountSync.account`), o único que tem a sessão: o cliente
 * global de `lib/supabase.ts` não existe no app com conta.
 * Não grava nada no perfil local: a assinatura vive no navegador e no servidor, ligada à conta.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { esquecerRotas, guardarRotas, type Agenda } from './agenda';

/** A conta conectada, como `LiveAccountSync.account` entrega; `null` sem conta. */
export type ContaDoPush = (() => Promise<{ client: unknown; userId: string }>) | null;

export type EstadoDoPush = 'indisponivel' | 'sem-chave' | 'bloqueado' | 'desligado' | 'ligado';

const chavePublica = (): string | undefined => {
  const valor = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
  return valor && /^[A-Za-z0-9_-]{80,100}$/.test(valor) ? valor : undefined;
};

/** Sem a chave do servidor nada disto existe na tela: os lembretes novos nem aparecem. */
export const avisosConfigurados = (): boolean => !!chavePublica();

export const pushSuportado = (): boolean =>
  typeof navigator !== 'undefined' && typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** A chave pública vem em base64 de URL; o navegador quer bytes. */
export function chaveParaBytes(base64: string): Uint8Array {
  const preenchido = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const bruto = atob(preenchido);
  return Uint8Array.from(bruto, caractere => caractere.charCodeAt(0));
}

async function registro(): Promise<ServiceWorkerRegistration | null> {
  if (!pushSuportado()) return null;
  // `ready` nunca responde quando não há service worker (como no desenvolvimento): confere antes de esperar.
  try { return await navigator.serviceWorker.getRegistration() ? await navigator.serviceWorker.ready : null; } catch { return null; }
}

export async function estadoDoPush(): Promise<EstadoDoPush> {
  if (!pushSuportado()) return 'indisponivel';
  if (!chavePublica()) return 'sem-chave';
  if (Notification.permission === 'denied') return 'bloqueado';
  const reg = await registro();
  const inscricao = reg ? await reg.pushManager.getSubscription() : null;
  return inscricao && Notification.permission === 'granted' ? 'ligado' : 'desligado';
}

async function sessao(conta: ContaDoPush) {
  if (!conta) throw new Error('Entre na sua conta para receber avisos com o app fechado.');
  const { client, userId } = await conta();
  return { client: client as Pick<SupabaseClient, 'from'>, userId };
}

const chaveDe = (inscricao: PushSubscription, nome: 'p256dh' | 'auth') => {
  const bytes = inscricao.getKey(nome);
  return bytes ? btoa(String.fromCharCode(...new Uint8Array(bytes))) : '';
};

const assinar = (reg: ServiceWorkerRegistration, chave: string) =>
  reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(chave) as BufferSource });

/** Grava a assinatura na conta. Vai junto de todo envio: se o servidor a descartou, ela volta sozinha. */
async function registrar(client: Pick<SupabaseClient, 'from'>, userId: string, reg: ServiceWorkerRegistration, chave: string): Promise<PushSubscription> {
  const gravar = (inscricao: PushSubscription) => client.from('push_assinaturas').upsert(
    { user_id: userId, endpoint: inscricao.endpoint, p256dh: chaveDe(inscricao, 'p256dh'), auth: chaveDe(inscricao, 'auth') },
    { onConflict: 'endpoint' });
  let inscricao = await reg.pushManager.getSubscription() ?? await assinar(reg, chave);
  let { error } = await gravar(inscricao);
  // 42501: a assinatura ficou de outra conta que usou este aparelho. Troca por uma nova, e a antiga morre.
  if (error?.code === '42501') {
    await inscricao.unsubscribe();
    inscricao = await assinar(reg, chave);
    ({ error } = await gravar(inscricao));
  }
  if (error) throw new Error('Não foi possível registrar este aparelho. Tente de novo.');
  return inscricao;
}

/** Troca a agenda de avisos deste aparelho no servidor: apaga o que ainda não saiu e grava a nova. Só instantes; as rotas ficam aqui. */
export async function enviarAvisos(conta: ContaDoPush, { avisos, rotas }: Agenda): Promise<void> {
  const chave = chavePublica(), reg = await registro();
  if (!chave || !reg || !await reg.pushManager.getSubscription()) return;
  const { client, userId } = await sessao(conta);
  const inscricao = await registrar(client, userId, reg, chave);
  await guardarRotas(rotas);
  const { error: apagou } = await client.from('push_avisos').delete().eq('user_id', userId).eq('endpoint', inscricao.endpoint).is('enviado_em', null);
  if (apagou) throw new Error('Não foi possível atualizar os avisos.');
  if (!avisos.length) return;
  const { error } = await client.from('push_avisos').upsert(
    avisos.map(aviso => ({ user_id: userId, endpoint: inscricao.endpoint, dispara_em: aviso.disparaEm })),
    { onConflict: 'endpoint,dispara_em', ignoreDuplicates: true });
  if (error) throw new Error('Não foi possível atualizar os avisos.');
}

/** Pede a permissão, assina o aparelho e registra a assinatura na conta. Lança erro com texto para a pessoa. */
export async function ligarPush(conta: ContaDoPush, montar: () => Agenda | Promise<Agenda>): Promise<void> {
  const chave = chavePublica();
  if (!pushSuportado() || !chave) throw new Error('Este aparelho ou esta versão do app não recebe avisos com o app fechado.');
  // A permissão vem primeiro: o iPhone só a pergunta logo depois do toque, antes de qualquer espera.
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') throw new Error('Sem a permissão de notificações o aviso não chega. Libere nas configurações do navegador.');
  await sessao(conta);
  const reg = await registro();
  if (!reg) throw new Error('O app ainda não terminou de preparar o uso sem internet. Tente de novo em instantes.');
  if (!await reg.pushManager.getSubscription()) await assinar(reg, chave);
  await enviarAvisos(conta, await montar());
}

/** Ao sair da conta: este aparelho para de receber na hora. O servidor descarta a assinatura morta no primeiro envio. */
export async function soltarAparelho(): Promise<void> {
  try { await (await (await registro())?.pushManager.getSubscription())?.unsubscribe(); await esquecerRotas(); } catch { /* nada ligado aqui */ }
}

export async function desligarPush(conta: ContaDoPush): Promise<void> {
  const reg = await registro();
  const inscricao = reg ? await reg.pushManager.getSubscription() : null;
  if (!inscricao) return;
  const endpoint = inscricao.endpoint;
  await inscricao.unsubscribe();
  await esquecerRotas();
  try {
    const { client, userId } = await sessao(conta);
    await client.from('push_assinaturas').delete().eq('user_id', userId).eq('endpoint', endpoint);
  } catch { /* sem conta ou sem rede: o servidor descarta a assinatura morta no primeiro envio */ }
}
