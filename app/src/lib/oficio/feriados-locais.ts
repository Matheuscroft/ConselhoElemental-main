/**
 * Feriados estaduais e municipais do Ofício (ADR-008, fase 2). A base vem de arquivos públicos servidos pelo próprio app
 * (`public/feriados/`, gerados por `npm run feriados:importar`): o app nunca consulta serviço de terceiros com a cidade da pessoa.
 * Os arquivos só têm dia e mês, que valem todo ano (os móveis, como Carnaval, o app já calcula). A base é incompleta: a pessoa
 * sempre pode cadastrar à mão o que faltar. Cada calendário carregado fica guardado neste aparelho para funcionar sem internet.
 */
import type { Feriado } from './feriados';

export interface FeriadoLocal { md: string; nome: string }
export interface CalendarioLocal { estado: FeriadoLocal[]; cidade: FeriadoLocal[] }
export interface Municipio { ibge: string; nome: string; uf: string }

const registro = new Map<string, CalendarioLocal>();
const ouvintes = new Set<() => void>();
let versao = 0;
const carregados = new Set<string>();

export const versaoDoCalendarioLocal = () => versao;
/** Avisa quem desenha (Ciclos, tela do Ofício) que o calendário mudou. */
export function aoMudarCalendarioLocal(ouvinte: () => void): () => void { ouvintes.add(ouvinte); return () => { ouvintes.delete(ouvinte); }; }
const mudou = () => { versao += 1; ouvintes.forEach(ouvinte => ouvinte()); };

const CHAVE = (ibge: string) => `oficio-feriados:${ibge}`;
/**
 * Os dados vão dentro do app, em pedaços carregados sob demanda (um por estado e a lista de municípios): chegam junto com o código,
 * sem pedir nada a ninguém e sem depender de arquivo solto no servidor.
 */
type ArquivoDoEstado = { default: { estado?: FeriadoLocal[]; cidades?: Record<string, FeriadoLocal[]> } };
const ESTADOS: Record<string, () => Promise<ArquivoDoEstado>> = {
  AC: () => import('@/data/feriados/AC.json'),
  AL: () => import('@/data/feriados/AL.json'),
  AM: () => import('@/data/feriados/AM.json'),
  AP: () => import('@/data/feriados/AP.json'),
  BA: () => import('@/data/feriados/BA.json'),
  CE: () => import('@/data/feriados/CE.json'),
  DF: () => import('@/data/feriados/DF.json'),
  ES: () => import('@/data/feriados/ES.json'),
  GO: () => import('@/data/feriados/GO.json'),
  MA: () => import('@/data/feriados/MA.json'),
  MG: () => import('@/data/feriados/MG.json'),
  MS: () => import('@/data/feriados/MS.json'),
  MT: () => import('@/data/feriados/MT.json'),
  PA: () => import('@/data/feriados/PA.json'),
  PB: () => import('@/data/feriados/PB.json'),
  PE: () => import('@/data/feriados/PE.json'),
  PI: () => import('@/data/feriados/PI.json'),
  PR: () => import('@/data/feriados/PR.json'),
  RJ: () => import('@/data/feriados/RJ.json'),
  RN: () => import('@/data/feriados/RN.json'),
  RO: () => import('@/data/feriados/RO.json'),
  RR: () => import('@/data/feriados/RR.json'),
  RS: () => import('@/data/feriados/RS.json'),
  SC: () => import('@/data/feriados/SC.json'),
  SE: () => import('@/data/feriados/SE.json'),
  SP: () => import('@/data/feriados/SP.json'),
  TO: () => import('@/data/feriados/TO.json'),
};
const listaDeMunicipios = () => import('@/data/feriados/municipios.json') as unknown as Promise<{ default: [string, string, string][] }>;
const guardado = (ibge: string): CalendarioLocal | null => {
  try {
    const bruto = typeof localStorage === 'undefined' ? null : localStorage.getItem(CHAVE(ibge));
    const dado = bruto ? JSON.parse(bruto) as CalendarioLocal : null;
    return dado && Array.isArray(dado.estado) && Array.isArray(dado.cidade) ? dado : null;
  } catch { return null; }
};

export function definirCalendarioLocal(ibge: string, calendario: CalendarioLocal, guardar = true) {
  registro.set(ibge, calendario);
  if (guardar) { try { if (typeof localStorage !== 'undefined') localStorage.setItem(CHAVE(ibge), JSON.stringify(calendario)); } catch { /* sem espaço: segue só na memória */ } }
  mudou();
}
export const calendarioLocalDe = (ibge: string | undefined): CalendarioLocal | null => {
  if (!ibge) return null;
  const pronto = registro.get(ibge);
  if (pronto) return pronto;
  const salvo = guardado(ibge);
  if (salvo) registro.set(ibge, salvo);
  return salvo;
};

/** O feriado estadual ou municipal de um dia `AAAA-MM-DD` na cidade, se houver (o da cidade vale antes do do estado). */
export function feriadoLocalDoDia(ibge: string | undefined, dia: string): Feriado | null {
  const calendario = calendarioLocalDe(ibge);
  if (!calendario) return null;
  const md = dia.slice(5);
  const daCidade = calendario.cidade.find(item => item.md === md);
  if (daCidade) return { dia, nome: daCidade.nome };
  const doEstado = calendario.estado.find(item => item.md === md);
  return doEstado ? { dia, nome: doEstado.nome } : null;
}

/** Os feriados locais de um ano, em ordem, para mostrar na tela. */
export function feriadosLocaisDoAno(ibge: string | undefined, ano: number): (Feriado & { origem: 'cidade' | 'estado' })[] {
  const calendario = calendarioLocalDe(ibge);
  if (!calendario) return [];
  const lista = [...calendario.estado.map(item => ({ ...item, origem: 'estado' as const })), ...calendario.cidade.map(item => ({ ...item, origem: 'cidade' as const }))];
  return lista.map(item => ({ dia: `${ano}-${item.md}`, nome: item.nome, origem: item.origem })).sort((a, b) => a.dia < b.dia ? -1 : 1);
}

/** Carrega o calendário da cidade (arquivo do estado) uma vez por sessão; sem rede, fica o que já estava guardado. */
export async function carregarCalendarioLocal(cidade: { ibge: string; uf: string }): Promise<void> {
  if (carregados.has(cidade.ibge)) return;
  carregados.add(cidade.ibge);
  try {
    const carregar = ESTADOS[cidade.uf.toUpperCase()];
    if (!carregar) throw new Error('estado desconhecido');
    const arquivo = (await carregar()).default;
    definirCalendarioLocal(cidade.ibge, { estado: arquivo.estado ?? [], cidade: arquivo.cidades?.[cidade.ibge] ?? [] });
  } catch { carregados.delete(cidade.ibge); }
}

let municipios: Promise<Municipio[]> | null = null;
const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Busca de município pelo nome (a lista dos 5.570 vem do próprio app e carrega na primeira busca). Falha se a lista não carregar. */
export async function buscarMunicipios(texto: string, limite = 8): Promise<Municipio[]> {
  const termo = semAcento(texto.trim());
  if (termo.length < 2) return [];
  municipios ??= listaDeMunicipios()
    .then(modulo => modulo.default.map(([ibge, nome, uf]) => ({ ibge, nome, uf }))).catch((falha: unknown) => { municipios = null; throw falha; });
  const lista = await municipios;
  const comeca = lista.filter(item => semAcento(item.nome).startsWith(termo)), contem = lista.filter(item => !semAcento(item.nome).startsWith(termo) && semAcento(item.nome).includes(termo));
  return [...comeca, ...contem].slice(0, limite);
}
