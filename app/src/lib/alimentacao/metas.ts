/**
 * Módulo Alimentação, o Caldeirão (ADR-011): perfil e metas de energia e macros. Puro: sem stores nem rede.
 * São estimativas de bem-estar, não dieta. Os números foram confirmados por Matheus em 10/12/2026.
 */
export type Sexo = 'masculino' | 'feminino' | 'nao_informar';
export type Atividade = 'sedentario' | 'leve' | 'moderado' | 'intenso' | 'muito_intenso';
export type Objetivo = 'perder' | 'recomposicao' | 'manter' | 'ganhar_massa' | 'ganhar_peso';

export const ATIVIDADES: ReadonlyArray<{ id: Atividade; nome: string; fator: number; texto: string }> = [
  { id: 'sedentario', nome: 'Sedentário', fator: 1.2, texto: 'Quase sem exercício; o dia é sentado.' },
  { id: 'leve', nome: 'Leve', fator: 1.375, texto: 'Exercício leve de 1 a 3 dias por semana.' },
  { id: 'moderado', nome: 'Moderado', fator: 1.55, texto: 'Exercício de 3 a 5 dias por semana.' },
  { id: 'intenso', nome: 'Intenso', fator: 1.725, texto: 'Exercício forte de 6 a 7 dias por semana.' },
  { id: 'muito_intenso', nome: 'Muito intenso', fator: 1.9, texto: 'Treino pesado ou trabalho físico todos os dias.' },
];

export const OBJETIVOS: ReadonlyArray<{ id: Objetivo; nome: string; ajuste: number; proteina: number }> = [
  { id: 'perder', nome: 'Perder gordura', ajuste: -0.2, proteina: 2.0 },
  { id: 'recomposicao', nome: 'Recomposição', ajuste: -0.1, proteina: 2.0 },
  { id: 'manter', nome: 'Manter', ajuste: 0, proteina: 1.4 },
  { id: 'ganhar_massa', nome: 'Ganhar massa', ajuste: 0.1, proteina: 1.8 },
  { id: 'ganhar_peso', nome: 'Ganhar peso', ajuste: 0.15, proteina: 1.6 },
];

export const LIMITES_DO_CORPO = {
  pesoMin: 20, pesoMax: 400, alturaMin: 80, alturaMax: 250, gorduraMin: 3, gorduraMax: 70,
  proteinaMin: 0.8, proteinaMax: 2.5, kcalMax: 8000,
} as const;
const IMC_BAIXO = 18.5;
const FRACAO_DE_GORDURA = 0.25, GORDURA_MINIMA_POR_KG = 0.6, FIBRA_POR_MIL = 14;
export const SODIO_DE_REFERENCIA_MG = 2000;

export interface Corpo { pesoKg?: number; alturaCm?: number; gorduraPct?: number; cinturaCm?: number }
export interface PerfilDeMeta {
  sexo?: Sexo; atividade?: Atividade; objetivo?: Objetivo; gestante?: boolean; lactante?: boolean;
  /** Ajuste à mão; nunca vale abaixo do gasto basal. */
  metaKcal?: number; proteinaPorKg?: number;
}
export interface Meta { kcal: number; proteina: number; carbo: number; gordura: number }
export interface MetaCompleta extends Meta {
  basal: number; gasto: number; fibra: number; objetivo: Objetivo;
  /** O limite do basal segurou a meta. */
  seguradaNoBasal: boolean;
  passos: Array<{ rotulo: string; valor: string }>;
}
export type ResultadoDaMeta =
  | { meta: MetaCompleta; falta: null; semMeta: null }
  | { meta: null; falta: string[]; semMeta: null }
  | { meta: null; falta: null; semMeta: 'menor' | 'gestante' | 'lactante' };

const positivo = (valor: number | undefined): valor is number => typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
const numero = (valor: number, casas = 0) => valor.toLocaleString('pt-BR', { maximumFractionDigits: casas });

export const imc = (pesoKg: number, alturaCm: number): number => Math.round(pesoKg / (alturaCm / 100) ** 2 * 10) / 10;
export function faixaDoImc(valor: number): string {
  return valor < IMC_BAIXO ? 'abaixo do peso' : valor < 25 ? 'peso normal' : valor < 30 ? 'sobrepeso' : 'obesidade';
}

/** Menores de 18, gestantes e lactantes registram o dia sem meta calculada (decisão 11). */
export function semMetaPor(idade: number | null, perfil: PerfilDeMeta): 'menor' | 'gestante' | 'lactante' | null {
  if (idade !== null && idade < 18) return 'menor';
  return perfil.gestante ? 'gestante' : perfil.lactante ? 'lactante' : null;
}

