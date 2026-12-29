/**
 * Módulo Altar (ADR-031), fase 1: rituais, práticas e diário de qualquer tradição. `altarItens` guarda o que se cadastra (caminhos e
 * rituais, `practice_items`); `altarRegistros`, o que acontece (o que foi feito e os palpites, `practice_records`).
 *
 * Os pontos (fase 2) saem do que foi feito, em `pontos.ts`. Crença é dado sensível: o que está nestas listas só aparece dentro do
 * Altar, nunca em recado, painel ou outra tela; a exceção é o ritual que a pessoa manda repetir, que vai para os Ciclos com o nome
 * que ela escolher. Puro.
 */
import type { ElementId } from '@/types';

export const AREA_DO_ALTAR = 'area-espiritualidade';

export type TipoDePasso = 'gesto' | 'respiracao' | 'meditacao' | 'visualizacao' | 'mudra' | 'palavra' | 'canto' | 'silencio' | 'escrita' | 'movimento' | 'oferenda';
export const TIPOS_DE_PASSO: readonly { id: TipoDePasso; nome: string }[] = [
  { id: 'gesto', nome: 'Gesto' }, { id: 'respiracao', nome: 'Respiração' }, { id: 'meditacao', nome: 'Meditação' }, { id: 'visualizacao', nome: 'Visualização' }, { id: 'mudra', nome: 'Mudra' },
  { id: 'palavra', nome: 'Palavra ou oração' }, { id: 'canto', nome: 'Canto' }, { id: 'silencio', nome: 'Silêncio' }, { id: 'escrita', nome: 'Escrita' },
  { id: 'movimento', nome: 'Movimento' }, { id: 'oferenda', nome: 'Oferenda' },
];
export const nomeDoPasso = (tipo: TipoDePasso) => TIPOS_DE_PASSO.find(item => item.id === tipo)?.nome ?? '';

export const INTENCOES: readonly string[] = ['Proteção', 'Cura', 'Gratidão', 'Coragem', 'Despedida', 'Abertura', 'Limpeza', 'Amor-próprio'];

/** `elemento` só quando o passo é **sobre** ele (sem chama não há trataka). A vela que acompanha uma oração não conta. */
export interface Passo { id: string; tipo: TipoDePasso; texto: string; elemento?: ElementId; minutos?: number; /** Repetições contadas com um toque, como num terço ou japamala. */ vezes?: number; /** Uma prática do Sopro que conduz o passo (`lib/sopro/ligacoes.ts`). Não muda os pontos. */ guia?: string; /** Um ciclo da pessoa, que o fim do ritual oferece marcar (`ciclos.ts`). */ cicloId?: string }

/** `catalogo`: um dos nomes do levantamento. Sem ele, é um caminho criado pela pessoa. */
export interface Caminho { id: string; kind: 'caminho'; nome: string; catalogo?: string; /** "consagrar", "benzer", "abençoar"… */ verbo?: string; /** O que cada elemento é para ela. */ elementos?: Partial<Record<ElementId, string>>; cadastro: string }
export interface Ritual { id: string; kind: 'ritual'; nome: string; intencao?: string; passos: Passo[]; /** Lua, santo, cristal, erva, orixá… texto livre. */ associacoes?: string[]; /** Plantas do Jardim usadas nele. */ plantaIds?: string[]; materiais?: string[]; /** Está no livro de feitiços: abre na mesma tela e paga igual (seção 15). */ feitico?: true; caminhoId?: string; modelo?: string; /** "simbolo:triskle", "sigilo:<id>" ou "selo:anjo:miguel": o selo do cartão. */ marca?: string; guardado?: boolean; cadastro: string }
export type Observancia = 'sabas' | 'cheia' | 'nova';
/** O que a pessoa observa na Roda do Ano. Um registro só, de id fixo; não existe enquanto nada foi escolhido. */
export interface Roda { id: 'roda'; kind: 'roda'; observa: Observancia[]; hemisferio: 'north' | 'south'; cadastro: string }

export type TipoDeObjeto = 'colar' | 'anel' | 'pulseira' | 'medalha' | 'escapulario' | 'terco' | 'patua' | 'talisma' | 'omamori' | 'figa' | 'cristal' | 'vela' | 'imagem' | 'instrumento' | 'tatuagem' | 'baralho' | 'outro';
export type PoderId = 'compromisso' | 'protecao' | 'coragem' | 'foco' | 'calma' | 'amor' | 'fartura' | 'sono' | 'memoria';
/** De 0 a 100: x da esquerda para a direita, y do fundo para a frente. */
export interface LugarNaMesa { x: number; y: number }
/** Um objeto consagrado (fase 3). O que se veste aponta para a peça do Espelho e o baralho, para o do Oráculo: a ficha não se repete. */
export interface Consagrado {
  id: string; kind: 'consagrado'; nome: string; tipo: TipoDeObjeto; paraQue?: string; /** Quem consagrou; sem nada, a própria pessoa. */ quem?: string; como?: string; /** De qual dos caminhos da pessoa ele é: dá a palavra que se usa. */ caminhoId?: string; /** O dia em que foi consagrado. */ dia: string;
  poder?: PoderId; frase?: string; hora?: string; /** A pessoa ou a lembrança do Laços, ou a meta do Cofre. */ alvoId?: string;
  ritualId?: string; renovaEmMeses?: number; /** Os dias em que foi renovado. */ renovado?: string[]; pecaId?: string; baralhoId?: string; foto?: string; marca?: string; /** Onde a pessoa o pôs no altar. */ lugar?: LugarNaMesa; guardado?: boolean; cadastro: string;
}

