/**
 * Jornada do Ofício (ADR-008): a semana normal (camada 1), as exceções por cima (camada 2) e o que foi registrado (camada 3).
 * Fase 1: regime semanal fixo, com turnos livres por dia. Puro: sem store, armazenamento ou rede.
 * Turno que passa da meia-noite conta no dia em que começou. Só a categoria do afastamento é guardada, nunca detalhe de saúde.
 */
import { esforcoValido } from './pontos';
import { feriadoDoDia } from './feriados';

export const AREA_PROFISSAO = 'area-profissao';
export const SUBAREA_OFICIO = 'sub-profissao-oficio';
export const VINCULOS = [
  ['clt', 'CLT'], ['servidor', 'Servidor público'], ['estagio', 'Estágio'], ['pj', 'PJ'], ['conta-propria', 'Conta própria'],
  ['informal', 'Informal'], ['dono', 'Dono de empresa'], ['voluntario', 'Voluntário'],
] as const;
export type Vinculo = typeof VINCULOS[number][0];
export const MODALIDADES = [['presencial', 'Presencial'], ['remoto', 'Remoto'], ['hibrido', 'Híbrido']] as const;
export type Modalidade = typeof MODALIDADES[number][0];

/** Natureza do trabalho: define só a secundária e a terciária (decisão 2). `area` é a sugerida; `areas` as opções do mesmo elemento. */
export const NATUREZAS = [
  { id: 'mental', nome: 'Mental / analítica', elemento: 'ar', area: 'area-tecnologia', areas: ['area-pesquisa', 'area-tecnologia', 'area-planejamento', 'area-comunicacao'] },
  { id: 'fisica', nome: 'Física', elemento: 'terra', area: 'area-saude-fisica', areas: ['area-saude-fisica', 'area-casa', 'area-logistica'] },
  { id: 'cuidado', nome: 'Cuidado / relacional', elemento: 'agua', area: 'area-comunidade', areas: ['area-comunidade', 'area-relacionamentos', 'area-emocoes'] },
  { id: 'acao', nome: 'Ação / liderança / criação', elemento: 'fogo', area: 'area-lideranca', areas: ['area-lideranca', 'area-empreendedorismo', 'area-arte'] },
] as const;
export type Natureza = typeof NATUREZAS[number]['id'];
export const naturezaDe = (id: string) => NATUREZAS.find(item => item.id === id);

/** Hora do dia `HH:MM`. Fim igual ou antes do início atravessa a meia-noite (igual = 24 h). */
export interface Turno { inicio: string; fim: string }
export interface VersaoDaJornada {
  /** `AAAA-MM-DD`: vale a partir deste dia; uma versão nova não reescreve o passado. */
  valeDesde: string;
  regime: 'semanal';
  /** Sete listas de turnos, de domingo (0) a sábado (6). */
  semana: Turno[][];
  esforco: 1 | 2 | 3 | 4 | 5;
}
export interface Oficio {
  id: string;
  vinculo: Vinculo;
  profissao: { catalogoId?: string; texto: string };
  cargo?: string; empresa?: string; ramo?: string;
  modalidade: Modalidade;
  diasPresenciais: number[];
  /** Uma ou duas, em ordem: a primeira vira a secundária, a segunda a terciária. */
  naturezas: Natureza[];
  /** Só exibição (tempo de casa): nunca paga retroativo. */
  entrada: string | null;
  /** Dia do cadastro: nada pontua antes dele. */
  cadastro: string;
  encerramento: string | null;
  versoes: VersaoDaJornada[];
  criadoEm: string;
}
export interface EntradaOficio {
  vinculo: Vinculo; profissao: { catalogoId?: string; texto: string };
  cargo?: string; empresa?: string; ramo?: string;
  modalidade: Modalidade; diasPresenciais: number[]; naturezas: Natureza[];
  entrada: string | null; encerramento: string | null;
  semana: Turno[][]; esforco: number;
}

