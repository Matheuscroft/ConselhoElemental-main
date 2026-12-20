import type { Totais } from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';
import { BarrasDoDia } from './Barras';

const n = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** O recibo do dia: as macros num papel claro de borda serrilhada, que sai da fenda uma vez ao abrir a página. */
export function Recibo({ totais, meta, semBarras }: { totais: Totais; meta: Meta | null; semBarras: boolean }) {
  return <div className="caldeirao-recibo">
    <span className="caldeirao-recibo-fenda" aria-hidden="true" />
    <div className="caldeirao-recibo-saida">
      <div className="caldeirao-recibo-papel">
        <BarrasDoDia totais={totais} meta={meta} semBarras={semBarras} />
        <dl className="caldeirao-recibo-extras">
          <div><dt>Fibra</dt><dd>{n(totais.fibra)} g</dd></div>
          <div><dt>Sódio</dt><dd>{n(totais.sodio)} mg</dd></div>
          <div><dt>Açúcares</dt><dd>{n(totais.acucares)} g</dd></div>
        </dl>
      </div>
    </div>
  </div>;
}
