/** Envia para a função `caldeirao-ler`. Só com o consentimento dado na tela; nada fica guardado no caminho. */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LiveAccountSync } from '@/lib/backup/account-live-sync';

/** A conexão com a conta (a mesma da sincronia). O cliente antigo do Supabase fica desligado no app publicado. */
export type ContaDaIA = LiveAccountSync['account'];

/** Desligada por decisão de Matheus (10/12/2026): a tela só avisa que a função vem depois. */
export const IA_LIGADA: boolean = false;

const MENSAGENS: Record<string, string> = {
  unauthorized: 'Entre na sua conta para usar a leitura por IA.',
  not_configured: 'A leitura por IA ainda não foi ligada neste app.',
  rate_limited: 'Muitas leituras seguidas. Espere um minuto.',
  provider_limit: 'A cota da IA acabou por enquanto. Tente mais tarde.',
};
const FALHOU = 'Não consegui ler agora. Tente de novo ou preencha à mão.';

async function chamar(conta: ContaDaIA, corpo: Record<string, unknown>): Promise<unknown> {
  const { client } = await conta().catch(() => { throw new Error(MENSAGENS.unauthorized); });
  // O cliente é o do supabase-js; o tipo da sincronia só declara o que ela usa.
  const { functions } = client as unknown as Pick<SupabaseClient, 'functions'>;
  const { data, error } = await functions.invoke('caldeirao-ler', { body: { ...corpo, consent: true } });
  if (!error) return (data as { lido?: unknown } | null)?.lido;
  const resposta = (error as { context?: unknown }).context;
  const codigo = resposta instanceof Response ? await resposta.json().then(dados => dados?.code, () => '') : '';
  throw new Error(MENSAGENS[codigo as string] ?? FALHOU);
}

/** A foto reduzida (lado maior de 1600 px, JPEG): o suficiente para ler os números, e leve para enviar. */
async function reduzir(foto: Blob): Promise<string> {
  const imagem = await createImageBitmap(foto, { imageOrientation: 'from-image' });
  try {
    const escala = Math.min(1, 1600 / Math.max(imagem.width, imagem.height));
    const tela = document.createElement('canvas');
    tela.width = Math.max(1, Math.round(imagem.width * escala));
    tela.height = Math.max(1, Math.round(imagem.height * escala));
    tela.getContext('2d')?.drawImage(imagem, 0, 0, tela.width, tela.height);
    return tela.toDataURL('image/jpeg', 0.82).split(',')[1];
  } finally { imagem.close(); }
}

export const enviarRotulo = async (conta: ContaDaIA, foto: Blob) => chamar(conta, { tarefa: 'rotulo', imagem: await reduzir(foto), tipo: 'image/jpeg' });
export const enviarDescricao = (conta: ContaDaIA, texto: string) => chamar(conta, { tarefa: 'refeicao', texto });
