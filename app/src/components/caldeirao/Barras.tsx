import type { Totais } from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';

const NUTRIENTES = [['kcal', 'Calorias', 'kcal'], ['proteina', 'Proteína', 'g'], ['carbo', 'Carbo', 'g'], ['gordura', 'Gordura', 'g']] as const;
const n = (valor: number) => valor.toLocaleString('pt-BR');
const parte = (valor: number, alvo: number) => alvo > 0 ? valor / alvo * 100 : 0;
const Barra = ({ cheio }: { cheio: number }) => <span className="caldeirao-barra" aria-hidden="true"><i style={{ inlineSize: `${Math.min(100, cheio)}%` }} /></span>;

export const quantoFalta = (resta: number, unidade: string) => resta > 0 ? `faltam ${n(resta)} ${unidade}` : resta < 0 ? `passou ${n(-resta)} ${unidade}` : 'na meta';

/** O dia contra a meta. Passar não muda a cor: a barra fica cheia e o texto diz quanto passou. */
export function BarrasDoDia({ totais, meta, semBarras = false }: { totais: Totais; meta: Meta | null; /** Quem não tem meta calculada vê só os números. */ semBarras?: boolean }) {
  // As calorias do dia ficam no anel.
  return <dl className="caldeirao-barras">{NUTRIENTES.filter(([campo]) => campo !== 'kcal').map(([campo, nome, unidade]) => {
    const resta = meta ? meta[campo] - totais[campo] : 0;
    return <div key={campo} data-nutriente={campo}>
      <dt>{nome}</dt>
      <dd><strong>{n(totais[campo])}</strong>{meta ? ` de ${n(meta[campo])}` : ''} {unidade}</dd>
      {!semBarras && <Barra cheio={meta ? parte(totais[campo], meta[campo]) : 0} />}
      {meta && <dd className="caldeirao-resta">{quantoFalta(resta, unidade)}</dd>}
    </div>;
  })}</dl>;
}

/** Uma refeição: quanto ela ocupa da meta do dia (não há meta por refeição). */
export function BarrasDaRefeicao({ totais, meta }: { totais: Totais; meta: Meta | null }) {
  return <dl className="caldeirao-barras caldeirao-barras-refeicao">{NUTRIENTES.map(([campo, nome, unidade]) => <div key={campo} data-nutriente={campo}>
    <dt>{nome}</dt>
    <dd><strong>{n(totais[campo])}</strong> {unidade}</dd>
    {meta && <><Barra cheio={parte(totais[campo], meta[campo])} /><dd className="caldeirao-resta">{n(Math.round(parte(totais[campo], meta[campo])))}% do dia</dd></>}
  </div>)}</dl>;
}
