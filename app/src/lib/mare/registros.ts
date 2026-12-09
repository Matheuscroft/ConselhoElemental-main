/**
 * Módulo Maré (ADR-007, fase 1; Matheus, 09/12/2026): humor (a régua) e emoções (as etiquetas), um registro por linha em `mares`.
 * Dado sensível: nada aqui diagnostica, e a nota nunca sai do aparelho para notificação ou para a IA sem pedido.
 * O valor da régua, as emoções e os motivos nunca mudam pontos: quem paga é o ciclo "Maré do dia", como qualquer ciclo.
 */
export const AREA_EMOCOES = 'area-emocoes';
export const SUBAREA_MARE = 'sub-emocoes-humor';
/** A base do ciclo comum (+5 de Água em Emoções), sem a régua de tempo. */
export const BASE_DA_MARE = 5;
export const LIMITES = { nota: 1000, emocoes: 12, motivos: 8 } as const;

export type TipoDeRegistro = 'agora' | 'dia';
/** Fica por compatibilidade: o registro novo é sempre "dia"; os antigos de "agora" seguem valendo. */
export const TIPOS: ReadonlyArray<{ id: TipoDeRegistro; nome: string; pergunta: string }> = [
  { id: 'agora', nome: 'Agora', pergunta: 'Como você está se sentindo agora?' },
  { id: 'dia', nome: 'Dia todo', pergunta: 'Como foi o seu dia, no geral?' },
];

export interface DegrauDaRegua {
  valor: number; nome: string;
  /** Cor da água no degrau: do violeta-escuro da tempestade ao dourado-turquesa da flor d'água. Nenhum degrau é vermelho. */
  cor: string; brilho: string;
}
export const DEGRAUS: ReadonlyArray<DegrauDaRegua> = [
  { valor: -3, nome: 'Muito desagradável', cor: '#3b2a6b', brilho: '#7a5fc2' },
  { valor: -2, nome: 'Desagradável', cor: '#4a4a86', brilho: '#8585c4' },
  { valor: -1, nome: 'Um pouco desagradável', cor: '#566a94', brilho: '#93a8c8' },
  { valor: 0, nome: 'Neutro', cor: '#5d8399', brilho: '#a6c6d6' },
  { valor: 1, nome: 'Um pouco agradável', cor: '#3f9aa8', brilho: '#8fd8de' },
  { valor: 2, nome: 'Agradável', cor: '#2cb5b0', brilho: '#9fece0' },
  { valor: 3, nome: 'Muito agradável', cor: '#d9b44a', brilho: '#7ef0dc' },
];
export const degrauDe = (valor: number): DegrauDaRegua => DEGRAUS.find(item => item.valor === valor) ?? DEGRAUS[3];
/** Os sete degraus da energia, de −3 a +3. */
export const NOMES_DA_ENERGIA: ReadonlyArray<string> = ['Sem energia', 'Pouca energia', 'Um pouco baixa', 'Média', 'Um pouco alta', 'Energia alta', 'Muita energia'];
export const nomeDaEnergia = (valor: number): string => NOMES_DA_ENERGIA[valor + 3] ?? 'Média';
export const valorValido = (valor: unknown): valor is number => Number.isInteger(valor) && (valor as number) >= -3 && (valor as number) <= 3;

export type Regiao = 'desagradavel' | 'neutra' | 'agradavel';
export const regiaoDe = (valor: number): Regiao => valor < 0 ? 'desagradavel' : valor > 0 ? 'agradavel' : 'neutra';

