/**
 * Módulo Bestiário (ADR-030): os animais de estimação. `bestiarioItens` guarda o que se cadastra (a ficha do bicho, a rotina e os
 * cuidados, `pet_items`); `bestiarioRegistros`, o que acontece (rotina marcada, vacinas, consultas e peso, `pet_records`).
 *
 * O bicho é a mesma pessoa do círculo Bichos do Laços: apelido, datas, "para lembrar" e guardado moram lá. A ficha tem o id da
 * pessoa, para dois aparelhos não criarem duas, e uma cópia do apelido, para não ficar órfã se o Laços for apagado. Puro.
 */
import { pessoasDe, type DataAnual, type ItemDoLacos, type Pessoa } from '../lacos/tipos';

export const MODULO_DO_BESTIARIO = 'modulo_bestiario' as const;
export const AREA_DO_BESTIARIO = 'area-familia';
export const SUBAREA_DO_BESTIARIO = 'sub-familia-animal-estimacao';
/** A rotina do dia é um ciclo só, com um ou com cinco bichos; cada cuidado "a cada N" tem o seu. */
export const CICLO_DA_ROTINA = 'bestiario-rotina';
export const REF_DA_ROTINA = 'rotina';
export const idDoCicloDoBicho = (cuidadoId: string) => `bestiario-cuidado:${cuidadoId}`;

export type Especie = 'cachorro' | 'gato' | 'ave' | 'peixe' | 'roedor' | 'reptil' | 'outro';
export type TipoDaRotina = 'comida' | 'agua' | 'passeio' | 'areia' | 'limpeza' | 'brincar' | 'escovar' | 'remedio' | 'proprio';
export type Sexo = 'femea' | 'macho';
export type QuemCuidou = 'eu' | 'outra';

export interface FichaDoBicho {
  id: string; kind: 'bicho';
  /** Cópia do Laços. */ apelido: string;
  especie?: Especie; raca?: string; sexo?: Sexo; castrado?: boolean; veterinario?: string; ondeFica?: string;
  /** O que já foi aplicado aqui: a rotina e os cuidados estão parados. Quem manda é o Laços. */ guardado?: boolean;
  cadastro: string;
}
/**
 * Um item da rotina vale de `desde` a `ate`. Mudar as vezes ou os dias fecha a versão antiga e abre outra: o que já passou não muda.
 * `comeco` e `fim` são do remédio (ou de qualquer item com prazo).
 */
export interface ItemDaRotina {
  id: string; kind: 'rotina'; paiId: string; tipo: TipoDaRotina; titulo: string; vezes: number;
  /** 0 = domingo. Sem isto, todos os dias. */ dias?: number[];
  comeco?: string; fim?: string; desde: string; ate?: string;
  /** Fechado porque o bicho foi guardado: volta com ele. */ pausado?: boolean;
}
export interface CuidadoDoBicho { id: string; kind: 'cuidado'; paiId: string; titulo: string; cadaDias: number; /** Antes do app: só alimenta o relógio. */ ultimaVez?: string; cadastro: string }
export type ItemDoBestiario = FichaDoBicho | ItemDaRotina | CuidadoDoBicho;

export interface RegistroDaRotina { id: string; kind: 'feito'; /** O item da rotina. */ paiId: string; dia: string; vez: number; /** `treino`: o passeio contado no Treinos; resolve o item, mas não vale como feito aqui. */ quem: QuemCuidou | 'treino'; /** A sessão do Treinos, quando `quem` é `treino`. */ sessaoId?: string }
/** Uma dose tomada (`dia`), a próxima que o veterinário marcou, ou as duas. */
export interface Vacina { id: string; kind: 'vacina'; paiId: string; nome: string; dia?: string; proxima?: string; lote?: string; nota?: string; /** Centavos. */ valor?: number; /** O encargo da próxima dose. */ tarefaId?: string; /** O lançamento do Cofre com este valor. */ noCofre?: string }
export interface Consulta { id: string; kind: 'consulta'; paiId: string; dia: string; motivo: string; situacao: 'marcada' | 'aconteceu'; nota?: string; /** Centavos. */ valor?: number; tarefaId?: string; noCofre?: string }
export interface Peso { id: string; kind: 'peso'; paiId: string; dia: string; gramas: number }
/** Uma foto do bicho ou uma página da carteirinha. A mais nova do bicho é o retrato dele. */
export interface FotoGuardada { id: string; kind: 'foto'; paiId: string; dia: string; /** `foto:<pasta>/<arquivo>`, no espaço privado. */ foto: string; de: 'bicho' | 'carteirinha'; nota?: string }
export type RegistroDoBestiario = RegistroDaRotina | Vacina | Consulta | Peso | FotoGuardada;

