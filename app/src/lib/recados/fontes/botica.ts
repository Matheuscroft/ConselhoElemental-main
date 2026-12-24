/**
 * Recados da Botica (ADR-023): o que está acabando (estoque contado ou frasco previsto), a validade, a dose de hoje que passou
 * da hora sem marcar e as de ontem sem resposta; o tratamento e a pausa que terminam; e as festas da semana com todas as doses e
 * do tratamento concluído. Agrupados por assunto. Só lê as regras do módulo; não marca dose nem pontua. Puro.
 */
import {
  adesaoDosDias, estoqueDe, momentoDaDose, previsaoDoFrasco, readBoticaSettings, resumoDeAdesao, situacaoDaValidade, situacaoDoEstoque,
  type EntradaDose,
} from '@/lib/botica/itens';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';
import { resumoDaBotica } from '@/lib/botica/resumo';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, nomesCurtos, quando, segundaDe, somarDias, type FonteDeRecados } from './comum';

/** Uma dose aparece aqui depois de passar uma hora do horário. */
export const DOSE_ATRASADA_MIN = 60;
const BOTICA = '/botica';

export const recadosDaBotica: FonteDeRecados = (estado, agora, { nomes }) => {
  const settings = readBoticaSettings(estado.user.botica);
  const ativos = settings.itens.filter(item => !item.arquivado);
  if (!ativos.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const entradasDe = (itemId: string): readonly EntradaDose[] =>
    estado.habits.find(h => h.sourceModule === 'modulo_botica' && h.sourceRefId === itemId && !h.parentId)?.dailyEntries ?? [];
  const entradas = new Map<string, readonly EntradaDose[]>(settings.itens.map(item => [item.id, entradasDe(item.id)]));

  const acabando: { id: string; nome: string; dias: number }[] = [], validade: { id: string; nome: string; dias: number }[] = [];
  for (const item of ativos) {
    const estoque = estoqueDe(item, settings, entradasDe(item.id).map(entrada => ({ ...entrada, itemId: item.id })));
    const situacao = situacaoDoEstoque(item, estoque, agora, entradasDe(item.id));
    if (situacao?.acabou) acabando.push({ id: item.id, nome: item.nome, dias: 0 });
    else if (situacao?.avisar && situacao.diasRestantes !== null) acabando.push({ id: item.id, nome: item.nome, dias: situacao.diasRestantes });
    else if (estoque === null) {
      const frasco = previsaoDoFrasco(item, settings, hoje);
      if (frasco.avisar && frasco.diasRestantes !== null) acabando.push({ id: item.id, nome: item.nome, dias: frasco.diasRestantes });
    }
    const vence = situacaoDaValidade(item, agora);
    if (vence?.avisar) validade.push({ id: item.id, nome: item.nome, dias: vence.dias });
  }

  if (acabando.length) {
    acabando.sort((a, b) => a.dias - b.dias);
    const [primeiro] = acabando, um = acabando.length === 1;
    const frase = (dias: number) => (dias <= 0 ? 'acabou' : dias === 1 ? 'acaba amanhã' : `acaba em ${dias} dias`);
    recados.push({
      id: `botica:acabando:${acabando.map(item => item.id).join(',')}`, modulo: 'botica', tipo: 'atencao', peso: 40 - Math.min(primeiro.dias, 30),
      titulo: um ? `${nomes ? primeiro.nome : `Um item de ${NOME_DA_BOTICA}`} ${frase(primeiro.dias)}` : `${acabando.length} itens de ${NOME_DA_BOTICA} acabando`,
      apoio: um ? 'Hora de repor' : nomes ? nomesCurtos(acabando.map(item => item.nome)) : 'Hora de repor',
      acao: { rotulo: 'Registrar compra', rota: BOTICA }, dispensar: { dias: 2 }, maisTarde: { dias: 1 },
    });
  }
  if (validade.length) {
    validade.sort((a, b) => a.dias - b.dias);
    const [primeiro] = validade, um = validade.length === 1;
    const frase = primeiro.dias < 0 ? 'venceu' : `vence ${quando(primeiro.dias)}`;
    recados.push({
      id: `botica:validade:${validade.map(item => item.id).join(',')}`, modulo: 'botica', tipo: 'atencao', peso: primeiro.dias < 0 ? 30 : 10,
      titulo: um ? `${nomes ? primeiro.nome : `Um item de ${NOME_DA_BOTICA}`} ${frase}` : `${validade.length} itens perto da validade`,
      apoio: !um && nomes ? nomesCurtos(validade.map(item => item.nome)) : 'Confira a embalagem',
      acao: { rotulo: `Abrir ${NOME_DA_BOTICA}`, rota: BOTICA }, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
    });
  }

  const atrasadas = resumoDaBotica(settings, entradas, agora).pendentes
    .filter(dose => agora.getTime() - momentoDaDose(agora, dose.horario.hora).getTime() >= DOSE_ATRASADA_MIN * 60_000);
  if (atrasadas.length) {
    const [primeira] = atrasadas, uma = atrasadas.length === 1;
    recados.push({
      id: `botica:doses:${hoje}:${atrasadas.map(dose => `${dose.item.id}.${dose.horario.id}`).join(',')}`, modulo: 'botica', tipo: 'atencao', peso: 50,
      titulo: uma ? (nomes ? `${primeira.item.nome}: dose das ${primeira.horario.hora} sem marcar` : `Dose das ${primeira.horario.hora} ainda sem marcar`)
        : `${atrasadas.length} doses de hoje sem marcar`,
      apoio: 'Tomei, pulei ou tomei em outro horário',
      acao: { rotulo: 'Marcar', rota: BOTICA }, dispensar: { dias: 1 }, maisTarde: { horas: 1 },
    });
  }
  const dias = adesaoDosDias(settings, entradas, agora, 8);
  const ontem = dias.find(dia => !dia.ehHoje);
  if (ontem && ontem.esquecidas > 0) {
    const sem = ontem.doses.filter(dose => dose.estado === 'esquecida'), uma = sem.length === 1;
    recados.push({
      id: `botica:ontem:${ontem.dateKey}`, modulo: 'botica', tipo: 'atencao', peso: 35,
      titulo: uma ? (nomes ? `${sem[0].item.nome}: a dose de ontem ficou sem resposta` : 'Uma dose de ontem ficou sem resposta') : `${sem.length} doses de ontem ficaram sem resposta`,
      apoio: 'Tomei, pulei ou não lembro', acao: { rotulo: 'Responder', rota: BOTICA }, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
    });
  }

  // O tratamento: termina nos próximos 3 dias (convite) ou terminou nos últimos 3 (festa).
  for (const item of ativos) {
    if (!item.fim) continue;
    const faltam = diasEntre(hoje, item.fim), nome = nomes ? item.nome : null;
    if (faltam >= 0 && faltam <= 3) recados.push({
      id: `botica:fim:${item.id}:${item.fim}`, modulo: 'botica', tipo: 'convite', peso: 15 - faltam,
      titulo: `${nome ? `O tratamento com ${nome}` : 'Um tratamento'} termina ${quando(faltam)}`, apoio: 'Precisa de receita nova ou de repor?',
      acao: { rotulo: `Abrir ${NOME_DA_BOTICA}`, rota: BOTICA }, dispensar: { ate: somarDias(item.fim, 1) }, maisTarde: { dias: 1 },
    });
    else if (faltam < 0 && faltam >= -3) recados.push({
      id: `botica:concluido:${item.id}:${item.fim}`, modulo: 'botica', tipo: 'festa', peso: 10,
      titulo: nome ? `Tratamento com ${nome} concluído` : 'Tratamento concluído', acao: { rotulo: `Abrir ${NOME_DA_BOTICA}`, rota: BOTICA },
      dispensar: { ate: somarDias(item.fim, 4) }, maisTarde: { dias: 1 },
    });
  }
  // A pausa que termina amanhã.
  for (const item of ativos) {
    const pausa = (item.pausas ?? []).find(p => p.ate === somarDias(hoje, 1));
    if (pausa) recados.push({
      id: `botica:pausa:${item.id}:${pausa.ate}`, modulo: 'botica', tipo: 'convite', peso: 12,
      titulo: nomes ? `A pausa de ${item.nome} termina amanhã` : `Uma pausa de ${NOME_DA_BOTICA} termina amanhã`, apoio: 'As doses voltam depois de amanhã',
      acao: { rotulo: `Abrir ${NOME_DA_BOTICA}`, rota: BOTICA }, dispensar: { ate: somarDias(hoje, 2) }, maisTarde: { dias: 1 },
    });
  }

  // Festa: os 7 dias até ontem com todas as doses tomadas. Uma vez por semana.
  const semana = resumoDeAdesao(dias.filter(dia => !dia.ehHoje).slice(0, 7));
  if (semana.vencidas > 0 && semana.tomadas === semana.vencidas) recados.push({
    id: `botica:adesao:${segundaDe(hoje)}`, modulo: 'botica', tipo: 'festa', peso: 10,
    titulo: 'Todas as doses dos últimos 7 dias tomadas', acao: { rotulo: `Abrir ${NOME_DA_BOTICA}`, rota: BOTICA },
    dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });
  return recados;
};
