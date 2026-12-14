import type { PontoExtra } from '@/lib/astrologia/pontos';
import {
  BAGAGEM_DO_NODO_SUL, DESTINO_DO_NODO_NORTE, IDADES_DO_RETORNO_DOS_NODOS, SOBRE_A_JORNADA, TEXTOS_EM_REVISAO, textoDasCasasDosNodos,
} from '@/lib/astrologia/textos';
import { grauNoSigno, textoDaPosicao } from '@/lib/astrologia/zodiaco';
import { GlifoPonto, GlifoSigno } from './Glifos';
import { Secao } from './Listas';

/** O eixo dos Nodos como caminho: de onde se parte (Sul) e para onde se cresce (Norte). Reflexão, não previsão. */
export function JornadaDosNodos({ pontos }: { pontos: readonly PontoExtra[] }) {
  const sul = pontos.find(ponto => ponto.id === 'nodoSul');
  const norte = pontos.find(ponto => ponto.id === 'nodoNorte');
  if (!sul || !norte) return null;

  const passo = (ponto: PontoExtra, papel: string, texto: (signo: number) => string) => {
    const { signo, nome } = grauNoSigno(ponto.longitude);
    return <li className="astro-passo" data-nodo={ponto.id}>
      <p className="astro-passo-papel">{papel}</p>
      <h3><GlifoPonto ponto={ponto.id} />{ponto.nome} em {nome}<GlifoSigno signo={signo} size={16} /></h3>
      <small>{textoDaPosicao(ponto.longitude)}{ponto.casa ? `, casa ${ponto.casa}` : ''}</small>
      <p>{texto(signo)}</p>
    </li>;
  };

  return <Secao titulo="A jornada dos Nodos">
    <p>{SOBRE_A_JORNADA}</p>
    <ol className="astro-jornada">
      {passo(sul, 'De onde você parte', signo => BAGAGEM_DO_NODO_SUL[signo])}
      {passo(norte, 'Para onde você cresce', signo => DESTINO_DO_NODO_NORTE[signo])}
    </ol>
    {sul.casa && norte.casa && <p>{textoDasCasasDosNodos(sul.casa, norte.casa)}</p>}
    <p className="astro-nota">{IDADES_DO_RETORNO_DOS_NODOS} Um convite à reflexão, não um destino traçado.{TEXTOS_EM_REVISAO ? ' Textos em revisão.' : ''}</p>
  </Secao>;
}
