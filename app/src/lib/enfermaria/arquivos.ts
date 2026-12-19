/**
 * Fotos e PDF da Enfermaria (ADR-020, fase 2): espaço privado `saude` do servidor, na pasta da própria conta
 * (migração `arquivos_da_saude`). O registro guarda só `arquivo:<conta>/<id>.jpg` ou `.pdf`; o nome do arquivo é
 * um número sorteado, nunca o nome do exame ou do remédio. A cópia de segurança e a exportação não levam os arquivos.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';

const BALDE = 'saude';
export const PREFIXO_DO_ARQUIVO = 'arquivo:';
/** O limite do servidor. A foto é reduzida bem abaixo disso; o PDF vai como está. */
export const BYTES_DO_ARQUIVO = 5 * 1024 * 1024;
/** Lado maior e peso da foto: dá para ler uma receita ou um laudo. */
const LADO = 2000, BYTES_DA_FOTO = 2_000_000, VALIDADE_S = 600;

export type TipoDeArquivo = 'foto' | 'pdf';
export const tipoDoArquivo = (arquivo: string): TipoDeArquivo => arquivo.endsWith('.pdf') ? 'pdf' : 'foto';
export const ehArquivoDaSaude = (arquivo: string) => arquivo.startsWith(PREFIXO_DO_ARQUIVO);

/** Foto reduzida (o redesenho tira o local e outros dados escondidos) ou o PDF, se couber. */
export async function prepararArquivo(arquivo: File): Promise<{ conteudo: Blob; tipo: TipoDeArquivo }> {
  if (arquivo.type === 'application/pdf' || arquivo.name.toLowerCase().endsWith('.pdf')) {
    if (arquivo.size > BYTES_DO_ARQUIVO) throw new Error('Esse PDF passa de 5 MB. Tente uma versão menor ou uma foto.');
    return { conteudo: arquivo, tipo: 'pdf' };
  }
  if (arquivo.type && !arquivo.type.startsWith('image/')) throw new Error('Junte uma foto ou um PDF.');
  return { conteudo: await reduzirFoto(arquivo, LADO, BYTES_DA_FOTO), tipo: 'foto' };
}

export async function enviarArquivo(cliente: ClienteDeArquivos, userId: string, conteudo: Blob, tipo: TipoDeArquivo): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.${tipo === 'pdf' ? 'pdf' : 'jpg'}`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, conteudo, { contentType: tipo === 'pdf' ? 'application/pdf' : 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar o arquivo. Confira a internet e tente de novo.');
  return PREFIXO_DO_ARQUIVO + caminho;
}

/** Um endereço temporário (10 minutos) para ver o arquivo, ou `null`. */
export async function urlDoArquivo(cliente: ClienteDeArquivos, arquivo: string): Promise<string | null> {
  if (!ehArquivoDaSaude(arquivo)) return null;
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(arquivo.slice(PREFIXO_DO_ARQUIVO.length), VALIDADE_S);
  return data?.signedUrl ?? null;
}

export async function apagarArquivos(cliente: ClienteDeArquivos, arquivos: readonly string[]): Promise<void> {
  const caminhos = arquivos.filter(ehArquivoDaSaude).map(arquivo => arquivo.slice(PREFIXO_DO_ARQUIVO.length));
  if (caminhos.length) await cliente.storage.from(BALDE).remove(caminhos);
}

export const apagarArquivosDaSaudeDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar as fotos e PDF da Enfermaria. A conta não foi excluída; tente de novo com internet.');