/** Uma frase oferecida num encargo, ciclo ou treino ("encargo:<id>"). O id é fixo: um alvo tem uma intenção só. */
export interface Intencao { id: string; kind: 'intencao'; alvo: string; /** O nome do alvo, copiado: o diário continua legível se ele sumir. */ nome: string; frase: string; cadastro: string }
/** Um símbolo desenhado na tela. Cada traço é uma lista de x, y de 0 a 1000. */
export interface Sigilo { id: string; kind: 'sigilo'; nome: string; frase?: string; tracos: number[][]; /** O que a pessoa respondeu quando voltou a ele. */ resultado?: ResultadoDoSigilo; cadastro: string }
export type EstadoDoSigilo = 'veio' | 'parte' | 'nao';
export interface ResultadoDoSigilo { estado: EstadoDoSigilo; nota?: string; dia: string }
/** Um lembrete com nome, função e prazo para se encerrar. */
export interface Servidor { id: string; kind: 'servidor'; nome: string; funcao: string; ate: string; sigiloId?: string; encerrado?: string; cadastro: string }
export type TipoDePresenca = 'divindade' | 'santo' | 'orixa' | 'guia' | 'anjo' | 'antepassado' | 'outro';
/** Quem a pessoa cultua. O app guarda, não orienta. */
export interface Presenca { id: string; kind: 'presenca'; nome: string; tipo: TipoDePresenca; /** De 0, domingo, a 6. */ semana?: number; /** "MM-DD" */ data?: string; oferece?: string; oracao?: string; nota?: string; ritualIds?: string[]; guardada?: boolean; cadastro: string }
export type TipoDePreparo = 'banho' | 'oleo' | 'agua' | 'sache' | 'defumacao' | 'pocao' | 'garrafada' | 'tintura' | 'outro';
/** O que a pessoa fez com as mãos e guardou. A receita é dela: o app não receita. */
export interface Preparo { id: string; kind: 'preparo'; nome: string; tipo: TipoDePreparo; paraQue?: string; ingredientes?: string; /** Plantas do Jardim. */ plantaIds?: string[]; feito: string; guardarAte?: string; beber?: boolean; achou?: string; guardado?: boolean; cadastro: string }
export type PortaDaSombra = 'livre' | 'elemento' | 'mapa' | 'chakra' | 'oraculo' | 'outros';
/** Uma sombra que a pessoa reconheceu (fase 5). Tudo é dela e tudo pode ficar em branco, menos o nome. */
export interface Sombra {
  id: string; kind: 'sombra'; nome: string; porta: PortaDaSombra; /** De onde veio: "Saturno em Áries, na casa 8". */ pista?: string; elemento?: ElementId; /** O que se admira nos outros: um talento próprio não reconhecido. */ luz?: true; /** A pessoa marcou que é um vício: vira mancha em Corpos até ela a dar por integrada. */ vicio?: true;
  /** Quando ela aparece. */ escuta?: string; protege?: string; dom?: string; /** Um gesto pequeno na vida real. */ gesto?: string; /** O encargo que nasceu do gesto. */ tarefaId?: string; nota?: string;
  /** O dia em que a pessoa a deu por integrada. Pode voltar atrás. */ integrada?: string; guardada?: boolean; cadastro: string;
}
export type FaseDaOpus = 'nigredo' | 'albedo' | 'citrinitas' | 'rubedo';
/** Uma transformação interior, pelas fases da alquimia (fase 8). As fases vão e voltam. */
export interface Opus {
  id: string; kind: 'opus'; nome: string; fase: FaseDaOpus; /** A fase amarela é opcional. */ comCitrinitas?: true; /** Do estado que se sente ao que se quer sentir. */ de?: string; para?: string;
  notas?: Partial<Record<FaseDaOpus, string>>; /** Os rituais ligados a ela. */ rituais?: string[]; completa?: string; guardada?: boolean; cadastro: string;
}
/** Algo que a pessoa tem em casa: o `id` do catálogo ou o que ela escreveu (`materiais.ts`). */
export interface Material { id: string; kind: 'material'; material: string; /** Com lugar, está sobre o altar. */ lugar?: LugarNaMesa; cadastro: string }
export type ItemDoAltar = Material | Caminho | Ritual | Roda | Consagrado | Intencao | Sigilo | Servidor | Presenca | Preparo | Sombra | Opus;

