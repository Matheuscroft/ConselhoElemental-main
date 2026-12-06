/**
 * Envia os avisos de dose que venceram (Web Push). Roda a cada minuto, chamada pelo pg_cron.
 *
 * Só lê instantes e assinaturas: não conhece remédio, dose nem item. O texto é fixo e genérico.
 * Quem chama prova que é o agendador pelo cabeçalho `x-cron-secret` (o segredo `PUSH_CRON_SECRET`);
 * por isso a função é publicada com `--no-verify-jwt`. Sem o segredo configurado, ela recusa tudo.
 *
 * Segredos necessários: PUSH_CRON_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: ou https:).
 * Gerar as chaves VAPID: `npx web-push generate-vapid-keys` (a pública vai também em VITE_VAPID_PUBLIC_KEY do app).
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import webpush from 'npm:web-push@3.6.7';
import { jsonResponse } from '../_shared/cors.ts';

const JANELA_MINUTOS = 30; // aviso que ficou para trás por mais que isto já não serve: sai da fila sem enviar
const LOTE = 200;
const MENSAGEM = JSON.stringify({ t: 'Conselho Elemental', b: 'Você tem um lembrete agora.', u: '/botica' });

/** Comparação em tempo constante, para o segredo não vazar pelo tempo de resposta. */
function iguais(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diferenca = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diferenca |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diferenca === 0;
}

type Pendente = { id: string; endpoint: string; push_assinaturas: { p256dh: string; auth: string } | null };

Deno.serve(async (request) => {
  if (request.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });

  const segredo = Deno.env.get('PUSH_CRON_SECRET') ?? '';
  const enviado = request.headers.get('x-cron-secret') ?? '';
  if (!segredo || !iguais(segredo, enviado)) return jsonResponse(401, { error: 'Unauthorized' });

  const publica = Deno.env.get('VAPID_PUBLIC_KEY'), privada = Deno.env.get('VAPID_PRIVATE_KEY'), assunto = Deno.env.get('VAPID_SUBJECT');
  if (!publica || !privada || !assunto) return jsonResponse(500, { error: 'VAPID not configured' });
  webpush.setVapidDetails(assunto, publica, privada);

  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
  const agora = new Date();
  const limite = new Date(agora.getTime() - JANELA_MINUTOS * 60000).toISOString();

  // O que ficou velho demais sai da fila sem enviar; depois se limpa o que já foi há mais de um dia.
  await admin.from('push_avisos').update({ enviado_em: agora.toISOString() }).is('enviado_em', null).lt('dispara_em', limite);
  await admin.from('push_avisos').delete().lt('dispara_em', new Date(agora.getTime() - 86400000).toISOString());

  const { data, error } = await admin.from('push_avisos')
    .select('id, endpoint, push_assinaturas(p256dh, auth)')
    .is('enviado_em', null).lte('dispara_em', agora.toISOString()).gte('dispara_em', limite).limit(LOTE);
  if (error) return jsonResponse(500, { error: 'Query failed' });

  // Um aparelho com vários avisos vencidos no mesmo minuto recebe uma notificação só.
  const porAparelho = new Map<string, { chaves: { p256dh: string; auth: string } | null; ids: string[] }>();
  for (const linha of (data ?? []) as unknown as Pendente[]) {
    const grupo = porAparelho.get(linha.endpoint) ?? { chaves: linha.push_assinaturas, ids: [] };
    grupo.ids.push(linha.id);
    porAparelho.set(linha.endpoint, grupo);
  }

  let enviados = 0, descartados = 0;
  for (const [endpoint, { chaves, ids }] of porAparelho) {
    if (chaves) {
      try {
        await webpush.sendNotification({ endpoint, keys: chaves }, MENSAGEM, { TTL: 600, urgency: 'high' });
        enviados++;
      } catch (falha) {
        const status = (falha as { statusCode?: number }).statusCode;
        // 404 e 410: o aparelho cancelou a assinatura. Apagá-la leva junto os avisos dela (cascade).
        if (status === 404 || status === 410) { await admin.from('push_assinaturas').delete().eq('endpoint', endpoint); descartados++; continue; }
        // Falha passageira (rede, 5xx): não marca como enviado; o próximo minuto tenta de novo, até a janela vencer.
        continue;
      }
    }
    await admin.from('push_avisos').update({ enviado_em: new Date().toISOString() }).in('id', ids);
  }
  return jsonResponse(200, { enviados, descartados });
});
