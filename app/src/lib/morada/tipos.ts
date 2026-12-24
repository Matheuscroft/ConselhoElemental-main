/**
 * Módulo Morada (ADR-026): a casa, o que a pessoa tem e a faxina. `moradaItens` guarda o que se cadastra (bens, cuidados e listas
 * de limpeza, uma linha cada, `home_items`); `moradaRegistros`, o que acontece (o histórico dos cuidados e as faxinas, que
 * crescem com o tempo, `home_records`). Puro: sem loja, armazenamento ou rede.
 */
export const AREA_CASA = 'area-casa';
export const SUBAREA_LIMPEZA = 'sub-casa-limpeza';
export const SUBAREA_MANUTENCAO = 'sub-casa-manutencao';
/** A Garagem (veículos) paga numa área própria de Terra (decisão de Matheus, 21/12/2026). */
export const AREA_VEICULOS = 'area-veiculos';
export const SUBAREA_VEICULOS = 'sub-veiculos-manutencao';
export type Esforco = 1 | 2 | 3 | 4 | 5;

/** Onde a lista de limpeza pode pagar: Limpeza por padrão, ou Organização. Jardinagem é do Jardim (ADR-029): só segue nas listas que já pagavam lá. */
export const SUBAREAS_DA_LISTA = [
  { id: SUBAREA_LIMPEZA, nome: 'Limpeza' }, { id: 'sub-casa-organizacao', nome: 'Organização' }, { id: 'sub-casa-jardinagem', nome: 'Jardinagem' },
] as const;

export type TipoDeBem = 'eletrodomestico' | 'ar-condicionado' | 'caixa-dagua' | 'filtro' | 'casa' | 'extintor' | 'carro' | 'moto' | 'bike' | 'patinete' | 'outro';
/** O que se mede no bem que anda ou trabalha: quilômetros ou horas de uso. */
export type UnidadeDeUso = 'km' | 'horas';
export const TIPOS_DE_VEICULO: readonly TipoDeBem[] = ['carro', 'moto', 'bike', 'patinete'];
export const ehVeiculo = (tipo: string): boolean => (TIPOS_DE_VEICULO as readonly string[]).includes(tipo);
export type QuemFez = 'eu' | 'profissional';

/** Um bem: algo que a pessoa tem e cuida. Veículos entram como tipo de bem na fase 3. */
/** O que se sabe da compra (fase 4). Tudo opcional; `notas` são fotos ou PDF da nota fiscal no espaço privado da conta. */
export interface FichaDoBem { compra?: string; /** Centavos. */ valor?: number; loja?: string; garantiaAte?: string; manual?: string; notas?: string[] }
export interface Bem {
  id: string; kind: 'bem'; nome: string; tipo: TipoDeBem; comodo?: string; marca?: string; modelo?: string; nota?: string; arquivado?: boolean; cadastro: string;
  ficha?: FichaDoBem;
  /** Se o bem tem prazo por uso: o que se mede. Veículo usa km por padrão. */
  unidade?: UnidadeDeUso;
}
/** Um cuidado: um ciclo "a cada N dias, da última vez" ligado ao bem (`paiId`). */
export interface Cuidado {
  id: string; kind: 'cuidado'; paiId: string; titulo: string; cadaDias: number;
  /** Quando foi feito pela última vez, antes de usar o app: só alimenta o relógio e a primeira data, não paga nada. */
  ultimaVez?: string; arquivado?: boolean; cadastro: string;
  /** Prazo por uso: "a cada 10.000 km". Vence pelo que vier primeiro, o tempo (`cadaDias`) ou o uso. */
  cadaUso?: number;
  /** A leitura (km ou horas) na última vez, antes de usar o app: só alimenta o relógio. */
  usoNaUltimaVez?: number;
}
/** Um item da lista. `cadaDias` é o ritmo próprio ("vidros a cada 30 dias"); sem ele, o item segue a lista. */
export interface ItemDaLista { id: string; titulo: string; cadaDias?: number }
/** O ritmo opcional de uma lista: dias da semana (0 = domingo) ou "a cada N dias, da última vez". */
export type RitmoDaLista = { tipo: 'semana'; dias: number[] } | { tipo: 'cada'; cadaDias: number };
export interface Lista {
  id: string; kind: 'lista'; titulo: string; comodo?: string; subarea: string; esforco: Esforco; itens: ItemDaLista[]; ritmo?: RitmoDaLista; arquivado?: boolean; cadastro: string;
}
/**
 * Um documento do veículo (IPVA, licenciamento, seguro, financiamento): vive como um encargo com data (`tarefaId`) e paga como
 * qualquer encargo. Ao pagar, a Garagem oferece renová-lo para o próximo vencimento, que cria o encargo seguinte.
 */