export const CATEGORIAS_DE_AFASTAMENTO = [
  ['saude', 'Saúde'], ['cirurgia', 'Cirurgia'], ['maternidade', 'Maternidade'], ['paternidade', 'Paternidade'],
  ['luto', 'Luto'], ['casamento', 'Casamento'], ['acidente', 'Acidente'], ['outro', 'Outro'],
] as const;
export type CategoriaDeAfastamento = typeof CATEGORIAS_DE_AFASTAMENTO[number][0];
export const TIPOS_DE_EXCECAO = [
  ['parcial', 'Dia parcial'], ['feriado', 'Feriado ou ponte'], ['folga', 'Folga avulsa'], ['ferias', 'Férias'], ['afastamento', 'Afastamento'], ['extra', 'Turno extra'],
] as const;
export type TipoDeExcecao = typeof TIPOS_DE_EXCECAO[number][0];
export interface Excecao {
  id: string; oficioId: string; tipo: TipoDeExcecao;
  /** Dias `AAAA-MM-DD`, inclusive; um dia só = mesmo valor. */
  de: string; ate: string;
  /** Parcial: troca os turnos do dia; extra: acrescenta. */
  turnos?: Turno[];
  /** Feriado: a pessoa trabalha nele (comércio, saúde). */
  trabalha?: boolean;
  /** Afastamento: só a categoria. Nunca diagnóstico nem CID. */
  categoria?: CategoriaDeAfastamento;
  nome?: string; nota?: string;
}
export interface TurnoRegistrado {
  id: string; oficioId: string;
  /** O dia em que o turno começou. */
  dia: string;
  entrada: string; saida: string | null;
  pausas: { de: string; ate: string | null }[];
  origem: 'ponto' | 'previsto';
}
/** O que a conclusão do dia guarda (ADR-008): minutos e versão usados, de onde vieram, e a autoavaliação, que nunca muda pontos. */
export interface ConclusaoDoOficio {
  oficioId: string; minutos: number;
  /** `valeDesde` da versão da jornada usada. */
  versao: string; esforco: number;
  origem: 'ponto' | 'previsto';
  foco?: number; desgaste?: number; nota?: string;
}
export interface PrevistoDoDia {
  turnos: Turno[]; minutos: number;
  /** Por que não há turno, quando não há: nunca conta como falha. */
  motivo: null | 'folga' | 'feriado' | 'ferias' | 'afastamento' | 'antes-do-cadastro' | 'encerrado' | 'sem-turno';
  feriado?: string; categoria?: CategoriaDeAfastamento;
}

