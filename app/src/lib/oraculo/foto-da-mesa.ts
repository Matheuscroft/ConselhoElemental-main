/**
 * Foto da mesa (ADR-014, fase 4; Matheus, 14/12/2026: "deixar no aparelho por enquanto"). Uma foto por leitura física,
 * guardada só neste aparelho, no IndexedDB, como os Momentos: não vai para a conta, não sincroniza e não entra na cópia
 * de segurança. O original não fica: só uma cópia WebP com o lado maior de 1600 px, que também perde os dados
 * escondidos da imagem, como o local. Excluir a conta apaga o banco junto com os outros (`deleteLocalDatabases`).
 */
import { BYTES_MAXIMOS, TIPOS_ACEITOS, caberEm } from '@/lib/momentos/momento';

const BANCO = 'ce-oraculo';
const LOJA = 'fotos-da-mesa';
const VERSAO = 1;
export const LADO_DA_FOTO = 1600;

export interface FotoDaMesa { leitura: string; imagem: Blob; largura: number; altura: number; guardadaEm: number }
export type RecusaDaFoto = 'tipo' | 'tamanho';
export type FalhaDaFoto = RecusaDaFoto | 'indisponivel' | 'espaco' | 'falha';

export const MENSAGEM_DA_FOTO: Record<FalhaDaFoto, string> = {
  tipo: 'Não consegui ler essa imagem. Tente uma foto em JPEG, PNG, WebP ou HEIC.',
  tamanho: 'A foto passa de 25 MB. Tente uma menor.',
  indisponivel: 'Este navegador não guarda fotos no aparelho.',
  espaco: 'Falta espaço no aparelho para guardar a foto.',
  falha: 'Não consegui guardar a foto. Tente de novo.',
};

/** Confere antes de abrir a imagem: o tipo (quando o aparelho diz) e o tamanho. */
export function recusarFoto(arquivo: { type: string; size: number }): RecusaDaFoto | null {
  if (arquivo.type && !(TIPOS_ACEITOS as readonly string[]).includes(arquivo.type)) return 'tipo';
  if (arquivo.size > BYTES_MAXIMOS) return 'tamanho';
  return null;
}

export const fotosDisponiveis = (): boolean => typeof indexedDB !== 'undefined' && typeof createImageBitmap === 'function';

let conexao: Promise<IDBDatabase> | null = null;
function abrir(): Promise<IDBDatabase> {
  if (conexao) return conexao;
  conexao = new Promise((resolve, reject) => {
    const pedido = indexedDB.open(BANCO, VERSAO);
    pedido.onupgradeneeded = () => { if (!pedido.result.objectStoreNames.contains(LOJA)) pedido.result.createObjectStore(LOJA, { keyPath: 'leitura' }); };
    pedido.onsuccess = () => {
      // Excluir a conta apaga o banco: a conexão aberta cede e a próxima abre de novo.
      pedido.result.onversionchange = () => { pedido.result.close(); conexao = null; };
      resolve(pedido.result);
    };
    pedido.onerror = () => reject(pedido.error);
  });
  conexao.catch(() => { conexao = null; });
  return conexao;
}
async function naLoja<T>(modo: IDBTransactionMode, acao: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const banco = await abrir();
  return new Promise<T>((resolve, reject) => {
    const pedido = acao(banco.transaction(LOJA, modo).objectStore(LOJA));
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

async function reduzir(fonte: ImageBitmap): Promise<Blob> {
  const { largura, altura } = caberEm({ largura: fonte.width, altura: fonte.height }, LADO_DA_FOTO);
  const tela = document.createElement('canvas');
  tela.width = largura; tela.height = altura;
  const contexto = tela.getContext('2d');
  if (!contexto) throw new Error('sem contexto 2d');
  contexto.drawImage(fonte, 0, 0, largura, altura);
  return new Promise<Blob>((resolve, reject) => tela.toBlob(blob => blob ? resolve(blob) : reject(new Error('sem imagem')), 'image/webp', 0.82));
}

/** Guarda (ou troca) a foto da leitura. */
export async function guardarFoto(leitura: string, arquivo: Blob): Promise<{ ok: true; foto: FotoDaMesa } | { ok: false; motivo: FalhaDaFoto }> {
  const recusa = recusarFoto(arquivo);
  if (recusa) return { ok: false, motivo: recusa };
  if (!fotosDisponiveis()) return { ok: false, motivo: 'indisponivel' };
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' }); } catch { return { ok: false, motivo: 'tipo' }; }
  try {
    const imagem = await reduzir(bitmap);
    const { largura, altura } = caberEm({ largura: bitmap.width, altura: bitmap.height }, LADO_DA_FOTO);
    const foto: FotoDaMesa = { leitura, imagem, largura, altura, guardadaEm: Date.now() };
    await naLoja('readwrite', loja => loja.put(foto));
    return { ok: true, foto };
  } catch (erro) {
    return { ok: false, motivo: (erro as DOMException | null)?.name === 'QuotaExceededError' ? 'espaco' : 'falha' };
  } finally { bitmap.close(); }
}

export async function lerFoto(leitura: string): Promise<FotoDaMesa | null> {
  if (!fotosDisponiveis()) return null;
  try { return (await naLoja<FotoDaMesa | undefined>('readonly', loja => loja.get(leitura))) ?? null; } catch { return null; }
}

export async function apagarFoto(leitura: string): Promise<void> {
  if (!fotosDisponiveis()) return;
  try { await naLoja('readwrite', loja => loja.delete(leitura)); } catch { /* sem foto, nada a apagar */ }
}

/** "Apagar todo o diário" leva as fotos junto. */
export async function apagarTodasAsFotos(): Promise<void> {
  if (!fotosDisponiveis()) return;
  try { await naLoja('readwrite', loja => loja.clear()); } catch { /* idem */ }
}