export interface Documento { id: string; kind: 'documento'; paiId: string; titulo: string; tarefaId?: string; arquivado?: boolean; cadastro: string }
/** Uma reforma (fase 5). `previsto` em centavos; `listaId` é a lista de materiais, que mora nas Listas. */
export interface Reforma { id: string; kind: 'reforma'; nome: string; comodo?: string; previsto?: number; prazo?: string; nota?: string; /** O dia em que acabou. */ terminou?: string; listaId?: string; cadastro: string }
export interface EtapaDaReforma { id: string; kind: 'etapa'; paiId: string; titulo: string; ordem: number; /** O dia em que ficou pronta. */ feita?: string; cadastro: string }
/** Um orçamento de um serviço ("Pintura"). Os do mesmo serviço se comparam, e só um deles é o escolhido. */
export interface Orcamento { id: string; kind: 'orcamento'; paiId: string; servico: string; quem: string; contato?: string; /** Centavos. */ valor: number; nota?: string; escolhido?: true; cadastro: string }
export type ItemDaMorada = Bem | Cuidado | Lista | Documento | Reforma | EtapaDaReforma | Orcamento;
export const DOCUMENTOS_DO_VEICULO: Readonly<Record<string, readonly string[]>> = {
  carro: ['IPVA', 'Licenciamento', 'Seguro', 'Financiamento'], moto: ['IPVA', 'Licenciamento', 'Seguro', 'Financiamento'], bike: ['Seguro'], patinete: ['Seguro'],
};
export const SUBAREA_DOCUMENTOS = 'sub-veiculos-documentos';

/** Uma conclusão de cuidado: quando, quem fez, quanto custou (em centavos) e a nota. O dia também fica no ciclo; aqui ficam os detalhes. */
export interface RegistroDeCuidado {
  id: string; kind: 'historico'; paiId: string; dia: string; quem: QuemFez; onde?: string; valor?: number; nota?: string;
  /** A leitura do bem (km ou horas) quando foi feito: zera a contagem por uso. */
  uso?: number;
  /** Id do lançamento do Cofre, se a pessoa mandou o valor para lá (não repete). */
  noCofre?: string;
}
/** Uma leitura de uso do bem (hodômetro, horas): um por dia (`<bem>:<dia>`). Não paga nada. */
export interface RegistroDeLeitura { id: string; kind: 'leitura'; paiId: string; dia: string; valor: number }
/** Uma faxina: o que foi marcado numa lista num dia. `minutos` é o do cronômetro; 0 é "sem cronômetro". `total` é quantos itens a lista tinha. */
export interface RegistroDeFaxina {
  id: string; kind: 'faxina'; paiId: string; dia: string; minutos: number; marcados: string[]; total: number;
}
/** Um gasto do veículo que não é um cuidado (o pagamento de um documento, uma multa, o estacionamento) ou de uma reforma: valor em centavos. */
export interface RegistroDeGasto { id: string; kind: 'gasto'; paiId: string; dia: string; valor: number; titulo: string; documentoId?: string; noCofre?: string }
/** A pedalada do Treinos atribuída a uma bike (só quando há mais de uma). `ref` é `<sessão>:<exercício>` no Treinos. */
export interface RegistroDePedalada { id: string; kind: 'pedalada'; paiId: string; dia: string; ref: string }
export type RegistroDaMorada = RegistroDeCuidado | RegistroDeFaxina | RegistroDeLeitura | RegistroDeGasto | RegistroDePedalada;

