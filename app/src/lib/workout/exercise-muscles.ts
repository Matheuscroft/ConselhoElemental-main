/**
 * Os músculos de um exercício: o perfil com pesos (ADR-021) e as regiões que a figura ilustrada sabe acender.
 * Só apresentação: não toca em pontuação.
 */
import type { MuscleGroupId } from '@/types/workout';
import { pesosDoCatalogo, type PesosDoExercicio } from './pesos-musculares';

export type RegiaoDaFigura =
  | 'peitoral' | 'costas' | 'ombros' | 'biceps' | 'triceps' | 'antebraco'
  | 'abdomen' | 'gluteos' | 'quadriceps' | 'posteriores' | 'panturrilha';

/** Músculo do cadastro -> região da figura. Quem não tem região visível (ex.: pescoço) fica de fora. */
export const REGIAO_DO_MUSCULO: Readonly<Record<string, RegiaoDaFigura>> = {
  chest: 'peitoral', upper_chest: 'peitoral', sternal_chest: 'peitoral',
  upper_back: 'costas', lats: 'costas', lower_back: 'costas', traps: 'costas', rhomboids: 'costas',
  shoulders: 'ombros', front_delts: 'ombros', side_delts: 'ombros', rear_delts: 'ombros',
  biceps: 'biceps', triceps: 'triceps', forearms: 'antebraco',
  core: 'abdomen', obliques: 'abdomen', abs: 'abdomen', serratus: 'abdomen',
  glutes: 'gluteos', adductors: 'quadriceps', abductors: 'gluteos', hip_flexors: 'quadriceps',
  quadriceps: 'quadriceps', hamstrings: 'posteriores', calves: 'panturrilha', tibialis: 'panturrilha',
};

type Fatia = { muscleId: string; percentage: number };

export interface ExercicioComMusculos {
  id?: string;
  legacyId?: string;
  family?: string;
  source?: string;
  primaryMuscles?: readonly string[];
  secondaryMuscles?: readonly string[];
  muscleDistribution?: readonly Fatia[];
}

/** A instância num treino ou numa sessão: a cópia da distribuição e o ajuste da pessoa. */
export interface InstanciaComMusculos {
  muscleDistribution?: readonly Fatia[];
  muscleDistributionOverride?: readonly Fatia[];
}

export interface MusculoComPeso { musculo: MuscleGroupId; peso: number }

export interface PerfilMuscular {
  /** Peso 1 (direto) ou 0,5 (indireto); os ids antigos `chest` e `shoulders` já vêm repartidos. */
  trabalha: readonly MusculoComPeso[];
  participa: readonly MuscleGroupId[];
  /** Só na yoga e na mobilidade: 1 (principal) ou 0,5 (também). */
  alonga: readonly MusculoComPeso[];
  origem: 'ajuste' | 'catalogo' | 'sessao' | 'exercicio' | 'nenhum';
}

/**
 * Os ids antigos se repartem nas partes, por uma proporção fixa: o peito inteiro pesa no esternal e metade no
 * superior (como no supino reto); o ombro inteiro pesa no anterior e metade no lateral e no posterior.
 */
const REPARTE: Readonly<Partial<Record<string, ReadonlyArray<[MuscleGroupId, number]>>>> = {
  chest: [['sternal_chest', 1], ['upper_chest', 0.5]],
  shoulders: [['front_delts', 1], ['side_delts', 0.5], ['rear_delts', 0.5]],
};

const MUSCULOS_CONHECIDOS: ReadonlySet<string> = new Set([
  'chest', 'upper_back', 'lats', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'obliques', 'glutes', 'quadriceps',
  'hamstrings', 'calves', 'tibialis', 'serratus', 'adductors', 'lower_back', 'upper_chest', 'sternal_chest', 'front_delts',
  'side_delts', 'rear_delts', 'hip_flexors',
]);

/** Soma pesos sem repetir músculo: vale o maior. */
function juntar(lista: ReadonlyArray<[string, number]>): MusculoComPeso[] {
  const pesos = new Map<MuscleGroupId, number>();
  for (const [id, peso] of lista) {
    if (!MUSCULOS_CONHECIDOS.has(id) || peso <= 0) continue;
    const partes = REPARTE[id] ?? [[id as MuscleGroupId, 1]];
    for (const [parte, fator] of partes) pesos.set(parte, Math.max(pesos.get(parte) ?? 0, peso * fator));
  }
  return [...pesos].map(([musculo, peso]) => ({ musculo, peso }));
}

const semRepetir = (ids: readonly string[], fora: readonly MusculoComPeso[]): MuscleGroupId[] =>
  [...new Set(juntar(ids.map(id => [id, 1])).map(m => m.musculo))].filter(m => !fora.some(f => f.musculo === m));

function doCatalogo(pesos: PesosDoExercicio): Omit<PerfilMuscular, 'origem'> {
  const trabalha = juntar([...pesos.direto.map((id): [string, number] => [id, 1]), ...(pesos.indireto ?? []).map((id): [string, number] => [id, 0.5])]);
  const alonga = juntar([...(pesos.alonga ?? []).map((id): [string, number] => [id, 1]), ...(pesos.alongaTambem ?? []).map((id): [string, number] => [id, 0.5])]);
  return { trabalha, participa: semRepetir(pesos.participa ?? [], trabalha), alonga };
}

