/**
 * Recados do Caldeirão (ADR-023): nada registrado hoje, o dia de ontem em aberto, a proteína abaixo da meta na semana e, de
 * cuidado, a mesma regra do apoio do módulo (dias registrados bem abaixo do gasto basal). Sem calorias nem alimentos no texto.
 * Só para quem registrou na última semana. O que está em casa e vence tem um recado próprio, agrupado. Puro.
 */
import { diaRegistrado, doDia, metaDoDia, somar, sugerirProfissional } from '@/lib/alimentacao/dia';
import { faixaDe, resumoDaCasa, venceEm, type AlimentoEmCasa } from '@/lib/alimentacao/em-casa';
import type { Recado } from '../tipos';
import { chaveDoDia, segundaDe, somarDias, type FonteDeRecados } from './comum';

/** "Ontem em aberto" também para quem não registrou nada ontem, se costuma fechar os dias. */
export const COSTUMA_FECHAR = 4;
/** Proteína: dias fechados na semana para valer a média, e a fração da meta abaixo da qual o recado aparece. */
export const PROTEINA_DIAS = 4;
export const PROTEINA_FRACAO = 0.8;

const CALDEIRAO = { rotulo: 'Abrir o Caldeirão', rota: '/caldeirao' };

/** Em casa: um recado só para tudo que venceu ou vence nesta semana. Só quantidades; quais são, a tela mostra. */
function recadosDaCasa(itens: readonly AlimentoEmCasa[], hoje: string): Recado[] {
  const { vencidos, semana, proximo } = resumoDaCasa(itens, hoje), total = vencidos + semana;
  if (!total) return [];
  const contar = (quantos: number) => `${quantos} ${quantos === 1 ? 'alimento' : 'alimentos'}`;
  const ids = itens.filter(item => faixaDe(venceEm(item), hoje) !== 'depois').map(item => item.id).sort();
  return [{
    id: `caldeirao:casa:${ids.join(',')}`, modulo: 'alimentacao', tipo: 'atencao', peso: vencidos || proximo === hoje ? 20 : 10,
    titulo: semana ? `${contar(semana)} ${semana === 1 ? 'vence' : 'vencem'} ${semana === 1 && proximo === hoje ? 'hoje' : 'esta semana'}` : `${contar(vencidos)} ${vencidos === 1 ? 'passou' : 'passaram'} da validade`,
    ...(semana && vencidos ? { apoio: `${contar(vencidos)} já ${vencidos === 1 ? 'passou' : 'passaram'} da data` } : {}),
    acao: { rotulo: 'Ver o que está em casa', rota: '/caldeirao?ver=em-casa' }, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  }];
}

export const recadosDoCaldeirao: FonteDeRecados = (estado, agora, opcoes) =>
  [...recadosDaCasa(estado.alimentosEmCasa ?? [], chaveDoDia(agora)), ...recadosDoDiario(estado, agora, opcoes)];

const recadosDoDiario: FonteDeRecados = (estado, agora) => {
  const lista = estado.foodEntries ?? [], refeicoes = estado.caldeirao?.refeicoes;
  if (!lista.length || !refeicoes) return [];
  const hoje = chaveDoDia(agora), ontem = somarDias(hoje, -1), recados: Recado[] = [];
  const semana = Array.from({ length: 7 }, (_, n) => somarDias(hoje, -1 - n));
  if (!lista.some(item => item.dia >= semana[6])) return [];
  const fechado = (dia: string) => diaRegistrado(lista, refeicoes, dia);

  if (!doDia(lista, hoje).length) recados.push({
    id: `caldeirao:vazio:${hoje}`, modulo: 'alimentacao', tipo: 'convite', peso: 10,
    titulo: 'Nenhuma refeição registrada hoje', acao: CALDEIRAO, dispensar: { dias: 1 }, maisTarde: { horas: 3 }, janela: { de: 13, ate: 22 },
  });

  const costuma = semana.slice(1).filter(fechado).length >= COSTUMA_FECHAR;
  if (!fechado(ontem) && (doDia(lista, ontem).length > 0 || costuma)) recados.push({
    id: `caldeirao:ontem:${ontem}`, modulo: 'alimentacao', tipo: 'convite', peso: 15,
    titulo: 'O dia de ontem ficou em aberto', apoio: 'Falta alguma refeição ou um “não comi”',
    acao: { rotulo: 'Completar ontem', rota: `/caldeirao?dia=${ontem}` }, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
  });

  const dias = semana.filter(fechado).map(dia => ({ dia, proteina: somar(doDia(lista, dia)).proteina, meta: metaDoDia(lista, dia) ?? estado.caldeirao?.meta ?? null }))
    .filter(item => item.meta && item.meta.proteina > 0);
  if (dias.length >= PROTEINA_DIAS) {
    const comido = dias.reduce((soma, item) => soma + item.proteina, 0), meta = dias.reduce((soma, item) => soma + item.meta!.proteina, 0);
    if (comido < meta * PROTEINA_FRACAO) recados.push({
      id: `caldeirao:proteina:${segundaDe(hoje)}`, modulo: 'alimentacao', tipo: 'convite', peso: 10,
      titulo: 'A proteína ficou abaixo da meta nesta semana', apoio: `Em ${dias.length} dias fechados`,
      acao: CALDEIRAO, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
    });
  }

  // Cuidado: a regra do próprio módulo. Texto genérico, sem números.
  if (sugerirProfissional(lista, refeicoes, estado.caldeirao?.basal ?? null, hoje)) recados.push({
    id: 'caldeirao:apoio', modulo: 'alimentacao', tipo: 'cuidado', peso: 30,
    titulo: 'Alguns dias ficaram bem abaixo do que o corpo gasta', apoio: 'Vale conversar com um profissional',
    acao: CALDEIRAO, dispensar: { dias: 14 }, maisTarde: { dias: 1 },
  });
  return recados;
};
