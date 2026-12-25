/**
 * Fase 3 do Ofício (ADR-008): padrões da autoavaliação, cruzamento com a Maré, aniversário de empresa e exportação.
 * Tudo aqui só lê: nada muda pontos. Padrão é coincidência, não causa, e só aparece com dias suficientes.
 */
import { camposDo, detalhesDoDia } from './campos';
import { cruzamentos, MINIMO_DE_DIAS, type Cruzamento } from '@/lib/mare/padroes';
import type { RegistroMare } from '@/lib/mare/registros';
import { dataDaChave, minutosRegistrados, type ConclusaoDoOficio, type Excecao, type Oficio, type TurnoRegistrado } from './jornada';

export interface DiaConcluido { dia: string; oficio: ConclusaoDoOficio }

/** Os dias concluídos do ofício, a partir das conclusões do ciclo (cada uma com `dateKey` e o que o ofício guardou). */
export const diasConcluidos = (completions: ReadonlyArray<{ dateKey?: string; oficio?: ConclusaoDoOficio }>): DiaConcluido[] =>
  completions.flatMap(item => item.dateKey && item.oficio ? [{ dia: item.dateKey, oficio: item.oficio }] : []);

export interface GrupoDePadrao { id: string; nome: string; dias: number; foco: number | null; desgaste: number | null }
const NOMES_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const FAIXAS: ReadonlyArray<{ id: string; nome: string; vale: (minutos: number) => boolean }> = [
  { id: 'curta', nome: 'Até 6h', vale: minutos => minutos <= 360 },
  { id: 'media', nome: 'De 6h a 8h', vale: minutos => minutos > 360 && minutos <= 480 },
  { id: 'longa', nome: 'De 8h a 10h', vale: minutos => minutos > 480 && minutos <= 600 },
  { id: 'muito-longa', nome: 'Mais de 10h', vale: minutos => minutos > 600 },
];
const media = (valores: number[]) => valores.length ? Math.round(valores.reduce((soma, valor) => soma + valor, 0) / valores.length * 10) / 10 : null;

function agrupar(dias: readonly DiaConcluido[], chaveDe: (dia: DiaConcluido) => string, nomeDe: (id: string) => string, ordem: readonly string[]): GrupoDePadrao[] {
  const mapa = new Map<string, DiaConcluido[]>();
  for (const dia of dias) { const chave = chaveDe(dia); mapa.set(chave, [...(mapa.get(chave) ?? []), dia]); }
  return ordem.flatMap(id => {
    const doGrupo = mapa.get(id) ?? [];
    const avaliados = doGrupo.filter(item => item.oficio.foco !== undefined || item.oficio.desgaste !== undefined);
    if (avaliados.length < MINIMO_DE_DIAS) return [];
    return [{ id, nome: nomeDe(id), dias: avaliados.length,
      foco: media(avaliados.flatMap(item => item.oficio.foco === undefined ? [] : [item.oficio.foco])),
      desgaste: media(avaliados.flatMap(item => item.oficio.desgaste === undefined ? [] : [item.oficio.desgaste])) }];
  });
}

export interface PadroesDaAutoavaliacao { avaliados: number; porDiaDaSemana: GrupoDePadrao[]; porDuracao: GrupoDePadrao[] }
/** Foco e desgaste médios por dia da semana e por duração da jornada. Só entra grupo com pelo menos `MINIMO_DE_DIAS` dias avaliados. */
export function padroesDaAutoavaliacao(dias: readonly DiaConcluido[]): PadroesDaAutoavaliacao {
  const avaliados = dias.filter(item => item.oficio.foco !== undefined || item.oficio.desgaste !== undefined);
  const ordemSemana = ['1', '2', '3', '4', '5', '6', '0'];
  return {
    avaliados: avaliados.length,
    porDiaDaSemana: agrupar(avaliados, item => String(dataDaChave(item.dia).getDay()), id => NOMES_DA_SEMANA[Number(id)], ordemSemana),
    porDuracao: agrupar(avaliados, item => FAIXAS.find(faixa => faixa.vale(item.oficio.minutos))?.id ?? 'media', id => FAIXAS.find(faixa => faixa.id === id)!.nome, FAIXAS.map(faixa => faixa.id)),
  };
}

/**
 * O humor da Maré nos dias de jornada longa (mais de 8h) e nos dias de trabalho comum, comparados com os dias sem essa jornada.
 * Vem do mesmo cálculo da Maré; é coincidência, não causa. Sem dias suficientes de cada lado, a lista vem vazia.
 */
export function humorNosDiasDeJornada(registros: readonly RegistroMare[], dias: readonly DiaConcluido[]): Cruzamento[] {
  const longos = new Set(dias.filter(item => item.oficio.minutos > 480).map(item => item.dia));
  const todos = new Set(dias.map(item => item.dia));
  return cruzamentos(registros, [
    { id: 'jornada-longa', nome: 'Dias de jornada longa (mais de 8h)', dias: longos },
    { id: 'dia-de-trabalho', nome: 'Dias de trabalho', dias: todos },
  ]);
}