const pad = (valor: number) => String(valor).padStart(2, '0');
export const chaveDoDia = (data: Date) => `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
export const dataDaChave = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const CHAVE = /^\d{4}-\d{2}-\d{2}$/;
export const horaValida = (hora: unknown): hora is string => typeof hora === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
const minutosDaHora = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));

/** Duração do turno em minutos; atravessar a meia-noite soma o dia seguinte. */
export function minutosDoTurno(turno: Turno): number {
  const dur = ((minutosDaHora(turno.fim) - minutosDaHora(turno.inicio)) % 1440 + 1440) % 1440;
  return dur === 0 ? 1440 : dur;
}
export const minutosDosTurnos = (turnos: readonly Turno[]) => turnos.reduce((soma, turno) => soma + minutosDoTurno(turno), 0);
/** "09:00–12:00 · 13:00–18:00". */
export const janelaDosTurnos = (turnos: readonly Turno[]) => [...turnos].sort((a, b) => a.inicio < b.inicio ? -1 : 1).map(turno => `${turno.inicio}–${turno.fim}`).join(' · ');

/** Trava física: turnos do mesmo ofício não se sobrepõem e a soma do dia não passa de 24 h. Devolve a mensagem do problema, ou null. */
export function problemaNosTurnos(turnos: readonly Turno[]): string | null {
  if (turnos.some(turno => !horaValida(turno?.inicio) || !horaValida(turno?.fim))) return 'Use horas no formato HH:MM.';
  if (minutosDosTurnos(turnos) > 1440) return 'Os turnos de um dia não passam de 24 horas.';
  const faixas = turnos.map(turno => { const inicio = minutosDaHora(turno.inicio); return [inicio, inicio + minutosDoTurno(turno)] as const; }).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < faixas.length; i++) if (faixas[i][0] < faixas[i - 1][1]) return 'Os turnos do mesmo ofício não podem se sobrepor.';
  return null;
}
/** A cauda de um turno que atravessa a meia-noite não pode invadir o primeiro turno do dia seguinte. */
export function problemaNaSemana(semana: readonly (readonly Turno[])[]): string | null {
  if (semana.length !== 7) return 'A semana tem sete dias.';
  for (const turnos of semana) { const problema = problemaNosTurnos(turnos); if (problema) return problema; }
  for (let dia = 0; dia < 7; dia++) {
    const cauda = Math.max(0, ...semana[dia].map(turno => minutosDaHora(turno.inicio) + minutosDoTurno(turno) - 1440));
    const proximo = Math.min(1440, ...semana[(dia + 1) % 7].map(turno => minutosDaHora(turno.inicio)));
    if (cauda > proximo) return 'Um turno que passa da meia-noite invade o primeiro turno do dia seguinte.';
  }
  return null;
}

/** A versão da jornada que valia naquele dia (a última com `valeDesde` até ele). */
export function versaoEm(oficio: Pick<Oficio, 'versoes'>, dia: string): VersaoDaJornada | null {
  const validas = oficio.versoes.filter(versao => versao.valeDesde <= dia).sort((a, b) => a.valeDesde < b.valeDesde ? -1 : 1);
  return validas.at(-1) ?? null;
}

/**
 * O que está previsto para um dia: a semana da versão vigente, depois as exceções.
 * Feriado nacional é folga, a menos que a pessoa confirme que trabalha. Férias e afastamento não aceitam turno.
 * Antes do cadastro e depois do encerramento não há nada, e nada disso é falha.
 */
export function previstoDoDia(oficio: Oficio, excecoes: readonly Excecao[], dia: string): PrevistoDoDia {
  const nada = (motivo: PrevistoDoDia['motivo'], extra: Partial<PrevistoDoDia> = {}): PrevistoDoDia => ({ turnos: [], minutos: 0, motivo, ...extra });
  if (dia < oficio.cadastro) return nada('antes-do-cadastro');
  if (oficio.encerramento && dia > oficio.encerramento) return nada('encerrado');
  const versao = versaoEm(oficio, dia);
  if (!versao) return nada('antes-do-cadastro');
  const dasDatas = excecoes.filter(item => item.oficioId === oficio.id && item.de <= dia && dia <= item.ate);
  const dura = dasDatas.find(item => item.tipo === 'afastamento' || item.tipo === 'ferias');
  if (dura) return nada(dura.tipo === 'ferias' ? 'ferias' : 'afastamento', dura.categoria ? { categoria: dura.categoria } : {});
  let turnos: Turno[] = versao.semana[dataDaChave(dia).getDay()] ?? [];
  let motivo: PrevistoDoDia['motivo'] = null, feriado: string | undefined;
  const nacional = feriadoDoDia(dia);
  const feriados = dasDatas.filter(item => item.tipo === 'feriado');
  const trabalha = feriados.some(item => item.trabalha);
  if ((nacional || feriados.length) && !trabalha) { turnos = []; motivo = 'feriado'; feriado = feriados.find(item => item.nome)?.nome ?? nacional?.nome; }
  if (dasDatas.some(item => item.tipo === 'folga')) { turnos = []; motivo = 'folga'; }
  const parcial = dasDatas.find(item => item.tipo === 'parcial' && item.turnos);
  if (parcial) { turnos = parcial.turnos!; motivo = null; }
  for (const extra of dasDatas) if (extra.tipo === 'extra' && extra.turnos) { turnos = [...turnos, ...extra.turnos]; motivo = null; }
  if (!turnos.length) return nada(motivo ?? 'sem-turno', feriado ? { feriado } : {});
  return { turnos, minutos: Math.min(1440, minutosDosTurnos(turnos)), motivo: null };
}

// ---------- registro (o ponto) ----------

/** Minutos de um turno registrado, do clique de entrar ao de sair. Pausa não desconta. Turno aberto vale zero. */
export function minutosRegistrados(turno: Pick<TurnoRegistrado, 'entrada' | 'saida'>): number {
  if (!turno.saida) return 0;
  const ms = new Date(turno.saida).getTime() - new Date(turno.entrada).getTime();
  return Number.isFinite(ms) && ms > 0 ? Math.round(ms / 60000) : 0;
}
/** O dia de um turno registrado é o do início, mesmo que passe da meia-noite. */
export const diaDoRegistro = (entrada: string) => chaveDoDia(new Date(entrada));
export const minutosDoDia = (turnos: readonly TurnoRegistrado[], oficioId: string, dia: string) =>
  Math.min(1440, turnos.filter(item => item.oficioId === oficioId && item.dia === dia).reduce((soma, item) => soma + minutosRegistrados(item), 0));

/** Os turnos previstos de um dia como turnos registrados (origem "previsto": marcar o ciclo sem bater ponto). */
export function turnosPrevistos(oficioId: string, dia: string, turnos: readonly Turno[], novoId: () => string): TurnoRegistrado[] {
  const base = dataDaChave(dia);
  return turnos.map(turno => {
    const de = new Date(base.getFullYear(), base.getMonth(), base.getDate(), Number(turno.inicio.slice(0, 2)), Number(turno.inicio.slice(3)));
    const ate = new Date(de.getTime() + minutosDoTurno(turno) * 60000);
    return { id: novoId(), oficioId, dia, entrada: de.toISOString(), saida: ate.toISOString(), pausas: [], origem: 'previsto' as const };
  });
}

// ---------- validação ----------
const texto = (valor: unknown, max: number) => typeof valor === 'string' ? valor.trim().slice(0, max) : '';
const dataValida = (valor: unknown): valor is string => typeof valor === 'string' && CHAVE.test(valor) && !Number.isNaN(dataDaChave(valor).getTime());

export function validarSemana(semana: unknown): Turno[][] {
  if (!Array.isArray(semana) || semana.length !== 7 || semana.some(dia => !Array.isArray(dia))) throw new Error('A semana tem sete dias.');
  const limpa = (semana as Turno[][]).map(dia => dia.map(turno => ({ inicio: turno?.inicio, fim: turno?.fim })));
  const problema = problemaNaSemana(limpa);
  if (problema) throw new Error(problema);
  return limpa.map(dia => [...dia].sort((a, b) => a.inicio < b.inicio ? -1 : 1));
}

/** Os campos que não são a jornada: vínculo, profissão, empresa, naturezas, datas. */
export function validarDadosDoOficio(entrada: EntradaOficio) {
  if (!VINCULOS.some(item => item[0] === entrada.vinculo)) throw new Error('Escolha o vínculo.');
  const profissao = { ...(entrada.profissao.catalogoId ? { catalogoId: entrada.profissao.catalogoId } : {}), texto: texto(entrada.profissao.texto, 80) };
  if (!profissao.texto) throw new Error('Informe a profissão.');
  if (!MODALIDADES.some(item => item[0] === entrada.modalidade)) throw new Error('Escolha a modalidade.');
  if (!Array.isArray(entrada.naturezas) || entrada.naturezas.length < 1 || entrada.naturezas.length > 2 || new Set(entrada.naturezas).size !== entrada.naturezas.length
    || entrada.naturezas.some(item => !naturezaDe(item))) throw new Error('Escolha uma ou duas naturezas de trabalho.');
  if (!esforcoValido(entrada.esforco)) throw new Error('O esforço vai de 1 a 5.');
  if (entrada.entrada !== null && !dataValida(entrada.entrada)) throw new Error('Data de entrada inválida.');
  if (entrada.encerramento !== null && !dataValida(entrada.encerramento)) throw new Error('Data de encerramento inválida.');
  if (!entrada.semana.some(dia => dia.length)) throw new Error('Informe pelo menos um turno na semana.');
  const presenciais = [...new Set((entrada.diasPresenciais ?? []).filter(dia => Number.isInteger(dia) && dia >= 0 && dia <= 6))].sort();
  return {
    vinculo: entrada.vinculo, profissao,
    ...(texto(entrada.cargo, 80) ? { cargo: texto(entrada.cargo, 80) } : {}), ...(texto(entrada.empresa, 80) ? { empresa: texto(entrada.empresa, 80) } : {}),
    ...(texto(entrada.ramo, 80) ? { ramo: texto(entrada.ramo, 80) } : {}),
    modalidade: entrada.modalidade, diasPresenciais: entrada.modalidade === 'hibrido' ? presenciais : [],
    naturezas: entrada.naturezas, entrada: entrada.entrada, encerramento: entrada.encerramento,
    semana: validarSemana(entrada.semana), esforco: entrada.esforco as 1 | 2 | 3 | 4 | 5,
  };
}

/** O ofício que o cadastro descreve. A data de cadastro e a primeira versão da jornada nascem aqui; nada vale antes dela. */
export function validarOficio(entrada: EntradaOficio, id: string, hoje: string, criadoEm: string): Oficio {
  const { semana, esforco, ...dados } = validarDadosDoOficio(entrada);
  return { id, ...dados, cadastro: hoje, versoes: [{ valeDesde: hoje, regime: 'semanal', semana, esforco }], criadoEm };
}

export type EntradaExcecao = Pick<Excecao, 'tipo' | 'de' | 'ate'> & Partial<Pick<Excecao, 'turnos' | 'trabalha' | 'categoria' | 'nome' | 'nota'>>;
/** Só o que a exceção precisa: o afastamento guarda a categoria e nenhuma nota (nunca detalhe de saúde). */
export function validarExcecao(entrada: EntradaExcecao, id: string, oficioId: string): Excecao {
  if (!TIPOS_DE_EXCECAO.some(item => item[0] === entrada.tipo)) throw new Error('Escolha o tipo da exceção.');
  if (!dataValida(entrada.de) || !dataValida(entrada.ate)) throw new Error('Informe as datas.');
  if (entrada.ate < entrada.de) throw new Error('A data final não pode ser antes da inicial.');
  const base = { id, oficioId, tipo: entrada.tipo, de: entrada.de, ate: entrada.ate };
  if (entrada.tipo === 'parcial' || entrada.tipo === 'extra') {
    if (entrada.de !== entrada.ate) throw new Error('Dia parcial e turno extra valem para um dia só.');
    const turnos = entrada.turnos ?? [];
    if (!turnos.length) throw new Error('Informe o horário.');
    const problema = problemaNosTurnos(turnos);
    if (problema) throw new Error(problema);
    return { ...base, turnos: turnos.map(turno => ({ inicio: turno.inicio, fim: turno.fim })), ...(texto(entrada.nota, 200) ? { nota: texto(entrada.nota, 200) } : {}) };
  }
  if (entrada.tipo === 'afastamento') {
    if (!CATEGORIAS_DE_AFASTAMENTO.some(item => item[0] === entrada.categoria)) throw new Error('Escolha a categoria do afastamento.');
    return { ...base, categoria: entrada.categoria };
  }
  if (entrada.tipo === 'feriado') return { ...base, trabalha: entrada.trabalha === true, ...(texto(entrada.nome, 80) ? { nome: texto(entrada.nome, 80) } : {}) };
  return { ...base, ...(texto(entrada.nota, 200) ? { nota: texto(entrada.nota, 200) } : {}) };
}
