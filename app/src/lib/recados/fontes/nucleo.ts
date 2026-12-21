/** Recados do núcleo (ADR-023): encargos atrasados, encargos de hoje e de amanhã, e a ofensiva que apaga à meia-noite. Puro. */
import { diasAtivos, ofensivaAte } from '@/lib/ofensiva/dia';
import { diaDoEncargo } from '@/lib/temporal/dia-do-encargo';
import type { Recado } from '../tipos';
import { chaveDoDia, curto, somarDias, type FonteDeRecados } from './comum';

const ENCARGOS = { rotulo: 'Ver encargos', rota: '/rituais' };

export const recadosDoNucleo: FonteDeRecados = (estado, agora, { nomes }) => {
  const hoje = chaveDoDia(agora), amanha = somarDias(hoje, 1), recados: Recado[] = [];
  const atrasados: { titulo: string; dia: string }[] = [], deHoje: string[] = [], deAmanha: string[] = [];
  for (const task of estado.tasks) {
    if (task.isCompleted) continue;
    const dia = diaDoEncargo(task);
    if (!dia) continue;
    if (dia < hoje) atrasados.push({ titulo: task.title, dia });
    else if (dia === hoje) deHoje.push(task.title);
    else if (dia === amanha) deAmanha.push(task.title);
  }

  if (atrasados.length) {
    const maisAntigo = atrasados.reduce((a, b) => (b.dia < a.dia ? b : a));
    const um = atrasados.length === 1;
    recados.push({
      id: 'nucleo:atrasados', modulo: 'nucleo', tipo: 'atencao', peso: 60 + Math.min(atrasados.length, 20),
      titulo: um ? (nomes ? `“${maisAntigo.titulo}” está atrasado` : 'Um encargo atrasado') : `${atrasados.length} encargos atrasados`,
      apoio: um ? `Era para ${curto(maisAntigo.dia)}` : `O mais antigo era para ${curto(maisAntigo.dia)}`,
      acao: ENCARGOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
    });
  }
  if (deHoje.length) {
    const um = deHoje.length === 1;
    recados.push({
      id: `nucleo:hoje:${hoje}`, modulo: 'nucleo', tipo: 'atencao', peso: 40,
      titulo: um ? (nomes ? `Para hoje: ${deHoje[0]}` : 'Um encargo vence hoje') : `${deHoje.length} encargos vencem hoje`,
      acao: ENCARGOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 }, janela: { de: 14, ate: 24 },
    });
  }
  if (deAmanha.length) {
    const um = deAmanha.length === 1;
    recados.push({
      id: `nucleo:amanha:${amanha}`, modulo: 'nucleo', tipo: 'atencao', peso: 20,
      titulo: um ? (nomes ? `Para amanhã: ${deAmanha[0]}` : 'Um encargo vence amanhã') : `${deAmanha.length} encargos vencem amanhã`,
      acao: ENCARGOS, dispensar: { dias: 1 }, maisTarde: { horas: 2 }, janela: { de: 18, ate: 24 },
    });
  }

  // A ofensiva: à noite, com nada feito hoje e uma sequência de pelo menos 2 dias até ontem.
  const dias = diasAtivos(estado);
  if (!dias.has(hoje)) {
    const sequencia = ofensivaAte(dias, somarDias(hoje, -1));
    if (sequencia >= 2) recados.push({
      id: `nucleo:ofensiva:${hoje}`, modulo: 'nucleo', tipo: 'atencao', peso: 70,
      titulo: `Sua ofensiva de ${sequencia} dias apaga à meia-noite`, apoio: 'Uma conclusão hoje mantém a sequência',
      acao: { rotulo: 'Ver ciclos', rota: '/ciclos' }, dispensar: { dias: 1 }, maisTarde: { horas: 1 }, janela: { de: 19, ate: 24 },
    });
  }
  return recados;
};