export interface Confra { dia: string; emDias: number; hoje: boolean }
/** O lembrete da confraternização da empresa: só enquanto a data não passou. Sem data, ou já passada, nada (a pessoa atualiza quando marcarem outra). */
export function proximaConfra(confra: string | null | undefined, hoje: Date): Confra | null {
  if (!confra) return null;
  const emDias = Math.round((dataDaChave(confra).getTime() - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12).getTime()) / 86400000);
  return emDias < 0 ? null : { dia: confra, emDias, hoje: emDias === 0 };
}

const BOM = String.fromCharCode(0xFEFF);
const campo = (texto: string) => {
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[",\n\r;]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};
export interface OpcoesDaExportacao { incluirNota: boolean; incluirCategoria: boolean; /** Os campos do dia da profissão. */ incluirCampos?: boolean }

/** Uma linha por dia com turno ou conclusão: minutos, origem, esforço, avaliação. A nota e a categoria de afastamento só entram se a pessoa marcar. */
export function paraCsv(oficio: Oficio, turnos: readonly TurnoRegistrado[], dias: readonly DiaConcluido[], excecoes: readonly Excecao[], opcoes: OpcoesDaExportacao): string {
  const minutosPorDia = new Map<string, number>();
  for (const turno of turnos.filter(item => item.oficioId === oficio.id && item.saida)) {
    const pausas = turno.pausas.reduce((soma, pausa) => soma + (pausa.ate ? Math.max(0, Math.round((new Date(pausa.ate).getTime() - new Date(pausa.de).getTime()) / 60000)) : 0), 0);
    minutosPorDia.set(turno.dia, (minutosPorDia.get(turno.dia) ?? 0) + Math.max(0, minutosRegistrados(turno) - pausas));
  }
  const porDia = new Map(dias.map(item => [item.dia, item.oficio]));
  const todos = [...new Set([...minutosPorDia.keys(), ...porDia.keys()])].sort();
  const campos = opcoes.incluirCampos ? camposDo(oficio) : [];
  const cabecalho = ['dia', 'minutos', 'origem', 'esforco', 'foco', 'desgaste', ...(opcoes.incluirNota ? ['nota'] : []), ...campos.map(item => item.nome)];
  const linhas = todos.map(dia => {
    const conclusao = porDia.get(dia);
    const detalhes = detalhesDoDia(turnos, oficio.id, dia);
    return [dia, String(conclusao?.minutos ?? minutosPorDia.get(dia) ?? 0), conclusao?.origem ?? 'ponto', conclusao ? String(conclusao.esforco) : '',
      conclusao?.foco === undefined ? '' : String(conclusao.foco), conclusao?.desgaste === undefined ? '' : String(conclusao.desgaste), ...(opcoes.incluirNota ? [conclusao?.nota ?? ''] : []),
      ...campos.map(item => detalhes[item.id] === undefined ? '' : detalhes[item.id] === true ? 'sim' : String(detalhes[item.id]))].map(campo).join(',');
  });
  const ausencias = excecoes.filter(item => item.oficioId === oficio.id && ['folga', 'feriado', 'ferias', 'afastamento'].includes(item.tipo))
    .map(item => [item.de, item.ate, item.tipo, opcoes.incluirCategoria && item.categoria ? item.categoria : ''].map(campo).join(','));
  return `${BOM}${[cabecalho.map(campo).join(','), ...linhas, '', ['de', 'ate', 'tipo', 'categoria'].join(','), ...ausencias].join('\r\n')}\r\n`;
}

/** JSON com o cadastro (sem nada pessoal além do que a pessoa escreveu), os dias e as exceções. Os campos do dia só entram se a pessoa marcar. */
export function paraJson(oficio: Oficio, turnos: readonly TurnoRegistrado[], dias: readonly DiaConcluido[], excecoes: readonly Excecao[], opcoes: OpcoesDaExportacao, agora = new Date()): string {
  return JSON.stringify({
    origem: 'Conselho Elemental · Ofício', exportadoEm: agora.toISOString(),
    oficio: { profissao: oficio.profissao, vinculo: oficio.vinculo, cargo: oficio.cargo ?? null, empresa: oficio.empresa ?? null, modalidade: oficio.modalidade, entrada: oficio.entrada, versoes: oficio.versoes },
    turnos: turnos.filter(item => item.oficioId === oficio.id).map(({ detalhes, ...resto }) => opcoes.incluirCampos && detalhes ? { ...resto, detalhes } : resto),
    dias: dias.map(item => ({ dia: item.dia, minutos: item.oficio.minutos, origem: item.oficio.origem, esforco: item.oficio.esforco, foco: item.oficio.foco ?? null, desgaste: item.oficio.desgaste ?? null,
      ...(opcoes.incluirNota && item.oficio.nota ? { nota: item.oficio.nota } : {}) })),
    excecoes: excecoes.filter(item => item.oficioId === oficio.id).map(({ categoria, ...resto }) => opcoes.incluirCategoria && categoria ? { ...resto, categoria } : resto),
  }, null, 2);
}
