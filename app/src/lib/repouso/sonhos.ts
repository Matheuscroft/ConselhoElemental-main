/**
 * Sonhos, o diário do Repouso (ADR-010, fase 2; Matheus, 22/12/2026): o sonho é um registro de `sleepEntries` com `tipo: 'sonho'`,
 * do dia em que a pessoa acordou. Só o sonho com texto vale o ciclo "Anotar o sonho" (+5 de Água, uma vez por dia); "não lembro"
 * marca que a pessoa tentou lembrar e não pontua. O texto nunca sai do módulo. Puro; nada aqui interpreta nem diagnostica.
 */
import { DIAS_PARA_TRAS, chaveDoDia, dataDaChave, diasAntes, type RegistroDeSono } from './noites';

export const AREA_SONHOS = 'area-espiritualidade';
export const SUBAREA_SONHOS = 'sub-espiritualidade-autoconhecimento';
/** A base do ciclo comum (+5 de Água), sem a régua de tempo. */
export const BASE_DO_SONHO = 5;
export const LIMITES_DO_SONHO = { texto: 4000, etiquetas: 8, etiqueta: 24 } as const;

export const TONS = [['bom', 'Bom'], ['estranho', 'Estranho'], ['pesadelo', 'Pesadelo']] as const;
export type TomDoSonho = typeof TONS[number][0];
/** As etiquetas que a pessoa mais usa: lugar, quem apareceu, o que aconteceu. Livres; estas só sugerem. */
export const ETIQUETAS_SUGERIDAS: readonly string[] = ['voando', 'água', 'casa', 'família', 'escola', 'animais', 'caindo', 'perseguição'];

/** O que o registro de sonho guarda. `lembrou: false` é a tentativa sem sonho. */
export interface DadosDoSonho {
  lembrou: boolean;
  texto: string;
  etiquetas: string[];
  tom: TomDoSonho | null;
  lucido: boolean;
  recorrente: boolean;
  /** A pessoa sentiu que saiu do corpo (ADR-031, fase 4). Só um selo: o app não diz o que foi. */
  projecao?: boolean;
}

export interface EntradaDeSonho {
  dia: string;
  texto: string;
  etiquetas?: readonly string[];
  tom?: TomDoSonho | null;
  lucido?: boolean;
  recorrente?: boolean;
  projecao?: boolean;
}

/** Um registro de sonho: o sonho e a tentativa (`sonho.lembrou === false`). */
export const ehSonho = (registro: RegistroDeSono): registro is RegistroDeSono & { sonho: DadosDoSonho } => registro.tipo === 'sonho' && !!registro.sonho;
/** Só o sonho com texto: é ele que vale ponto e aparece no diário. */
export const ehSonhoLembrado = (registro: RegistroDeSono): boolean => ehSonho(registro) && registro.sonho.lembrou && registro.sonho.texto.trim() !== '';

export const sonhosDoDia = (lista: readonly RegistroDeSono[], dia: string): RegistroDeSono[] =>
  lista.filter(item => ehSonhoLembrado(item) && item.dia === dia).sort((a, b) => a.inicio.localeCompare(b.inicio));
export const tentativaDoDia = (lista: readonly RegistroDeSono[], dia: string): RegistroDeSono | undefined =>
  lista.find(item => ehSonho(item) && !item.sonho.lembrou && item.dia === dia);
export const temSonhoNoDia = (lista: readonly RegistroDeSono[], dia: string): boolean => sonhosDoDia(lista, dia).length > 0;

/** Todos os sonhos lembrados, do mais recente para o mais antigo. */
export const todosOsSonhos = (lista: readonly RegistroDeSono[]): RegistroDeSono[] =>
  lista.filter(ehSonhoLembrado).sort((a, b) => b.dia.localeCompare(a.dia) || b.inicio.localeCompare(a.inicio));

