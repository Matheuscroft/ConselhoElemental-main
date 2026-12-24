/**
 * A foto de um objeto consagrado (ADR-031, fase 3). Espaço privado `praticas` do servidor, na pasta da própria conta (migração
 * `consagrados`); o nome é neutro, como o das tabelas. O objeto guarda só `foto:<pasta>/<arquivo>`. Foto redesenhada no aparelho (sem
 * local), nome sorteado e endereço temporário. A cópia de segurança e a exportação não levam as fotos, como no Bestiário.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';
import { PREFIXO_DA_FOTO } from '../leitura/livros';

const BALDE = 'praticas', LADO = 1600, BYTES = 1_048_576, VALIDADE_S = 3600;
export const ehFotoDoObjeto = (arquivo: string) => arquivo.startsWith(PREFIXO_DA_FOTO);
const enderecos = new Map<string, { url: string; ate: number }>();

export const reduzirFotoDoObjeto = (arquivo: Blob) => reduzirFoto(arquivo, LADO, BYTES);

export async function enviarFotoDoObjeto(cliente: ClienteDeArquivos, userId: string, foto: Blob): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, foto, { contentType: 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar a foto. Confira a internet e tente de novo.');
  return PREFIXO_DA_FOTO + caminho;
}

export async function urlDaFotoDoObjeto(cliente: ClienteDeArquivos, foto: string, agora = Date.now()): Promise<string | null> {
  if (!ehFotoDoObjeto(foto)) return null;
  const guardado = enderecos.get(foto);
  if (guardado && guardado.ate > agora) return guardado.url;
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(foto.slice(PREFIXO_DA_FOTO.length), VALIDADE_S);
  if (!data?.signedUrl) return null;
  enderecos.set(foto, { url: data.signedUrl, ate: agora + (VALIDADE_S - 60) * 1000 });
  return data.signedUrl;
}

export async function apagarFotosDosObjetos(cliente: ClienteDeArquivos, arquivos: readonly string[]): Promise<void> {
  const fotos = arquivos.filter(ehFotoDoObjeto);
  for (const foto of fotos) enderecos.delete(foto);
  if (fotos.length) await cliente.storage.from(BALDE).remove(fotos.map(foto => foto.slice(PREFIXO_DA_FOTO.length)));
}

export const apagarFotosDosObjetosDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar as fotos dos objetos. A conta não foi excluída; tente de novo com internet.');
