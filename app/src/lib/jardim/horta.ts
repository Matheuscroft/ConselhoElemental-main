/**
 * A Horta do Jardim (ADR-029, 24/12/2026): o canteiro é uma planta do tipo horta com um plantio. As fases são marcos do diário, e a
 * colheita guarda quanto rendeu. Nada daqui paga pontos: quem paga é a rega e os cuidados, como em qualquer planta. O app não diz o
 * que plantar nem quando colher: a previsão é da pessoa. Puro; os dias são `AAAA-MM-DD`.
 */
import { diaPorExtenso, diasEntre } from '../temporal/ultima-vez';
import { diarioDe } from './diario';
import type { Planta, Plantio, RegistroDeDiario, RegistroDoJardim } from './tipos';

export type FaseDoPlantio = 'plantado' | 'broto' | 'flor' | 'ponto' | 'colheita';
/** As fases que a pessoa marca. "Plantado" vem do próprio plantio, e "colheita", de colher. Nenhuma é obrigatória: alface não floresce antes. */
export type FaseMarcada = 'broto' | 'flor' | 'ponto';
export const FASES: readonly { id: FaseMarcada; nome: string }[] = [{ id: 'broto', nome: 'Brotou' }, { id: 'flor', nome: 'Floriu' }, { id: 'ponto', nome: 'No ponto' }];
const DE_FASE: readonly string[] = ['broto', 'flor', 'ponto', 'colheita'];

export const ehDaHorta = (planta: Planta): boolean => planta.tipo === 'horta' || !!planta.plantio;

const doPlantio = (planta: Planta, registros: readonly RegistroDoJardim[]): RegistroDeDiario[] =>
  planta.plantio ? diarioDe(registros, planta.id).filter(item => item.plantioId === planta.plantio!.id) : [];

/** A última fase anotada neste plantio, com o registro dela. */
export function faseAtual(planta: Planta, registros: readonly RegistroDoJardim[]): { fase: FaseDoPlantio; registro?: RegistroDeDiario } {
  const registro = doPlantio(planta, registros).find(item => item.marco && DE_FASE.includes(item.marco));
  return registro ? { fase: registro.marco as FaseDoPlantio, registro } : { fase: 'plantado' };
}

export interface Andamento { dias: number; /** 0 a 1, do plantio à previsão; sem previsão, `null`. */ parte: number | null; /** Dias até a previsão; negativo se já passou. */ faltam: number | null }
export function andamentoDoPlantio(plantio: Pick<Plantio, 'plantadoEm' | 'colherEm'>, hoje: string): Andamento {
  const dias = Math.max(0, diasEntre(plantio.plantadoEm, hoje));
  if (!plantio.colherEm) return { dias, parte: null, faltam: null };
  const total = Math.max(1, diasEntre(plantio.plantadoEm, plantio.colherEm));
  return { dias, parte: Math.min(1, dias / total), faltam: diasEntre(hoje, plantio.colherEm) };
}

