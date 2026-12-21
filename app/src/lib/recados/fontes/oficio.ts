/**
 * Recados do Ofício (ADR-023): o ponto esquecido aberto, o banco de horas negativo, o feriado e as férias que chegam e o dia de
 * jornada que ficou sem registro. Só lê as regras do módulo (a jornada prevista, o turno esquecido e o banco); não fecha turno nem
 * pontua. Afastamento nunca vira recado. Puro.
 */
import { bancoDeHoras, saldoEmHoras } from '@/lib/oficio/banco';
import { previstoDoDia, type Oficio } from '@/lib/oficio/jornada';
import { turnoEsquecido } from '@/lib/oficio/ponto';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, quando, segundaDe, somarDias, type FonteDeRecados } from './comum';

/** O banco de horas vira recado a partir deste saldo negativo, em minutos (−6 h). */
export const BANCO_NEGATIVO_MIN = -6 * 60;
/** "Ontem sem registro" só para quem bateu ponto nestes últimos dias. */
export const USA_O_PONTO_DIAS = 14;

const OFICIO = { rotulo: 'Abrir o Ofício', rota: '/oficio' };
const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** "na segunda", "no sábado". */
const diaDaSemana = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); const nome = DIAS_DA_SEMANA[new Date(a, m - 1, d, 12).getDay()]; return `${nome.endsWith('a') ? 'na' : 'no'} ${nome}`; };

export const recadosDoOficio: FonteDeRecados = (estado, agora) => {
  const hoje = chaveDoDia(agora), ontem = somarDias(hoje, -1), recados: Recado[] = [];
  const oficios = (estado.workJobs ?? []).filter((oficio: Oficio) => !oficio.encerramento || oficio.encerramento >= hoje);
  if (!oficios.length) return [];
  const excecoes = estado.workExceptions ?? [], turnos = estado.workShifts ?? [];
  const varios = oficios.length > 1;

  for (const oficio of oficios) {
    const doOficio = turnos.filter(turno => turno.oficioId === oficio.id);
    const deQual = varios ? ` (${oficio.profissao.texto})` : '';

    // O ponto aberto além da hora (a mesma regra da tela do ponto).
    for (const aberto of doOficio.filter(turno => turno.saida === null)) {
      if (!turnoEsquecido(oficio, excecoes, aberto, agora)) continue;
      const entrada = new Date(aberto.entrada), dia = chaveDoDia(entrada);
      const hora = `${String(entrada.getHours()).padStart(2, '0')}:${String(entrada.getMinutes()).padStart(2, '0')}`;
      recados.push({
        id: `oficio:aberto:${aberto.id}`, modulo: 'oficio', tipo: 'atencao', peso: 65,
        titulo: dia === hoje ? `O ponto está aberto desde as ${hora}${deQual}` : dia === ontem ? `O ponto ficou aberto desde ontem${deQual}` : `O ponto ficou aberto desde ${dia.slice(8)}/${dia.slice(5, 7)}${deQual}`,
        apoio: 'Ainda trabalhando ou esqueceu de sair?', acao: { rotulo: 'Fechar o ponto', rota: '/oficio' }, dispensar: { horas: 4 }, maisTarde: { horas: 1 },
      });
    }

    // Só para quem bate ponto nos últimos dias: sem registro, nem o saldo nem a cobrança dizem algo.
    const batePonto = doOficio.some(turno => turno.origem === 'ponto' && diasEntre(turno.dia, hoje) <= USA_O_PONTO_DIAS);

    // O banco de horas: o mesmo saldo da tela do Ofício (desde o cadastro).
    if (batePonto) {
      const { saldo } = bancoDeHoras(oficio, excecoes, doOficio, hoje);
      if (saldo <= BANCO_NEGATIVO_MIN) recados.push({
        id: `oficio:banco:${oficio.id}:${segundaDe(hoje)}`, modulo: 'oficio', tipo: 'atencao', peso: 20,
        titulo: `Banco de horas em ${saldoEmHoras(saldo)}${deQual}`, apoio: 'A menos que o previsto; registros esquecidos também contam',
        acao: OFICIO, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
      });
    }

    // Ontem tinha jornada e ficou sem registro.
    if (batePonto && previstoDoDia(oficio, excecoes, ontem).minutos > 0 && !doOficio.some(turno => turno.dia === ontem)) recados.push({
      id: `oficio:ontem:${oficio.id}:${ontem}`, modulo: 'oficio', tipo: 'convite', peso: 15,
      titulo: `Ontem tinha jornada e ficou sem registro${deQual}`, apoio: 'Dá para lançar o turno depois',
      acao: OFICIO, dispensar: { dias: 2 }, maisTarde: { horas: 4 },
    });

    // O feriado nos próximos 3 dias, num dia que teria jornada.
    for (let n = 1; n <= 3; n++) {
      const dia = somarDias(hoje, n), previsto = previstoDoDia(oficio, excecoes, dia);
      if (previsto.motivo !== 'feriado') continue;
      recados.push({
        id: `oficio:feriado:${oficio.id}:${dia}`, modulo: 'oficio', tipo: 'convite', peso: 10 - n,
        titulo: n === 1 ? `Amanhã é feriado${previsto.feriado ? `: ${previsto.feriado}` : ''}` : `Feriado ${diaDaSemana(dia)}${previsto.feriado ? `: ${previsto.feriado}` : ''}`,
        apoio: 'Sem jornada nesse dia', acao: OFICIO, dispensar: { ate: somarDias(dia, 1) }, maisTarde: { dias: 1 },
      });
      break;
    }

    // As férias que começam na próxima semana.
    for (const ferias of excecoes.filter(item => item.oficioId === oficio.id && item.tipo === 'ferias')) {
      const faltam = diasEntre(hoje, ferias.de);
      if (faltam >= 1 && faltam <= 7) recados.push({
        id: `oficio:ferias:${ferias.id}`, modulo: 'oficio', tipo: 'convite', peso: 12,
        titulo: `Férias começam ${quando(faltam)}`, apoio: `Até ${ferias.ate.slice(8)}/${ferias.ate.slice(5, 7)}`,
        acao: OFICIO, dispensar: { ate: ferias.de }, maisTarde: { dias: 1 },
      });
    }
  }
  return recados;
};