export type EnergiaDaEmocao = 'baixa' | 'media' | 'alta';
export interface Emocao { id: string; nome: string; regiao: Regiao; /** O quanto a emoção costuma ser ativa; "média" cabe em qualquer energia. */ energia: EnergiaDaEmocao }
const B = 'baixa', M = 'media', A = 'alta';
const emocoes = (regiao: Regiao, itens: ReadonlyArray<readonly [string, string, EnergiaDaEmocao]>): Emocao[] => itens.map(([id, nome, energia]) => ({ id, nome, regiao, energia }));
/** Catálogo fixo, com ids estáveis: o que fica guardado é o id, o nome pode ser reescrito sem quebrar os registros. */
export const EMOCOES: ReadonlyArray<Emocao> = [
  ...emocoes('desagradavel', [['ansioso', 'Ansioso', A], ['preocupado', 'Preocupado', A], ['estressado', 'Estressado', A], ['sobrecarregado', 'Sobrecarregado', A], ['irritado', 'Irritado', A],
    ['com-raiva', 'Com raiva', A], ['frustrado', 'Frustrado', A], ['triste', 'Triste', B], ['decepcionado', 'Decepcionado', B], ['solitario', 'Solitário', B], ['desanimado', 'Desanimado', B],
    ['cansado', 'Cansado', B], ['com-medo', 'Com medo', A], ['culpado', 'Culpado', B], ['envergonhado', 'Envergonhado', B], ['com-ciume', 'Com ciúme', A], ['inseguro', 'Inseguro', M]]),
  ...emocoes('neutra', [['indiferente', 'Indiferente', B], ['pensativo', 'Pensativo', M], ['distraido', 'Distraído', M], ['entediado', 'Entediado', B], ['surpreso', 'Surpreso', A]]),
  ...emocoes('agradavel', [['calmo', 'Calmo', B], ['em-paz', 'Em paz', B], ['aliviado', 'Aliviado', B], ['satisfeito', 'Satisfeito', B], ['grato', 'Grato', M], ['contente', 'Contente', M],
    ['feliz', 'Feliz', M], ['animado', 'Animado', A], ['empolgado', 'Empolgado', A], ['confiante', 'Confiante', M], ['orgulhoso', 'Orgulhoso', M], ['esperancoso', 'Esperançoso', M],
    ['amado', 'Amado', M], ['inspirado', 'Inspirado', A], ['corajoso', 'Corajoso', A], ['divertido', 'Divertido', A]]),
];
/** A energia da régua (−3 a +3) em baixa, média ou alta; `null` quando a pessoa não informou. */
export const faixaDaEnergia = (energia: number | null | undefined): EnergiaDaEmocao | null => energia === null || energia === undefined ? null : energia <= -1 ? 'baixa' : energia >= 1 ? 'alta' : 'media';
/**
 * As emoções do quadrante da régua: o lado (agradável, neutro, desagradável) e, se a energia foi informada, a energia.
 * Energia média na régua mostra o lado inteiro; uma emoção de energia média cabe em qualquer energia.
 * Com `todas`, o resto vem atrás: primeiro o que sobrou do lado, depois o outro lado.
 */
export const emocoesDaRegua = (valor: number, todas = false, energia?: number | null): Emocao[] => {
  const regiao = regiaoDe(valor), faixa = faixaDaEnergia(energia);
  const doLado = EMOCOES.filter(item => item.regiao === regiao);
  const doQuadrante = faixa === null || faixa === 'media' ? doLado : doLado.filter(item => item.energia === faixa || item.energia === 'media');
  if (!todas) return doQuadrante;
  return [...doQuadrante, ...doLado.filter(item => !doQuadrante.includes(item)), ...EMOCOES.filter(item => item.regiao !== regiao)];
};

export interface Motivo { id: string; nome: string; /** A área padrão, para cruzar depois; `null` quando não há. */ areaId: string | null }
export const MOTIVOS: ReadonlyArray<Motivo> = [
  { id: 'saude', nome: 'Saúde', areaId: 'area-saude-fisica' },
  { id: 'sono', nome: 'Sono', areaId: 'area-sono' },
  { id: 'corpo-e-treino', nome: 'Corpo e treino', areaId: 'area-saude' },
  { id: 'alimentacao', nome: 'Alimentação', areaId: 'area-nutricao' },
  { id: 'familia', nome: 'Família', areaId: 'area-familia' },
  { id: 'parceria', nome: 'Parceria', areaId: 'area-relacionamentos' },
  { id: 'amizades', nome: 'Amizades', areaId: 'area-relacionamentos' },
  { id: 'trabalho', nome: 'Trabalho', areaId: 'area-carreira' },
  { id: 'estudos', nome: 'Estudos', areaId: 'area-estudos' },
  { id: 'dinheiro', nome: 'Dinheiro', areaId: 'area-financas' },
  { id: 'casa', nome: 'Casa', areaId: 'area-casa' },
  { id: 'espiritualidade', nome: 'Espiritualidade', areaId: 'area-espiritualidade' },
  { id: 'comunidade', nome: 'Comunidade', areaId: 'area-comunidade' },
  { id: 'hobbies', nome: 'Hobbies', areaId: 'area-arte' },
  { id: 'autocuidado', nome: 'Autocuidado', areaId: AREA_EMOCOES },
  { id: 'clima', nome: 'Clima', areaId: null },
  { id: 'noticias', nome: 'Notícias', areaId: null },
];

