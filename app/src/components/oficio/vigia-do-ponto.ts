import { useEffect } from 'react';
import { turnoEsquecido } from '@/lib/oficio/ponto';
import { useAppStore } from '@/stores/appStore';

/** Para o cronômetro de um turno esquecido (e o que a pessoa vê passa a ser a pergunta "quando você saiu?"). */
export function pararEsquecidos(agora: Date = new Date()) {
  const estado = useAppStore.getState();
  for (const turno of estado.workShifts) {
    if (turno.saida) continue;
    const oficio = estado.workJobs.find(item => item.id === turno.oficioId);
    if (!oficio || !turnoEsquecido(oficio, estado.workExceptions, turno, agora)) continue;
    const habit = estado.habits.find(item => item.sourceModule === 'modulo_oficio' && item.sourceRefId === oficio.id);
    if (habit && estado.timer.entityId === habit.id && estado.timer.isRunning) estado.pauseTimer();
  }
}

/** "Ainda estou trabalhando": vale por mais 2 horas, e o cronômetro volta a contar desde a entrada. */
export function continuarTurno(turnoId: string) {
  const agora = Date.now();
  useAppStore.setState(state => ({ workShifts: state.workShifts.map(item => item.id === turnoId ? { ...item, confirmadoAte: new Date(agora + 2 * 3600000).toISOString() } : item) }));
  const estado = useAppStore.getState(), turno = estado.workShifts.find(item => item.id === turnoId);
  const habit = turno && estado.habits.find(item => item.sourceModule === 'modulo_oficio' && item.sourceRefId === turno.oficioId);
  if (!turno || !habit || estado.timer.entityId !== habit.id) return;
  const inicio = new Date(turno.entrada);
  useAppStore.setState(state => ({ timer: { ...state.timer, isRunning: true, startedAt: inicio, elapsedSeconds: Math.floor((agora - inicio.getTime()) / 1000) } }));
}

/**
 * Pausa ou retoma o cronômetro em andamento, de qualquer lugar do app. Quando ele é o de um turno aberto, a pausa vai também
 * para o ponto: antes, pausar pela barra de foco parava o cronômetro e o Ofício seguia "Em turno".
 */
export function alternarCronometro() {
  const estado = useAppStore.getState(), corria = estado.timer.isRunning;
  const habit = estado.habits.find(item => item.id === estado.timer.entityId && item.sourceModule === 'modulo_oficio');
  const turno = habit && estado.workShifts.find(item => item.oficioId === habit.sourceRefId && !item.saida);
  if (turno) { if (corria) estado.pausarPonto(turno.oficioId); else estado.voltarAoPonto(turno.oficioId); }
  // O ponto já estava nesse estado, ou não há turno: resta o cronômetro.
  if (useAppStore.getState().timer.isRunning === corria) { if (corria) estado.pauseTimer(); else estado.resumeTimer(); }
}

/** Confere os turnos abertos ao abrir o app e a cada minuto. */
export function useVigiaDoPonto() {
  useEffect(() => {
    pararEsquecidos();
    const intervalo = setInterval(() => pararEsquecidos(), 60000);
    return () => clearInterval(intervalo);
  }, []);
}
