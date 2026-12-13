import { useId, useMemo, useState, type CSSProperties } from 'react';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { SIGNOS, elementoDoSigno } from '@/lib/astrologia/zodiaco';
import { metaDe, paraFechar } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia, diasEntre, nomeDaEstacao, periodoEm, signosDaEstacao } from '@/lib/metas-do-ceu/periodos';
import { CONVITE_DA_ESTACAO, TEXTOS_DOS_SIGNOS, TEXTOS_EM_REVISAO, papelDoSigno } from '@/lib/metas-do-ceu/textos';
import { useAppStore } from '@/stores/appStore';
import { Anteriores, MetaDoPeriodo, ParaFechar } from './Pecas';
import { dia, nomeDaEstacaoDaMeta } from './formato';
import './metas-do-ceu.css';

/** O arco da estação numa caixa de 300 por 96: sobe, atinge o alto no signo do meio e desce. */
const ARCO = { x0: 8, y0: 80, xc: 150, yc: -20, x1: 292, y1: 80 };
const ponto = (t: number) => {
  const a = (1 - t) ** 2, b = 2 * (1 - t) * t, c = t ** 2;
  return { x: a * ARCO.x0 + b * ARCO.xc + c * ARCO.x1, y: a * ARCO.y0 + b * ARCO.yc + c * ARCO.y1 };
};
const noLugar = (t: number): CSSProperties => { const { x, y } = ponto(t); return { left: `${(x / 300) * 100}%`, top: `${(y / 96) * 100}%` }; };

/**
 * A meta da estação e as três etapas (ADR-015). O arco é o tempo de verdade: cada signo fica no meio do seu trecho
 * e o losango anda com os dias. Usa o hemisfério salvo, não o da visualização da página. Não pontua.
 */
export function MetaDaEstacao({ now }: { readonly now: Date }) {
  const titulo = useId();
  const hoje = chaveDoDia(now);
  const metas = useAppStore(state => state.metasDoCeu);
  const estacao = useMemo(() => periodoEm('season', hoje), [hoje]);
  const signos = useMemo(() => signosDaEstacao(estacao), [estacao]);
  const atual = Math.max(0, signos.findIndex(signo => signo.inicio <= hoje && hoje <= signo.fim));
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const indice = Math.max(0, signos.findIndex(signo => signo.id === (escolhido ?? signos[atual].id)));

  const metaDaEstacao = metaDe(metas, estacao);
  const hemisferio = metaDaEstacao?.hemisferio ?? savedHemisphere();
  const nome = nomeDaEstacao(estacao.inicio, hemisferio);
  const total = diasEntre(estacao.inicio, estacao.fim) + 1;
  const andado = (diasEntre(estacao.inicio, hoje) + .5) / total;
  const trechos = signos.map(signo => (diasEntre(estacao.inicio, signo.inicio) + (diasEntre(signo.inicio, signo.fim) + 1) / 2) / total);

  const signo = signos[indice], numero = signo.signo ?? 0, textos = TEXTOS_DOS_SIGNOS[numero], etapa = metaDe(metas, signo);
  const terminaram = paraFechar(metas, hoje).filter(meta => meta.tipo === 'sign' || meta.tipo === 'season');

  return (
    <section className="mc ee-sec" aria-labelledby={titulo}>
      <h3 id={titulo} className="ee-titulo">Meta da estação</h3>
      <ParaFechar metas={terminaram} />
      <div className="mc-carta ds-pane">
        <div className="mc-estacao">
          <p className="mc-rotulo">{nomeDaEstacaoDaMeta(estacao.inicio, metaDaEstacao?.hemisferio, savedHemisphere())}{metaDaEstacao && !metaDaEstacao.fechamento ? '' : `, até ${dia(estacao.fim)}`}</p>
          <MetaDoPeriodo key={estacao.id} tipo="season" meta={metaDaEstacao} hoje={hoje} rotulo="a meta" hemisferio={hemisferio} guardar="Definir a meta" pergunta={CONVITE_DA_ESTACAO[nome] ?? CONVITE_DA_ESTACAO['Primavera']} />
        </div>

        <div className="mc-arco" role="group" aria-label="Etapas do signo">
          <svg viewBox="0 0 300 96" preserveAspectRatio="none" aria-hidden="true">
            <path className="mc-arco-fio" pathLength={1} d={`M ${ARCO.x0} ${ARCO.y0} Q ${ARCO.xc} ${ARCO.yc} ${ARCO.x1} ${ARCO.y1}`} />
          </svg>
          <span className="mc-hoje" style={noLugar(andado)} aria-hidden="true" />
          {signos.map((item, i) => {
            const n = item.signo ?? 0;
            const guardada = metaDe(metas, item);
            return (
              <button key={item.id} type="button" className="mc-signo elemental-press" style={noLugar(trechos[i])} data-element={elementoDoSigno(n)}
                data-atual={i === atual || undefined} data-guardada={!!guardada || undefined} aria-pressed={i === indice} onClick={() => setEscolhido(item.id)}
                aria-label={`${SIGNOS[n]}, ${papelDoSigno(n).toLowerCase()}, de ${dia(item.inicio)} a ${dia(item.fim)}${i === atual ? ', signo de agora' : ''}${guardada ? ', com etapa' : ''}`}>
                <GlifoCeu signo={SIGNOS[n]} size={24} />
              </button>
            );
          })}
        </div>
        <ol className="mc-papeis" aria-hidden="true">
          {signos.map((item, i) => <li key={item.id} data-escolhido={i === indice || undefined}><strong>{SIGNOS[item.signo ?? 0]}</strong><span>{papelDoSigno(item.signo ?? 0)}</span></li>)}
        </ol>

        <div className="mc-etapa" data-element={elementoDoSigno(numero)} key={signo.id}>
          <h4>{textos.verbo}</h4>
          <p className="mc-convite">{textos.convite}</p>
          {indice === atual ? (
            <MetaDoPeriodo tipo="sign" meta={etapa} hoje={hoje} rotulo="a etapa" guardar="Definir a etapa" pergunta={textos.pergunta} exemplos={textos.exemplos} />
          ) : etapa ? (
            <div className="mc-meta" data-fechada={etapa.fechamento?.como}><p className="mc-texto" data-menor="">{etapa.texto}</p></div>
          ) : (
            <p className="mc-prazo">{indice > atual ? `A etapa de ${SIGNOS[numero]} abre em ${dia(signo.inicio)}.` : `${SIGNOS[numero]} terminou em ${dia(signo.fim)}, sem etapa.`}</p>
          )}
        </div>
        {TEXTOS_EM_REVISAO ? <p className="mc-prazo">Textos dos signos em revisão.</p> : null}
      </div>
      <Anteriores metas={metas} tipos={['sign', 'season', 'year']} hoje={hoje} titulo="Metas e etapas que passaram" />
    </section>
  );
}