/** Com IMC abaixo de 18,5, nenhum objetivo que corte calorias (decisão 10). */
export function objetivosDisponiveis(corpo: Corpo): Objetivo[] {
  const baixo = positivo(corpo.pesoKg) && positivo(corpo.alturaCm) && imc(corpo.pesoKg, corpo.alturaCm) < IMC_BAIXO;
  return OBJETIVOS.filter(item => !baixo || item.ajuste >= 0).map(item => item.id);
}

export function calcularMeta(corpo: Corpo, perfil: PerfilDeMeta, idade: number | null): ResultadoDaMeta {
  const motivo = semMetaPor(idade, perfil);
  if (motivo) return { meta: null, falta: null, semMeta: motivo };
  const falta = [
    !positivo(corpo.pesoKg) && 'peso', !positivo(corpo.alturaCm) && 'altura', idade === null && 'data de nascimento',
    !perfil.atividade && 'nível de atividade', !perfil.objetivo && 'objetivo',
  ].filter((item): item is string => !!item);
  if (falta.length) return { meta: null, falta, semMeta: null };

  const peso = corpo.pesoKg!, altura = corpo.alturaCm!, anos = idade!;
  const atividade = ATIVIDADES.find(item => item.id === perfil.atividade)!;
  const objetivo = OBJETIVOS.find(item => item.id === (objetivosDisponiveis(corpo).includes(perfil.objetivo!) ? perfil.objetivo : 'manter'))!;
  const passos: MetaCompleta['passos'] = [];

  let basal: number;
  if (positivo(corpo.gorduraPct)) {
    const magra = peso * (1 - corpo.gorduraPct / 100);
    basal = Math.round(370 + 21.6 * magra);
    passos.push({ rotulo: `Gasto basal (Katch-McArdle): 370 + 21,6 × ${numero(magra, 1)} kg de massa magra`, valor: `${numero(basal)} kcal` });
  } else {
    const termo = perfil.sexo === 'masculino' ? 5 : perfil.sexo === 'feminino' ? -161 : -78;
    basal = Math.round(10 * peso + 6.25 * altura - 5 * anos + termo);
    passos.push({ rotulo: `Gasto basal (Mifflin-St Jeor): 10 × ${numero(peso, 1)} + 6,25 × ${numero(altura)} − 5 × ${anos} ${termo < 0 ? '−' : '+'} ${Math.abs(termo)}`, valor: `${numero(basal)} kcal` });
  }
  const gasto = Math.round(basal * atividade.fator);
  passos.push({ rotulo: `Gasto do dia: basal × ${numero(atividade.fator, 3)} (${atividade.nome.toLowerCase()})`, valor: `${numero(gasto)} kcal` });

  const manual = positivo(perfil.metaKcal) ? Math.min(LIMITES_DO_CORPO.kcalMax, Math.round(perfil.metaKcal)) : null;
  const calculada = Math.round(gasto * (1 + objetivo.ajuste));
  const desejada = manual ?? calculada;
  const kcal = Math.max(basal, desejada);
  const seguradaNoBasal = desejada < basal;
  passos.push({
    rotulo: manual !== null ? 'Meta definida por você' : `Objetivo ${objetivo.nome.toLowerCase()}: ${objetivo.ajuste > 0 ? '+' : objetivo.ajuste < 0 ? '−' : ''}${numero(Math.abs(objetivo.ajuste) * 100)}%`,
    valor: `${numero(desejada)} kcal`,
  });
  if (seguradaNoBasal) passos.push({ rotulo: 'A meta não fica abaixo do gasto basal', valor: `${numero(kcal)} kcal` });

  const porKg = Math.min(LIMITES_DO_CORPO.proteinaMax, Math.max(LIMITES_DO_CORPO.proteinaMin, perfil.proteinaPorKg ?? objetivo.proteina));
  const proteina = Math.round(porKg * peso);
  const gordura = Math.round(Math.max(kcal * FRACAO_DE_GORDURA / 9, peso * GORDURA_MINIMA_POR_KG));
  const carbo = Math.max(0, Math.round((kcal - proteina * 4 - gordura * 9) / 4));
  passos.push({ rotulo: `Proteína: ${numero(porKg, 2)} g por kg`, valor: `${numero(proteina)} g` });
  passos.push({ rotulo: 'Gordura: 25% das calorias, no mínimo 0,6 g por kg', valor: `${numero(gordura)} g` });
  passos.push({ rotulo: 'Carboidrato: o que sobra das calorias', valor: `${numero(carbo)} g` });

  return {
    meta: { kcal, proteina, carbo, gordura, basal, gasto, fibra: Math.round(kcal / 1000 * FIBRA_POR_MIL), objetivo: objetivo.id, seguradaNoBasal, passos },
    falta: null, semMeta: null,
  };
}
