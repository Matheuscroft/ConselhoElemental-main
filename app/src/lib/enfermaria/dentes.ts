/**
 * A boca dente por dente (ADR-027). Puro.
 *
 * O app registra o que a pessoa ou o dentista disse: não sugere cárie, não lê radiografia e não dá nota. Dente sem registro
 * aparece como é, e isso quer dizer "nada anotado", não "saudável". Nada aqui paga: o que já foi feito é só registro
 * (Matheus, 22/12/2026), e quem paga uma ida ao dentista é o "Fui" dela.
 *
 * Cada dente é um registro `parte` com id próprio (`dente:36`), igual em todos os aparelhos. Não usa `parte:boca-dentes`: o
 * formulário de "Corpo de cada um" monta aquele registro do zero e apagaria o que não conhece.
 */
import { completionDay } from '../cycles/completion-day';
import { dailyDateKey } from '../cycles/daily-tracking';
import { cicloDoAtendimento, PRIORIDADE, situacaoDe, tituloDoAtendimento, type EstadoDaEnfermaria } from './regras';
import {
  atendimentosDe, dentesDe, planoAberto, planosDe, problemasDe,
  type Atendimento, type Dente, type FeitoNoDente, type ItemDaEnfermaria, type MotivoDaFalta, type NoLugarDoDente, type PresencaDoDente, type Problema, type SituacaoDoProblema, type TrabalhoNoDente,
} from './tipos';

// ---------- O catálogo ----------

export type FormaDoDente = 'incisivo' | 'canino' | 'pre-molar' | 'molar';
export type Arcada = 'superior' | 'inferior';
export interface DenteDoCatalogo {
  /** Numeração de dois dígitos (FDI): o primeiro é o quadrante, o segundo conta do meio para trás. */
  numero: number; nome: string; arcada: Arcada; lado: 'direito' | 'esquerdo'; posicao: number; forma: FormaDoDente;
}
const POSICOES = ['Incisivo central', 'Incisivo lateral', 'Canino', 'Primeiro pré-molar', 'Segundo pré-molar', 'Primeiro molar', 'Segundo molar', 'Siso'];
const FORMAS: FormaDoDente[] = ['incisivo', 'incisivo', 'canino', 'pre-molar', 'pre-molar', 'molar', 'molar', 'molar'];
/** Direita e esquerda são as da pessoa. */
export const QUADRANTES = [
  { id: 1, nome: 'Em cima, à direita', arcada: 'superior', lado: 'direito' }, { id: 2, nome: 'Em cima, à esquerda', arcada: 'superior', lado: 'esquerdo' },
  { id: 3, nome: 'Embaixo, à esquerda', arcada: 'inferior', lado: 'esquerdo' }, { id: 4, nome: 'Embaixo, à direita', arcada: 'inferior', lado: 'direito' },
] as const;

export const DENTES: readonly DenteDoCatalogo[] = QUADRANTES.flatMap(q => POSICOES.map((nome, i) => ({
  numero: q.id * 10 + i + 1, nome: `${nome} ${q.arcada} ${q.lado}`, arcada: q.arcada, lado: q.lado, posicao: i + 1, forma: FORMAS[i],
})));
const POR_NUMERO = new Map(DENTES.map(d => [d.numero, d]));
export const denteDoCatalogo = (numero: number) => POR_NUMERO.get(numero);
export const nomeDoDente = (numero: number) => POR_NUMERO.get(numero)?.nome ?? 'Dente';
/** Só números que existem, sem repetir, na ordem do catálogo. */
export const lerDentes = (valor: unknown): number[] => Array.isArray(valor) ? DENTES.filter(d => valor.includes(d.numero)).map(d => d.numero) : [];
/** "dente 36", "dentes 36 e 37". */
export function dentesPorExtenso(numeros: readonly number[]): string {
  if (!numeros.length) return '';
  return numeros.length === 1 ? `dente ${numeros[0]}` : `dentes ${numeros.slice(0, -1).join(', ')} e ${numeros.at(-1)}`;
}
/** Os dois ao lado, seguindo a arcada de uma ponta à outra. Nas pontas (os sisos), só um. */
export function vizinhosDoDente(numero: number): { antes?: number; depois?: number } {
  const dente = POR_NUMERO.get(numero);
  if (!dente) return {};
  const fila = filaDaArcada(dente.arcada), i = fila.indexOf(numero);
  return { antes: fila[i - 1], depois: fila[i + 1] };
}
/** Da esquerda para a direita da tela: começa no siso direito da pessoa. */
export const filaDaArcada = (arcada: Arcada): number[] => {
  const [direito, esquerdo] = arcada === 'superior' ? [1, 2] : [4, 3];
  return [...POSICOES.map((_, i) => direito * 10 + 8 - i), ...POSICOES.map((_, i) => esquerdo * 10 + i + 1)];
};

