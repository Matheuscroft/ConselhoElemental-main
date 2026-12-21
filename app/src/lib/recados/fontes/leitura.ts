/**
 * Recados da Biblioteca (ADR-023): o livro da vez parado, as páginas por dia para a meta com data, o livro terminado sem o
 * próximo e a festa dos marcos (25%, 50%, 75%). O título do livro segue "Nomes nos recados". Só lê o módulo; não pontua. Puro.
 */
import { paginasPorDia } from '@/lib/leitura/meta';
import { findReadingHabit, livroDaVez } from '@/stores/app/reading';
import type { HabitCompletion } from '@/types';
import type { Recado } from '../tipos';
import { chaveDoDia, curto, diasEntre, numero, segundaDe, somarDias, type FonteDeRecados } from './comum';

export const LIVRO_PARADO_DIAS = 7;
export const TERMINADO_HA_DIAS = 3;

const BIBLIOTECA = { rotulo: 'Abrir a Biblioteca', rota: '/biblioteca' };
const diaDa = (conclusao: HabitCompletion) => {
  if (typeof conclusao.dateKey === 'string') return conclusao.dateKey;
  const momento = new Date(conclusao.completionDate);
  return Number.isFinite(momento.getTime()) ? chaveDoDia(momento) : null;
};

export const recadosDaLeitura: FonteDeRecados = (estado, agora, { nomes }) => {
  const livros = estado.books ?? [];
  if (!livros.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const habit = findReadingHabit(estado.habits), daVez = livroDaVez(estado.habits, livros, agora);

  if (daVez && habit) {
    const titulo = nomes ? `“${daVez.titulo}”` : 'O livro da vez';
    const sessoes = (habit.completions ?? []).filter(item => item.leitura?.bookId === daVez.id).map(diaDa).filter((dia): dia is string => !!dia).sort();
    const ultima = sessoes.at(-1);
    if (ultima && diasEntre(ultima, hoje) >= LIVRO_PARADO_DIAS) recados.push({
      id: `leitura:parado:${daVez.id}:${ultima}`, modulo: 'leitura', tipo: 'convite', peso: 15,
      titulo: `${titulo} está parado há ${diasEntre(ultima, hoje)} dias`, apoio: 'Umas páginas hoje?',
      acao: BIBLIOTECA, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
    });

    // A meta com data: quantas páginas por dia, uma vez por semana.
    if (daVez.meta && 'ate' in daVez.meta && daVez.meta.ate >= hoje) {
      const porDia = paginasPorDia(daVez, daVez.meta, habit, agora);
      if (porDia) recados.push({
        id: `leitura:meta:${daVez.id}:${segundaDe(hoje)}`, modulo: 'leitura', tipo: 'convite', peso: 8,
        titulo: `Para terminar até ${curto(daVez.meta.ate)}, são ${numero(porDia)} ${porDia === 1 ? 'página' : 'páginas'} por dia`,
        acao: BIBLIOTECA, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
      });
    }

    // A festa do marco pago ontem ou hoje (o 100% é o livro terminado).
    const marco = (daVez.marcos ?? []).filter(item => item.volta === (daVez.volta ?? 0) && item.percentual < 100 && item.dia >= somarDias(hoje, -1))
      .sort((a, b) => b.percentual - a.percentual)[0];
    if (marco) recados.push({
      id: `leitura:marco:${marco.id}`, modulo: 'leitura', tipo: 'festa', peso: 15,
      titulo: nomes ? `${marco.percentual}% de “${daVez.titulo}”` : `${marco.percentual}% do livro da vez`,
      acao: BIBLIOTECA, dispensar: { dias: 2 }, maisTarde: { horas: 4 },
    });
  }

  // O livro terminado nos últimos dias, sem outro livro da vez.
  if (!daVez) {
    const terminado = livros.flatMap(livro => (livro.concluidoEm ?? []).map(fim => ({ livro, fim }))).filter(({ fim }) => diasEntre(fim.dia, hoje) <= TERMINADO_HA_DIAS)
      .sort((a, b) => b.fim.dia.localeCompare(a.fim.dia))[0];
    if (terminado) recados.push({
      id: `leitura:proximo:${terminado.livro.id}:${terminado.fim.volta}`, modulo: 'leitura', tipo: 'convite', peso: 12,
      titulo: nomes ? `“${terminado.livro.titulo}” terminado: escolher o próximo?` : 'Livro terminado: escolher o próximo?',
      acao: BIBLIOTECA, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
    });
  }
  return recados;
};
