/**
 * Recado da Arcádia (ADR-025): duas semanas sem lazer registrado, sozinho ou com gente (os rolês do Laços contam). Só para quem
 * usa o módulo. Convite, nunca cobrança: compara só o que foi registrado e não fala em excesso. Puro.
 */
import { ultimoLazer } from '@/lib/arcadia/regras';
import { MODULO_DA_ARCADIA } from '@/lib/arcadia/tipos';
import { chaveDoDia, diasEntre, type FonteDeRecados } from './comum';

/** Decisão de Matheus, 22/12/2026. */
export const DIAS_SEM_LAZER = 14;

export const recadosDaArcadia: FonteDeRecados = (estado, agora) => {
  const itens = estado.arcadiaItens ?? [], registros = estado.arcadiaRegistros ?? [], hoje = chaveDoDia(agora);
  const ciclo = estado.habits.find(habit => habit.sourceModule === MODULO_DA_ARCADIA && !habit.parentId && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < hoje));
  if (!itens.length && !registros.length && !ciclo) return [];

  // Sem nenhum registro, a conta começa quando a pessoa começou a usar o módulo.
  const comeco = [...itens.map(item => item.cadastro), ...(ciclo ? [chaveDoDia(new Date(ciclo.startDate ?? ciclo.createdAt))] : [])].filter(Boolean).sort()[0];
  const desde = ultimoLazer(registros, estado.lacosMomentos, hoje) ?? comeco;
  if (!desde) return [];
  const dias = diasEntre(desde, hoje);
  if (dias < DIAS_SEM_LAZER) return [];
  return [{
    id: `arcadia:faz-tempo:${desde}`, modulo: 'arcadia', tipo: 'convite', peso: 18,
    titulo: `Faz ${Math.floor(dias / 7)} semanas sem um tempo de lazer registrado`, apoio: 'Um jogo, um passeio ou não fazer nada: tudo conta',
    acao: { rotulo: 'Abrir a Arcádia', rota: '/arcadia' }, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  }];
};
