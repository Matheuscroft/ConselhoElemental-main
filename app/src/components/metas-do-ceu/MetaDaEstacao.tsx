import { memo, useId, useState, type CSSProperties } from 'react';
import { Folha } from '@/components/ui/Folha';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { SIGNOS, elementoDoSigno } from '@/lib/astrologia/zodiaco';
import { metaDe, paraFechar, type Fechamento } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia, diasEntre, nomeDaEstacao, periodoEm, signosDaEstacao } from '@/lib/metas-do-ceu/periodos';
import { CONVITE_DA_ESTACAO, TEXTOS_DOS_SIGNOS, papelDoSigno } from '@/lib/metas-do-ceu/textos';
import { useAppStore } from '@/stores/appStore';
import { Andamento } from './Contar';
import { Anteriores, Cita, MetaDoPeriodo, ParaFechar } from './Pecas';
import { DiscoDoPeriodo, Selo } from './Selo';
import { dia, nomeDaEstacaoDaMeta, tempoRestante } from './formato';
import './metas-do-ceu.css';

const COMO_FICOU: Record<Fechamento, string> = { cumpri: 'Você cumpriu', adiante: 'Você levou adiante', soltei: 'Você soltou' };

/**
 * A meta da estação e as três etapas dela (ADR-015), numa moldura só: a frase da meta, os três signos num fio que é o tempo de verdade (o losango
 * anda com os dias) e o convite do signo escolhido. Escrever acontece numa folha. Usa o hemisfério salvo, não o da visualização da página. Não pontua.
 */
export const MetaDaEstacao = memo(function MetaDaEstacao({ now }: { readonly now: Date }) {
  const titulo = useId(), hoje = chaveDoDia(now), metas = useAppStore(state => state.metasDoCeu);
  const estacao = periodoEm('season', hoje), signos = signosDaEstacao(estacao);
  const atual = Math.max(0, signos.findIndex(item => item.inicio <= hoje && hoje <= item.fim)), [escolhido, setEscolhido] = useState<string | null>(null), [folha, setFolha] = useState<'meta' | 'etapa' | null>(null);
  const indice = Math.max(0, signos.findIndex(item => item.id === (escolhido ?? signos[atual].id)));

  const meta = metaDe(metas, estacao), hemisferio = meta?.hemisferio ?? savedHemisphere(), nome = nomeDaEstacao(estacao.inicio, hemisferio), daEstacao = nome === 'Primavera' ? 'da Primavera' : `do ${nome}`;
  const andado = (diasEntre(estacao.inicio, hoje) + .5) / (diasEntre(estacao.inicio, estacao.fim) + 1);
  const signo = signos[indice], numero = signo.signo ?? 0, textos = TEXTOS_DOS_SIGNOS[numero], etapa = metaDe(metas, signo), convite = CONVITE_DA_ESTACAO[nome] ?? CONVITE_DA_ESTACAO['Primavera'], fechar = () => setFolha(null);
  const situacao = etapa?.fechamento ? COMO_FICOU[etapa.fechamento.como] : `A sua etapa, ${indice === atual ? tempoRestante(hoje, signo.fim) : indice > atual ? `a partir de ${dia(signo.inicio)}` : 'sem fechamento'}`;

  return (
    <>
      <section className="ds-moldura mc mc-sol" aria-labelledby={titulo}>
        <h2 id={titulo} className="ds-titulo-ornado">Meta da estação</h2>
        <ParaFechar metas={paraFechar(metas, hoje).filter(item => item.tipo === 'sign' || item.tipo === 'season')} />
        {meta ? <Cita meta={meta} hoje={hoje} nome="Sua meta da estação" periodo={nomeDaEstacaoDaMeta(estacao.inicio, meta.hemisferio, savedHemisphere())} aoTocar={() => setFolha('meta')} />
          : <><p className="mc-chama">{convite}</p><button type="button" className="ds-botao mc-escreve" data-tipo="primario" onClick={() => setFolha('meta')}>Escrever a meta</button></>}
        {meta?.ligacao ? <Andamento meta={meta} /> : null}

        <h3 className="mc-sub">As etapas {daEstacao}, uma por signo</h3>
        <div className="mc-signos" role="group" aria-label="Etapas do signo" style={{ '--mc-andado': andado } as CSSProperties}>
          <span className="mc-hoje" aria-hidden="true" />
          {signos.map((item, i) => {
            const n = item.signo ?? 0, guardada = metaDe(metas, item), papel = papelDoSigno(n);
            return (
              <button key={item.id} type="button" className="mc-momento elemental-press" data-atual={i === atual || undefined} data-passou={item.fim < hoje || undefined} data-escrita={!!guardada || undefined}
                aria-pressed={i === indice} onClick={() => setEscolhido(item.id)}
                aria-label={`${SIGNOS[n]}, ${papel.toLowerCase()}, de ${dia(item.inicio)} a ${dia(item.fim)}${i === atual ? ', signo de agora' : ''}${guardada ? ', com etapa' : ''}`}>
                <DiscoDoPeriodo tipo="sign" inicio={item.inicio} grande /><strong>{SIGNOS[n]}</strong><small>{i === atual ? 'agora' : papel}</small>
              </button>
            );
          })}
        </div>

        <div className="mc-etapa" data-element={elementoDoSigno(numero)} key={signo.id} style={{ '--mc-onde': indice } as CSSProperties}>
          <h4>{textos.verbo}</h4>
          <p className="mc-convite">{textos.convite}</p>
          {etapa ? <div className="mc-guardada"><p className="mc-resposta"><small>{situacao}</small>{etapa.texto}</p><Selo meta={etapa} /></div>
            : indice === atual ? <p className="mc-prazo">{textos.pergunta}</p>
              : <p className="mc-prazo">{indice > atual ? `Abre em ${dia(signo.inicio)}.` : `Terminou em ${dia(signo.fim)}, sem etapa.`}</p>}
          {etapa?.ligacao ? <Andamento meta={etapa} /> : null}
        </div>
        {indice === atual ? <button type="button" className="ds-botao mc-escreve" data-tipo={etapa || !meta ? 'secundario' : 'primario'} onClick={() => setFolha('etapa')}>{!etapa ? 'Escrever a etapa' : etapa.fechamento ? 'Ver a etapa' : 'Mudar ou fechar'}</button> : null}
        <Anteriores metas={metas} tipos={['sign', 'season', 'year']} hoje={hoje} titulo="Metas e etapas que passaram" />
      </section>

      {folha === 'meta' ? <Folha titulo={`Meta ${daEstacao}`} descricao={`De ${dia(estacao.inicio)} a ${dia(estacao.fim)}`} aoFechar={fechar} className="mc-folha">
        <MetaDoPeriodo tipo="season" meta={meta} hoje={hoje} rotulo="a meta" hemisferio={hemisferio} guardar="Guardar a meta" pergunta={convite} aoTerminar={fechar} />
      </Folha> : null}
      {folha === 'etapa' ? <Folha titulo={textos.verbo} descricao={`${SIGNOS[numero]}, de ${dia(signo.inicio)} a ${dia(signo.fim)}`} aoFechar={fechar} className="mc-folha">
        <MetaDoPeriodo tipo="sign" meta={etapa} hoje={hoje} rotulo="a etapa" guardar="Guardar a etapa" pergunta={textos.pergunta} exemplos={textos.exemplos} aoTerminar={fechar} />
      </Folha> : null}
    </>
  );
});