// ---------- O estado de um dente ----------

export const PRESENCAS: ReadonlyArray<{ id: PresencaDoDente; nome: string; explica: string }> = [
  { id: 'incluso', nome: 'Não nasceu', explica: 'Está dentro do osso ou preso na gengiva. É comum no siso.' },
  { id: 'leite', nome: 'De leite', explica: 'O dente de leite ficou no lugar do permanente.' },
  { id: 'ausente', nome: 'Não tenho', explica: 'Foi extraído, caiu ou nunca se formou.' },
];
export const NO_LUGAR: ReadonlyArray<{ id: NoLugarDoDente; nome: string }> = [
  { id: 'implante', nome: 'Implante' }, { id: 'ponte', nome: 'Ponte' }, { id: 'removivel', nome: 'Prótese removível' },
];
export const MOTIVOS: ReadonlyArray<{ id: MotivoDaFalta; nome: string }> = [{ id: 'extraido', nome: 'Extraído' }, { id: 'caiu', nome: 'Caiu' }, { id: 'nunca', nome: 'Nunca nasceu' }];
export const TRABALHOS: ReadonlyArray<{ id: TrabalhoNoDente; nome: string; explica: string }> = [
  { id: 'restauracao', nome: 'Restauração', explica: 'A “obturação”.' }, { id: 'canal', nome: 'Canal', explica: 'Tratamento por dentro da raiz.' },
  { id: 'coroa', nome: 'Coroa', explica: 'Cobre o dente inteiro.' }, { id: 'faceta', nome: 'Faceta', explica: 'Lâmina na frente do dente.' },
  { id: 'selante', nome: 'Selante', explica: 'Película nos sulcos, para proteger.' }, { id: 'pino', nome: 'Pino', explica: 'Sustenta a coroa ou a restauração.' },
];
export const nomeDoTrabalho = (id: TrabalhoNoDente) => TRABALHOS.find(t => t.id === id)?.nome ?? '';

export const idDoDente = (numero: number) => `dente:${numero}`;
export const registroDoDente = (itens: readonly ItemDaEnfermaria[], numero: number) => dentesDe(itens).find(d => d.id === idDoDente(numero));

export type DadosDoDente = Pick<Dente, 'presenca' | 'noLugar' | 'motivo' | 'desde' | 'feitos' | 'nota'>;
const DESDE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;
const datado = (valor?: string) => valor && DESDE.test(valor) ? valor : undefined;

/** Confere e limpa. Sem nada a dizer, devolve `null`: o registro sai e o dente volta a ficar sem marca. */
export function prepararDente(numero: number, dados: DadosDoDente): Dente | null {
  if (!POR_NUMERO.has(numero)) return null;
  const presenca = PRESENCAS.some(p => p.id === dados.presenca) ? dados.presenca : undefined, ausente = presenca === 'ausente';
  const feitos: FeitoNoDente[] = (dados.feitos ?? []).filter(f => TRABALHOS.some(t => t.id === f.tipo))
    .map(f => ({ tipo: f.tipo, ...(datado(f.desde) ? { desde: f.desde } : {}), ...(f.atendimentoId ? { atendimentoId: f.atendimentoId } : {}) }));
  const nota = dados.nota?.trim().slice(0, 1000) || undefined;
  if (!presenca && !feitos.length && !nota) return null;
  return {
    id: idDoDente(numero), kind: 'parte', parte: 'boca-dentes', dente: numero, presenca,
    noLugar: ausente && NO_LUGAR.some(n => n.id === dados.noLugar) ? dados.noLugar : undefined,
    motivo: ausente && MOTIVOS.some(m => m.id === dados.motivo) ? dados.motivo : undefined,
    desde: ausente ? datado(dados.desde) : undefined, feitos: feitos.length ? feitos : undefined, nota,
  };
}

