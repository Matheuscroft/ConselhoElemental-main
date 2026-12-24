/**
 * Fotos e PDF dos documentos (ADR-033): espaço privado `documentos` do servidor, na pasta da própria conta (migração
 * `arquivos_dos_documentos`). O documento guarda só `documentos:<conta>/<id>.jpg` ou `.pdf`, com nome sorteado. A cópia de segurança
 * não leva os arquivos. Mesmo padrão da Enfermaria e da Morada.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';

const BALDE = 'documentos';
const PREFIXO = 'documentos:';
const BYTES_DO_PDF = 5 * 1024 * 1024, LADO = 2400, BYTES_DA_FOTO = 2_500_000, VALIDADE_S = 600;

export type TipoDeArquivo = 'foto' | 'pdf';
export const tipoDoArquivo = (arquivo: string): TipoDeArquivo => arquivo.endsWith('.pdf') ? 'pdf' : 'foto';
export const ehArquivoDeDocumento = (arquivo: string) => arquivo.startsWith(PREFIXO);

/** Foto redesenhada (o que tira o local e outros dados escondidos) ou o PDF como veio, se couber. */
export async function prepararArquivo(arquivo: File): Promise<{ conteudo: Blob; tipo: TipoDeArquivo }> {
  if (arquivo.type === 'application/pdf' || arquivo.name.toLowerCase().endsWith('.pdf')) {
    if (arquivo.size > BYTES_DO_PDF) throw new Error('Esse PDF passa de 5 MB. Tente uma versão menor ou uma foto.');
    return { conteudo: arquivo, tipo: 'pdf' };
  }
  if (arquivo.type && !arquivo.type.startsWith('image/')) throw new Error('Junte uma foto ou um PDF.');
  return { conteudo: await reduzirFoto(arquivo, LADO, BYTES_DA_FOTO), tipo: 'foto' };
}

export async function enviarArquivo(cliente: ClienteDeArquivos, userId: string, conteudo: Blob, tipo: TipoDeArquivo): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.${tipo === 'pdf' ? 'pdf' : 'jpg'}`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, conteudo, { contentType: tipo === 'pdf' ? 'application/pdf' : 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar o arquivo. Confira a internet e tente de novo.');
  return PREFIXO + caminho;
}

/** Um endereço temporário (10 minutos) para ver o arquivo, ou `null`. */
export async function urlDoArquivo(cliente: ClienteDeArquivos, arquivo: string): Promise<string | null> {
  if (!ehArquivoDeDocumento(arquivo)) return null;
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(arquivo.slice(PREFIXO.length), VALIDADE_S);
  return data?.signedUrl ?? null;
}

export async function apagarArquivosDeDocumento(cliente: ClienteDeArquivos, arquivos: readonly string[]): Promise<void> {
  const caminhos = arquivos.filter(ehArquivoDeDocumento).map(arquivo => arquivo.slice(PREFIXO.length));
  if (caminhos.length) await cliente.storage.from(BALDE).remove(caminhos);
}

export const apagarArquivosDosDocumentosDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar os arquivos dos documentos. A conta não foi excluída; tente de novo com internet.');
