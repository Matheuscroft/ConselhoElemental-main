/**
 * Módulo Espelho (ADR-024): aparência e cuidado pessoal. `espelhoItens` guarda o que a pessoa configura (os interruptores da
 * primeira abertura, as manutenções e as rotinas), uma linha cada (`espelho_items`). A fase 1 não tem registros próprios: quando
 * foi feito cada cuidado vive nas conclusões do ciclo (a única fonte de "última vez"). Puro: sem loja, armazenamento ou rede.
 */
export const AREA_CUIDADO = 'area-cuidado-pessoal';
export const MODULO_DO_ESPELHO = 'modulo_espelho' as const;

/** As oito subáreas de Terra › Cuidado pessoal (ADR-024, "Área"). */
export const SUBAREA_CABELO = 'sub-cuidado-cabelo';
export const SUBAREA_BARBA = 'sub-cuidado-barba-pelos';
export const SUBAREA_PELE = 'sub-cuidado-pele';
export const SUBAREA_UNHAS = 'sub-cuidado-unhas';
export const SUBAREA_HIGIENE = 'sub-cuidado-higiene';
export const SUBAREA_MAQUIAGEM = 'sub-cuidado-maquiagem';
export const SUBAREA_ROUPAS = 'sub-cuidado-roupas-estilo';
export const SUBAREA_PERFUME = 'sub-cuidado-perfume';
export const SUBAREAS_DO_ESPELHO: readonly { id: string; nome: string }[] = [
  { id: SUBAREA_CABELO, nome: 'Cabelo' }, { id: SUBAREA_BARBA, nome: 'Barba e pelos' }, { id: SUBAREA_PELE, nome: 'Pele' }, { id: SUBAREA_UNHAS, nome: 'Unhas' },
  { id: SUBAREA_HIGIENE, nome: 'Higiene' }, { id: SUBAREA_MAQUIAGEM, nome: 'Maquiagem' }, { id: SUBAREA_ROUPAS, nome: 'Roupas e estilo' }, { id: SUBAREA_PERFUME, nome: 'Perfume' },
];
/** Onde um problema de saúde (acne, queda, micose) é da Enfermaria: o Espelho só aponta para lá (ADR-024). */
export const SUBAREAS_DA_ENFERMARIA: readonly string[] = [SUBAREA_CABELO, SUBAREA_BARBA, SUBAREA_PELE, SUBAREA_UNHAS];
export const nomeDaSubarea = (id: string) => SUBAREAS_DO_ESPELHO.find(item => item.id === id)?.nome ?? 'Cuidado pessoal';

/** Os interruptores da primeira abertura. Nada mais é perguntado, e o gênero nunca. */
export type InterruptorId = 'cabelo' | 'barba' | 'pele' | 'unhas' | 'pelos' | 'maquiagem' | 'roupas' | 'perfume';
export const INTERRUPTORES: readonly { id: InterruptorId; nome: string; dica: string }[] = [
  { id: 'cabelo', nome: 'Cabelo', dica: 'Corte, hidratação, tintura' },
  { id: 'barba', nome: 'Barba', dica: 'Aparar, desenhar, lâmina' },
  { id: 'pele', nome: 'Pele', dica: 'Rotina de manhã e de noite' },
  { id: 'unhas', nome: 'Unhas', dica: 'Mãos e pés' },
  { id: 'pelos', nome: 'Sobrancelha e pelos', dica: 'Sobrancelha, depilação' },
  { id: 'maquiagem', nome: 'Maquiagem', dica: 'Rotina e pincéis' },
  { id: 'roupas', nome: 'Roupas', dica: 'Guarda-roupa e looks' },
  { id: 'perfume', nome: 'Perfume', dica: 'Na prateleira' },
];
export type Interruptores = Record<InterruptorId, boolean>;
export const SEM_INTERRUPTORES: Interruptores = { cabelo: false, barba: false, pele: false, unhas: false, pelos: false, maquiagem: false, roupas: false, perfume: false };

