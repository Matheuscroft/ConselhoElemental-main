/**
 * O retrato do personagem criado em 3D: uma foto sem fundo, tirada no próprio aparelho, que entra no lugar das imagens prontas.
 * Fica só neste aparelho (IndexedDB) e pode sumir sem perda: o perfil guarda as escolhas, e a foto é tirada de novo.
 * São duas: a de corpo inteiro e a de perto, que só o Espelho pede.
 * Não vai para a conta nem para a cópia de segurança. Sem 3D, ou se a foto falhar, valem as imagens aprovadas.
 */
import type { Foto, Plano } from '@/lib/personagem3d/foto';
import { temPlaca } from '@/lib/personagem3d/placa';
import type { Detalhes, Escolhas } from './personagem';

export type { Plano };

export type ComDetalhes = Escolhas & { detalhes?: Detalhes };
export interface Retrato { url: string; fechado: string; faixa: Foto['faixa']; olhos: Foto['olhos'] }
/** `fazendo`: a foto está a caminho. `null`: este personagem usa as imagens prontas. */
export type EstadoDoRetrato = Retrato | 'fazendo' | null;

const BANCO = 'ce-retrato', LOJA = 'fotos';
/** Sobe quando o desenho do 3D mudar de verdade: as fotos antigas deixam de valer. */
const EDICAO = 1;
/** De cada plano. */
const GUARDADAS = 3;
/** Depois disto a imagem pronta aparece no lugar vazio; a foto entra quando chegar. */
const PACIENCIA = 6000;

/** Estes só saem da pessoa viva que está na tela (`Figura`): aqui se mostra a foto guardada ou se espera por ela, sem prazo. */
const VIVOS: readonly Plano[] = ['acolhe', 'atenta'];
/** O chapéu fica de fora: ele ainda não existe em 3D. */
export function chaveDoRetrato({ forma, elemento, detalhes: d }: ComDetalhes, plano: Plano = 'corpo'): string | null {
  if (!d) return null;
  return [EDICAO, forma, elemento, d.rosto, d.pele, d.marca, d.corte, d.cabelo, d.barba, d.corDaBarba ?? '', d.olho, d.sobrancelha, d.oculos, d.altura, d.traje].join('|') + (plano === 'corpo' ? '' : `|${plano}`);
}

interface Linha extends Foto { chave: string; quando: number }
const pede = <T,>(p: IDBRequest<T>) => new Promise<T>((ok, falha) => { p.onsuccess = () => ok(p.result); p.onerror = () => falha(p.error); });
let conexao: Promise<IDBDatabase> | null = null;
function abre(): Promise<IDBDatabase> {
  conexao ??= new Promise<IDBDatabase>((ok, falha) => {
    const p = indexedDB.open(BANCO, 1);
    p.onupgradeneeded = () => p.result.createObjectStore(LOJA, { keyPath: 'chave' });
    // apagar a conta neste aparelho precisa poder fechar o banco
    p.onsuccess = () => { p.result.onversionchange = () => { p.result.close(); conexao = null; }; ok(p.result); };
    p.onerror = () => falha(p.error);
  }).catch((erro) => { conexao = null; throw erro; });
  return conexao;
}
const loja = async (modo: IDBTransactionMode) => (await abre()).transaction(LOJA, modo).objectStore(LOJA);

async function escreve(linha: Linha) {
  await pede((await loja('readwrite')).put(linha));
  const todas = await pede((await loja('readonly')).getAll()) as Linha[];
  const planoDe = (l: Linha) => /\|(perto|acolhe|atenta)$/.exec(l.chave)?.[1] ?? 'corpo';
  const deste = (l: Linha) => planoDe(l) === planoDe(linha);
  const velhas = todas.filter(deste).sort((a, b) => b.quando - a.quando).slice(GUARDADAS);
  if (velhas.length) { const l = await loja('readwrite'); velhas.forEach((v) => l.delete(v.chave)); }
}

const estados = new Map<string, EstadoDoRetrato>();
const ouvintes = new Set<() => void>();
export const ouveRetratos = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const estadoDoRetrato = (chave: string | null): EstadoDoRetrato => {
  if (!chave) return null;
  const estado = estados.get(chave);
  // `null` é resposta (sem foto neste aparelho); só `undefined` é espera
  return estado === undefined ? 'fazendo' : estado;
};

function muda(chave: string, estado: EstadoDoRetrato) { estados.set(chave, estado); ouvintes.forEach((f) => f()); }
const revela = (chave: string, f: Foto) => muda(chave, { url: URL.createObjectURL(f.aberto), fechado: URL.createObjectURL(f.fechado), faixa: f.faixa, olhos: f.olhos });

/** A foto tirada no fim da criação. Sem espaço no aparelho ela vale só para esta visita. */
export function guardaRetrato(chave: string, foto: Foto) {
  revela(chave, foto);
  void escreve({ ...foto, chave, quando: Date.now() }).catch(() => undefined);
}

/** A pessoa viva não pôde ser montada neste aparelho: a tela volta para a foto de corpo ou para as imagens prontas. */
export const desisteDoRetrato = (chave: string) => muda(chave, null);

let fila: Promise<void> = Promise.resolve();
const pedidos = new Map<string, Promise<void>>();
/** Garante a foto: a guardada, ou uma nova, uma de cada vez. */
export function garanteRetrato(mago: ComDetalhes, plano: Plano = 'corpo') {
  const chave = chaveDoRetrato(mago, plano);
  if (!chave || estados.has(chave)) return;
  estados.set(chave, 'fazendo');
  const espera = VIVOS.includes(plano) ? undefined : setTimeout(() => { if (estados.get(chave) === 'fazendo') muda(chave, null); }, PACIENCIA);
  fila = fila.then(async () => {
    // a foto tirada no fim da criação pode ter chegado antes da vez
    const agora = estados.get(chave);
    if (agora && agora !== 'fazendo') return;
    const linha = await loja('readonly').then((l) => pede(l.get(chave)) as Promise<Linha | undefined>).catch(() => undefined);
    if (linha) { revela(chave, linha); return; }
    if (VIVOS.includes(plano)) return;
    if (!temPlaca()) { muda(chave, null); return; }
    const { fotografaDe } = await import('@/lib/personagem3d/foto');
    guardaRetrato(chave, await fotografaDe(mago, plano));
  }).catch(() => muda(chave, null)).finally(() => clearTimeout(espera));
  pedidos.set(chave, fila);
}

/** A foto quando ela ficar pronta, sem a paciência de quem só mostra uma imagem. `null`: este aparelho não consegue tirá-la. */
export async function esperaRetrato(mago: ComDetalhes, plano: Plano): Promise<Retrato | null> {
  const chave = chaveDoRetrato(mago, plano);
  if (!chave) return null;
  garanteRetrato(mago, plano);
  await pedidos.get(chave);
  const estado = estados.get(chave);
  return estado && estado !== 'fazendo' ? estado : null;
}
