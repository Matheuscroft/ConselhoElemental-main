import { bateuAMeta, dataDaChave, duracao, ultimosDias, type RegistroDeSono } from '@/lib/repouso/noites';
import '@/pages/repouso.css';

/** O topo da escala: 12 h, ou mais se alguma noite passou disso. */
const TETO = 12 * 60;

/** A duração de cada noite em barras, com a linha da meta daquela noite. Sem registro, a coluna fica vazia. */
export function Barras({ registros, dias, fim = new Date(), aoEscolher }: { registros: readonly RegistroDeSono[]; dias: number; fim?: Date; aoEscolher?: (dia: string) => void }) {
  const itens = ultimosDias(registros, fim, dias);
  const teto = Math.max(TETO, ...itens.map(item => item.noite?.minutos ?? 0));
  const curto = dias <= 7;
  return <ol className="repouso-barras" data-dias={dias} aria-label={`As noites dos últimos ${dias} dias`}>
    {itens.map(({ dia, noite }) => {
      const data = dataDaChave(dia);
      const rotulo = data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
      const descricao = noite ? `${rotulo}: ${duracao(noite.minutos)}${noite.metaMinutos ? `, ${bateuAMeta(noite) ? 'bateu' : 'abaixo da'} meta de ${duracao(noite.metaMinutos)}` : ''}` : `${rotulo}: sem registro`;
      return <li key={dia} aria-label={aoEscolher ? undefined : descricao}>
        {aoEscolher && <button type="button" className="repouso-coluna-alvo" aria-label={`Abrir ${descricao}`} onClick={() => aoEscolher(dia)} />}
        <span className="repouso-coluna" aria-hidden="true">
          {noite && <i data-bateu={bateuAMeta(noite) ? '' : undefined} style={{ blockSize: `${noite.minutos / teto * 100}%` }} />}
          {noite?.metaMinutos ? <u style={{ insetBlockEnd: `${noite.metaMinutos / teto * 100}%` }} /> : null}
        </span>
        <small aria-hidden="true">{curto ? data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') : data.getDate() % 5 === 0 ? data.getDate() : ''}</small>
      </li>;
    })}
  </ol>;
}