/** Um registro, como fica guardado (e como vai para a tabela `mood_entries`). A energia é do eixo da fase 2: nula por ora. */
export interface RegistroMare {
  id: string;
  /** O instante (ISO). Num dia passado registrado depois, é o meio-dia daquele dia. */
  registradoEm: string;
  /** O dia local, `YYYY-MM-DD`. */
  dia: string;
  tipo: TipoDeRegistro;
  valor: number;
  /** O segundo eixo, opcional: de −3 (sem energia) a +3 (muita energia). Nulo quando a pessoa não informou. */
  energia: number | null;
  emocoes: string[];
  motivos: string[];
  nota?: string;
}
export interface EntradaMare { tipo: TipoDeRegistro; valor: number; energia?: number | null; emocoes?: readonly string[]; motivos?: readonly string[]; nota?: string }

const unicos = (lista: readonly string[] | undefined, conhecidos: ReadonlySet<string>, limite: number, rotulo: string): string[] => {
  const vistos = [...new Set(lista ?? [])];
  if (vistos.some(id => !conhecidos.has(id))) throw new Error(`${rotulo} desconhecido.`);
  if (vistos.length > limite) throw new Error(`Escolha até ${limite} ${rotulo.toLowerCase()}s.`);
  return vistos;
};
const IDS_EMOCOES: ReadonlySet<string> = new Set(EMOCOES.map(item => item.id));
const IDS_MOTIVOS: ReadonlySet<string> = new Set(MOTIVOS.map(item => item.id));
const DIA = /^\d{4}-\d{2}-\d{2}$/;

export function validarRegistro(entrada: EntradaMare, id: string, dia: string, registradoEm: string): RegistroMare {
  if (!DIA.test(dia)) throw new Error('Dia inválido.');
  if (entrada.tipo !== 'agora' && entrada.tipo !== 'dia') throw new Error('Escolha "agora" ou "dia todo".');
  if (!valorValido(entrada.valor)) throw new Error('Escolha um ponto da régua.');
  if (entrada.energia !== undefined && entrada.energia !== null && !valorValido(entrada.energia)) throw new Error('Escolha um ponto da régua de energia.');
  const nota = (entrada.nota ?? '').trim();
  if (nota.length > LIMITES.nota) throw new Error(`A nota vai até ${LIMITES.nota} caracteres.`);
  return {
    id, registradoEm, dia, tipo: entrada.tipo, valor: entrada.valor, energia: entrada.energia ?? null,
    emocoes: unicos(entrada.emocoes, IDS_EMOCOES, LIMITES.emocoes, 'Emoção'),
    motivos: unicos(entrada.motivos, IDS_MOTIVOS, LIMITES.motivos, 'Motivo'),
    ...(nota ? { nota } : {}),
  };
}

/** Os registros de um dia, do mais antigo para o mais novo. */
export const registrosDoDia = (lista: readonly RegistroMare[], dia: string): RegistroMare[] =>
  lista.filter(item => item.dia === dia).sort((a, b) => a.registradoEm.localeCompare(b.registradoEm));

/** O humor do dia: a média dos registros arredondada para o degrau mais próximo; sem registro, nulo. */
export function valorDoDia(lista: readonly RegistroMare[], dia: string): number | null {
  const itens = registrosDoDia(lista, dia);
  if (!itens.length) return null;
  const media = itens.reduce((soma, item) => soma + item.valor, 0) / itens.length;
  return Math.max(-3, Math.min(3, Math.round(media)));
}

export const chaveDoDia = (data: Date): string =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
export const dataDaChave = (chave: string): Date => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, 12); };

export interface DiaDaSemana { dia: string; registros: number; valor: number | null }
/** Os sete dias que terminam em `fim` (inclusive), do mais antigo para o mais novo. */
export function semanaAte(lista: readonly RegistroMare[], fim: Date): DiaDaSemana[] {
  return Array.from({ length: 7 }, (_, indice) => {
    const data = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate() - (6 - indice), 12);
    const dia = chaveDoDia(data);
    return { dia, registros: lista.filter(item => item.dia === dia).length, valor: valorDoDia(lista, dia) };
  });
}

/** As emoções do dia, sem repetir, na ordem em que apareceram. */
export const emocoesDoDia = (lista: readonly RegistroMare[], dia: string): Emocao[] => {
  const ids = [...new Set(registrosDoDia(lista, dia).flatMap(item => item.emocoes))];
  return ids.map(id => EMOCOES.find(item => item.id === id)).filter((item): item is Emocao => !!item);
};

/** Lê o que veio do perfil sem confiar: descarta o que não tem a forma de um registro. */
export function lerRegistros(bruto: unknown): RegistroMare[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter((item): item is RegistroMare => !!item && typeof item === 'object' && typeof item.id === 'string'
    && typeof item.dia === 'string' && DIA.test(item.dia) && valorValido(item.valor) && Array.isArray(item.emocoes) && Array.isArray(item.motivos));
}
