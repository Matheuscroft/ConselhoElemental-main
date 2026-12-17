/**
 * O que a tela da Maré lê dos registros, além dos padrões: grupos para escolher sem procurar, a linha do período
 * e frases curtas. Tudo puro e só leitura: nada aqui muda pontos nem diagnostica.
 */
import { EMOCOES, MOTIVOS, chaveDoDia, dataDaChave, emocoesDaRegua, faixaDaEnergia, nomeDaEnergia, regiaoDe, registrosDoDia, valorDoDia, type Emocao, type EnergiaDaEmocao, type Motivo, type RegistroMare, type Regiao } from './registros';
import { MINIMO_DE_DIAS } from './padroes';

export interface Grupo<T> { id: string; nome: string; itens: T[] }

const NOMES_DA_FAIXA: Record<EnergiaDaEmocao, string> = { alta: 'Mais agitadas', media: 'No meio', baixa: 'Mais quietas' };
const NOMES_DO_LADO: Record<Regiao, string> = { agradavel: 'Agradáveis', neutra: 'Neutras', desagradavel: 'Desagradáveis' };

/** As emoções que a pessoa mais marcou deste lado da régua. Só depois de algum uso: duas vezes cada, no mínimo. */
export function maisMarcadas(registros: readonly RegistroMare[], valor: number, limite = 4): Emocao[] {
  const vezes = new Map<string, number>();
  for (const item of registros) for (const id of item.emocoes) vezes.set(id, (vezes.get(id) ?? 0) + 1);
  return emocoesDaRegua(valor).filter(item => (vezes.get(item.id) ?? 0) >= 2)
    .sort((a, b) => (vezes.get(b.id) ?? 0) - (vezes.get(a.id) ?? 0) || a.nome.localeCompare(b.nome, 'pt-BR')).slice(0, limite);
}

/**
 * As emoções em grupos curtos: as mais marcadas primeiro, depois o lado da régua separado pela agitação
 * (a faixa da energia informada vem na frente) e, com `todas`, os outros lados. Nenhuma aparece duas vezes.
 */
export function gruposDeEmocoes(valor: number, { energia = null, todas = false, registros = [] }: { energia?: number | null; todas?: boolean; registros?: readonly RegistroMare[] } = {}): Grupo<Emocao>[] {
  const costume = maisMarcadas(registros, valor), usadas = new Set(costume.map(item => item.id));
  const doLado = emocoesDaRegua(valor).filter(item => !usadas.has(item.id));
  const porFaixa = (faixa: EnergiaDaEmocao) => doLado.filter(item => item.energia === faixa);
  // Um grupo de uma emoção só não ajuda a achar nada: junta-se às quietas.
  const meio = porFaixa('media'), juntar = meio.length < 2 || regiaoDe(valor) === 'neutra';
  const faixas: Grupo<Emocao>[] = regiaoDe(valor) === 'neutra' ? [{ id: 'lado', nome: costume.length ? 'Outras' : '', itens: doLado }]
    : [{ id: 'alta', nome: NOMES_DA_FAIXA.alta, itens: porFaixa('alta') }, ...(juntar ? [] : [{ id: 'media', nome: NOMES_DA_FAIXA.media, itens: meio }]),
      { id: 'baixa', nome: NOMES_DA_FAIXA.baixa, itens: juntar ? [...porFaixa('baixa'), ...meio] : porFaixa('baixa') }];
  const primeira = faixaDaEnergia(energia);
  const ordenadas = primeira === null ? faixas : [...faixas].sort((a, b) => Number(b.id === primeira) - Number(a.id === primeira));
  const outras = todas ? (['agradavel', 'neutra', 'desagradavel'] as const).filter(lado => lado !== regiaoDe(valor))
    .map(lado => ({ id: lado, nome: NOMES_DO_LADO[lado], itens: EMOCOES.filter(item => item.regiao === lado) })) : [];
  return [...(costume.length ? [{ id: 'costume', nome: 'Você costuma marcar', itens: costume }] : []), ...ordenadas, ...outras].filter(grupo => grupo.itens.length > 0);
}

/** O nome da energia que se entende sozinho, fora da régua dela: "Energia média". */
export const energiaPorExtenso = (valor: number): string => { const nome = nomeDaEnergia(valor); return /energia/i.test(nome) ? nome : `Energia ${nome.toLowerCase()}`; };

const motivo = (id: string) => MOTIVOS.find(item => item.id === id) as Motivo;
/** Os mesmos motivos do catálogo, em três assuntos. */
export const GRUPOS_DE_MOTIVOS: ReadonlyArray<Grupo<Motivo>> = [
  { id: 'eu', nome: 'Corpo e mente', itens: ['saude', 'sono', 'corpo-e-treino', 'alimentacao', 'autocuidado', 'espiritualidade', 'hobbies'].map(motivo) },
  { id: 'pessoas', nome: 'Pessoas', itens: ['familia', 'parceria', 'amizades', 'comunidade'].map(motivo) },
  { id: 'vida', nome: 'Rotina e mundo', itens: ['trabalho', 'estudos', 'dinheiro', 'casa', 'clima', 'noticias'].map(motivo) },
];

