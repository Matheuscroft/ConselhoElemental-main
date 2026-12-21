/**
 * Recados dos Treinos (ADR-023): dias sem treinar, o treino do plano marcado para hoje, músculos que pararam, a carga que dá para
 * subir e o peso sem atualizar; as festas do recorde e da semana do plano completa. Só lê as regras do módulo (o histórico, a
 * semana do plano, o corpo trabalhado e a progressão); não pontua. Nomes de treino e de exercício não são pessoais. Puro.
 */
import { completedHistory } from '@/lib/fitness/activity-history';
import { corpoDoPeriodo } from '@/lib/workout/corpo-trabalhado';
import { historicoDoExercicio, recordesQuebradosNaSessao, resumoDaSemana, semanaDoPlano, sugestaoDeProgressao } from '@/lib/workout/progressao';
import { MUSCLE_LABELS } from '@/lib/workout/workout-labels';
import type { MuscleGroupId, NativeWorkoutSession } from '@/types/workout';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, nomesCurtos, segundaDe, type FonteDeRecados } from './comum';

export const PAUSA_DO_TREINO_DIAS = 6;
/** Um músculo de força treinado nos últimos 90 dias e parado há tanto, enquanto a pessoa segue treinando força. */
export const MUSCULO_PARADO_DIAS = 14;
export const PESO_SEM_ATUALIZAR_DIAS = 30;
/** A carga que dá para subir: olha as sessões destes últimos dias. */
export const CARGA_DIAS = 7;

const TREINOS = { rotulo: 'Abrir Treinos', rota: '/treinos' };
const DIA_MS = 86_400_000;
const diaDa = (sessao: NativeWorkoutSession) => chaveDoDia(new Date(sessao.completedAt ?? sessao.startedAt));

