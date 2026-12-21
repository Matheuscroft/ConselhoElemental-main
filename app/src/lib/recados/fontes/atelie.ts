/**
 * Recados do Ateliê (ADR-023): os tópicos do plano para revisar, a arte praticada sem sessão há duas semanas, as ideias guardadas
 * e a festa das 10 sessões no mês. O nome da arte segue "Nomes nos recados". Só lê o módulo; não pontua. Puro.
 */
import { paraRevisar } from '@/lib/atelie/plano';
import type { Arte, Ideia } from '@/lib/atelie/tipos';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, nomesCurtos, segundaDe, type FonteDeRecados } from './comum';

export const ARTE_PARADA_DIAS = 14;
export const SESSOES_DO_MES = 10;
/** As ideias viram recado com este tanto guardado, uma vez por semana. */
export const IDEIAS_ESPERANDO = 3;

const ATELIE = { rotulo: 'Abrir o Ateliê', rota: '/atelie' };

export const recadosDoAtelie: FonteDeRecados = (estado, agora, { nomes }) => {
  const itens = estado.atelieItens ?? [], sessoes = estado.atelieRegistros ?? [];
  const praticando = itens.filter((item): item is Arte => item.kind === 'arte' && item.situacao === 'praticando');
  if (!praticando.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const ids = new Set(praticando.map(arte => arte.id));

  const revisar = paraRevisar(itens, ids, hoje);
  if (revisar.length) recados.push({
    id: `atelie:revisar:${hoje}`, modulo: 'atelie', tipo: 'convite', peso: 10,
    titulo: revisar.length === 1 ? 'Um tópico do plano para revisar hoje' : `${revisar.length} tópicos do plano para revisar hoje`,
    acao: ATELIE, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
  });

  // A arte praticada que parou: só a que já teve sessão (a recém-criada não cobra).
  const paradas = praticando.flatMap(arte => {
    const ultima = sessoes.filter(sessao => sessao.paiId === arte.id).map(sessao => sessao.dia).sort().at(-1);
    return ultima && diasEntre(ultima, hoje) >= ARTE_PARADA_DIAS ? [{ arte, ultima }] : [];
  });
  if (paradas.length) recados.push({
    id: `atelie:parada:${paradas.map(({ arte, ultima }) => `${arte.id}@${ultima}`).join(',')}`, modulo: 'atelie', tipo: 'convite', peso: 12,
    titulo: paradas.length === 1
      ? (nomes ? `${paradas[0].arte.nome}: sem sessão há ${diasEntre(paradas[0].ultima, hoje)} dias` : `Uma arte sem sessão há ${diasEntre(paradas[0].ultima, hoje)} dias`)
      : `${paradas.length} artes sem sessão há 2 semanas`,
    apoio: paradas.length > 1 && nomes ? nomesCurtos(paradas.map(({ arte }) => arte.nome)) : 'Uns minutos já contam',
    acao: ATELIE, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });

  const ideias = itens.filter((item): item is Ideia => item.kind === 'ideia' && ids.has(item.paiId));
  if (ideias.length >= IDEIAS_ESPERANDO) recados.push({
    id: `atelie:ideias:${segundaDe(hoje)}`, modulo: 'atelie', tipo: 'convite', peso: 4,
    titulo: `${ideias.length} ideias guardadas esperando`, apoio: 'Alguma vira obra?', acao: ATELIE, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
  });

  // A festa: a 10ª sessão do mês, até três dias depois.
  const doMes = sessoes.filter(sessao => sessao.dia.slice(0, 7) === hoje.slice(0, 7) && sessao.dia <= hoje).map(sessao => sessao.dia).sort();
  if (doMes.length >= SESSOES_DO_MES && diasEntre(doMes[SESSOES_DO_MES - 1], hoje) <= 3) recados.push({
    id: `atelie:mes:${hoje.slice(0, 7)}`, modulo: 'atelie', tipo: 'festa', peso: 15,
    titulo: `${doMes.length} sessões de arte no mês`, apoio: 'As musas agradecem', acao: ATELIE, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });
  return recados;
};