export interface PontoDaMare { dia: string; valor: number; minimo: number; maximo: number; registros: number }
/** Um ponto por dia com registro, do mais antigo para o mais novo, com o menor e o maior valor do dia. */
export function pontosDaMare(registros: readonly RegistroMare[]): PontoDaMare[] {
  return [...new Set(registros.map(item => item.dia))].sort().map(dia => {
    const doDia = registrosDoDia(registros, dia), valores = doDia.map(item => item.valor);
    return { dia, valor: valorDoDia(doDia, dia) as number, minimo: Math.min(...valores), maximo: Math.max(...valores), registros: doDia.length };
  });
}

const media = (valores: readonly number[]) => valores.reduce((soma, valor) => soma + valor, 0) / valores.length;
const umaCasa = (valor: number) => Math.round(valor * 10) / 10;

/** O degrau que mais se repetiu entre os dias; no empate, o mais recente. Sem registros, nulo. */
export function mareMaisComum(pontos: readonly PontoDaMare[]): number | null {
  const vezes = new Map<number, number>();
  for (const ponto of pontos) vezes.set(ponto.valor, (vezes.get(ponto.valor) ?? 0) + 1);
  let melhor: number | null = null;
  for (const ponto of pontos) if (melhor === null || (vezes.get(ponto.valor) as number) >= (vezes.get(melhor) as number)) melhor = ponto.valor;
  return melhor;
}

/** A média do período contra a do período anterior do mesmo tamanho. Só com dias suficientes dos dois lados. */
export function variacaoDoPeriodo(registros: readonly RegistroMare[], hoje: Date, dias: number): number | null {
  const corte = (n: number) => chaveDoDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - n + 1, 12));
  const pontos = pontosDaMare(registros), inicio = corte(dias), antes = corte(dias * 2);
  const agora = pontos.filter(item => item.dia >= inicio), anterior = pontos.filter(item => item.dia >= antes && item.dia < inicio);
  if (agora.length < MINIMO_DE_DIAS || anterior.length < MINIMO_DE_DIAS) return null;
  return umaCasa(media(agora.map(item => item.valor)) - media(anterior.map(item => item.valor)));
}

/** O dia da semana com a maré mais alta. Precisa de três vezes o mesmo dia e de dois dias da semana para comparar. */
export function diaDaSemanaMaisAlto(pontos: readonly PontoDaMare[]): { dia: number; media: number } | null {
  const porDia = Array.from({ length: 7 }, () => [] as number[]);
  for (const ponto of pontos) porDia[dataDaChave(ponto.dia).getDay()].push(ponto.valor);
  const validos = porDia.flatMap((valores, dia) => valores.length >= MINIMO_DE_DIAS ? [{ dia, media: umaCasa(media(valores)) }] : []);
  if (validos.length < 2) return null;
  const [primeiro, segundo] = validos.sort((a, b) => b.media - a.media);
  return primeiro.media > segundo.media ? primeiro : null;
}

export interface LadosDoMotivo { id: string; nome: string; vezes: number; agradavel: number; neutra: number; desagradavel: number }
/** Cada motivo e de que lado da régua ele apareceu, em registros. */
export function ladosDosMotivos(registros: readonly RegistroMare[], limite = 6): LadosDoMotivo[] {
  const mapa = new Map<string, LadosDoMotivo>();
  for (const item of registros) for (const id of item.motivos) {
    const atual = mapa.get(id) ?? { id, nome: MOTIVOS.find(m => m.id === id)?.nome ?? id, vezes: 0, agradavel: 0, neutra: 0, desagradavel: 0 };
    atual.vezes += 1; atual[regiaoDe(item.valor)] += 1; mapa.set(id, atual);
  }
  return [...mapa.values()].sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome, 'pt-BR')).slice(0, limite);
}

/** Os meses para o calendário, do atual para trás, até o primeiro registro (dois, no mínimo). `mes` vai de 0 a 11. */
export function mesesDaMare(registros: readonly RegistroMare[], hoje: Date): Array<{ ano: number; mes: number }> {
  const primeiro = registros.reduce<string | null>((menor, item) => menor === null || item.dia < menor ? item.dia : menor, null);
  const inicio = primeiro ? dataDaChave(primeiro) : hoje;
  const total = Math.max(2, (hoje.getFullYear() - inicio.getFullYear()) * 12 + hoje.getMonth() - inicio.getMonth() + 1);
  return Array.from({ length: total }, (_, i) => { const data = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1); return { ano: data.getFullYear(), mes: data.getMonth() }; });
}