export const ID_DOS_AJUSTES = 'espelho-ajustes';
/** Os ajustes do módulo: o que a pessoa ligou e a Lua. Um registro só; sem ele, é a primeira abertura. */
export interface AjustesDoEspelho {
  id: typeof ID_DOS_AJUSTES; kind: 'ajustes'; interruptores: Interruptores;
  /** A linha de tradição popular da Lua nos cuidados com o cabelo. Desligada por padrão; nunca muda um prazo. */
  lua: boolean; cadastro: string;
}

export type QuemFaz = 'casa' | 'profissional';
/** Uma manutenção: um ciclo "a cada N dias, contando da última vez" (ADR-009 §8). O profissional preferido vem da fase 2. */
export interface Manutencao {
  id: string; kind: 'manutencao'; /** O item do catálogo de onde veio; `outra` quando a pessoa criou. */ tipo: string; titulo: string; subarea: string; cadaDias: number;
  /** Quando foi feita pela última vez, antes de usar o app: só alimenta o relógio e a primeira data, não paga nada. */
  ultimaVez?: string; quem: QuemFaz; /** O profissional de sempre; o "Fui" já sugere ele. */ profissionalId?: string; arquivado?: boolean; cadastro: string;
}

/** Um passo de uma rotina. `minutos` é o tempo previsto, que o ciclo usa na régua dos Ciclos. */
export interface PassoDaRotina { titulo: string; minutos?: number }
export type AgendaDaRotina = { tipo: 'diaria' } | { tipo: 'semana'; dias: number[] };
export type PeriodoDaRotina = 'manha' | 'noite';
/** Uma rotina: um ciclo com passos (`childHabits`), criado pelo Espelho; os passos se ajustam também nos Ciclos. */
export interface Rotina {
  id: string; kind: 'rotina'; titulo: string; subarea: string; /** O modelo de que veio, se veio de um. */ modelo?: string; agenda: AgendaDaRotina; periodo?: PeriodoDaRotina;
  /** Passo (id do passo nos Ciclos) → item da Botica. O passo ligado não pontua aqui: quem paga é a dose, na Botica. */
  remedios?: Record<string, string>;
  arquivado?: boolean; cadastro: string;
}
export type FuncaoDoProfissional = 'barbeiro' | 'cabeleireiro' | 'manicure' | 'esteticista' | 'depiladora' | 'maquiador' | 'outro';
export const FUNCOES: ReadonlyArray<{ id: FuncaoDoProfissional; rotulo: string }> = [
  { id: 'cabeleireiro', rotulo: 'Cabeleireiro(a)' }, { id: 'barbeiro', rotulo: 'Barbeiro' }, { id: 'manicure', rotulo: 'Manicure' }, { id: 'esteticista', rotulo: 'Esteticista' },
  { id: 'depiladora', rotulo: 'Depilação' }, { id: 'maquiador', rotulo: 'Maquiagem' }, { id: 'outro', rotulo: 'Outro' },
];
export const rotuloDaFuncao = (id: FuncaoDoProfissional) => FUNCOES.find(item => item.id === id)?.rotulo ?? 'Outro';
/** Quem cuida de você: nome, lugar, contato e o que faz. O preço de referência é só uma lembrança, em centavos. Não paga nada. */
export interface Profissional {
  id: string; kind: 'profissional'; nome: string; funcao: FuncaoDoProfissional; lugar?: string; contato?: string; /** Centavos. */ preco?: number; arquivado?: boolean; cadastro: string;
}
/** Quantas fotos de cada tipo um serviço guarda. */
export const MAX_FOTOS = 3;
/**
 * Um serviço com profissional: o que foi feito, **o que você pediu**, quanto custou e como ficou, com a foto de referência e a do
 * resultado (referências `foto:<pasta>/<arquivo>` do espaço privado `espelho`). Nasce no "Fui" de uma manutenção com profissional, que é
 * quem paga (base 5, uma vez por dia); o serviço em si só registra. `noCofre` marca que o valor já foi para o Cofre.
 */
