/**
 * Fotos e PDF da nota fiscal (ADR-026, fase 4): espaço privado `morada` do servidor, na pasta da própria conta (migração
 * `arquivos_da_morada`). O bem guarda só `morada:<conta>/<id>.jpg` ou `.pdf`; o nome do arquivo é um número sorteado, nunca o nome
 * do bem ou da loja. A cópia de segurança e a exportação não levam os arquivos. Mesmo padrão da Enfermaria.
 */
import { apagarPastaDaConta, reduzirFoto, type ClienteDeArquivos } from '../leitura/capa-foto';

const BALDE = 'morada';
export const PREFIXO_DA_NOTA = 'morada:';
export const BYTES_DA_NOTA = 5 * 1024 * 1024;
const LADO = 2000, BYTES_DA_FOTO = 2_000_000, VALIDADE_S = 600;

export type TipoDeNota = 'foto' | 'pdf';
export const tipoDaNota = (arquivo: string): TipoDeNota => arquivo.endsWith('.pdf') ? 'pdf' : 'foto';
export const ehNotaDaMorada = (arquivo: string) => arquivo.startsWith(PREFIXO_DA_NOTA);

/** Foto reduzida (o redesenho tira o local e outros dados escondidos) ou o PDF, se couber. */
export async function prepararNota(arquivo: File): Promise<{ conteudo: Blob; tipo: TipoDeNota }> {
  if (arquivo.type === 'application/pdf' || arquivo.name.toLowerCase().endsWith('.pdf')) {
    if (arquivo.size > BYTES_DA_NOTA) throw new Error('Esse PDF passa de 5 MB. Tente uma versão menor ou uma foto.');
    return { conteudo: arquivo, tipo: 'pdf' };
  }
  if (arquivo.type && !arquivo.type.startsWith('image/')) throw new Error('Junte uma foto ou um PDF.');
  return { conteudo: await reduzirFoto(arquivo, LADO, BYTES_DA_FOTO), tipo: 'foto' };
}

export async function enviarNota(cliente: ClienteDeArquivos, userId: string, conteudo: Blob, tipo: TipoDeNota): Promise<string> {
  const caminho = `${userId}/${crypto.randomUUID()}.${tipo === 'pdf' ? 'pdf' : 'jpg'}`;
  const { error } = await cliente.storage.from(BALDE).upload(caminho, conteudo, { contentType: tipo === 'pdf' ? 'application/pdf' : 'image/jpeg' });
  if (error) throw new Error('Não foi possível guardar o arquivo. Confira a internet e tente de novo.');
  return PREFIXO_DA_NOTA + caminho;
}

/** Um endereço temporário (10 minutos) para ver o arquivo, ou `null`. */
export async function urlDaNota(cliente: ClienteDeArquivos, arquivo: string): Promise<string | null> {
  if (!ehNotaDaMorada(arquivo)) return null;
  const { data } = await cliente.storage.from(BALDE).createSignedUrl(arquivo.slice(PREFIXO_DA_NOTA.length), VALIDADE_S);
  return data?.signedUrl ?? null;
}

export async function apagarNotas(cliente: ClienteDeArquivos, arquivos: readonly string[]): Promise<void> {
  const caminhos = arquivos.filter(ehNotaDaMorada).map(arquivo => arquivo.slice(PREFIXO_DA_NOTA.length));
  if (caminhos.length) await cliente.storage.from(BALDE).remove(caminhos);
}

export const apagarNotasDaMoradaDaConta = (cliente: ClienteDeArquivos, userId: string) =>
  apagarPastaDaConta(cliente, BALDE, userId, 'Não foi possível apagar as notas fiscais da Morada. A conta não foi excluída; tente de novo com internet.');
