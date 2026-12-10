/** Envia para a função `caldeirao-ler`. Só com o consentimento dado na tela; nada fica guardado no caminho. */
import { isSupabaseAuthEnabled, supabase } from '@/lib/supabase';

export const iaDisponivel = isSupabaseAuthEnabled;

const MENSAGENS: Record<string, string> = {
  unauthorized: 'Entre na sua conta para usar a leitura por IA.',
  not_configured: 'A leitura por IA ainda não foi ligada neste app.',
  rate_limited: 'Muitas leituras seguidas. Espere um minuto.',
  provider_limit: 'A cota da IA acabou por enquanto. Tente mais tarde.',
};
const FALHOU = 'Não consegui ler agora. Tente de novo ou preencha à mão.';

async function chamar(corpo: Record<string, unknown>): Promise<unknown> {
  if (!supabase) throw new Error(MENSAGENS.unauthorized);
  const { data, error } = await supabase.functions.invoke('caldeirao-ler', { body: { ...corpo, consent: true } });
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

export const enviarRotulo = async (foto: Blob) => chamar({ tarefa: 'rotulo', imagem: await reduzir(foto), tipo: 'image/jpeg' });
export const enviarDescricao = (texto: string) => chamar({ tarefa: 'refeicao', texto });
