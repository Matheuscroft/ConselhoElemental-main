export interface RingMetric {
  id: string;
  label: string;
  /** Valor atual (mesma unidade de `max`). */
  value: number;
  max: number;
  /** Texto exibido no marcador (ex.: "7h 30m"). */
  display: string;
  /** Cores herdadas dos antigos anéis; os marcadores de pedra usam o latão. */
  color: string;
  trackColor: string;
  /** Quando informado, o número conta até o valor em vez de mostrar `display`. */
  count?: { value: number; format: (value: number) => string };
}
