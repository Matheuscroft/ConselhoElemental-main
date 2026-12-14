import { useId, useState } from 'react';
import type { Leitura } from '@/lib/oraculo/leitura';
import type { RegistroMare } from '@/lib/mare/registros';
import { humorNosDiasDeLeitura, leiturasNasFases, MINIMO_DE_DIAS, MINIMO_PARA_FASES } from '@/lib/oraculo/com-o-app';
import { cartasNoTempo, mediaEmTexto, MINIMO_NO_TEMPO, PERIODOS_NO_TEMPO, porcento, type PeriodoNoTempo } from '@/lib/oraculo/no-tempo';

const vezes = (quantas: number) => quantas === 1 ? '1 vez' : `${quantas} vezes`;
const numero = (valor: number) => valor.toLocaleString('pt-BR');
const NO_PERIODO: Record<PeriodoNoTempo, string> = { tudo: 'No diário inteiro', ano: 'Nos últimos 12 meses', trimestre: 'Nos últimos 3 meses' };

/** As cartas ao longo do tempo (ADR-014, fase 3), fechadas por padrão no alto do Diário, com a Lua e a Maré ao lado. */
export function CartasNoTempo({ leituras, mares = [], hoje }: { leituras: readonly Leitura[]; mares?: readonly RegistroMare[]; hoje: string }) {
  const id = useId(), [periodo, setPeriodo] = useState<PeriodoNoTempo>('tudo');
  const tempo = cartasNoTempo(leituras, hoje, periodo);
  const media = mediaEmTexto(tempo.media);
  const fases = leiturasNasFases(leituras, hoje, periodo), humor = mares.length ? humorNosDiasDeLeitura(mares, leituras, hoje, periodo) : null;
  return <details className="orac-tempo">
    <summary><span>Cartas ao longo do tempo</span><small>{tempo.basta ? `${tempo.total} cartas` : `${tempo.total} de ${MINIMO_NO_TEMPO} cartas`}</small></summary>
    <div className="orac-tempo-corpo">
      <fieldset className="orac-sentidos orac-prazos">
        <legend className="sr-only">Período</legend>
        {PERIODOS_NO_TEMPO.map(item => <label key={item.id}>
          <input type="radio" name={`${id}-periodo`} checked={periodo === item.id} onChange={() => setPeriodo(item.id)} />{item.nome}
        </label>)}
      </fieldset>

      {!tempo.basta ? <p className="orac-nota" role="status">
        Aparece a partir de {MINIMO_NO_TEMPO} cartas tiradas: com menos, repetir é comum por acaso e pareceria recado. {NO_PERIODO[periodo]}, {tempo.total === 1 ? 'saiu 1 carta' : `saíram ${tempo.total} cartas`} até agora.
      </p> : <>
        <p role="status">{tempo.total} cartas tiradas em {tempo.leituras === 1 ? '1 leitura' : `${tempo.leituras} leituras`}. Se todas saíssem por igual, cada uma das 78 sairia {media} {tempo.media < 2 ? 'vez' : 'vezes'}.</p>

        <section aria-labelledby={`${id}-mais`}>
          <h4 id={`${id}-mais`}>As que mais saíram</h4>
          {tempo.maisVezes.length ? <ol className="orac-tempo-lista">
            {tempo.maisVezes.map(item => <li key={item.carta.id}><span>{item.carta.nome}</span><small>{vezes(item.vezes)}{item.invertida ? `, ${item.invertida === 1 ? '1 invertida' : `${item.invertida} invertidas`}` : ''}</small></li>)}
          </ol> : <p className="orac-nota">Nenhuma se destaca: as repetições estão espalhadas.</p>}
        </section>

        <section aria-labelledby={`${id}-grupos`}>
          <h4 id={`${id}-grupos`}>Maiores e naipes</h4>
          <ul className="orac-padroes-contagem">
            {tempo.grupos.map(grupo => <li key={grupo.id} aria-label={`${grupo.nome}: ${porcento(grupo.parte)} das cartas tiradas; no baralho, ${porcento(grupo.noBaralho)}`}>
              <strong>{porcento(grupo.parte)}</strong>{grupo.id === 'maiores' ? 'Maiores' : grupo.nome}<small>baralho {porcento(grupo.noBaralho)}</small>
            </li>)}
          </ul>
        </section>

        {tempo.nuncaSairam.length ? <details className="orac-tempo-nunca">
          <summary>Ainda não saíram: {tempo.nuncaSairam.length} de 78</summary>
          <p>{tempo.nuncaSairam.map(carta => carta.nome).join(', ')}.</p>
        </details> : <p>Todas as 78 cartas já saíram ao menos uma vez.</p>}
      </>}

      <section aria-labelledby={`${id}-lua`}>
        <h4 id={`${id}-lua`}>Nas fases da Lua</h4>
        {fases.basta ? <>
          <ul className="orac-padroes-contagem orac-tempo-fases">
            {fases.fases.map(fase => <li key={fase.id} aria-label={`${fase.nome}: ${fase.quantas === 1 ? '1 leitura' : `${fase.quantas} leituras`}, ${porcento(fase.parte)}`}>
              <strong>{fase.quantas}</strong>{fase.nome}<small>{porcento(fase.parte)}</small>
            </li>)}
          </ul>
          <p className="orac-nota">Leituras pelo quarto da Lua no dia. Os quatro duram quase o mesmo: por igual, seria perto de 25% em cada.</p>
        </> : <p className="orac-nota">Aparece a partir de {MINIMO_PARA_FASES} leituras. {NO_PERIODO[periodo]}, {fases.total === 1 ? '1 leitura' : `${fases.total} leituras`} até agora.</p>}
      </section>

      {mares.length > 0 && <section aria-labelledby={`${id}-mare`}>
        <h4 id={`${id}-mare`}>Na Maré</h4>
        {humor ? <p>Nos dias com leitura, o humor médio foi {numero(humor.mediaCom)} ({humor.nomeCom.toLowerCase()}); nos outros dias com registro, {numero(humor.mediaSem)} ({humor.nomeSem.toLowerCase()}). São {humor.diasCom} e {humor.diasSem} dias.</p>
          : <p className="orac-nota">Aparece com {MINIMO_DE_DIAS} dias de registro na Maré com leitura e {MINIMO_DE_DIAS} sem, no período.</p>}
      </section>}

      <p className="orac-nota">Sair mais vezes não quer dizer mais importância, e nada aqui afirma causa: são coisas lado a lado. Não soma pontos.</p>
    </div>
  </details>;
}
