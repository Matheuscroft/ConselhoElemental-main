import { Lua } from '@/components/repouso/Lua';
import { bateuAMeta, dataDaChave, duracao, ultimosDias, type RegistroDeSono } from '@/lib/repouso/noites';
import { marcaDoDia } from '@/lib/repouso/sonhos';

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Os últimos 30 dias como um calendário de luas, alinhado pelos dias da semana; tocar numa lua abre o dia. Uma estrela marca o dia com sonho anotado; um círculo, o dia em que a pessoa tentou lembrar. */
export function LuasDoMes({ registros, meta, escolhido, aoEscolher, fim = new Date() }: {
  registros: readonly RegistroDeSono[]; meta: number; escolhido: string; aoEscolher: (dia: string) => void; fim?: Date;
}) {
  const dias = ultimosDias(registros, fim, 30);
  return <div className="repouso-mes">
    <div className="repouso-mes-semana" aria-hidden="true">{SEMANA.map((letra, i) => <small key={i}>{letra}</small>)}</div>
    <ol aria-label="As noites dos últimos 30 dias">{dias.map(({ dia, noite }, i) => {
      const marca = marcaDoDia(registros, dia);
      return <li key={dia} style={i === 0 ? { gridColumnStart: dataDaChave(dia).getDay() + 1 } : undefined}>
      <button type="button" aria-pressed={dia === escolhido} onClick={() => aoEscolher(dia)}
        aria-label={`${dataDaChave(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}: ${noite ? `${duracao(noite.minutos)}${bateuAMeta(noite) ? ', meta batida' : ''}` : 'sem registro'}${marca === 'sonho' ? ', com sonho anotado' : marca === 'tentou' ? ', tentou lembrar do sonho' : ''}`}>
        <Lua fracao={noite ? noite.minutos / (noite.metaMinutos ?? meta) : null} cheia={bateuAMeta(noite)} tamanho={20} />
        <small aria-hidden="true">{dataDaChave(dia).getDate()}</small>
        {marca && <i className="repouso-mes-marca" data-marca={marca} aria-hidden="true">{marca === 'sonho' ? '✦' : '○'}</i>}
      </button></li>;
    })}</ol>
  </div>;
}
