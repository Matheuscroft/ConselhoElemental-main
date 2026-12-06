/**
 * Avisos de dose com o app fechado (Matheus, 06/12/2026). Esta parte é pura: decide QUANDO o aparelho deve ser avisado.
 *
 * Privacidade: o servidor recebe só instantes (UTC), nunca o nome de um remédio, a dose ou o item. O texto da
 * notificação é genérico e fica no service worker. Por isso a agenda sai do aparelho já pronta: o servidor não sabe
 * calcular "toda segunda e quinta" e não precisa saber.
 *
 * O aparelho reenvia a agenda quando o app abre e quando algo muda; sem abrir o app por mais de `HORIZONTE_HORAS`,
 * os avisos acabam (é o limite de não guardar a rotina inteira no servidor).
 */
import { dosesDoDia, type BoticaSettings, type EntradaDose } from '@/lib/botica/itens';
import { dateToInput } from '@/lib/temporal/recurrence';

export const HORIZONTE_HORAS = 72;
export const MAX_AVISOS = 48;
/** Aviso só vale se faltar mais que isto: evita disparar no mesmo minuto em que a agenda é montada. */
export const MARGEM_MINUTOS = 1;

export interface AvisoDePush { disparaEm: string }

/** Doses pendentes dos próximos dias, como instantes únicos (duas doses no mesmo minuto geram um aviso só). */
export function avisosDeDoses(settings: BoticaSettings, entradas: ReadonlyMap<string, readonly EntradaDose[]>, agora: Date, horizonteHoras = HORIZONTE_HORAS): AvisoDePush[] {
  const limite = agora.getTime() + horizonteHoras * 3600000;
  const piso = agora.getTime() + MARGEM_MINUTOS * 60000;
  const instantes = new Set<string>();
  const dias = Math.ceil(horizonteHoras / 24) + 1;
  for (let passo = 0; passo < dias; passo++) {
    const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + passo, 12);
    for (const dose of dosesDoDia(settings, entradas, dia, dateToInput(dia))) {
      if (dose.estado !== 'pendente') continue;
      const [h, m] = dose.horario.hora.split(':').map(Number);
      const quando = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, m, 0, 0).getTime();
      if (quando >= piso && quando <= limite) instantes.add(new Date(quando).toISOString());
    }
  }
  return [...instantes].sort().slice(0, MAX_AVISOS).map(disparaEm => ({ disparaEm }));
}

/** Chave estável da agenda, para só reenviar ao servidor quando ela mudou de verdade. */
export const assinaturaDosAvisos = (avisos: readonly AvisoDePush[]): string => avisos.map(aviso => aviso.disparaEm).join('|');
