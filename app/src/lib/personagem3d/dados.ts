/**
 * Dados do personagem 3D: malha livre do rosto, tons de pele e trajes já caídos.
 * Ficam em /personagem/v1 e só são baixados quando alguém abre a criação. Conteúdo novo pede pasta nova (v2),
 * porque o service worker guarda estes arquivos.
 */
import { leManto, type Manto } from './manto';

export type NomeDoRosto = 'n5' | 'h6';
export type NomeDoTraje = 'calice' | 'gala';

export interface DadosDoRosto {
  info: any;
  pos: Float32Array;
  pisca: Float32Array;
}

interface Banco {
  indice: Uint16Array;
  uv: Float32Array;
  mascara: Uint8Array;
  olho: Uint16Array;
  rostos: Record<string, DadosDoRosto>;
  fotos: Record<string, string>;
}

const PASTA = '/personagem/v1/';
const TIPOS: Record<string, any> = { Uint8Array, Uint16Array, Float32Array };

const pedidos = new Map<string, Promise<unknown>>();
let guardado: Banco | null = null;

/** O que já foi baixado. O motor é síncrono: quem monta chama `carregaPessoa` antes. */
export function banco(): Banco {
  if (!guardado) throw new Error('Os dados do personagem ainda não chegaram.');
  return guardado;
}

/** Uma busca por arquivo; se ela falhar, a próxima tentativa baixa de novo. */
function umaVez<T>(chave: string, faz: () => Promise<T>): Promise<T> {
  const ja = pedidos.get(chave) as Promise<T> | undefined;
  if (ja) return ja;
  const p = faz().catch((erro) => {
    pedidos.delete(chave);
    throw erro;
  });
  pedidos.set(chave, p);
  return p;
}

async function baixa(arquivo: string): Promise<ArrayBuffer> {
  const r = await fetch(PASTA + arquivo);
  if (!r.ok) throw new Error(`Não foi possível baixar ${arquivo} (${r.status}).`);
  const b = await r.arrayBuffer();
  // página de erro com status 200 não é dado: todo arquivo começa com DMP1
  if (new DataView(b).getUint32(0, false) !== 0x444d5031) throw new Error(`O arquivo ${arquivo} veio trocado.`);
  return b;
}

function abre(b: ArrayBuffer): any {
  const n = new DataView(b).getUint32(4, true);
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n)));
  const saida: any = { ...cab };
  for (const [k, [onde, quantos, tipo]] of Object.entries<[number, number, string]>(cab.partes)) {
    saida[k] = new TIPOS[tipo](b, 8 + n + onde, quantos);
  }
  return saida;
}

const comum = () =>
  umaVez('comum', async () => {
    const d = abre(await baixa('comum.bin'));
    guardado = {
      indice: d.indice,
      uv: d.uv,
      mascara: d.mascara,
      olho: d.olho,
      rostos: {},
      fotos: { pele1: `${PASTA}pele1.jpg`, ret1: `${PASTA}ret1.jpg`, ret2: `${PASTA}ret2.jpg` },
    };
  });

const rosto = (nome: NomeDoRosto) =>
  umaVez(`rosto-${nome}`, async () => {
    const [b] = await Promise.all([baixa(`rosto-${nome}.bin`), comum()]);
    const d = abre(b);
    const pisca = new Float32Array(d.pos.length);
    d.piscaI.forEach((v: number, i: number) => {
      for (let k = 0; k < 3; k++) pisca[v * 3 + k] = d.piscaV[i * 3 + k];
    });
    banco().rostos[nome] = { info: d.info, pos: d.pos, pisca };
  });

const traje = (modelo: NomeDoTraje, corpo: NomeDoRosto) =>
  umaVez(`traje-${modelo}-${corpo}`, async () => leManto(await baixa(`traje-${modelo}-${corpo}.bin`)));

/** Baixa o que falta para montar esta pessoa e devolve o traje no corpo dela. */
export async function carregaPessoa(nome: NomeDoRosto, modelo: NomeDoTraje): Promise<Manto> {
  const [manto] = await Promise.all([traje(modelo, nome), rosto(nome)]);
  return manto;
}
