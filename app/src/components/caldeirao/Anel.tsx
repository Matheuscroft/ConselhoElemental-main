import type { Totais } from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';

const RAIO = 52, VOLTA = 2 * Math.PI * RAIO;
const n = (valor: number) => valor.toLocaleString('pt-BR');
const MACROS = [['proteina', 'Proteína'], ['carbo', 'Carbo'], ['gordura', 'Gordura']] as const;

/** O anel das calorias do dia. Passar da meta não muda a cor: mostra o número, sem julgamento. */
export function Anel({ totais, meta, tamanho = 160 }: { totais: Totais; meta: Meta | null; tamanho?: number }) {
  const parte = meta ? Math.min(1, totais.kcal / meta.kcal) : 0;
  return <svg className="caldeirao-anel" width={tamanho} height={tamanho} viewBox="0 0 128 128" role="img"
    aria-label={meta ? `${n(totais.kcal)} de ${n(meta.kcal)} kcal` : `${n(totais.kcal)} kcal`}>
    <circle cx="64" cy="64" r={RAIO} className="caldeirao-trilho" />
    {parte > 0 && <circle cx="64" cy="64" r={RAIO} className="caldeirao-arco" strokeDasharray={`${parte * VOLTA} ${VOLTA}`} transform="rotate(-90 64 64)" />}
    <text x="64" y="64" className="caldeirao-kcal">{n(totais.kcal)}</text>
    <text x="64" y="84" className="caldeirao-de">{meta ? `de ${n(meta.kcal)} kcal` : 'kcal'}</text>
  </svg>;
}

export function Macros({ totais, meta }: { totais: Totais; meta: Meta | null }) {
  return <dl className="caldeirao-macros">{MACROS.map(([campo, nome]) => <div key={campo}>
    <dt>{nome}</dt>
    <dd>{n(totais[campo])}{meta ? ` de ${n(meta[campo])}` : ''} g</dd>
    {meta && <span className="caldeirao-barra" aria-hidden="true"><i style={{ inlineSize: `${meta[campo] ? Math.min(100, totais[campo] / meta[campo] * 100) : 0}%` }} /></span>}
  </div>)}</dl>;
}
