/**
 * Fotos do diário das plantas (ADR-029, fase 2). Espaço privado `plantas` do servidor, na pasta da própria conta (migração
 * `fotos_das_plantas`). O registro guarda só `foto:<pasta>/<arquivo>`. Foto redesenhada no aparelho (sem local), nome sorteado e
 * endereço temporário. A cópia de segurança e a exportação não levam as fotos, como no Espelho.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';
import { PREFIXO_DA_FOTO } from '../leitura/livros';

const BALDE = 'plantas', LADO = 1600, BYTES = 1_048_576, VALIDADE_S = 3600;
const ehFotoDaPlanta = (arquivo: string) => arquivo.startsWith(PREFIXO_DA_FOTO);
const enderecos = new Map<string, { url: string; ate: number }>();

export const reduzirFotoDaPlanta = (arquivo: Blob) => reduzirFoto(arquivo, LADO, BYTES);

export async function enviarFotoDaPlanta(cliente: ClienteDeArquivos, userId: string, foto: Blob): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, foto, { contentType: 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar a foto. Confira a internet e tente de novo.');
  return PREFIXO_DA_FOTO + caminho;
}

/** Um endereço temporário para mostrar a foto, ou `null`. Guardado, para a cortina e o carretel não baixarem a mesma foto de novo. */
export async function urlDaFotoDaPlanta(cliente: ClienteDeArquivos, foto: string, agora = Date.now()): Promise<string | null> {
  if (!ehFotoDaPlanta(foto)) return null;
  const guardado = enderecos.get(foto);
  if (guardado && guardado.ate > agora) return guardado.url;
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(foto.slice(PREFIXO_DA_FOTO.length), VALIDADE_S);
  if (!data?.signedUrl) return null;
  enderecos.set(foto, { url: data.signedUrl, ate: agora + (VALIDADE_S - 60) * 1000 });
  return data.signedUrl;
}

/** Só apaga o que é daqui: a nota fiscal que veio da Morada mora em outro espaço. */
export async function apagarFotosDasPlantas(cliente: ClienteDeArquivos, arquivos: readonly string[]): Promise<void> {
  const fotos = arquivos.filter(ehFotoDaPlanta);
  for (const foto of fotos) enderecos.delete(foto);
  if (fotos.length) await cliente.storage.from(BALDE).remove(fotos.map(foto => foto.slice(PREFIXO_DA_FOTO.length)));
}

export const apagarFotosDasPlantasDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar as fotos das plantas. A conta não foi excluída; tente de novo com internet.');
