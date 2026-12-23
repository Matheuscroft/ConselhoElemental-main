/** O que as fontes de recados leem (ADR-023): um recorte do estado do app, já carregado. Puro. */
import type { AlimentoEmCasa } from '@/lib/alimentacao/em-casa';
import type { Lancamento as LancamentoDoCaldeirao, Refeicao } from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';
import type { ItemDoCofre, Lancamento } from '@/lib/cofre/tipos';
import type { ItemDoLacos, Momento } from '@/lib/lacos/tipos';
import type { RegistroMare } from '@/lib/mare/registros';
import type { MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import type { ItemDoAtelie, RegistroDoAtelie } from '@/lib/atelie/tipos';
import type { ItemDoBestiario, RegistroDoBestiario } from '@/lib/bestiario/tipos';
import type { ItemDoJardim, RegistroDoJardim } from '@/lib/jardim/tipos';
import type { ItemDaMorada, RegistroDaMorada } from '@/lib/morada/tipos';
import type { ItemDaArcadia, MomentoDeLazer } from '@/lib/arcadia/tipos';
import type { ItemDoEspelho } from '@/lib/espelho/tipos';
import type { Idioma } from '@/lib/idiomas/idiomas';
import type { RegistroDasListas } from '@/lib/listas/tipos';
import type { Livro } from '@/lib/leitura/livros';
import type { ItemDoLiceu, RegistroDoLiceu } from '@/lib/liceu/tipos';
import type { Excecao, Oficio, TurnoRegistrado } from '@/lib/oficio/jornada';
import type { RegistroDeSono } from '@/lib/repouso/noites';
import type { AstrologiaSettings } from '@/lib/astrologia/nascimento';
import type { ItemDaEnfermaria, RegistroDaEnfermaria } from '@/lib/enfermaria/tipos';
import type { CuidadoDoBaralho } from '@/lib/oraculo/cuidado';
import type { Leitura } from '@/lib/oraculo/leitura';
import type { Habit, Task, User } from '@/types';
import type { BodyMeasurement, Exercise, NativeWorkoutSession, WorkoutTemplate } from '@/types/workout';
import type { Recado } from '../tipos';

export interface EstadoDosRecados {
  tasks: readonly Task[];
  habits: readonly Habit[];
  user: Pick<User, 'botica' | 'hydration'> & Partial<Pick<User, 'dayCloses'>>;
  metasDoCeu: readonly MetaDoCeu[];
  mares: readonly RegistroMare[];
  cofreItens: readonly ItemDoCofre[];
  cofreLancamentos: readonly Lancamento[];
  lacosItens: readonly ItemDoLacos[];
  lacosMomentos: readonly Momento[];
  /** Para saber o que vence no dia (a mesma lista do fechamento do dia). */
  cycleSequences?: readonly unknown[];
  sequenceMemberships?: readonly unknown[];
  workJobs?: readonly Oficio[];
  workExceptions?: readonly Excecao[];
  workShifts?: readonly TurnoRegistrado[];
  liceuItens?: readonly ItemDoLiceu[];
  liceuRegistros?: readonly RegistroDoLiceu[];
  idiomas?: readonly Idioma[];
  books?: readonly Livro[];
  atelieItens?: readonly ItemDoAtelie[];
  atelieRegistros?: readonly RegistroDoAtelie[];
  moradaItens?: readonly ItemDaMorada[];
  moradaRegistros?: readonly RegistroDaMorada[];
  jardimItens?: readonly ItemDoJardim[];
  jardimRegistros?: readonly RegistroDoJardim[];
  bestiarioItens?: readonly ItemDoBestiario[];
  bestiarioRegistros?: readonly RegistroDoBestiario[];
  arcadiaItens?: readonly ItemDaArcadia[];
  arcadiaRegistros?: readonly MomentoDeLazer[];
  espelhoItens?: readonly ItemDoEspelho[];
  /** Os Treinos moram num armazenamento à parte: as sessões, os treinos montados, as medidas e o catálogo de exercícios. */
  treinos?: { sessoes: readonly NativeWorkoutSession[]; templates: readonly WorkoutTemplate[]; medidas: readonly BodyMeasurement[]; catalogo: readonly Exercise[] };
  sleepEntries?: readonly RegistroDeSono[];
  foodEntries?: readonly LancamentoDoCaldeirao[];
  alimentosEmCasa?: readonly AlimentoEmCasa[];
  listasItens?: readonly RegistroDasListas[];
  saudeItens?: readonly ItemDaEnfermaria[];
  saudeRegistros?: readonly RegistroDaEnfermaria[];
  leiturasDoOraculo?: readonly Leitura[];
  cuidadosDoBaralho?: readonly CuidadoDoBaralho[];
  /** Dos Chakras, só o dia da última prática (ADR-017: nada do chakra nem do estado sai do módulo). */
  ultimaPraticaDosChakras?: string | null;
  /** Os dados do mapa e a data de nascimento (de onde o app já a tiver: preferência, mapa, Repouso ou Caldeirão). */
  astrologia?: { dados: AstrologiaSettings; nascimento: string | null };
  /** A meta de hoje do Caldeirão, já calculada pelo módulo (o gasto basal vem das medidas dos Treinos). */
  caldeirao?: { refeicoes: readonly Refeicao[]; meta: Meta | null; basal: number | null };
}

export interface OpcoesDosRecados {
  /** Nomes nos recados (pessoa, item, conta). Desligada, o texto fica genérico. */
  nomes: boolean;
  /** Para dar o nome da estação. */
  hemisferio: 'north' | 'south';
  /** O destaque de "Faz tempo" que a pessoa escolheu hoje no Laços (fica no aparelho). */
  destaqueDoLacos?: { dia: string; chave: string };
  /** O começo da semana escolhido nas preferências (0 domingo, 1 segunda), para a semana do plano de treino. */
  comecoDaSemana?: 0 | 1;
}

export type FonteDeRecados = (estado: EstadoDosRecados, agora: Date, opcoes: OpcoesDosRecados) => Recado[];

const pad = (n: number) => String(n).padStart(2, '0');
/** O dia local `AAAA-MM-DD`, o mesmo de todos os módulos. */
export const chaveDoDia = (data: Date) => `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
const utc = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const diasEntre = (de: string, ate: string) => Math.round((utc(ate) - utc(de)) / 86_400_000);
export const somarDias = (chave: string, dias: number) => new Date(utc(chave) + dias * 86_400_000).toISOString().slice(0, 10);
export const curto = (chave: string) => `${chave.slice(8, 10)}/${chave.slice(5, 7)}`;
export const numero = (valor: number) => valor.toLocaleString('pt-BR');
/** A segunda-feira da semana de um dia: chave de recados que valem uma vez por semana. */
export const segundaDe = (chave: string) => { const dia = new Date(utc(chave)).getUTCDay(); return somarDias(chave, -((dia + 6) % 7)); };
/** Quantos dias seguidos, terminando em `ate`, cumprem a condição. */
export function seguidosAte(ate: string, cumpre: (dia: string) => boolean, limite = 400): number {
  let total = 0;
  while (total < limite && cumpre(somarDias(ate, -total))) total += 1;
  return total;
}
/** "hoje", "amanhã" ou "em 3 dias". */
export const quando = (dias: number) => dias <= 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`;
/** Uma lista de nomes curta: "Ana, Bia e mais 2". */
export function nomesCurtos(nomes: readonly string[], ate = 2): string {
  if (nomes.length <= ate) return new Intl.ListFormat('pt-BR').format(nomes);
  const resto = nomes.length - ate;
  return `${nomes.slice(0, ate).join(', ')} e mais ${resto}`;
}
