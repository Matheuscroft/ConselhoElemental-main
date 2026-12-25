import { memo, useId, useMemo, useState } from 'react';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { SIGNOS } from '@/lib/astrologia/zodiaco';
import { anosComMetas, retrospectiva, type EstacaoDoAno } from '@/lib/metas-do-ceu/ano';
import { NOME_DO_FECHAMENTO, paraFechar, type MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia } from '@/lib/metas-do-ceu/periodos';
import { useAppStore } from '@/stores/appStore';
import { Andamento } from './Contar';
import { ParaFechar } from './Pecas';
import { Selo } from './Selo';
import { TemaDoAno } from './TemaDoAno';
import { dia, nomeDaEstacaoDaMeta } from './formato';
import './metas-do-ceu.css';

/** Como a meta terminou, em uma linha; aberta, diz até quando vai. */
function ComoFicou({ meta, hoje }: { readonly meta: MetaDoCeu; readonly hoje: string }) {
  const texto = meta.fechamento ? NOME_DO_FECHAMENTO[meta.fechamento.como] : meta.fim < hoje ? 'Sem fechamento' : `Aberta até ${dia(meta.fim)}`;
  return <p className="mc-prazo mc-fechou"><Selo meta={meta} /><span><strong>{texto}.</strong>{meta.fechamento?.nota ? ` ${meta.fechamento.nota}` : ''}</span></p>;
}

function Estacao({ estacao, hoje, ano }: { readonly estacao: EstacaoDoAno; readonly hoje: string; readonly ano: number }) {
  const { periodo, meta, etapas, luas } = estacao;
  const nome = nomeDaEstacaoDaMeta(periodo.inicio, meta?.hemisferio, savedHemisphere());
  const futura = periodo.inicio > hoje;
  const vazia = !meta && !luas.length && etapas.every(etapa => !etapa.meta);
  return (
    <li className="mc-ano-estacao" data-futura={futura || undefined}>
      {/* O verão começa no dezembro do ano anterior: aí o ano aparece. */}
      <h4>{nome}<small>{dia(periodo.inicio)}{periodo.inicio.startsWith(String(ano)) ? '' : ` de ${periodo.inicio.slice(0, 4)}`} a {dia(periodo.fim)}</small></h4>
      {futura && vazia ? <p className="mc-prazo">Começa em {dia(periodo.inicio)}.</p>
        : vazia ? <p className="mc-prazo">Sem metas nesta estação.</p>
          : <>
            {meta ? <div className="mc-ano-meta"><p className="mc-texto" data-menor="">{meta.texto}</p><ComoFicou meta={meta} hoje={hoje} /><Andamento meta={meta} /></div> : null}
            <ol className="mc-ano-etapas">
              {etapas.map(({ periodo: signo, meta: etapa }) => (
                <li key={signo.id}>
                  <p className="mc-rotulo">{SIGNOS[signo.signo ?? 0]}</p>
                  {etapa ? <><p className="mc-texto" data-menor="">{etapa.texto}</p><ComoFicou meta={etapa} hoje={hoje} /></>
                    : <p className="mc-prazo">{signo.inicio > hoje ? `Abre em ${dia(signo.inicio)}.` : 'Sem etapa.'}</p>}
                </li>
              ))}
            </ol>
            {luas.length ? (
              <ul className="mc-ano-luas" aria-label={`Intenções da Lua no ${nome}`}>
                {luas.map(lua => <li key={lua.id}><p className="mc-rotulo">Lua de {dia(lua.inicio)}</p><p className="mc-texto" data-menor="">{lua.texto}</p><ComoFicou meta={lua} hoje={hoje} /></li>)}
              </ul>
            ) : null}
          </>}
    </li>
  );
}

/**
 * O ano civil (ADR-015, fase 3): o tema e, quando há metas, a retrospectiva: os selos e, recolhidas, as quatro estações com as etapas e as Luas.
 * Lê as metas guardadas e não pontua.
 */
export const OAno = memo(function OAno({ now }: { readonly now: Date }) {
  const titulo = useId(), hoje = chaveDoDia(now), metas = useAppStore(state => state.metasDoCeu);
  const anos = useMemo(() => anosComMetas(metas, hoje), [metas, hoje]), [escolhido, setEscolhido] = useState<number | null>(null);
  // Abre no ano civil de hoje, mesmo quando uma Lua ou o verão de dezembro já puseram metas no ano seguinte.
  const ano = escolhido !== null && anos.includes(escolhido) ? escolhido : now.getFullYear(), resumo = useMemo(() => retrospectiva(metas, ano), [metas, ano]);
  // Uma etapa cumprida em dezembro já é do ano seguinte: sem selo neste, diz em qual ele está.
  const outro = resumo.selos.length ? undefined : anos.map(item => ({ item, selos: retrospectiva(metas, item).selos.length })).find(({ selos }) => selos > 0);

  return (
    <section className="ds-moldura mc" aria-labelledby={titulo}>
      <h2 id={titulo} className="ds-titulo-ornado">O ano</h2>
      <ParaFechar metas={paraFechar(metas, hoje).filter(item => item.tipo === 'year')} />
      {anos.length > 1 ? (
        <div className="ds-fichas ds-fichas--linha mc-anos" role="group" aria-label="Escolha o ano">
          {anos.map(item => <button key={item} type="button" className="elemental-press" aria-pressed={item === ano} onClick={() => setEscolhido(item)}>{item}</button>)}
        </div>
      ) : null}
      {ano === now.getFullYear() ? <TemaDoAno now={now} /> : (
        <div className="mc-ano-topo">
          <p className="mc-rotulo">Tema de {ano}</p>
          {resumo.tema ? <><p className="mc-texto" data-menor="">{resumo.tema.texto}</p><ComoFicou meta={resumo.tema} hoje={hoje} /></> : <p className="mc-prazo">Sem tema neste ano.</p>}
        </div>
      )}
      {metas.length ? <>
        <div className="mc-ano-selos">
          <p className="mc-rotulo">{resumo.selos.length === 0 ? 'Nenhum selo' : resumo.selos.length === 1 ? '1 selo' : `${resumo.selos.length} selos`} em {ano}</p>
          {resumo.selos.length ? <ul aria-label={`Selos de ${ano}`}>{resumo.selos.map(meta => <li key={meta.id}><Selo meta={meta} grande /></li>)}</ul>
            : <p className="mc-prazo">{outro ? `${outro.selos === 1 ? 'O seu selo está' : `Os seus ${outro.selos} selos estão`} em ${outro.item}.` : 'O selo aparece quando você fecha uma meta com "Cumpri".'}</p>}
        </div>
        <details className="mc-anteriores ds-dobra">
          <summary>As estações de {ano}</summary>
          <ol className="mc-ano-estacoes">
            {resumo.estacoes.map(estacao => <Estacao key={estacao.periodo.id} estacao={estacao} hoje={hoje} ano={ano} />)}
          </ol>
          <p className="mc-prazo">As metas contam no ano em que cai o meio da estação delas: o verão que começa em dezembro já é do ano seguinte.</p>
        </details>
      </> : null}
    </section>
  );
});
