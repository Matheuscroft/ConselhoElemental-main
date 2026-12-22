/**
 * Fotos do Espelho (ADR-024, fase 2): referência e resultado de um serviço. Espaço privado `espelho` do servidor, na pasta da própria
 * conta (migração `fotos_do_espelho`). O serviço guarda só `foto:<pasta>/<arquivo>`. Foto redesenhada no aparelho (sem local), nome
 * sorteado, endereço temporário. A cópia de segurança e a exportação não levam as fotos, como no Liceu.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';
import { PREFIXO_DA_FOTO } from '../leitura/livros';

export const BALDE_DO_ESPELHO = 'espelho';
/** Lado maior e peso: dá para ver o corte; o limite é o do servidor. */
const LADO = 1600, BYTES = 1_048_576, VALIDADE_S = 3600;

export const reduzirFotoDoEspelho = (arquivo: Blob) => reduzirFoto(arquivo, LADO, BYTES);

export async function enviarFotoDoEspelho(cliente: ClienteDeArquivos, userId: string, foto: Blob): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await cliente.storage.from(BALDE_DO_ESPELHO).upload(caminho, foto, { contentType: 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar a foto. Confira a internet e tente de novo.');
  return PREFIXO_DA_FOTO + caminho;
}

/** Um endereço temporário para mostrar a foto, ou `null`. */
export async function urlDaFotoDoEspelho(cliente: ClienteDeArquivos, foto: string): Promise<string | null> {
  const { data } = await cliente.storage.from(BALDE_DO_ESPELHO).createSignedUrl(foto.slice(PREFIXO_DA_FOTO.length), VALIDADE_S);
  return data?.signedUrl ?? null;
}

export async function apagarFotosDoEspelho(cliente: ClienteDeArquivos, fotos: readonly string[]): Promise<void> {
  if (fotos.length) await cliente.storage.from(BALDE_DO_ESPELHO).remove(fotos.map(foto => foto.slice(PREFIXO_DA_FOTO.length)));
}

export const apagarFotosDoEspelhoDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE_DO_ESPELHO, userId, 'Não foi possível apagar as fotos do Espelho. A conta não foi excluída; tente de novo com internet.');
