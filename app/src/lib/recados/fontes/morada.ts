/**
 * Recados da Morada (ADR-026, catálogo do ADR-023): os cuidados da casa que vencem ou passaram do ponto (atenção, agrupados) e a
 * faxina que está parada há semanas (convite). O nome do bem e da lista segue "Nomes nos recados". Só lê o módulo; não conclui
 * nada nem pontua. Puro.
 */
import { diasDoCiclo, relogioDoCuidado } from '@/lib/morada/cuidados';
import { diasDesdeAFaxina } from '@/lib/morada/registros';
import type { Bem, Cuidado, Lista } from '@/lib/morada/tipos';
import type { Recado } from '../tipos';
import { chaveDoDia, nomesCurtos, quando, type FonteDeRecados } from './comum';

/** O cuidado vira recado quando vence em até tantos dias (ou já passou). */
export const CUIDADO_AVISA_EM_DIAS = 7;
/** A faxina parada vira convite com tantos dias desde a última. */
export const FAXINA_PARADA_DIAS = 21;

export const recadosDaMorada: FonteDeRecados = (estado, agora, { nomes }) => {
  const itens = estado.moradaItens ?? [], registros = estado.moradaRegistros ?? [];
  if (!itens.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const bens = new Map(itens.filter((item): item is Bem => item.kind === 'bem' && !item.arquivado).map(bem => [bem.id, bem]));

  const vencendo = itens.flatMap(item => {
    if (item.kind !== 'cuidado' || item.arquivado || !bens.has((item as Cuidado).paiId)) return [];
    const cuidado = item as Cuidado, relogio = relogioDoCuidado(cuidado, diasDoCiclo(estado.habits, cuidado.id), hoje);
    return relogio.emDias !== null && relogio.proximo && relogio.emDias <= CUIDADO_AVISA_EM_DIAS ? [{ cuidado, bem: bens.get(cuidado.paiId)!, emDias: relogio.emDias, proximo: relogio.proximo }] : [];
  }).sort((a, b) => a.emDias - b.emDias);
  if (vencendo.length) {
    const [primeiro] = vencendo, um = vencendo.length === 1, atrasado = primeiro.emDias < 0;
    recados.push({
      id: `morada:cuidados:${vencendo.map(({ cuidado, proximo }) => `${cuidado.id}@${proximo}`).join(',')}`, modulo: 'morada', tipo: 'atencao', peso: 30 - Math.min(Math.max(primeiro.emDias, -10), 20),
      titulo: um
        ? (nomes ? `${primeiro.cuidado.titulo} · ${primeiro.bem.nome}: ${atrasado ? 'passou do ponto' : `vence ${quando(primeiro.emDias)}`}` : `Um cuidado da casa ${atrasado ? 'passou do ponto' : `vence ${quando(primeiro.emDias)}`}`)
        : (nomes ? `${vencendo.length} cuidados da casa para fazer` : 'Cuidados da casa vencem em breve'),
      apoio: um ? 'Fez? Conte como foi' : nomes ? nomesCurtos(vencendo.map(({ cuidado }) => cuidado.titulo)) : undefined,
      acao: { rotulo: 'Ver cuidados', rota: '/morada' }, dispensar: { dias: 2 }, maisTarde: { dias: 1 },
    });
  }

  // A faxina parada: só a lista que já foi feita alguma vez (a recém-criada não cobra) e que não está arquivada.
  const paradas = itens.flatMap(item => {
    if (item.kind !== 'lista' || item.arquivado) return [];
    const dias = diasDesdeAFaxina(registros, item.id, hoje);
    return dias !== null && dias >= FAXINA_PARADA_DIAS ? [{ lista: item as Lista, dias }] : [];
  }).sort((a, b) => b.dias - a.dias);
  if (paradas.length) {
    const [primeira] = paradas, uma = paradas.length === 1, semanas = Math.floor(primeira.dias / 7);
    recados.push({
      id: `morada:faxina:${paradas.map(({ lista }) => lista.id).join(',')}:${Math.floor(primeira.dias / 7)}`, modulo: 'morada', tipo: 'convite', peso: Math.min(primeira.dias, 60) / 10,
      titulo: uma
        ? (nomes ? `Faz ${semanas} semanas sem: ${primeira.lista.titulo}` : `Uma faxina está parada há ${semanas} semanas`)
        : `${paradas.length} faxinas paradas há semanas`,
      apoio: !uma && nomes ? nomesCurtos(paradas.map(({ lista }) => lista.titulo)) : 'Uns minutos já contam',
      acao: { rotulo: 'Começar faxina', rota: uma ? `/morada?lista=${primeira.lista.id}` : '/morada' }, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
    });
  }
  return recados;
};
