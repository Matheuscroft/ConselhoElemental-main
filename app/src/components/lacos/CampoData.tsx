import { Seletor } from '@/components/ui/Seletor';
import type { DataAnual } from '@/lib/lacos/tipos';

/** Dia, mês e ano opcional de uma data anual, no Laços e no Bestiário. */
export interface DataDigitada { dia: string; mes: string; ano: string }
export const paraDigitar = (d?: DataAnual): DataDigitada => ({ dia: d ? String(d.dia) : '', mes: d ? String(d.mes) : '', ano: d?.ano ? String(d.ano) : '' });
/** `undefined` quando nada foi digitado, `null` quando não é uma data de verdade. */
export function lerData({ dia, mes, ano }: DataDigitada): DataAnual | undefined | null {
  if (!dia && !mes && !ano) return undefined;
  const d = Number(dia), m = Number(mes), a = ano ? Number(ano) : undefined;
  const real = new Date(Date.UTC(a ?? 2000, m - 1, d));
  if (!d || !m || real.getUTCDate() !== d || real.getUTCMonth() !== m - 1 || (a !== undefined && (a < 1900 || a > new Date().getFullYear()))) return null;
  return a ? { dia: d, mes: m, ano: a } : { dia: d, mes: m };
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function CampoData({ legenda, valor, aoMudar }: { legenda: string; valor: DataDigitada; aoMudar: (valor: DataDigitada) => void }) {
  return <fieldset className="lacos-escolha"><legend>{legenda}</legend><div className="lacos-data">
    <input className="ds-campo-controle" inputMode="numeric" aria-label="Dia" placeholder="Dia" maxLength={2} value={valor.dia} onChange={e => aoMudar({ ...valor, dia: e.target.value.replace(/\D/g, '') })} />
    <Seletor rotulo="Mês" vazio="Mês" value={valor.mes} onChange={mes => aoMudar({ ...valor, mes })} opcoes={[{ valor: '', rotulo: 'Sem mês' }, ...MESES.map((nome, i) => ({ valor: String(i + 1), rotulo: nome }))]} />
    <input className="ds-campo-controle" inputMode="numeric" aria-label="Ano (opcional)" placeholder="Ano" maxLength={4} value={valor.ano} onChange={e => aoMudar({ ...valor, ano: e.target.value.replace(/\D/g, '') })} />
  </div></fieldset>;
}
