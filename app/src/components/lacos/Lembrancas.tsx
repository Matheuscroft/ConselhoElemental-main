import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dataCurta } from '@/lib/lacos/datas';
import { comQuem, maisNovosPrimeiro } from '@/lib/lacos/regras';
import { TIPOS_DE_MOMENTO, type Momento, type TipoDeMomento } from '@/lib/lacos/tipos';
import { useLacos } from './comum';
import { ItemDeMomento, LinhaDoTempo } from './Momentos';

const COR: Record<TipoDeMomento, string> = {
  role: 'var(--element-agua)', visita: 'var(--element-terra)', festa: 'var(--element-fogo)', viagem: 'var(--element-ar)',
  ligacao: 'rgb(var(--el-gold))', mensagem: 'rgb(var(--el-muted))',
};
const FIXAS = 6;
const curta = (dia: string) => { const [a, m, d] = dia.split('-'); return `${d}/${m}/${a.slice(2)}`; };

/**
 * A linha do tempo da pessoa em abas finas: os seis momentos mais novos viram lombadas lado a lado com a data em pé;
 * a escolhida abre num cartão largo e as outras ficam de lombada. O que passa de seis segue em lista, abaixo.
 */
export function LinhaEmAbas({ momentos }: { momentos: Momento[] }) {
  const lacos = useLacos();
  const ordenados = maisNovosPrimeiro(momentos), abas = ordenados.slice(0, FIXAS), resto = ordenados.slice(FIXAS);
  const [aberta, setAberta] = useState(0);
  if (!momentos.length) return <LinhaDoTempo momentos={momentos} />;
  const k = Math.min(aberta, abas.length - 1), n = abas.length;
  return <>
    <ul className="lembrancas" aria-label="Lembranças mais recentes" style={{ '--n': n, '--k': k } as React.CSSProperties}>
      {abas.map((m, i) => {
        const titulo = m.titulo || TIPOS_DE_MOMENTO[m.tipo], ativa = i === k;
        return <li key={m.id} className="lembranca" data-ativa={ativa ? '' : undefined} data-lado={i < k ? 'antes' : i > k ? 'depois' : 'aberta'}
          style={{ '--i': i, '--fim': n - i, '--cor': COR[m.tipo] } as React.CSSProperties}>
          <button type="button" className="lembranca-lombada" aria-expanded={ativa} aria-label={`${titulo}, ${dataCurta(m.dia, lacos.hoje)}`} onClick={() => setAberta(i)}>
            <span aria-hidden="true">{curta(m.dia)}</span>
          </button>
          <div className="lembranca-corpo" {...(ativa ? {} : { inert: true })}>
            <small>{TIPOS_DE_MOMENTO[m.tipo]}, {dataCurta(m.dia, lacos.hoje)}</small>
            <strong>{titulo}</strong>
            <small>{comQuem(lacos, m)}</small>
            {m.nota && <p>{m.nota}</p>}
            <Link className="ds-elo" to={`/lacos/momento/${m.id}`}>Abrir<span className="sr-only"> {titulo}</span></Link>
          </div>
        </li>;
      })}
    </ul>
    {resto.length > 0 && <>
      <p className="lacos-nota">Mais antigos</p>
      <ol className="lacos-lista">{resto.map(m => <ItemDeMomento key={m.id} momento={m} />)}</ol>
    </>}
  </>;
}
