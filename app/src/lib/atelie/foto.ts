/**
 * Fotos de trabalhos do Ateliê (ADR-022, fase 4): espaço privado `atelie` do servidor, na pasta da própria conta
 * (migração `fotos_do_atelie`). O item guarda só `foto:<pasta>/<arquivo>`. A cópia de segurança e a exportação não levam as fotos.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';
import { PREFIXO_DA_FOTO } from '../leitura/livros';

const BALDE = 'atelie';
/** Lado maior e peso: dá para ver o traço de um desenho; o limite é o do servidor. */
const LADO = 1600, BYTES = 1_048_576, VALIDADE_S = 3600;

export const reduzirTrabalho = (arquivo: Blob) => reduzirFoto(arquivo, LADO, BYTES);

export async function enviarTrabalho(cliente: ClienteDeArquivos, userId: string, foto: Blob): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, foto, { contentType: 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar a foto. Confira a internet e tente de novo.');
  return PREFIXO_DA_FOTO + caminho;
}

/** Um endereço temporário para mostrar a foto, ou `null`. */
export async function urlDoTrabalho(cliente: ClienteDeArquivos, foto: string): Promise<string | null> {
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(foto.slice(PREFIXO_DA_FOTO.length), VALIDADE_S);
  return data?.signedUrl ?? null;
}

export async function apagarTrabalhos(cliente: ClienteDeArquivos, fotos: readonly string[]): Promise<void> {
  if (fotos.length) await cliente.storage.from(BALDE).remove(fotos.map(foto => foto.slice(PREFIXO_DA_FOTO.length)));
}

export const apagarFotosDoAtelieDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar as fotos do Ateliê. A conta não foi excluída; tente de novo com internet.');
