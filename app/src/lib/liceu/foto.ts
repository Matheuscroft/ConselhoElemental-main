/**
 * Fotos de certificados e diplomas (ADR-018, fase 4): espaço privado `liceu` do servidor, na pasta da própria conta
 * (migração `fotos_do_liceu`). O documento guarda só `foto:<pasta>/<arquivo>`. A cópia de segurança e a exportação
 * não levam as fotos.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';
import { PREFIXO_DA_FOTO } from '../leitura/livros';

const BALDE = 'liceu';
/** Lado maior e peso: dá para ler um diploma; o limite é o do servidor. */
const LADO = 1600, BYTES = 1_048_576, VALIDADE_S = 3600;

export const reduzirDocumento = (arquivo: Blob) => reduzirFoto(arquivo, LADO, BYTES);

export async function enviarDocumento(cliente: ClienteDeArquivos, userId: string, foto: Blob): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, foto, { contentType: 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar a foto. Confira a internet e tente de novo.');
  return PREFIXO_DA_FOTO + caminho;
}

/** Um endereço temporário para mostrar a foto, ou `null`. */
export async function urlDoDocumento(cliente: ClienteDeArquivos, foto: string): Promise<string | null> {
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(foto.slice(PREFIXO_DA_FOTO.length), VALIDADE_S);
  return data?.signedUrl ?? null;
}

export async function apagarDocumentos(cliente: ClienteDeArquivos, fotos: readonly string[]): Promise<void> {
  if (fotos.length) await cliente.storage.from(BALDE).remove(fotos.map(foto => foto.slice(PREFIXO_DA_FOTO.length)));
}

export const apagarDocumentosDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar as fotos dos certificados. A conta não foi excluída; tente de novo com internet.');