export interface Servico {
  id: string; kind: 'servico'; manutencaoId?: string; profissionalId?: string; dia: string; titulo: string; pedido?: string; /** Centavos. */ preco?: number; nota?: string;
  /** "O corte que deu certo": um por cuidado, fica no topo. */ estrela?: boolean; referencia?: string[]; resultado?: string[]; noCofre?: string; cadastro: string;
}
/** Um pote de um produto: quando foi aberto, quando acabou e, se a pessoa quiser, quanto custou. */
export interface Pote { id: string; aberto: string; acabou?: string; /** Centavos. */ preco?: number; noCofre?: string }
export type Funcionou = 'sim' | 'mais_ou_menos' | 'nao';
export const FUNCIONOU: ReadonlyArray<{ id: Funcionou; rotulo: string }> = [{ id: 'sim', rotulo: 'Sim' }, { id: 'mais_ou_menos', rotulo: 'Mais ou menos' }, { id: 'nao', rotulo: 'Não' }];
/** Um produto da prateleira (fase 3). Os potes moram nele: a duração real sai deles. Só registro, não paga. */
export interface Produto {
  id: string; kind: 'produto'; nome: string; tipo: string; /** Ativo principal, em texto livre. */ ativo?: string; validadeMeses?: number;
  /** Quanto a pessoa diz que um pote dura, em dias. */ duracaoDias?: number; potes: Pote[]; funcionou?: Funcionou; nota?: string;
  /** Está na lista de compras. */ naLista?: boolean; arquivado?: boolean; cadastro: string;
}
/** Uma peça do guarda-roupa (fase 4). Só registro, não paga. */
export interface Peca {
  id: string; kind: 'peca'; nome: string; categoria: string; cor?: string; estacao?: string; ocasiao?: string; onde?: string; compradaEm?: string; foto?: string;
  /** Doada, vendida ou guardada: fora das listas, o histórico fica. */ saida?: 'doada' | 'vendida' | 'guardada';
  /** O último encargo de costureira, lavanderia ou sapateiro. */ encargoId?: string; cadastro: string;
}
export interface Look { id: string; kind: 'look'; nome: string; pecaIds: string[]; foto?: string; cadastro: string }
/** O que vesti num dia (um registro por dia), com o rolê do Laços se a pessoa ligar. */
export interface Uso { id: string; kind: 'uso'; dia: string; pecaIds: string[]; ocasiao?: string; momentoId?: string; nota?: string }
export interface Desejo { id: string; kind: 'desejo'; nome: string; categoria: string; link?: string; /** Centavos. */ preco?: number; cadastro: string }
/** Uma foto de progresso (fase 5): o dia, o que mostra e o arquivo no espaço privado. Sem nota e sem legenda. */
export interface FotoDeProgresso { id: string; kind: 'progresso'; assunto: string; dia: string; foto: string; /** Instante do registro, para ordenar no mesmo dia. */ criada: string }
export type ItemDoEspelho = AjustesDoEspelho | Manutencao | Rotina | Profissional | Servico | Produto | Peca | Look | Uso | Desejo | FotoDeProgresso;
/** Se algum registro aponta para um arquivo no espaço privado. */
export const temFotos = (itens: readonly ItemDoEspelho[]) => itens.some(item =>
  item.kind === 'servico' ? !!(item.referencia?.length || item.resultado?.length) : !!('foto' in item && item.foto));
export const produtosDe = (itens: readonly ItemDoEspelho[]): Produto[] => itens.filter((item): item is Produto => item.kind === 'produto');
export const servicosDe = (itens: readonly ItemDoEspelho[], manutencaoId?: string): Servico[] =>
  itens.filter((item): item is Servico => item.kind === 'servico' && (manutencaoId === undefined || item.manutencaoId === manutencaoId))
    .sort((a, b) => Number(!!b.estrela) - Number(!!a.estrela) || b.dia.localeCompare(a.dia) || b.cadastro.localeCompare(a.cadastro));
export const profissionaisDe = (itens: readonly ItemDoEspelho[]): Profissional[] => itens.filter((item): item is Profissional => item.kind === 'profissional');
/** As fotos de um serviço, de referência e de resultado. */
export const fotosDoServico = (servico: Pick<Servico, 'referencia' | 'resultado'>): string[] => [...(servico.referencia ?? []), ...(servico.resultado ?? [])];

export const idDoCicloDaManutencao = (id: string) => `espelho-manutencao-${id}`;
export const idDoCicloDaRotina = (id: string) => `espelho-rotina-${id}`;
/** Limites de "a cada N dias" no motor dos Ciclos. */
export const MIN_DIAS = 2;
export const MAX_DIAS = 365;