/** A etiqueta como fica guardada: minúscula, sem espaços nas pontas nem repetidos, sem `#`. */
export const limparEtiqueta = (bruta: string): string => bruta.replace(/^#+/, '').replace(/\s+/g, ' ').trim().toLowerCase();

export function validarSonho(entrada: EntradaDeSonho, id: string, agora: Date = new Date()): RegistroDeSono {
  const hoje = chaveDoDia(agora);
  if (entrada.dia > hoje) throw new Error('Esse dia ainda não chegou.');
  const texto = entrada.texto.trim();
  if (!texto) throw new Error('Escreva o sonho. Se não lembra de nada, use “Não lembro”.');
  if (texto.length > LIMITES_DO_SONHO.texto) throw new Error(`O sonho vai até ${LIMITES_DO_SONHO.texto} caracteres.`);
  const etiquetas = [...new Set((entrada.etiquetas ?? []).map(limparEtiqueta).filter(Boolean))];
  if (etiquetas.length > LIMITES_DO_SONHO.etiquetas) throw new Error(`Use até ${LIMITES_DO_SONHO.etiquetas} etiquetas.`);
  if (etiquetas.some(item => item.length > LIMITES_DO_SONHO.etiqueta)) throw new Error(`Cada etiqueta vai até ${LIMITES_DO_SONHO.etiqueta} caracteres.`);
  if (entrada.tom && !TONS.some(([chave]) => chave === entrada.tom)) throw new Error('Escolha bom, estranho ou pesadelo.');
  return registroBase(entrada.dia, id, { lembrou: true, texto, etiquetas, tom: entrada.tom ?? null, lucido: !!entrada.lucido, recorrente: !!entrada.recorrente, ...(entrada.projecao ? { projecao: true } : {}) }, agora);
}

/** "Não lembro do sonho": sem texto, sem etiquetas; só a marca de que a pessoa tentou. */
export function tentativaSemSonho(dia: string, id: string, agora: Date = new Date()): RegistroDeSono {
  if (dia > chaveDoDia(agora)) throw new Error('Esse dia ainda não chegou.');
  return registroBase(dia, id, { lembrou: false, texto: '', etiquetas: [], tom: null, lucido: false, recorrente: false }, agora);
}

/** Os campos de sono ficam vazios: o resto do módulo só lê `noite` e `cochilo`, então o sonho passa sem ser notado. */
function registroBase(dia: string, id: string, sonho: DadosDoSonho, agora: Date): RegistroDeSono {
  const instante = new Date(`${dia}T12:00:00`);
  // A ordem entre sonhos do mesmo dia é a de criação.
  const marca = new Date(instante.getTime() + (agora.getTime() % 60_000)).toISOString();
  return { id, tipo: 'sonho', dia, inicio: marca, fim: marca, minutos: 0, metaMinutos: null, origem: 'manual', idExterno: null, qualidade: null, latenciaMinutos: null, despertares: null, fases: null, sonho };
}

/** Dá para anotar até `DIAS_PARA_TRAS` dias atrás, como a noite. */
export const podeAnotarSonho = (dia: string, agora: Date = new Date()): boolean =>
  dia <= chaveDoDia(agora) && dia >= chaveDoDia(diasAntes(agora, DIAS_PARA_TRAS));

/** As etiquetas mais usadas, da mais frequente para a menos. */
export function etiquetasMaisUsadas(lista: readonly RegistroDeSono[], limite = 12): Array<{ etiqueta: string; vezes: number }> {
  const contagem = new Map<string, number>();
  for (const item of lista) if (ehSonhoLembrado(item)) for (const etiqueta of item.sonho!.etiquetas) contagem.set(etiqueta, (contagem.get(etiqueta) ?? 0) + 1);
  return [...contagem].map(([etiqueta, vezes]) => ({ etiqueta, vezes })).sort((a, b) => b.vezes - a.vezes || a.etiqueta.localeCompare(b.etiqueta, 'pt-BR')).slice(0, limite);
}

export interface FiltroDeSonhos { busca?: string; etiqueta?: string | null; tom?: TomDoSonho | null; lucido?: boolean; recorrente?: boolean; projecao?: boolean }
const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** A busca olha o texto e as etiquetas, sem distinguir maiúscula nem acento. */
export function filtrarSonhos(lista: readonly RegistroDeSono[], filtro: FiltroDeSonhos): RegistroDeSono[] {
  const busca = semAcento((filtro.busca ?? '').trim());
  return todosOsSonhos(lista).filter(item => {
    const dados = item.sonho!;
    if (filtro.etiqueta && !dados.etiquetas.includes(filtro.etiqueta)) return false;
    if (filtro.tom && dados.tom !== filtro.tom) return false;
    if (filtro.lucido && !dados.lucido) return false;
    if (filtro.recorrente && !dados.recorrente) return false;
    if (filtro.projecao && !dados.projecao) return false;
    return !busca || semAcento(dados.texto).includes(busca) || dados.etiquetas.some(etiqueta => semAcento(etiqueta).includes(busca));
  });
}

/** O que cada dia tem para as luas do mês: um sonho anotado, só a tentativa, ou nada. */
export function marcaDoDia(lista: readonly RegistroDeSono[], dia: string): 'sonho' | 'tentou' | null {
  if (temSonhoNoDia(lista, dia)) return 'sonho';
  return tentativaDoDia(lista, dia) ? 'tentou' : null;
}

/** Quantos dias seguidos (terminando em `fim`) têm sonho ou tentativa: a pessoa voltou ao diário. */
export function diasDeDiario(lista: readonly RegistroDeSono[], fim: string): number {
  let total = 0;
  for (let dia = dataDaChave(fim); marcaDoDia(lista, chaveDoDia(dia)); dia = diasAntes(dia, 1)) total += 1;
  return total;
}
