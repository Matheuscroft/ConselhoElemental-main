/**
 * Caldeirão, fase 3 (ADR-011): o mês, os cruzamentos e a exportação. Tudo puro e só leitura: nada aqui muda pontos,
 * nada diagnostica e nenhum cruzamento afirma causa. As médias usam só dias registrados (um dia pela metade enganaria),
 * e cada lado precisa de pelo menos 3 dias.
 */
import { MINIMO_DE_DIAS } from '@/lib/mare/padroes';
import { chaveDoDia, dataDaChave, diasAntes } from '@/lib/repouso/noites';
import { diaRegistrado, doDia, ehAlimento, somar, type Lancamento, type Refeicao } from './dia';

export const diasRegistrados = (lista: readonly Lancamento[], refeicoes: readonly Refeicao[]): string[] =>
  [...new Set(lista.map(item => item.dia))].filter(dia => diaRegistrado(lista, refeicoes, dia)).sort();

export interface CelulaDoMes { dia: string; kcal: number | null; registrado: boolean; doMes: boolean }
/** O mês numa grade de semanas, de domingo a sábado. `mes` vai de 0 a 11. */
export function mesDe(lista: readonly Lancamento[], refeicoes: readonly Refeicao[], ano: number, mes: number): CelulaDoMes[][] {
  const primeiro = new Date(ano, mes, 1, 12), ultimo = new Date(ano, mes + 1, 0, 12);
  const semanas = Math.ceil((primeiro.getDay() + ultimo.getDate()) / 7);
  return Array.from({ length: semanas }, (_, s) => Array.from({ length: 7 }, (_, d) => {
    const data = new Date(ano, mes, 1 - primeiro.getDay() + s * 7 + d, 12), dia = chaveDoDia(data);
    const itens = doDia(lista, dia);
    return { dia, kcal: itens.some(ehAlimento) ? somar(itens).kcal : null, registrado: diaRegistrado(lista, refeicoes, dia), doMes: data.getMonth() === mes };
  }));
}

const media = (valores: readonly number[]) => valores.reduce((soma, valor) => soma + valor, 0) / valores.length;

export interface Comparacao { id: string; titulo: string; unidade: string; com: { nome: string; media: number; dias: number }; sem: { nome: string; media: number; dias: number } }

function comparar(id: string, titulo: string, unidade: string, pontos: ReadonlyArray<{ valor: number; lado: boolean }>, nomes: [string, string], casas = 0): Comparacao | null {
  const com = pontos.filter(item => item.lado).map(item => item.valor), sem = pontos.filter(item => !item.lado).map(item => item.valor);
  if (com.length < MINIMO_DE_DIAS || sem.length < MINIMO_DE_DIAS) return null;
  const r = (valor: number) => Math.round(valor * 10 ** casas) / 10 ** casas;
  return { id, titulo, unidade, com: { nome: nomes[0], media: r(media(com)), dias: com.length }, sem: { nome: nomes[1], media: r(media(sem)), dias: sem.length } };
}

export interface OutrosRegistros {
  /** Dias com treino concluído. */
  treinos: ReadonlySet<string>;
  /** Minutos dormidos na noite que terminou naquele dia (Repouso). */
  noites: ReadonlyMap<string, number>;
  /** Humor médio do dia na Maré (−3 a +3). */
  humores: ReadonlyMap<string, number>;
}

const seguinte = (dia: string) => chaveDoDia(diasAntes(dataDaChave(dia), -1));
const vespera = (dia: string) => chaveDoDia(diasAntes(dataDaChave(dia), 1));

export function cruzamentosDaMesa(lista: readonly Lancamento[], refeicoes: readonly Refeicao[], outros: OutrosRegistros): Comparacao[] {
  const dias = diasRegistrados(lista, refeicoes).map(dia => ({ dia, totais: somar(doDia(lista, dia)), ceia: doDia(lista, dia).some(item => item.refeicaoId === 'ceia' && ehAlimento(item)) }));
  const { treinos, noites, humores } = outros;
  const saidas = [
    treinos.size ? comparar('treino', 'Proteína e treino', 'g de proteína', dias.map(item => ({ valor: item.totais.proteina, lado: treinos.has(item.dia) })), ['Dias de treino', 'Dias sem treino']) : null,
    treinos.size ? comparar('pos-treino', 'Proteína no dia seguinte ao treino', 'g de proteína', dias.map(item => ({ valor: item.totais.proteina, lado: treinos.has(vespera(item.dia)) })), ['Depois de treinar', 'Outros dias']) : null,
    comparar('ceia', 'Ceia e a noite seguinte', 'min de sono', dias.flatMap(item => { const sono = noites.get(seguinte(item.dia)); return sono === undefined ? [] : [{ valor: sono, lado: item.ceia }]; }), ['Noites depois de ceia', 'Noites sem ceia']),
    comparar('humor', 'Calorias e humor', 'kcal', dias.flatMap(item => { const humor = humores.get(item.dia); return !humor ? [] : [{ valor: item.totais.kcal, lado: humor > 0 }]; }), ['Dias de humor agradável', 'Dias de humor desagradável']),
  ];
  return saidas.filter((item): item is Comparacao => !!item);
}

