/**
 * A foto da capa (ADR-006, fase 2): fica no espaço privado `capas` do servidor, na pasta da própria conta
 * (migração `capas_dos_livros`), e o livro guarda só `foto:<pasta>/<arquivo>`. O arquivo de cópia de
 * segurança não leva as fotos. Excluir a conta não apaga arquivos sozinho: `apagarCapasDaConta` vem antes.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { ehFoto, PREFIXO_DA_FOTO } from './livros.ts';

const BALDE = 'capas';
/** O mesmo limite do servidor. */
export const BYTES_DA_CAPA = 307_200;
const VALIDADE_S = 3600;

/** Só a parte de arquivos do cliente da conta, para testar sem rede. */
export type ClienteDeArquivos = { storage: Pick<SupabaseClient['storage'], 'from'> };

export async function enviarCapa(cliente: ClienteDeArquivos, userId: string, foto: Blob): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, foto, { contentType: 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar a foto. Confira a internet e tente de novo.');
  return PREFIXO_DA_FOTO + caminho;
}

const enderecos = new Map<string, { url: string; ate: number }>();

/** Um endereço temporário para mostrar a foto, ou `null`. */
export async function urlDaCapa(cliente: ClienteDeArquivos, capa: string, agora = Date.now()): Promise<string | null> {
  if (!ehFoto(capa)) return null;
  const guardado = enderecos.get(capa);
  if (guardado && guardado.ate > agora) return guardado.url;
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(capa.slice(PREFIXO_DA_FOTO.length), VALIDADE_S);
  if (!data?.signedUrl) return null;
  // Renova um pouco antes de vencer.
  enderecos.set(capa, { url: data.signedUrl, ate: agora + (VALIDADE_S - 60) * 1000 });
  return data.signedUrl;
}

export async function apagarCapa(cliente: ClienteDeArquivos, capa: string): Promise<void> {
  if (!ehFoto(capa)) return;
  enderecos.delete(capa);
  await cliente.storage.from(BALDE).remove([capa.slice(PREFIXO_DA_FOTO.length)]);
}

/** Antes de excluir a conta. Lança sem apagar o resto quando o servidor não confirma. */
export const apagarCapasDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar as fotos das capas. A conta não foi excluída; tente de novo com internet.');

/** Apaga tudo da pasta da conta num espaço privado. */
export async function apagarPastaDaConta(cliente: ClienteDeArquivos, balde: string, userId: string, mensagem: string): Promise<void> {
  const falha = () => new Error(mensagem);
  const arquivos = cliente.storage.from(balde);
  // Em lotes: cada volta lista de novo o que sobrou.
  for (let volta = 0; volta < 100; volta++) {
    const { data, error } = await arquivos.list(userId, { limit: 100 });
    if (error || !data) throw falha();
    if (!data.length) return;
    const apagados = await arquivos.remove(data.map(item => `${userId}/${item.name}`));
    if (apagados.error || !apagados.data?.length) throw falha();
  }
  throw falha();
}

/**
 * Reduz a foto do celular para caber no servidor (lado maior de 600 px, JPEG). Redesenhar também tira
 * os dados escondidos da imagem, como o local em que foi tirada.
 */
export async function reduzirFoto(arquivo: Blob, lado = 600, limite = BYTES_DA_CAPA): Promise<Blob> {
  const ilegivel = () => new Error('Não consegui ler essa imagem. Tente outra foto.');
  const imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' }).catch(() => { throw ilegivel(); });
  const escala = Math.min(1, lado / Math.max(imagem.width, imagem.height));
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(imagem.width * escala));
  tela.height = Math.max(1, Math.round(imagem.height * escala));
  tela.getContext('2d')?.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  for (const qualidade of [0.82, 0.65, 0.45]) {
    const foto = await new Promise<Blob | null>(resolve => tela.toBlob(resolve, 'image/jpeg', qualidade));
    if (foto && foto.size <= limite) return foto;
  }
  throw ilegivel();
}
