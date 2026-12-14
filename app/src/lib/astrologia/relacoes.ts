/**
 * Relações (ADR-013, fase 3): o mapa de outra pessoa e o encontro dele com o seu. Afinidades e tensões, nunca uma
 * nota de compatibilidade. São dados de nascimento de terceiros: ficam só na conta de quem cadastrou e não vão
 * para serviço externo nem para IA.
 */
import type { TipoDeAspecto } from './aspectos';
import { ASPECTOS } from './aspectos';
import { casaDe } from './casas';
import type { Mapa } from './mapa';
import { lerAstrologia, mapaPronto, type AstrologiaSettings } from './nascimento';
import { pontosNatais, type PontoNatal } from './transitos';
import { diferenca } from './zodiaco';

export const APELIDO_MAXIMO = 40;

export interface Pessoa extends AstrologiaSettings {
  id: string;
  apelido: string;
}

/** Só é uma pessoa o que tem apelido e dados suficientes para desenhar o mapa. */
export function lerPessoa(bruto: unknown): Pessoa | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const { id, apelido } = bruto as Record<string, unknown>;
  if (typeof id !== 'string' || !id || typeof apelido !== 'string' || !apelido.trim()) return null;
  const dados = lerAstrologia(bruto);
  return mapaPronto(dados, dados.nascimento) ? { ...dados, id, apelido: apelido.trim().slice(0, APELIDO_MAXIMO) } : null;
}

const PESSOAIS: readonly PontoNatal[] = ['sol', 'lua', 'mercurio', 'venus', 'marte', 'ascendente'];
const CENTRAIS: readonly PontoNatal[] = ['sol', 'lua', 'ascendente'];
const peso = (ponto: PontoNatal): number => CENTRAIS.includes(ponto) ? 3 : PESSOAIS.includes(ponto) || ponto === 'meioDoCeu' ? 2 : 1;

/** Mais justa que a do mapa: entre duas pessoas há muito mais pares. */
export const toleranciaDaRelacao = (tipo: TipoDeAspecto, a: PontoNatal, b: PontoNatal): number => {
  if (tipo === 'sextil') return 3;
  // Quíron e Lilith só contam de perto, mesmo com Sol, Lua ou Ascendente.
  if ([a, b].some(ponto => ponto === 'quiron' || ponto === 'lilith')) return 4;
  return CENTRAIS.includes(a) || CENTRAIS.includes(b) ? 6 : 4;
};

export interface Ligacao {
  meu: PontoNatal;
  dele: PontoNatal;
  tipo: TipoDeAspecto;
  orbe: number;
}
export interface Comparacao {
  afinidades: Ligacao[];
  encontros: Ligacao[];
  tensoes: Ligacao[];
}

/**
 * Os aspectos entre os pontos dos dois mapas. Pares em que os dois lados são astros lentos ficam de fora: valem para
 * quem nasceu na mesma época, não para este encontro. Sem a hora de um lado, a Lua, o Ascendente e o Meio do Céu
 * desse lado não entram.
 */
export function compararMapas(meu: Mapa, outro: Mapa): Comparacao {
  const ligacoes: Ligacao[] = [];
  for (const a of pontosNatais(meu)) {
    for (const b of pontosNatais(outro)) {
      if (!PESSOAIS.includes(a.id) && !PESSOAIS.includes(b.id)) continue;
      const separacao = Math.abs(diferenca(a.longitude, b.longitude));
      for (const tipo of Object.keys(ASPECTOS) as TipoDeAspecto[]) {
        const orbe = Math.abs(separacao - ASPECTOS[tipo].angulo);
        if (orbe <= toleranciaDaRelacao(tipo, a.id, b.id)) ligacoes.push({ meu: a.id, dele: b.id, tipo, orbe });
      }
    }
  }
  ligacoes.sort((x, y) => (peso(y.meu) + peso(y.dele)) - (peso(x.meu) + peso(x.dele)) || x.orbe - y.orbe);
  return {
    afinidades: ligacoes.filter(l => l.tipo === 'trigono' || l.tipo === 'sextil'),
    encontros: ligacoes.filter(l => l.tipo === 'conjuncao'),
    tensoes: ligacoes.filter(l => l.tipo === 'quadratura' || l.tipo === 'oposicao'),
  };
}

export interface Chegada { astro: 'sol' | 'lua' | 'venus' | 'marte'; casa: number }

/** Em que casas do anfitrião caem Sol, Lua, Vênus e Marte do visitante. Precisa da hora do anfitrião. */
export function chegadas(visitante: Mapa, anfitriao: Mapa): Chegada[] {
  if (!anfitriao.angulos) return [];
  const { cuspides } = anfitriao.angulos;
  return (['sol', 'lua', 'venus', 'marte'] as const)
    .filter(astro => astro !== 'lua' || visitante.angulos)
    .map(astro => ({ astro, casa: casaDe(visitante.astros.find(a => a.id === astro)!.longitude, cuspides) }));
}