export type Sentir = 'leve' | 'igual' | 'mexido';
export const SENTIRES: readonly { id: Sentir; nome: string }[] = [{ id: 'leve', nome: 'Mais leve' }, { id: 'igual', nome: 'Igual' }, { id: 'mexido', nome: 'Mexido' }];

/** Um ritual (`paiId`) ou uma prática do catálogo (`pratica`). O nome é copiado: o diário não muda se o ritual for renomeado ou apagado. */
export interface Feito {
  id: string; kind: 'feito'; dia: string; nome: string; paiId?: string; pratica?: string; /** A prática do Sopro que conduziu esta (ADR-039). */ guia?: string; /** A festa da Roda do Ano: "samhain:2027". */ festa?: string; elementos: ElementId[];
  minutos?: number;
  /** Conta pontos: o que foi anotado desde a fase 2. */ paga?: true;
  /** Paga no ciclo da própria prática, e não no do dia. */ ciclo?: true;
  /** Saiu do diário: só sustenta os pontos do dia, sem nome nem texto (`esvaziarFeito`). */ apagado?: true; chave?: string;
  intencao?: string; nota?: string; sentir?: Sentir; /** O que aconteceu depois. */ retorno?: { dia: string; texto: string };
}
export type Resposta = 'sim' | 'parte' | 'nao';
export const RESPOSTAS: readonly { id: Resposta; nome: string }[] = [{ id: 'sim', nome: 'Fez sentido' }, { id: 'parte', nome: 'Em parte' }, { id: 'nao', nome: 'Não fez' }];
export interface Palpite { id: string; kind: 'palpite'; dia: string; texto: string; conferido?: { dia: string; resposta: Resposta } }
/** Um dia com um objeto consagrado (`paiId`). O id é fixo: marcar em dois aparelhos dá um registro só. */
export interface Comigo { id: string; kind: 'comigo'; dia: string; paiId: string }
export type RegistroDoAltar = Feito | Palpite | Comigo;

export const LIMITES = { nome: 80, texto: 600, nota: 2000, passos: 20, associacoes: 12, associacao: 60, vezes: 108, minutos: 60, minutosDoFeito: 600 } as const;

export const idDoCaminho = (catalogo: string) => `caminho:${catalogo}`;
export const caminhosDe = (itens: readonly ItemDoAltar[]) => itens.filter((item): item is Caminho => item.kind === 'caminho');
export const rodaDe = (itens: readonly ItemDoAltar[]) => itens.find((item): item is Roda => item.kind === 'roda');
/** Sem os feitiços, que têm lista própria no livro. Por dentro são iguais, e pagam pela mesma regra. */
export const rituaisDe = (itens: readonly ItemDoAltar[]) => itens.filter((item): item is Ritual => item.kind === 'ritual' && !item.feitico);
export const feiticosDe = (itens: readonly ItemDoAltar[]) => itens.filter((item): item is Ritual => item.kind === 'ritual' && !!item.feitico);

/** A soma dos tempos marcados nos passos, como sugestão ao anotar. */
export const minutosDosPassos = (passos: readonly Pick<Passo, 'minutos'>[]) => Math.min(LIMITES.minutosDoFeito, passos.reduce((soma, passo) => soma + (passo.minutos ?? 0), 0));

/** Magia é Água; os outros só entram quando algum passo é sobre eles (ADR-031, Pontuação). Água sempre primeiro; depois, o que tem mais passos. */
export function elementosDosPassos(passos: readonly Pick<Passo, 'elemento'>[]): ElementId[] {
  const vezes = (id: ElementId) => passos.filter(passo => passo.elemento === id).length;
  return ['agua', ...(['fogo', 'ar', 'terra'] as const).filter(id => vezes(id)).sort((a, b) => vezes(b) - vezes(a))];
}

/** Do mais novo para o mais antigo; no mesmo dia, o último registrado vem primeiro. */
export const diarioDoAltar = (registros: readonly RegistroDoAltar[]): (Feito | Palpite)[] =>
  registros.filter((item): item is Feito | Palpite => item.kind === 'palpite' || (item.kind === 'feito' && !item.apagado)).map((registro, ordem) => ({ registro, ordem })).sort((a, b) => b.registro.dia.localeCompare(a.registro.dia) || b.ordem - a.ordem).map(({ registro }) => registro);
export const feitosNoDia = (registros: readonly RegistroDoAltar[], dia: string) => registros.filter((item): item is Feito => item.kind === 'feito' && item.dia === dia && !item.apagado);
export const palpitesAbertos = (registros: readonly RegistroDoAltar[]) => registros.filter((item): item is Palpite => item.kind === 'palpite' && !item.conferido);
