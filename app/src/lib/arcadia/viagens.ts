/**
 * O plano de uma viagem (ADR-025, 24/12/2026): datas, roteiro por dia, reservas e quanto custa. A viagem é o item `viagem` da
 * fila; o plano mora em `listasItens`, à parte, para que editar o ingresso numa versão antiga do app não o apague. Planejar não
 * paga: a viagem feita se registra como antes, na Arcádia ou no Laços. Valores em centavos. Puro.
 */
import { linkValido } from '@/lib/morada/ficha';
import { ID_DAS_VIAGENS, itensDaLista, type ItemDeLista, type ParadaDaViagem, type PlanoDeViagem, type RegistroDasListas, type TipoDeParada } from '@/lib/listas/tipos';

/** O plano tem o id da viagem, para dois aparelhos chegarem ao mesmo; as paradas apontam para ele. */
export const idDoPlano = (filaId: string) => `viagem:${filaId}`;
export const enderecoDaViagem = (filaId: string) => `/arcadia/viagem/${encodeURIComponent(filaId)}`;
export const TIPOS_DE_PARADA: ReadonlyArray<{ id: TipoDeParada; nome: string; exemplo: string }> = [
  { id: 'transporte', nome: 'Transporte', exemplo: 'Ônibus para Paraty' }, { id: 'hospedagem', nome: 'Hospedagem', exemplo: 'Pousada do centro' },
  { id: 'passeio', nome: 'Passeio', exemplo: 'Trilha da cachoeira' }, { id: 'comida', nome: 'Comida', exemplo: 'Restaurante da praça' },
  { id: 'documento', nome: 'Documento', exemplo: 'Conferir a identidade' }, { id: 'outro', nome: 'Outro', exemplo: 'Avisar o vizinho' },
];
export const tipoDeParada = (id: TipoDeParada) => TIPOS_DE_PARADA.find(tipo => tipo.id === id) ?? TIPOS_DE_PARADA[TIPOS_DE_PARADA.length - 1];

export interface EntradaDoPlano { ida?: string; volta?: string; previsto?: number; nota?: string; exterior?: boolean }
export interface EntradaDeParada { nome: string; tipo: TipoDeParada; dia?: string; hora?: string; onde?: string; link?: string; valor?: number; nota?: string }

const VALOR_MAX = 99_999_999;
const semVazios = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const escrito = (valor: string | undefined, limite: number) => valor?.trim().slice(0, limite) || undefined;
const diaCerto = (dia: string | undefined) => { if (dia && !/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new Error('Escolha um dia válido.'); return dia || undefined; };
const valorCerto = (valor: number | undefined) => { if (valor !== undefined && !(Number.isInteger(valor) && valor > 0 && valor <= VALOR_MAX)) throw new Error('Informe um valor válido, ou deixe em branco.'); return valor; };

export function conferirPlano(entrada: EntradaDoPlano) {
  const ida = diaCerto(entrada.ida), volta = diaCerto(entrada.volta);
  if (ida && volta && volta < ida) throw new Error('A volta não pode ser antes da ida.');
  return semVazios({ ida, volta, previsto: valorCerto(entrada.previsto), nota: escrito(entrada.nota, 1000), exterior: entrada.exterior });
}
export function conferirParada(entrada: EntradaDeParada): { nome: string; nota?: string; parada: ParadaDaViagem } {
  const nome = escrito(entrada.nome, 80), link = entrada.link?.trim() ? linkValido(entrada.link) : undefined, dia = diaCerto(entrada.dia);
  if (!nome) throw new Error('Diga o que é.');
  if (!TIPOS_DE_PARADA.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo.');
  if (link === null) throw new Error('O link precisa ter um endereço completo.');
  if (entrada.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(entrada.hora)) throw new Error('Escolha uma hora válida.');
  // Hora sem dia não diz nada.
  return semVazios({ nome, nota: escrito(entrada.nota, 200), parada: semVazios<ParadaDaViagem>({ tipo: entrada.tipo, dia, hora: dia && entrada.hora || undefined, onde: escrito(entrada.onde, 120), link, valor: valorCerto(entrada.valor) }) });
}

export const planoDa = (registros: readonly RegistroDasListas[], filaId: string): PlanoDeViagem =>
  itensDaLista(registros, ID_DAS_VIAGENS).find(item => item.id === idDoPlano(filaId))?.viagem ?? { filaId };
export type Parada = ItemDeLista & { parada: ParadaDaViagem };
export const paradasDa = (registros: readonly RegistroDasListas[], filaId: string): Parada[] =>
  itensDaLista(registros, idDoPlano(filaId)).filter((item): item is Parada => !!item.parada);

export interface DiaDoRoteiro { /** Vazio: ainda sem dia. */ dia?: string; /** 1 é o dia da ida. */ numero?: number; paradas: Parada[] }
/** Primeiro o que ainda não tem dia, depois os dias em ordem; no mesmo dia, o que não tem hora vem antes. */
export function roteiro(paradas: readonly Parada[], ida?: string): DiaDoRoteiro[] {
  const dias = new Map<string, Parada[]>();
  for (const item of paradas) dias.set(item.parada.dia ?? '', [...(dias.get(item.parada.dia ?? '') ?? []), item]);
  return [...dias.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dia, itens]) => {
    const numero = dia && ida && dia >= ida ? Math.round((Date.parse(`${dia}T12:00:00Z`) - Date.parse(`${ida}T12:00:00Z`)) / 86_400_000) + 1 : undefined;
    return { ...(dia ? { dia } : {}), ...(numero ? { numero } : {}), paradas: itens.sort((a, b) => (a.parada.hora ?? '').localeCompare(b.parada.hora ?? '') || a.nome.localeCompare(b.nome, 'pt-BR') || a.id.localeCompare(b.id)) };
  });
}
export const custoDaViagem = (paradas: readonly Parada[]) => paradas.reduce((soma, item) => soma + (item.parada.valor ?? 0), 0);

/** "Faltam 12 dias", "Dia 2 da viagem". Sem data de ida, vazio. */
export function quandoE({ ida, volta }: Pick<PlanoDeViagem, 'ida' | 'volta'>, hoje: string): string {
  if (!ida) return '';
  const dias = (de: string, ate: string) => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000), faltam = dias(hoje, ida);
  if (faltam > 0) return faltam === 1 ? 'É amanhã' : `Faltam ${faltam} dias`;
  if (hoje <= (volta ?? ida)) return `Dia ${1 - faltam} da viagem`;
  return 'Já passou';
}
