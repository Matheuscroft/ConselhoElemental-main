/**
 * Módulo Laços (ADR-019). `lacosItens` guarda pessoas e grupos (`bond_items`); `lacosMomentos`, o que se combina e o que
 * acontece (`bond_records`). Puro: sem loja, armazenamento ou rede. Nada daqui dá pontos.
 */
export type Circulo = 'familia' | 'amor' | 'amigos' | 'outros' | 'bichos';
export type TipoDeMomento = 'role' | 'visita' | 'festa' | 'viagem' | 'ligacao' | 'mensagem';
export type SituacaoDoMomento = 'combinado' | 'aconteceu' | 'nao_rolou';
export type DiasDoRitmo = 7 | 14 | 30 | 90 | 180 | 365;
export type Ritmo = { dias: DiasDoRitmo; tipo: 'ver' | 'falar' } | null;

/** Dia e mês; o ano é opcional. */
export interface DataAnual { dia: number; mes: number; ano?: number }
export interface OutraData extends DataAnual { id: string; nome: string }

export interface Pessoa {
  id: string;
  kind: 'pessoa';
  apelido: string;
  circulo: Circulo;
  vinculo?: string;
  aniversario?: DataAnual;
  datas: OutraData[];
  lembrar: string[];
  ritmo: Ritmo;
  guardada: boolean;
  /** Resposta opcional do cadastro, para a conta do Faz tempo enquanto não há momento. Nunca aparece como fato. */
  ultimaVezInformada?: { resposta: 'mes' | 'meses' | 'ano'; em: string };
  /** Ideias de presente. */
  presentes?: Presente[];
  /** Só a referência à pessoa de Relações do Astrolábio; os dados de nascimento continuam lá. */
  astrolabioId?: string;
  /** "Hoje não": fica no registro, para valer nos outros aparelhos. */
  hojeNaoAte?: string;
}

export interface Grupo {
  id: string;
  kind: 'grupo';
  nome: string;
  simbolo: string;
  cor: string;
  membros: string[];
  lembrar: string[];
  ritmo: Ritmo;
  guardado?: boolean;
  hojeNaoAte?: string;
}

export interface Presente { id: string; texto: string; dado: boolean }

/** "Um dia a gente vai": lugar, filme, restaurante, viagem. */
export interface Ideia {
  id: string;
  kind: 'ideia';
  titulo: string;
  lugar?: string;
  pessoas: string[];
  /** O dia do rolê combinado a partir dela. */
  usadaEm?: string;
}

export type ItemDoLacos = Pessoa | Grupo | Ideia;

export interface Momento {
  id: string;
  kind: 'momento';
  tipo: TipoDeMomento;
  situacao: SituacaoDoMomento;
  /** AAAA-MM-DD */
  dia: string;
  hora?: string;
  lugar?: string;
  titulo?: string;
  nota?: string;
  pessoas: string[];
  grupoId?: string;
  /** Só nas festas. */
  convidados?: Convidado[];
  itens?: ItemDaFesta[];
  /** Ids de saídas do Cofre: o valor mora lá. */
  gastos?: string[];
}

export type RespostaDoConvite = 'convidei' | 'vai' | 'talvez' | 'nao';
/** Alguém do Laços (`pessoaId`) ou só um nome. */
export interface Convidado { id: string; pessoaId?: string; nome?: string; resposta: RespostaDoConvite }
export interface ItemDaFesta { id: string; texto: string; feito: boolean; encargoId?: string }

export const pessoasDe = (itens: readonly ItemDoLacos[]) => itens.filter((item): item is Pessoa => item.kind === 'pessoa');
export const gruposDe = (itens: readonly ItemDoLacos[]) => itens.filter((item): item is Grupo => item.kind === 'grupo');
export const ideiasDe = (itens: readonly ItemDoLacos[]) => itens.filter((item): item is Ideia => item.kind === 'ideia');

export const CIRCULOS: { id: Circulo; nome: string }[] = [
  { id: 'familia', nome: 'Família' },
  { id: 'amor', nome: 'Amor' },
  { id: 'amigos', nome: 'Amigos' },
  { id: 'outros', nome: 'Outros' },
  { id: 'bichos', nome: 'Bichos' },
];

export const TIPOS_DE_MOMENTO: Record<TipoDeMomento, string> = {
  role: 'Rolê', visita: 'Visita', festa: 'Festa', viagem: 'Viagem', ligacao: 'Ligação', mensagem: 'Mensagem',
};

export const RITMOS: { dias: DiasDoRitmo; nome: string }[] = [
  { dias: 7, nome: '1 semana' },
  { dias: 14, nome: '2 semanas' },
  { dias: 30, nome: '1 mês' },
  { dias: 90, nome: '3 meses' },
  { dias: 180, nome: '6 meses' },
  { dias: 365, nome: '1 ano' },
];

export const RITMO_SUGERIDO: Record<Circulo, Ritmo> = {
  familia: { dias: 14, tipo: 'falar' },
  amigos: { dias: 30, tipo: 'ver' },
  outros: { dias: 180, tipo: 'falar' },
  amor: null,
  bichos: null,
};

export function nomeDoRitmo(ritmo: Ritmo): string {
  if (!ritmo) return 'Sem ritmo';
  const nome = RITMOS.find(item => item.dias === ritmo.dias)?.nome ?? `${ritmo.dias} dias`;
  return `${ritmo.tipo === 'ver' ? 'Ver' : 'Falar'} a cada ${nome}`;
}
