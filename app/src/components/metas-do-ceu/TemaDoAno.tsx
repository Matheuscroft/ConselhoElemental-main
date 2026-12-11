import { useId, useMemo } from 'react';
import { metaDe, paraFechar } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia, periodoEm } from '@/lib/metas-do-ceu/periodos';
import { TEXTO_DO_ANO, TEXTOS_EM_REVISAO } from '@/lib/metas-do-ceu/textos';
import { useAppStore } from '@/stores/appStore';
import { MetaDoPeriodo, ParaFechar } from './Pecas';
import './metas-do-ceu.css';

/** O tema do ano civil (ADR-015, fase 3): uma frase, com o mesmo fechamento das outras metas. Não pontua. */
export function TemaDoAno({ now }: { readonly now: Date }) {
  const titulo = useId();
  const hoje = chaveDoDia(now);
  const metas = useAppStore(state => state.metasDoCeu);
  const ano = useMemo(() => periodoEm('year', hoje), [hoje]);
  const tema = metaDe(metas, ano);
  return (
    <section className="mc ee-sec" aria-labelledby={titulo}>
      <h3 id={titulo} className="ee-titulo">Tema de {ano.inicio.slice(0, 4)}</h3>
      <ParaFechar metas={paraFechar(metas, hoje).filter(meta => meta.tipo === 'year')} />
      <div className="mc-carta ds-pane" data-tema="">
        <MetaDoPeriodo key={ano.id} tipo="year" meta={tema} hoje={hoje} rotulo="o tema" guardar="Definir o tema" pergunta={TEXTO_DO_ANO.pergunta} exemplos={TEXTO_DO_ANO.exemplos} />
        {TEXTOS_EM_REVISAO && !tema ? <p className="mc-prazo">Texto em revisão.</p> : null}
      </div>
    </section>
  );
}