export const idDoFeito = (itemId: string, dia: string, vez: number) => `${itemId}:${dia}:${vez}`;
export const idDoPeso = (bichoId: string, dia: string) => `peso:${bichoId}:${dia}`;

export const TIPOS_DA_ROTINA: readonly { id: TipoDaRotina; titulo: string }[] = [
  { id: 'comida', titulo: 'Comida' }, { id: 'agua', titulo: 'Água' }, { id: 'passeio', titulo: 'Passeio' }, { id: 'areia', titulo: 'Limpar a areia' },
  { id: 'limpeza', titulo: 'Limpar o espaço' }, { id: 'brincar', titulo: 'Brincar' }, { id: 'escovar', titulo: 'Escovar' }, { id: 'remedio', titulo: 'Remédio' },
];
interface Sugestao { tipo: TipoDaRotina; titulo?: string; vezes: number }
/** A espécie só sugere o começo da rotina: a pessoa marca o que usa e ajusta depois. */
export const ESPECIES: readonly { id: Especie; nome: string; rotina: readonly Sugestao[] }[] = [
  { id: 'cachorro', nome: 'Cachorro', rotina: [{ tipo: 'comida', vezes: 2 }, { tipo: 'agua', vezes: 1 }, { tipo: 'passeio', vezes: 1 }] },
  { id: 'gato', nome: 'Gato', rotina: [{ tipo: 'comida', vezes: 2 }, { tipo: 'agua', vezes: 1 }, { tipo: 'areia', vezes: 1 }, { tipo: 'brincar', vezes: 1 }] },
  { id: 'ave', nome: 'Ave', rotina: [{ tipo: 'comida', vezes: 1 }, { tipo: 'agua', vezes: 1 }, { tipo: 'limpeza', titulo: 'Limpar a gaiola', vezes: 1 }] },
  { id: 'peixe', nome: 'Peixe', rotina: [{ tipo: 'comida', vezes: 1 }] },
  { id: 'roedor', nome: 'Roedor', rotina: [{ tipo: 'comida', vezes: 1 }, { tipo: 'agua', vezes: 1 }, { tipo: 'limpeza', titulo: 'Limpar a gaiola', vezes: 1 }] },
  { id: 'reptil', nome: 'Réptil', rotina: [{ tipo: 'comida', vezes: 1 }, { tipo: 'agua', vezes: 1 }] },
  { id: 'outro', nome: 'Outro', rotina: [{ tipo: 'comida', vezes: 1 }, { tipo: 'agua', vezes: 1 }] },
];
/** Só os nomes: o intervalo é sempre da pessoa ou do veterinário. */
export const CUIDADOS_COMUNS: readonly string[] = ['Antipulgas', 'Vermífugo', 'Banho', 'Unhas'];

export const NOME_DA_CHEGADA = 'Dia em que chegou';

/** O bicho como a tela o vê: o que mora no Laços junto com a ficha daqui. */
export interface Bicho {
  id: string; apelido: string; guardado: boolean; /** Ainda está no Laços. */ noLacos: boolean;
  nascimento?: DataAnual; chegada?: DataAnual; lembrar: string[]; ficha?: FichaDoBicho;
}

export const fichasDe = (itens: readonly ItemDoBestiario[]) => itens.filter((item): item is FichaDoBicho => item.kind === 'bicho');
export const cuidadosDoBicho = (itens: readonly ItemDoBestiario[], bichoId?: string) => itens.filter((item): item is CuidadoDoBicho => item.kind === 'cuidado' && (!bichoId || item.paiId === bichoId));

const montar = (id: string, ficha: FichaDoBicho | undefined, pessoa: Pessoa | undefined): Bicho => ({
  id, apelido: pessoa?.apelido ?? ficha?.apelido ?? '', guardado: pessoa ? pessoa.guardada : !!ficha?.guardado, noLacos: !!pessoa,
  nascimento: pessoa?.aniversario, chegada: pessoa?.datas.find(data => data.nome === NOME_DA_CHEGADA), lembrar: pessoa?.lembrar ?? [], ficha,
});
/** Quem está no círculo Bichos, mesmo sem ficha, e quem tem ficha, mesmo que tenha saído do Laços. Em ordem alfabética. */
export function bichosDe(lacos: readonly ItemDoLacos[], itens: readonly ItemDoBestiario[]): Bicho[] {
  const fichas = new Map(fichasDe(itens).map(ficha => [ficha.id, ficha])), pessoas = new Map(pessoasDe(lacos).map(pessoa => [pessoa.id, pessoa]));
  const ids = new Set([...[...pessoas.values()].filter(pessoa => pessoa.circulo === 'bichos').map(pessoa => pessoa.id), ...fichas.keys()]);
  return [...ids].map(id => montar(id, fichas.get(id), pessoas.get(id))).sort((a, b) => a.apelido.localeCompare(b.apelido, 'pt-BR'));
}
