/**
 * Recados da Morada (ADR-026, catálogo do ADR-023): os cuidados da casa que vencem ou passaram do ponto (atenção, agrupados) e a
 * faxina que está parada há semanas (convite). O nome do bem e da lista segue "Nomes nos recados". Só lê o módulo; não conclui
 * nada nem pontua. Puro.
 */
import { contextoDeUso, diasDoCiclo, relogioDoCuidado } from '@/lib/morada/cuidados';
import { pedaladasDoTreino } from '@/lib/morada/pedaladas';
import { situacaoDoDocumento } from '@/lib/morada/documentos';
import { garantiasPerto } from '@/lib/morada/ficha';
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
  const pedaladas = pedaladasDoTreino(estado.treinos?.sessoes);
  const bens = new Map(itens.filter((item): item is Bem => item.kind === 'bem' && !item.arquivado).map(bem => [bem.id, bem]));

  const vencendo = itens.flatMap(item => {
    if (item.kind !== 'cuidado' || item.arquivado || !bens.has((item as Cuidado).paiId)) return [];
    const cuidado = item as Cuidado, bem = bens.get(cuidado.paiId)!, relogio = relogioDoCuidado(cuidado, diasDoCiclo(estado.habits, cuidado.id), hoje, contextoDeUso(bem, itens, registros, pedaladas));
    // Vence pelo tempo (até 7 dias) ou pelo uso (perto do limite ou já passou): o que vier primeiro.
    const pelaData = relogio.emDias !== null && relogio.emDias <= CUIDADO_AVISA_EM_DIAS, peloUso = relogio.uso?.estado === 'perto' || relogio.uso?.estado === 'atrasado';
    if (!relogio.chave || !(pelaData || peloUso)) return [];
    const frase = relogio.vencePor === 'uso' && relogio.uso ? relogio.uso.texto.split(' · ')[0].toLowerCase() : null;
    return [{ cuidado, bem, emDias: relogio.emDias ?? CUIDADO_AVISA_EM_DIAS, proximo: relogio.chave, frase }];
  }).sort((a, b) => a.emDias - b.emDias);
  if (vencendo.length) {
    const [primeiro] = vencendo, um = vencendo.length === 1, atrasado = primeiro.emDias < 0;
    recados.push({
      id: `morada:cuidados:${vencendo.map(({ cuidado, proximo }) => `${cuidado.id}@${proximo}`).join(',')}`, modulo: 'morada', tipo: 'atencao', peso: 30 - Math.min(Math.max(primeiro.emDias, -10), 20),
      titulo: um
        ? (nomes ? `${primeiro.cuidado.titulo} · ${primeiro.bem.nome}: ${primeiro.frase ?? (atrasado ? 'passou do ponto' : `vence ${quando(primeiro.emDias)}`)}` : `Um cuidado da casa ${atrasado ? 'passou do ponto' : primeiro.frase ? 'está perto de vencer' : `vence ${quando(primeiro.emDias)}`}`)
        : (nomes ? `${vencendo.length} cuidados da casa para fazer` : 'Cuidados da casa vencem em breve'),
      apoio: um ? 'Fez? Conte como foi' : nomes ? nomesCurtos(vencendo.map(({ cuidado }) => cuidado.titulo)) : undefined,
      acao: { rotulo: 'Ver cuidados', rota: '/morada' }, dispensar: { dias: 2 }, maisTarde: { dias: 1 },
    });
  }

  // Os documentos do veículo (IPVA, seguro...): o encargo aberto que vence em até 7 dias ou já passou. O Encargos cuida do dia; isto avisa antes.
  const docs = itens.flatMap(item => {
    if (item.kind !== 'documento' || item.arquivado || !bens.has(item.paiId)) return [];
    const situacao = situacaoDoDocumento(item, estado.tasks ?? [], hoje);
    return situacao.estado === 'aberto' && situacao.emDias !== null && situacao.vence && situacao.emDias <= CUIDADO_AVISA_EM_DIAS ? [{ documento: item, bem: bens.get(item.paiId)!, emDias: situacao.emDias, vence: situacao.vence }] : [];
  }).sort((a, b) => a.emDias - b.emDias);
  if (docs.length) {
    const [primeiro] = docs, um = docs.length === 1, atrasado = primeiro.emDias < 0;
    recados.push({
      id: `morada:documentos:${docs.map(({ documento, vence }) => `${documento.id}@${vence}`).join(',')}`, modulo: 'morada', tipo: 'atencao', peso: 32 - Math.min(Math.max(primeiro.emDias, -10), 20),
      titulo: um
        ? (nomes ? `${primeiro.documento.titulo} · ${primeiro.bem.nome}: ${atrasado ? 'venceu' : `vence ${quando(primeiro.emDias)}`}` : `Um documento ${atrasado ? 'venceu' : `vence ${quando(primeiro.emDias)}`}`)
        : (nomes ? `${docs.length} documentos para pagar` : 'Documentos vencem em breve'),
      apoio: !um && nomes ? nomesCurtos(docs.map(({ documento }) => documento.titulo)) : undefined,
      acao: { rotulo: 'Ver a Garagem', rota: '/morada' }, dispensar: { dias: 2 }, maisTarde: { dias: 1 },
    });
  }

  // A garantia que acaba em até 30 dias: um aviso por vez de lembrar (não é encargo, não paga ponto). Depois de vencer, o recado some.
  const garantias = garantiasPerto(itens, hoje);
  if (garantias.length) {
    const [primeiro] = garantias, um = garantias.length === 1;
    recados.push({
      id: `morada:garantias:${garantias.map(({ bem, vence }) => `${bem.id}@${vence}`).join(',')}`, modulo: 'morada', tipo: 'atencao', peso: 20 - Math.min(primeiro.emDias, 30) / 3,
      titulo: um
        ? (nomes ? `A garantia de ${primeiro.bem.nome} acaba ${quando(primeiro.emDias)}` : `Uma garantia acaba ${quando(primeiro.emDias)}`)
        : (nomes ? `${garantias.length} garantias acabando` : 'Garantias acabando em breve'),
      apoio: um ? 'Se algo não vai bem, é a hora de usar' : nomes ? nomesCurtos(garantias.map(({ bem }) => bem.nome)) : undefined,
      acao: { rotulo: 'Ver a Morada', rota: '/morada' }, dispensar: { dias: 7 }, maisTarde: { dias: 3 },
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