/** O que se responde a "Fizeram algo nestes dentes?": os trabalhos, e os dois que mudam o próprio dente. */
export type FeitoNaIda = TrabalhoNoDente | 'extracao' | 'implante';
export const FEITOS_NA_IDA: ReadonlyArray<{ id: FeitoNaIda; nome: string }> = [
  ...TRABALHOS.map(t => ({ id: t.id as FeitoNaIda, nome: t.nome })), { id: 'extracao', nome: 'Extração' }, { id: 'implante', nome: 'Implante' },
];
/** O dente depois da ida. Responder duas vezes à mesma ida não repete o trabalho. */
export function depoisDaIda(atual: DadosDoDente | undefined, feitos: readonly FeitoNaIda[], dia: string, atendimentoId: string): DadosDoDente {
  const novo: DadosDoDente = { ...atual, feitos: [...(atual?.feitos ?? [])] };
  for (const tipo of feitos) {
    if (tipo === 'extracao') Object.assign(novo, { presenca: 'ausente', motivo: 'extraido', desde: dia.slice(0, 7), noLugar: undefined });
    else if (tipo === 'implante') Object.assign(novo, { presenca: 'ausente', noLugar: 'implante', desde: atual?.presenca === 'ausente' ? atual.desde : undefined });
    else if (!novo.feitos!.some(f => f.tipo === tipo && f.atendimentoId === atendimentoId)) novo.feitos!.push({ tipo, desde: dia, atendimentoId });
  }
  return novo;
}

// ---------- O que o mapa mostra ----------

export interface MarcasDoDente {
  presenca?: PresencaDoDente; noLugar?: NoLugarDoDente;
  /** Sem repetir: três restaurações são um sinal só. Dente ausente não mostra o que já teve. */
  feitos: TrabalhoNoDente[];
  situacao?: SituacaoDoProblema;
  problemas: number;
  /** Quantos planos em aberto. */
  planos: number;
}
export const problemasDoDente = (problemas: readonly Problema[], numero: number) => problemas.filter(p => p.dentes?.includes(numero));

export function marcasDosDentes(itens: readonly ItemDaEnfermaria[]): Map<number, MarcasDoDente> {
  const registros = new Map(dentesDe(itens).map(d => [d.dente, d])), abertos = problemasDe(itens).filter(p => p.situacao !== 'resolvido' && p.dentes?.length), planos = planosDe(itens).filter(planoAberto);
  return new Map(DENTES.map(({ numero }) => {
    const registro = registros.get(numero), aqui = problemasDoDente(abertos, numero);
    return [numero, {
      presenca: registro?.presenca, noLugar: registro?.noLugar, feitos: registro?.presenca === 'ausente' ? [] : TRABALHOS.filter(t => registro?.feitos?.some(f => f.tipo === t.id)).map(t => t.id),
      situacao: PRIORIDADE.find(s => aqui.some(p => p.situacao === s)), problemas: aqui.length, planos: planos.filter(p => p.dentes?.includes(numero)).length,
    }];
  }));
}

const MINUSCULA: Record<SituacaoDoProblema, string> = { ativo: 'ativo', investigando: 'investigando', recuperacao: 'em recuperação', acompanhando: 'acompanhando', resolvido: 'resolvido' };
/** Uma linha com tudo o que há no dente. É também o que o leitor de tela ouve. */
export function descricaoDoDente(marcas: MarcasDoDente): string {
  const partes = [
    marcas.presenca === 'ausente' ? marcas.noLugar ? NO_LUGAR.find(n => n.id === marcas.noLugar)!.nome : 'Não tenho' : PRESENCAS.find(p => p.id === marcas.presenca)?.nome,
    ...marcas.feitos.map(nomeDoTrabalho),
    marcas.situacao && (marcas.problemas > 1 ? `${marcas.problemas} problemas, ${MINUSCULA[marcas.situacao]}` : `Problema ${MINUSCULA[marcas.situacao]}`),
    marcas.planos > 0 && (marcas.planos > 1 ? `${marcas.planos} planos em aberto` : 'Plano em aberto'),
  ].filter(Boolean) as string[];
  return partes.length ? partes.map((p, i) => i ? p.charAt(0).toLowerCase() + p.slice(1) : p).join(', ') : 'Nada anotado';
}

// ---------- A história de um dente e as idas ao dentista ----------

export interface PontoDoDente { dia: string; texto: string; abre?: { tipo: 'atendimento' | 'problema' | 'plano'; id: string } }

