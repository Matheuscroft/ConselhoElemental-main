import { ChevronRight } from 'lucide-react';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { JoiaMini } from '@/components/temporal/celestial/JoiaMini';
import { SEASON_STORIES } from '@/components/temporal/celestial/season-presentation';
import { SIGNOS, elementoDoSigno } from '@/lib/astrologia/zodiaco';
import { chaveDoDia, periodoEm, periodoSeguinte } from '@/lib/metas-do-ceu/periodos';
import { horasEmTexto } from '@/lib/temporal/ciclo-do-ano';
import { HORA_MS, horaDe, quandoDito, quantoFalta } from '@/lib/temporal/ciclo-lunar';
import { meioDiaNaCidade, passagemNoCeu } from '@/lib/temporal/horizonte';
import type { SanctuaryCity } from '@/lib/temporal/sanctuary-city';
import type { Hemisphere } from '@/lib/temporal/viradas-do-sol';
import { CaminhoNoCeu } from './CaminhoNoCeu';
import { ESTACOES, coracaoDa, quatroEstacoes, type EstacaoNoAno, type estacaoNoDia } from './estacao-no-dia';
import { NOME_DO_ELEMENTO } from './estacoes-formato';

/** As quatro estações a partir da de agora, com o dia em que cada uma começa. Escolher uma leva a ilha até o coração dela. */
export function QuatroEstacoes({ agora, mostrado, indice, hemisferio, aoIr }: { readonly agora: number; readonly mostrado: number; readonly indice: number; readonly hemisferio: Hemisphere; readonly aoIr: (quando: number) => void }) {
  let lista = quatroEstacoes(agora, hemisferio); const dia = chaveDoDia(new Date(mostrado));
  // Viajou para fora do próximo ano: a lista vai junto.
  if (dia < lista[0].periodo.inicio || dia > lista[3].periodo.fim) lista = quatroEstacoes(mostrado, hemisferio);
  return <div className="est-quatro" role="group" aria-label="Ir para uma estação">
    {lista.map(estacao => {
      const quando = estacao.periodo.quando, atual = estacao.periodo.inicio <= chaveDoDia(new Date(agora)) && chaveDoDia(new Date(agora)) <= estacao.periodo.fim, comeca = quando.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace(/ de |\./g, ' ').trim();
      return <button key={estacao.periodo.id} type="button" className="est-joia elemental-press" data-atual={atual || undefined} aria-pressed={estacao.indice === indice} onClick={() => aoIr(coracaoDa(estacao, hemisferio))}
        aria-label={`${estacao.nome}, ${atual ? 'a estação de agora, começou' : 'começa'} em ${quando.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}`}>
        <JoiaMini elemento={estacao.elemento} /><strong>{estacao.nome}</strong><small>{atual ? 'agora' : comeca}</small>
      </button>;
    })}
  </div>;
}

/** O recado da estação, o Sol do dia na cidade do Santuário, o signo em que ele está e a estação que vem. Tocar nela leva a ilha ao primeiro dia dela. */
export function EstacaoLeitura({ estacao, mostrado, agora, viajando, hemisferio, cidade, aoIr }: { readonly estacao: ReturnType<typeof estacaoNoDia>; readonly mostrado: number; readonly agora: number; readonly viajando: boolean; readonly hemisferio: Hemisphere; readonly cidade: SanctuaryCity; readonly aoIr: (quando: number) => void }) {
  const signo = periodoEm('sign', chaveDoDia(new Date(mostrado))), depois = periodoSeguinte(signo), atual = signo.signo ?? 0, vem: EstacaoNoAno = estacao.seguinte, quando = vem.periodo.quando.getTime(), historia = SEASON_STORIES[estacao.nome];
  // O Sol da cidade só vale no hemisfério dela; no outro, fica o elemento da estação.
  const sol = (cidade.latitude >= 0) === (hemisferio === 'north') ? passagemNoCeu('sol', meioDiaNaCidade(mostrado, cidade), cidade) : null;
  return <section className="ds-moldura lv-leitura" aria-label={viajando ? 'A estação no dia escolhido' : 'A estação agora'}>
    <h2 className="ds-titulo-ornado">{historia.title}</h2>
    <p className="est-recado">{historia.description}</p>
    {sol ? <CaminhoNoCeu passagem={sol} cidade={cidade} agora={viajando ? null : agora} sinal={<i className="cc-sol" />} titulo={horasEmTexto((sol.poe - sol.nasce) / HORA_MS)} frase={`de luz em ${cidade.name}`} />
      : <ul className="ds-cifras" data-uma=""><li className="ds-cifra">{NOME_DO_ELEMENTO[ESTACOES[estacao.indice].elemento]}<small>o elemento da estação</small></li></ul>}
    <p className="lv-linha" data-element={elementoDoSigno(atual)}>
      <span className="lv-linha-selo"><GlifoCeu signo={SIGNOS[atual]} size={20} /></span>
      <span><strong>Sol em {SIGNOS[atual]}</strong><small>até {quandoDito(depois.quando.getTime(), agora)}, depois {SIGNOS[depois.signo ?? 0]}</small></span>
    </p>
    <button type="button" className="lv-linha" onClick={() => aoIr(quando + 60_000)}>
      <JoiaMini elemento={vem.elemento} />
      <span><strong>{vem.nome}</strong><small>{quandoDito(quando, agora)}, {horaDe(quando)}</small></span>
      <em>{viajando ? 'a seguinte' : quantoFalta(mostrado, quando)}</em><ChevronRight size={16} aria-hidden="true" />
    </button>
  </section>;
}