export const recadosDosTreinos: FonteDeRecados = (estado, agora, { comecoDaSemana }) => {
  const treinos = estado.treinos;
  if (!treinos) return [];
  const feitas = completedHistory([...treinos.sessoes]);
  const hoje = chaveDoDia(agora), recados: Recado[] = [];

  // O plano da semana: o treino de hoje que falta e a festa da semana completa.
  const semana = semanaDoPlano({ templates: [...treinos.templates], habitos: [...estado.habits], sessoes: [...treinos.sessoes], hoje: agora, comecoDaSemana: comecoDaSemana ?? 0 });
  const deHoje = semana.find(dia => dia.ehHoje)?.planejados.filter(item => !item.cumprido) ?? [];
  if (deHoje.length) recados.push({
    id: `treino:hoje:${hoje}`, modulo: 'treino', tipo: 'convite', peso: 25,
    titulo: deHoje.length === 1 ? `Treino de hoje: ${deHoje[0].nome}` : `${deHoje.length} treinos do plano para hoje`,
    apoio: deHoje.length > 1 ? nomesCurtos(deHoje.map(item => item.nome)) : 'Está no seu plano da semana',
    acao: TREINOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 }, janela: { de: 6, ate: 22 },
  });
  const resumo = resumoDaSemana(semana);
  if (resumo.planejados > 0 && resumo.cumpridos === resumo.planejados) recados.push({
    id: `treino:semana:${semana[0].data}`, modulo: 'treino', tipo: 'festa', peso: 15,
    titulo: 'Semana do plano completa', apoio: `${resumo.cumpridos} de ${resumo.planejados} treinos`,
    acao: TREINOS, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });

  if (!feitas.length) return recados;
  const ultima = feitas[0], ultimoDia = diaDa(ultima), parado = diasEntre(ultimoDia, hoje);

  if (parado >= PAUSA_DO_TREINO_DIAS && !deHoje.length) recados.push({
    id: `treino:pausa:${ultimoDia}`, modulo: 'treino', tipo: 'convite', peso: Math.min(parado, 40),
    titulo: `Faz ${parado} dias sem treinar`, apoio: 'Um treino curto já conta', acao: TREINOS, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  });

  // O recorde: na sessão de hoje (a estreia de um exercício não é recorde).
  if (ultimoDia === hoje) {
    const quebrados = recordesQuebradosNaSessao(ultima, feitas.slice(1)).filter(evento => evento.tipo !== 'estreia');
    const exercicios = [...new Set(quebrados.map(evento => evento.nome))];
    if (exercicios.length) recados.push({
      id: `treino:recorde:${ultima.id}`, modulo: 'treino', tipo: 'festa', peso: 30,
      titulo: exercicios.length === 1 ? `Novo recorde: ${exercicios[0]}` : `Novos recordes em ${exercicios.length} exercícios`,
      apoio: exercicios.length > 1 ? nomesCurtos(exercicios) : undefined,
      acao: TREINOS, dispensar: { dias: 2 }, maisTarde: { horas: 4 },
    });
  }

  // A carga: exercícios das sessões da última semana em que a progressão sugere subir.
  const nomesDaSemana = new Map<string, string>();
  for (const sessao of feitas.filter(item => diasEntre(diaDa(item), hoje) < CARGA_DIAS)) {
    for (const item of sessao.exerciseResults ?? []) if (!nomesDaSemana.has(item.exerciseId)) nomesDaSemana.set(item.exerciseId, item.exerciseNameSnapshot);
  }
  // Só quando a última vez teve o esforço anotado: sem ele a sugestão é um palpite, e o recado viraria rotina.
  const subir = [...nomesDaSemana].filter(([id]) => {
    const historico = historicoDoExercicio(feitas, id);
    return historico[0]?.series.some(serie => serie.rpe != null) && sugestaoDeProgressao(historico).motivo === 'subir-carga';
  }).map(([, nome]) => nome);
  if (subir.length) recados.push({
    id: `treino:carga:${segundaDe(hoje)}`, modulo: 'treino', tipo: 'convite', peso: 10,
    titulo: subir.length === 1 ? `Dá para subir a carga: ${subir[0]}` : `Dá para subir a carga em ${subir.length} exercícios`,
    apoio: subir.length > 1 ? nomesCurtos(subir) : 'As últimas séries saíram com folga',
    acao: TREINOS, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });

  // Músculos parados: treinados nos últimos 90 dias e parados há duas semanas, para quem treinou força na última semana.
  const corpo = corpoDoPeriodo(feitas, treinos.catalogo, { granularity: 'week', now: agora, weekStartsOn: comecoDaSemana ?? 0 });
  const vezes = Object.entries(corpo.ultimaVez.forca) as Array<[MuscleGroupId, number]>;
  if (vezes.some(([, quando]) => quando >= agora.getTime() - 7 * DIA_MS)) {
    const limite = agora.getTime() - MUSCULO_PARADO_DIAS * DIA_MS;
    const parados = vezes.filter(([, quando]) => quando < limite).map(([musculo]) => MUSCLE_LABELS[musculo]).filter(Boolean).sort();
    if (parados.length) recados.push({
      id: `treino:musculos:${segundaDe(hoje)}`, modulo: 'treino', tipo: 'convite', peso: 8,
      titulo: parados.length === 1 ? `${parados[0]}: sem treino há 2 semanas` : `${parados.length} músculos sem treino há 2 semanas`,
      apoio: parados.length > 1 ? nomesCurtos(parados, 3) : 'Veja o corpo trabalhado nos Treinos',
      acao: { rotulo: 'Ver o corpo', rota: '/treinos/corpo' }, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
    });
  }

  // O peso: só para quem já registrou peso alguma vez.
  const pesos = treinos.medidas.filter(medida => typeof medida.weightKg === 'number').map(medida => Date.parse(medida.measuredAt)).filter(Number.isFinite);
  if (pesos.length) {
    const ultimoPeso = chaveDoDia(new Date(Math.max(...pesos)));
    if (diasEntre(ultimoPeso, hoje) >= PESO_SEM_ATUALIZAR_DIAS) recados.push({
      id: `treino:peso:${ultimoPeso}`, modulo: 'treino', tipo: 'convite', peso: 5,
      titulo: 'Seu peso não é atualizado há um mês', apoio: 'A meta do Caldeirão usa o peso', acao: TREINOS, dispensar: { dias: 14 }, maisTarde: { dias: 2 },
    });
  }
  return recados;
};
