/**
 * Lista para levar ao médico: o que a pessoa anotou, em texto simples, montado no próprio aparelho.
 * Pura. Não inclui estoque nem compras, e não sugere nada: só repete o que foi cadastrado e tomado.
 * Nome de remédio é dado de saúde: a lista só sai quando a pessoa pede, e o app não a envia a lugar nenhum.
 */
import { CATEGORIAS, descreverCompostos, formaDe, pausadoAgora, unidadeDe, type CategoriaBotica, type ItemBotica } from './itens';

const br = (dia: string) => dia.split('-').reverse().join('/');
const num = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Quantas vezes cada item "quando necessário" foi usado no período. */
export interface UsosParaLista { dias: number; vezes: ReadonlyMap<string, number> }
export interface AdesaoParaLista { dias: number; tomadas: number; vencidas: number }

const TITULOS: Record<CategoriaBotica, string> = { remedio: 'REMÉDIOS', suplemento: 'SUPLEMENTOS', cuidado: 'CUIDADOS' };

function linhasDoItem(item: ItemBotica, descreverAgenda: (item: ItemBotica) => string, usos?: UsosParaLista): string[] {
  const detalhe = [descreverCompostos(item), formaDe(item.forma).rotulo.toLowerCase()].filter(Boolean).join(', ');
  const linhas = [`- ${item.nome}${detalhe ? `: ${detalhe}` : ''}`];
  if (item.necessario) {
    const vezes = usos?.vezes.get(item.id) ?? 0;
    linhas.push(`  Uso: quando necessário.${usos ? vezes ? ` Usado ${vezes} ${vezes === 1 ? 'vez' : 'vezes'} nos últimos ${usos.dias} dias.` : ` Sem uso nos últimos ${usos.dias} dias.` : ''}`);
  } else {
    const doses = item.horarios.map(h => `${num(h.dose)} ${unidadeDe(item.forma, h.dose)} às ${h.hora}`).join('; ');
    linhas.push(`  ${doses}. ${descreverAgenda(item)}.`);
  }
  const periodo = [`desde ${br(item.inicio)}`, item.fim ? `até ${br(item.fim)}` : ''].filter(Boolean).join(' ');
  linhas.push(`  ${periodo.charAt(0).toUpperCase()}${periodo.slice(1)}.${pausadoAgora(item) ? ' Pausado no momento.' : ''}`);
  if (item.instrucoes) linhas.push(`  Instruções: ${item.instrucoes}`);
  return linhas;
}

/** Itens ativos (não arquivados), agrupados por categoria, mais a adesão do período quando houver. */
export function listaParaMedico(itens: readonly ItemBotica[], hoje: string, descreverAgenda: (item: ItemBotica) => string, adesao?: AdesaoParaLista, usos?: UsosParaLista): string {
  const ativos = itens.filter(item => !item.arquivado);
  const saida = [`Lista de remédios, suplementos e cuidados — ${br(hoje)}`, 'Anotada por mim no aplicativo. Não substitui receita nem bula.', ''];
  if (!ativos.length) return [...saida, 'Nenhum item cadastrado.'].join('\n');
  for (const { valor } of CATEGORIAS) {
    const doGrupo = ativos.filter(item => item.categoria === valor).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (!doGrupo.length) continue;
    saida.push(TITULOS[valor]);
    for (const item of doGrupo) saida.push(...linhasDoItem(item, descreverAgenda, usos));
    saida.push('');
  }
  if (adesao && adesao.vencidas > 0) {
    saida.push(`Doses tomadas nos últimos ${adesao.dias} dias: ${adesao.tomadas} de ${adesao.vencidas} (${Math.round((adesao.tomadas / adesao.vencidas) * 100)}%).`);
  }
  return saida.join('\n').trimEnd();
}