const emDias = (n: number) => n === 1 ? '1 dia' : `${n} dias`;
/** "Plantado há 12 dias · colheita prevista para 3 de fev, em 40 dias". */
export function fraseDoPlantio(plantio: Pick<Plantio, 'plantadoEm' | 'colherEm'>, fase: FaseDoPlantio, hoje: string): string {
  const { dias, faltam } = andamentoDoPlantio(plantio, hoje), plantado = `Plantado ${dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${emDias(dias)}`}`;
  if (faltam === null || fase === 'colheita') return plantado;
  return `${plantado} · ${faltam > 0 ? `colheita prevista em ${emDias(faltam)}` : faltam === 0 ? 'colheita prevista para hoje' : `a previsão era ${diaPorExtenso(plantio.colherEm!, hoje)}`}`;
}

// ---------- quanto rendeu ----------

const chave = (valor: string) => valor.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');
export interface Rendimento { cultura: string; vezes: number; totais: { quantidade: number; unidade: string }[] }

/** Soma as colheitas por cultura, sem misturar unidades: maço não vira quilo. Quem colheu sem dizer quanto conta só a vez. */
export function somarColheitas(colheitas: readonly RegistroDeDiario[]): Rendimento[] {
  const culturas = new Map<string, Rendimento>();
  for (const { colheu } of colheitas) {
    if (!colheu) continue;
    const id = chave(colheu.cultura), atual = culturas.get(id) ?? { cultura: colheu.cultura, vezes: 0, totais: [] };
    atual.vezes++;
    if (colheu.quantidade) {
      const unidade = colheu.unidade ?? '', mesma = atual.totais.find(item => chave(item.unidade) === chave(unidade));
      if (mesma) mesma.quantidade += colheu.quantidade; else atual.totais.push({ quantidade: colheu.quantidade, unidade });
    }
    culturas.set(id, atual);
  }
  return [...culturas.values()].sort((a, b) => b.vezes - a.vezes || a.cultura.localeCompare(b.cultura, 'pt-BR'));
}
const colheitasDe = (registros: readonly RegistroDoJardim[]): RegistroDeDiario[] => registros.filter((item): item is RegistroDeDiario => item.kind === 'diario' && !!item.colheu);

/** O que o plantio de agora já rendeu. */
export const rendeuNoPlantio = (planta: Planta, registros: readonly RegistroDoJardim[]): Rendimento | null =>
  somarColheitas(doPlantio(planta, registros))[0] ?? null;
export const anosComColheita = (registros: readonly RegistroDoJardim[]): string[] => [...new Set(colheitasDe(registros).map(item => item.dia.slice(0, 4)))].sort().reverse();
export const rendimentoDoAno = (registros: readonly RegistroDoJardim[], ano: string): Rendimento[] => somarColheitas(colheitasDe(registros).filter(item => item.dia.startsWith(ano)));

const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' });
/** "12 maços e 3 kg"; sem quantidade nenhuma, fica vazio. */
export const totaisEmTexto = (totais: Rendimento['totais']): string =>
  lista.format(totais.map(({ quantidade, unidade }) => `${quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}${unidade ? ` ${unidade}` : ''}`));
export const vezesEmTexto = (vezes: number) => vezes === 1 ? '1 colheita' : `${vezes} colheitas`;

// ---------- o desenho ----------

/** Como a cultura aparece no canteiro quando está no ponto: cabeça de folhas, fruto ou raiz, e a cor. Só enfeite. */
export type FormaNoPonto = 'folha' | 'fruto';
export type CorDaCultura = 'verde' | 'vermelho' | 'laranja' | 'amarelo' | 'roxo';
const CULTURAS: readonly (readonly [RegExp, FormaNoPonto, CorDaCultura])[] = [
  [/alface|couve|rucula|espinafre|repolho|agriao|acelga|brocolis|chicoria|salsa|coentro|cebolinha|manjericao|hortela/, 'folha', 'verde'],
  [/tomate|morango|pimenta|rabanete|acerola/, 'fruto', 'vermelho'], [/cenoura|abobora|moranga/, 'fruto', 'laranja'],
  [/milho|maracuja|batata|mandioca|macaxeira|aipim/, 'fruto', 'amarelo'], [/beterraba|berinjela|uva|cebola roxa/, 'fruto', 'roxo'],
  [/pepino|vagem|quiabo|abobrinha|chuchu|jilo|ervilha|pimentao/, 'fruto', 'verde'],
];
export function aparenciaDaCultura(cultura: string | undefined): { forma: FormaNoPonto; cor: CorDaCultura } {
  const nome = chave(cultura ?? ''), achada = CULTURAS.find(([padrao]) => padrao.test(nome));
  return achada ? { forma: achada[1], cor: achada[2] } : { forma: 'fruto', cor: 'amarelo' };
}
/** Quantos pés cabem no desenho: de 3 a 18. Sem dizer quantos são, 8. */
export const pesNoDesenho = (pes: number | undefined): number => Math.min(18, Math.max(3, pes ?? 8));