export interface SemanaDePeso { de: string; kcal: number | null; dias: number; peso: number | null }
/** As últimas semanas (7 dias cada, terminando hoje): média de kcal dos dias registrados e o último peso medido nelas. */
export function pesoPorSemana(lista: readonly Lancamento[], refeicoes: readonly Refeicao[], medidas: ReadonlyArray<{ measuredAt: string; weightKg?: number }>, hoje: Date, semanas = 8): SemanaDePeso[] {
  const registrados = new Set(diasRegistrados(lista, refeicoes));
  const pesos = medidas.filter(item => item.weightKg).map(item => ({ dia: chaveDoDia(new Date(item.measuredAt)), peso: item.weightKg!, em: item.measuredAt })).sort((a, b) => a.em.localeCompare(b.em));
  return Array.from({ length: semanas }, (_, i) => {
    const dias = Array.from({ length: 7 }, (_, d) => chaveDoDia(diasAntes(hoje, (semanas - 1 - i) * 7 + 6 - d)));
    const kcal = dias.filter(dia => registrados.has(dia)).map(dia => somar(doDia(lista, dia)).kcal);
    const noPeriodo = pesos.filter(item => item.dia >= dias[0] && item.dia <= dias[6]);
    return { de: dias[0], kcal: kcal.length ? Math.round(media(kcal)) : null, dias: kcal.length, peso: noPeriodo.at(-1)?.peso ?? null };
  }).filter(item => item.kcal !== null || item.peso !== null);
}

// ---------- exportar ----------

const BOM = String.fromCharCode(0xFEFF);
/** Campo de CSV: aspas dobradas e, contra fórmula em planilha, um apóstrofo antes de = + - @. */
const campo = (texto: string) => {
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[",\n\r;]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};
const ordenados = (lista: readonly Lancamento[]) => [...lista].sort((a, b) => a.dia.localeCompare(b.dia) || a.criadoEm.localeCompare(b.criadoEm));
const VALORES = ['kcal', 'proteina', 'carbo', 'gordura', 'fibra', 'sodio', 'acucares'] as const;

/** CSV com BOM (abre certo no Excel): uma linha por lançamento. */
export function paraCsv(lista: readonly Lancamento[], refeicoes: readonly Refeicao[]): string {
  const nome = (id: string) => refeicoes.find(item => item.id === id)?.nome ?? id;
  const cabecalho = ['dia', 'refeicao', 'alimento', 'origem', 'quantidade', 'unidade', 'gramas', 'kcal', 'proteina_g', 'carboidrato_g', 'gordura_g', 'fibra_g', 'sodio_mg', 'acucares_g'];
  const linhas = ordenados(lista).map(item => [item.dia, nome(item.refeicaoId), item.nome, item.origem,
    ...[item.quantidade, item.unidade, item.gramas, ...VALORES.map(valor => item[valor])].map(valor => valor === null ? '' : String(valor)),
  ].map(campo).join(','));
  return `${BOM}${[cabecalho.join(','), ...linhas].join('\r\n')}\r\n`;
}

/** JSON com o diário e a despensa, para ler sem o app. Perfil e medidas do corpo não entram. */
export function paraJson(lista: readonly Lancamento[], refeicoes: readonly Refeicao[], despensa: readonly unknown[], agora = new Date()): string {
  return JSON.stringify({
    origem: 'Conselho Elemental · Caldeirão', exportadoEm: agora.toISOString(), refeicoes,
    lancamentos: ordenados(lista).map(item => Object.fromEntries(Object.entries(item).filter(([chave]) => chave !== 'meta'))),
    despensa,
  }, null, 2);
}
