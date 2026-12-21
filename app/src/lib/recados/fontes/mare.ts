/**
 * Recados da Maré (ADR-023), fase 1: só a pausa nos registros. Sem humor, emoção, motivo ou nota: o Santuário fica à vista.
 * Só para quem já registrou alguma vez. Puro.
 */
import { chaveDoDia, diasEntre, type FonteDeRecados } from './comum';

export const PAUSA_DA_MARE_DIAS = 5;

export const recadosDaMare: FonteDeRecados = (estado, agora) => {
  if (!estado.mares.length) return [];
  const hoje = chaveDoDia(agora);
  const ultimo = estado.mares.reduce((max, registro) => (registro.dia > max ? registro.dia : max), estado.mares[0].dia);
  const dias = diasEntre(ultimo, hoje);
  if (dias < PAUSA_DA_MARE_DIAS) return [];
  return [{
    id: `mare:pausa:${ultimo}`, modulo: 'mare', tipo: 'convite', peso: Math.min(dias, 60),
    titulo: `Faz ${dias} dias sem registrar a maré`, apoio: 'Como você está hoje?',
    acao: { rotulo: 'Registrar', rota: '/mare?registrar=1' }, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  }];
};
