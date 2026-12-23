/**
 * Recados da Arcádia (ADR-025): duas semanas sem lazer, o equilíbrio com o trabalho do Ofício, o teto que a pessoa se deu e a festa
 * das semanas seguidas. Só para quem usa o módulo. Convite, nunca cobrança: compara só o que foi registrado, e o excesso não tira
 * ponto. Nenhum título de jogo, filme ou lugar vai para o texto. O cartão mostra o título em uma linha (umas 35 letras no celular):
 * o número vai no apoio. Puro.
 */
import { DESVIO_DO_BANCO_MIN, SEMANAS_DE_FESTA, balancoDaSemana, semanasSeguidas } from '@/lib/arcadia/equilibrio';
import { horas, lazerNaSemana, ultimoLazer } from '@/lib/arcadia/regras';
import { limiteCurto, usoDoTeto } from '@/lib/arcadia/teto';
import { MODULO_DA_ARCADIA, nomeDaSubarea, tetosDe } from '@/lib/arcadia/tipos';
import { saldoEmHoras } from '@/lib/oficio/banco';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, segundaDe, somarDias, type FonteDeRecados } from './comum';

/** Decisão de Matheus, 22/12/2026. */
export const DIAS_SEM_LAZER = 14;
/** A semana que fechou ainda é assunto de segunda a quarta. */
export const DIAS_DA_SEMANA_FECHADA = 3;

const ARCADIA = { rotulo: 'Abrir a Arcádia', rota: '/arcadia' };

export const recadosDaArcadia: FonteDeRecados = (estado, agora) => {
  const itens = estado.arcadiaItens ?? [], registros = estado.arcadiaRegistros ?? [], hoje = chaveDoDia(agora);
  const ciclo = estado.habits.find(habit => habit.sourceModule === MODULO_DA_ARCADIA && !habit.parentId && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < hoje));
  if (!itens.length && !registros.length && !ciclo) return [];

  const recados: Recado[] = [], ultimo = ultimoLazer(registros, estado.lacosMomentos, hoje);
  const segunda = segundaDe(hoje), passada = somarDias(segunda, -7), falaDaPassada = diasEntre(segunda, hoje) < DIAS_DA_SEMANA_FECHADA;
  const trabalho = { oficios: estado.workJobs ?? [], excecoes: estado.workExceptions ?? [], turnos: estado.workShifts ?? [] };
  const daPassada = falaDaPassada ? balancoDaSemana(trabalho, passada, hoje) : null;

  // Semana puxada: a de agora, assim que o banco passa, ou a que acabou de fechar.
  let puxada = false;
  if (!ultimo || diasEntre(ultimo, hoje) >= 7) {
    const deAgora = balancoDaSemana(trabalho, segunda, hoje), agoraPuxada = !!deAgora && deAgora.saldo >= DESVIO_DO_BANCO_MIN;
    const balanco = agoraPuxada ? deAgora : daPassada, inicio = agoraPuxada ? segunda : passada;
    puxada = !!balanco && balanco.saldo >= DESVIO_DO_BANCO_MIN;
    if (balanco && puxada) recados.push({
      id: `arcadia:puxada:${inicio}`, modulo: 'arcadia', tipo: 'convite', peso: 22,
      titulo: agoraPuxada ? 'Semana puxada e nenhum lazer' : 'Semana passada puxada, sem lazer', apoio: `${horas(balanco.trabalho)} de trabalho. Que tal um tempo só seu?`,
      acao: ARCADIA, dispensar: { ate: somarDias(inicio, 7 + DIAS_DA_SEMANA_FECHADA) }, maisTarde: { dias: 1 },
    });
  }

  // Mais lazer que trabalho: só com a semana fechada, porque uma segunda pela metade sempre pareceria pouco trabalho.
  const lazer = daPassada ? lazerNaSemana(registros, passada).reduce((soma, item) => soma + (item.minutos ?? 0), 0) : 0;
  if (daPassada && daPassada.saldo <= -DESVIO_DO_BANCO_MIN && lazer > daPassada.trabalho) recados.push({
    id: `arcadia:mais-lazer:${passada}`, modulo: 'arcadia', tipo: 'convite', peso: 16,
    titulo: 'Semana com mais lazer que trabalho', apoio: `O banco da semana passada ficou em ${saldoEmHoras(daPassada.saldo)}; turnos esquecidos também contam`,
    acao: ARCADIA, dispensar: { ate: somarDias(segunda, DIAS_DA_SEMANA_FECHADA) }, maisTarde: { dias: 1 },
  });

  // O teto que a pessoa se deu, uma vez por dia.
  for (const teto of tetosDe(itens)) if (usoDoTeto(teto, registros, hoje) > teto.limite) recados.push({
    id: `arcadia:teto:${teto.subarea}:${hoje}`, modulo: 'arcadia', tipo: 'convite', peso: 24,
    titulo: `${nomeDaSubarea(teto.subarea)}: passou do limite`, apoio: `Você se deu ${limiteCurto(teto)} por dia. Nada muda nos seus pontos`,
    acao: ARCADIA, dispensar: { ate: somarDias(hoje, 1) }, maisTarde: { horas: 4 },
  });

  // Quatro semanas seguidas com o ciclo concluído (e oito, doze…).
  const seguidas = ciclo ? semanasSeguidas(ciclo, hoje) : 0;
  if (seguidas > 0 && seguidas % SEMANAS_DE_FESTA === 0) recados.push({
    id: `arcadia:seguidas:${segunda}`, modulo: 'arcadia', tipo: 'festa', peso: 16, titulo: `${seguidas} semanas seguidas de lazer`, apoio: 'Toda semana teve um tempo para você',
    acao: ARCADIA, dispensar: { ate: somarDias(segunda, 7) }, maisTarde: { dias: 1 },
  });

  // Faz tempo. Sem nenhum registro, a conta começa quando a pessoa começou a usar o módulo. A semana puxada já diz o mesmo.
  const comeco = [...itens.map(item => item.cadastro), ...(ciclo ? [chaveDoDia(new Date(ciclo.startDate ?? ciclo.createdAt))] : [])].filter(Boolean).sort()[0];
  const desde = ultimo ?? comeco, dias = desde ? diasEntre(desde, hoje) : 0;
  if (dias >= DIAS_SEM_LAZER && !puxada) recados.push({
    id: `arcadia:faz-tempo:${desde}`, modulo: 'arcadia', tipo: 'convite', peso: 18,
    titulo: `Faz ${Math.floor(dias / 7)} semanas sem lazer registrado`, apoio: 'Um jogo, um passeio ou não fazer nada: tudo conta',
    acao: ARCADIA, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });
  return recados;
};
