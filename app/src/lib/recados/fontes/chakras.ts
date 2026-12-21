/**
 * Recado dos Chakras (ADR-023; ADR-017): o convite neutro depois de uma semana sem prática, para quem já praticou. Recado de
 * cuidado: nunca o chakra, o estado, a frase, a resposta nem a nota. Não pontua. Puro.
 */
import { lerPraticasDosChakras } from '@/lib/chakras/praticas';
import { chaveDoDia, diasEntre, type FonteDeRecados } from './comum';

export const PAUSA_DOS_CHAKRAS_DIAS = 7;

export const recadosDosChakras: FonteDeRecados = (estado, agora) => {
  const [ultima] = lerPraticasDosChakras(estado.leiturasDosChakras ?? []);
  if (!ultima) return [];
  const dias = diasEntre(ultima.dia, chaveDoDia(agora));
  if (dias < PAUSA_DOS_CHAKRAS_DIAS) return [];
  return [{
    id: `chakras:pausa:${ultima.dia}`, modulo: 'chakras', tipo: 'cuidado', peso: 5,
    titulo: 'Uma pausa para respirar?', apoio: `Faz ${dias} dias sem prática`,
    acao: { rotulo: 'Abrir os Chakras', rota: '/chakras' }, dispensar: { dias: 14 }, maisTarde: { dias: 1 },
  }];
};