/** Primários valem 1 e secundários 0,5: a mesma série fracionada, para o que a pessoa marcou. */
function dasMarcas(primarios: readonly string[], secundarios: readonly string[] = []): Omit<PerfilMuscular, 'origem'> {
  return { trabalha: juntar([...primarios.map((id): [string, number] => [id, 1]), ...secundarios.map((id): [string, number] => [id, 0.5])]), participa: [], alonga: [] };
}

/** Fatia que vale série inteira (a mesma régua que a figura e a Enfermaria usavam) e a que vale meia série. */
export const FATIA_DIRETA = 25;
export const FATIA_INDIRETA = 10;

/**
 * Uma distribuição em percentuais (o ajuste da pessoa, a cópia de um exercício criado por ela) lida como pesos:
 * de 25% para cima vale 1; de 10% a 25%, 0,5; abaixo disso, "também participa".
 */
function daDistribuicao(fatias: readonly Fatia[]): Omit<PerfilMuscular, 'origem'> {
  const validas = fatias.filter(f => f.percentage > 0 && MUSCULOS_CONHECIDOS.has(f.muscleId));
  const trabalha = juntar(validas.map(f => [f.muscleId, f.percentage >= FATIA_DIRETA ? 1 : f.percentage >= FATIA_INDIRETA ? 0.5 : 0]));
  return { trabalha, participa: semRepetir(validas.filter(f => f.percentage < FATIA_INDIRETA).map(f => f.muscleId), trabalha), alonga: [] };
}

/** Os pesos do catálogo, pelo id legível que o objeto tiver (`legacyId` no catálogo das telas, `id` nas constantes). */
export function pesosDoExercicio(ex: ExercicioComMusculos | undefined): PesosDoExercicio | undefined {
  if (!ex) return undefined;
  return pesosDoCatalogo(ex.legacyId, ex.family) ?? pesosDoCatalogo(ex.id, ex.family);
}

const vazio = (perfil: Omit<PerfilMuscular, 'origem'>) => !perfil.trabalha.length && !perfil.alonga.length && !perfil.participa.length;

/**
 * O perfil de um exercício, nesta ordem (ADR-021, item 4): o ajuste da pessoa; no catálogo, o perfil atual (e não a
 * cópia guardada); no exercício criado pela pessoa, a cópia da sessão e depois o perfil dele; sem nada, vazio.
 */
export function perfilDoExercicio(definicao?: ExercicioComMusculos, instancia?: InstanciaComMusculos): PerfilMuscular {
  if (instancia?.muscleDistributionOverride?.length) {
    const ajuste = daDistribuicao(instancia.muscleDistributionOverride);
    if (!vazio(ajuste)) return { ...ajuste, origem: 'ajuste' };
  }
  const pesos = pesosDoExercicio(definicao);
  if (pesos) return { ...doCatalogo(pesos), origem: 'catalogo' };
  const criadoPelaPessoa = !definicao || definicao.source === 'custom';
  const tentativas: Array<[PerfilMuscular['origem'], () => Omit<PerfilMuscular, 'origem'>]> = criadoPelaPessoa
    ? [['sessao', () => daDistribuicao(instancia?.muscleDistribution ?? [])],
      ['exercicio', () => dasMarcas(definicao?.primaryMuscles ?? [], definicao?.secondaryMuscles)],
      ['exercicio', () => daDistribuicao(definicao?.muscleDistribution ?? [])]]
    : [['catalogo', () => dasMarcas(definicao.primaryMuscles ?? [], definicao.secondaryMuscles)],
      ['catalogo', () => daDistribuicao(definicao.muscleDistribution ?? [])],
      ['sessao', () => daDistribuicao(instancia?.muscleDistribution ?? [])]];
  for (const [origem, perfil] of tentativas) {
    const achado = perfil();
    if (!vazio(achado)) return { ...achado, origem };
  }
  return { trabalha: [], participa: [], alonga: [], origem: 'nenhum' };
}

/** Os músculos de peso 1, que o lembrete da Enfermaria e a figura usam. */
export const musculosPrincipais = (perfil: PerfilMuscular): MuscleGroupId[] => perfil.trabalha.filter(m => m.peso >= 1).map(m => m.musculo);

/** Os pesos de trabalho como distribuição em percentuais (o que as barras e as cópias de treino guardam). */
export function distribuicaoDosPesos(pesos: PesosDoExercicio): Array<{ muscleId: MuscleGroupId; percentage: number }> {
  const perfil = doCatalogo(pesos);
  const base = perfil.trabalha.length ? perfil.trabalha : perfil.alonga;
  const total = base.reduce((soma, m) => soma + m.peso, 0);
  return total ? base.map(m => ({ muscleId: m.musculo, percentage: (m.peso / total) * 100 })) : [];
}

/** Regiões a acender, sem repetir: os músculos de peso 1; sem eles, os de 0,5; numa postura só de alongar, o alongado. */
export function regioesDoExercicio(ex: ExercicioComMusculos): RegiaoDaFigura[] {
  const perfil = perfilDoExercicio(ex);
  const principais = musculosPrincipais(perfil);
  const ids = principais.length ? principais
    : perfil.trabalha.length ? perfil.trabalha.map(m => m.musculo)
    : perfil.alonga.filter(m => m.peso >= 1).map(m => m.musculo);
  const saida: RegiaoDaFigura[] = [];
  for (const id of ids) {
    const regiao = REGIAO_DO_MUSCULO[id];
    if (regiao && !saida.includes(regiao)) saida.push(regiao);
  }
  return saida;
}
