/**
 * Recados da Maré (ADR-023): a pausa nos registros, o dia ainda sem registro (à noite, para quem registra quase todo dia), a
 * semana registrando todo dia, e dois recados de cuidado: os dias difíceis seguidos (a mesma regra do apoio da tela da Maré) e a
 * energia baixa na semana. Sem humor, emoção, motivo ou nota no texto: o Santuário fica à vista. Só para quem já registrou. Puro.
 */
import { DIAS_PARA_APOIO, DIAS_SEM_VOLTAR, diasDificeisSeguidos } from '@/lib/mare/apoio';
import { energiaDoDia } from '@/lib/mare/padroes';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, seguidosAte, somarDias, type FonteDeRecados } from './comum';

export const PAUSA_DA_MARE_DIAS = 5;
/** "Ainda sem registro hoje" só para quem registrou em pelo menos tantos dos últimos 7 dias. */
export const REGISTRA_QUASE_TODO_DIA = 5;
/** Energia baixa: dias com energia informada na semana, e quantos deles em −1 ou menos. */
export const ENERGIA_DIAS_INFORMADOS = 4;
export const ENERGIA_DIAS_BAIXOS = 4;

const MARE = { rotulo: 'Abrir a Maré', rota: '/mare' };
const REGISTRAR = { rotulo: 'Registrar', rota: '/mare?registrar=1' };

export const recadosDaMare: FonteDeRecados = (estado, agora) => {
  if (!estado.mares.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const dias = new Set(estado.mares.map(registro => registro.dia));
  const ultimo = [...dias].reduce((max, dia) => (dia > max ? dia : max));
  const pausa = diasEntre(ultimo, hoje);

  if (pausa >= PAUSA_DA_MARE_DIAS) recados.push({
    id: `mare:pausa:${ultimo}`, modulo: 'mare', tipo: 'convite', peso: Math.min(pausa, 60),
    titulo: `Faz ${pausa} dias sem registrar a maré`, apoio: 'Como você está hoje?',
    acao: REGISTRAR, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  });

  const naSemana = Array.from({ length: 7 }, (_, n) => somarDias(hoje, -1 - n)).filter(dia => dias.has(dia)).length;
  if (!dias.has(hoje) && naSemana >= REGISTRA_QUASE_TODO_DIA) recados.push({
    id: `mare:hoje:${hoje}`, modulo: 'mare', tipo: 'convite', peso: 10,
    titulo: 'Ainda sem registro de maré hoje', apoio: 'Antes de dormir, como foi o dia?',
    acao: REGISTRAR, dispensar: { dias: 1 }, maisTarde: { horas: 1 }, janela: { de: 20, ate: 24 },
  });

  const seguidos = seguidosAte(hoje, dia => dias.has(dia));
  if (seguidos > 0 && seguidos % 7 === 0) recados.push({
    id: `mare:semana:${hoje}`, modulo: 'mare', tipo: 'festa', peso: 10,
    titulo: seguidos === 7 ? 'Uma semana registrando todo dia' : `${seguidos / 7} semanas registrando todo dia`,
    acao: MARE, dispensar: { dias: 1 }, maisTarde: { horas: 4 },
  });

  // Cuidado: os dias difíceis seguidos (mesma regra do apoio da Maré). O id leva o começo da sequência.
  const dificeis = diasDificeisSeguidos(estado.mares, hoje);
  if (dificeis >= DIAS_PARA_APOIO) {
    const fim = dias.has(hoje) ? hoje : somarDias(hoje, -1);
    recados.push({
      id: `mare:pesaram:${somarDias(fim, 1 - dificeis)}`, modulo: 'mare', tipo: 'cuidado', peso: 30,
      titulo: 'Os últimos dias pesaram', apoio: 'Quer olhar com calma?',
      acao: MARE, dispensar: { dias: DIAS_SEM_VOLTAR }, maisTarde: { dias: 1 },
    });
  }

  // Cuidado: a energia da semana (só os dias em que ela foi informada).
  const energias = Array.from({ length: 7 }, (_, n) => energiaDoDia(estado.mares, somarDias(hoje, -n))).filter(valor => valor !== null);
  if (energias.length >= ENERGIA_DIAS_INFORMADOS && energias.filter(valor => valor <= -1).length >= ENERGIA_DIAS_BAIXOS) recados.push({
    id: 'mare:energia', modulo: 'mare', tipo: 'cuidado', peso: 20,
    titulo: 'A energia andou baixa esta semana', apoio: 'Descanso também conta',
    acao: MARE, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });
  return recados;
};