/** Do mais novo para o mais antigo; o que não tem data vai para o fim. */
export function linhaDoDente(estado: EstadoDaEnfermaria, numero: number): PontoDoDente[] {
  const registro = registroDoDente(estado.itens, numero), pontos: PontoDoDente[] = [];
  if (registro?.presenca === 'ausente' && (registro.desde || registro.motivo)) pontos.push({ dia: registro.desde ?? '', texto: MOTIVOS.find(m => m.id === registro.motivo)?.nome ?? 'Deixei de ter' });
  for (const f of registro?.feitos ?? []) pontos.push({ dia: f.desde ?? '', texto: nomeDoTrabalho(f.tipo), abre: f.atendimentoId && atendimentosDe(estado.registros).some(a => a.id === f.atendimentoId) ? { tipo: 'atendimento', id: f.atendimentoId } : undefined });
  for (const p of problemasDoDente(problemasDe(estado.itens), numero)) pontos.push({ dia: p.desde ?? p.criadoEm, texto: p.desde ? `${p.nome}: começou` : `${p.nome}: anotado`, abre: { tipo: 'problema', id: p.id } });
  for (const a of atendimentosDe(estado.registros)) {
    if (a.dentes?.includes(numero) && a.dia && !a.repete && situacaoDe(estado, a) === 'aconteceu') pontos.push({ dia: a.dia, texto: tituloDoAtendimento(a), abre: { tipo: 'atendimento', id: a.id } });
  }
  return pontos.sort((a, b) => b.dia.localeCompare(a.dia));
}

export const ehDoDentista = (a: Pick<Atendimento, 'especialidade' | 'dentes'>) => a.especialidade === 'odontologia' || Boolean(a.dentes?.length);
/** O último dia em que a pessoa foi ao dentista, contando as idas que se repetem. */
export function ultimaIdaAoDentista(estado: EstadoDaEnfermaria, hoje: string): string | undefined {
  return atendimentosDe(estado.registros).filter(ehDoDentista).flatMap(a => a.repete
    ? (cicloDoAtendimento(estado.habits, a.id)?.completions ?? []).map(c => dailyDateKey(completionDay(c)))
    : a.dia && situacaoDe(estado, a) === 'aconteceu' ? [a.dia] : []).filter(dia => dia <= hoje).sort().at(-1);
}
/** Seis meses depois, no mesmo dia do mês (ou no último, quando o mês é mais curto). */
export function seisMesesDepois(dia: string): string {
  const [ano, mes, d] = dia.split('-').map(Number), alvo = new Date(Date.UTC(ano, mes - 1 + 6, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
}

/**
 * Só paga o que for feito de agora em diante (Matheus, 22/12/2026): uma ida de Odontologia cadastrada direto como "Já fui", num
 * dia que já passou, entra no histórico sem encargo e sem pontos. A de hoje, e a que estava marcada, pagam como sempre.
 */
export const idaSoDeRegistro = (a: Pick<Atendimento, 'especialidade' | 'dentes' | 'situacao' | 'dia'>, hoje: string, antigo?: Pick<Atendimento, 'soRegistro'>): boolean =>
  ehDoDentista(a) && a.situacao === 'aconteceu' && Boolean(a.dia && a.dia < hoje) && (!antigo || Boolean(antigo.soRegistro));

/** As linhas da boca no resumo para levar ao dentista. */
export function resumoDaBoca(itens: readonly ItemDaEnfermaria[]): string[] {
  const data = (d?: string) => d ? ` (${d.split('-').reverse().join('/')})` : '';
  return dentesDe(itens).filter(d => POR_NUMERO.has(d.dente)).sort((a, b) => a.dente - b.dente).flatMap(d => {
    const partes = [
      d.presenca === 'ausente' ? `${d.noLugar ? NO_LUGAR.find(n => n.id === d.noLugar)!.nome.toLowerCase() : 'ausente'}${data(d.desde)}` : PRESENCAS.find(p => p.id === d.presenca)?.nome.toLowerCase(),
      ...(d.feitos ?? []).map(f => `${nomeDoTrabalho(f.tipo).toLowerCase()}${data(f.desde)}`),
    ].filter(Boolean);
    return partes.length ? [`- ${nomeDoDente(d.dente)} (${d.dente}): ${partes.join(', ')}`] : [];
  });
}