export const TIPOS_DE_BEM: readonly { id: TipoDeBem; nome: string; cuidados: readonly { titulo: string; cadaDias: number; cadaUso?: number }[] }[] = [
  { id: 'ar-condicionado', nome: 'Ar-condicionado', cuidados: [{ titulo: 'Limpar o filtro', cadaDias: 90 }, { titulo: 'Manutenção', cadaDias: 365 }] },
  { id: 'caixa-dagua', nome: 'Caixa d’água', cuidados: [{ titulo: 'Limpar a caixa d’água', cadaDias: 180 }] },
  { id: 'filtro', nome: 'Filtro de água', cuidados: [{ titulo: 'Trocar o refil', cadaDias: 180 }] },
  { id: 'extintor', nome: 'Extintor', cuidados: [{ titulo: 'Recarga', cadaDias: 365 }] },
  { id: 'eletrodomestico', nome: 'Eletrodoméstico', cuidados: [{ titulo: 'Limpeza e conferência', cadaDias: 180 }] },
  { id: 'casa', nome: 'Casa', cuidados: [{ titulo: 'Revisão geral', cadaDias: 365 }] },
  { id: 'carro', nome: 'Carro', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 365, cadaUso: 10000 }, { titulo: 'Rodízio e calibragem dos pneus', cadaDias: 180, cadaUso: 10000 }, { titulo: 'Revisão', cadaDias: 365, cadaUso: 10000 }, { titulo: 'Conferir os freios', cadaDias: 365, cadaUso: 20000 }] },
  { id: 'moto', nome: 'Moto', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 180, cadaUso: 3000 }, { titulo: 'Lubrificar a corrente', cadaDias: 30, cadaUso: 1000 }, { titulo: 'Revisão', cadaDias: 365, cadaUso: 10000 }] },
  { id: 'bike', nome: 'Bike', cuidados: [{ titulo: 'Lubrificar a corrente', cadaDias: 60, cadaUso: 300 }, { titulo: 'Calibrar os pneus', cadaDias: 14 }, { titulo: 'Revisão geral', cadaDias: 365 }] },
  { id: 'patinete', nome: 'Patinete', cuidados: [{ titulo: 'Calibrar os pneus', cadaDias: 30 }, { titulo: 'Revisão', cadaDias: 180 }] },
  { id: 'outro', nome: 'Outro', cuidados: [] },
];
export const tipoDeBem = (id: string) => TIPOS_DE_BEM.find(tipo => tipo.id === id) ?? TIPOS_DE_BEM[TIPOS_DE_BEM.length - 1];

/** Listas prontas por cômodo para começar; a pessoa edita ou monta as suas. O esforço é só a sugestão. */
export const MODELOS_DE_LISTA: readonly { id: string; titulo: string; comodo: string; esforco: Esforco; itens: readonly string[] }[] = [
  { id: 'banheiro', titulo: 'Faxina do banheiro', comodo: 'Banheiro', esforco: 2, itens: ['Esfregar o box', 'Lavar o vaso', 'Limpar a pia', 'Limpar o espelho', 'Passar pano no chão', 'Trocar as toalhas'] },
  { id: 'cozinha', titulo: 'Faxina da cozinha', comodo: 'Cozinha', esforco: 3, itens: ['Lavar a louça', 'Limpar o fogão', 'Limpar a pia', 'Limpar a bancada', 'Limpar o micro-ondas', 'Esvaziar o lixo', 'Passar pano no chão', 'Limpar por fora da geladeira'] },
  { id: 'quarto', titulo: 'Faxina do quarto', comodo: 'Quarto', esforco: 2, itens: ['Trocar a roupa de cama', 'Tirar o pó', 'Varrer ou aspirar', 'Passar pano no chão', 'Arrumar o guarda-roupa'] },
  { id: 'sala', titulo: 'Faxina da sala', comodo: 'Sala', esforco: 2, itens: ['Tirar o pó', 'Aspirar o sofá', 'Varrer ou aspirar', 'Passar pano no chão', 'Limpar as superfícies'] },
  { id: 'area-de-servico', titulo: 'Área de serviço', comodo: 'Área de serviço', esforco: 2, itens: ['Lavar o tanque', 'Limpar a máquina de lavar', 'Varrer', 'Passar pano no chão'] },
];

export const ESFORCOS: readonly { id: Esforco; nome: string }[] = [
  { id: 1, nome: 'Automático' }, { id: 2, nome: 'Leve' }, { id: 3, nome: 'Moderado' }, { id: 4, nome: 'Forte' }, { id: 5, nome: 'Muito alto' },
];

export const MODULO_DA_MORADA = 'modulo_morada' as const;
export const idDoCicloDaLista = (listaId: string) => `morada-lista-${listaId}`;
export const idDoCicloDoCuidado = (cuidadoId: string) => `morada-cuidado-${cuidadoId}`;
