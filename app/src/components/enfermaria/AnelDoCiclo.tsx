import './ciclo-menstrual.css';

const RAIO = 30, VOLTA = 2 * Math.PI * RAIO, SEM_TAMANHO = 28;
/** Onde o ciclo está, num anel. Decorativo: o texto ao lado diz o dia. Passou do tamanho previsto, o anel fica cheio. */
export function AnelDoCiclo({ dia, tamanho = SEM_TAMANHO, menstruada }: { dia?: number; tamanho?: number; menstruada: boolean }) {
  const parte = dia ? Math.min(1, dia / tamanho) : 0, angulo = parte * 2 * Math.PI - Math.PI / 2;
  return <svg className="ciclo-anel" data-menstruada={menstruada || undefined} viewBox="0 0 72 72" aria-hidden="true" focusable="false">
    <circle className="ciclo-trilho" cx="36" cy="36" r={RAIO} />
    {dia && <><circle className="ciclo-volta" cx="36" cy="36" r={RAIO} strokeDasharray={`${parte * VOLTA} ${VOLTA}`} transform="rotate(-90 36 36)" />
      <circle className="ciclo-ponta" cx={36 + RAIO * Math.cos(angulo)} cy={36 + RAIO * Math.sin(angulo)} r="4" /></>}
    <path className="ciclo-gota" d="M36 23 C41 31 45 35 45 40.5 A9 9 0 0 1 27 40.5 C27 35 31 31 36 23Z" />
  </svg>;
}
