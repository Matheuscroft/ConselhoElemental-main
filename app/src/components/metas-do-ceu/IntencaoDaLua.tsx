import { useId, useMemo, useState } from 'react';
import { MoonDisc } from '@/components/temporal/celestial/MoonDisc';
import { LIMITE_DA_NOTA, metaDe, paraFechar, type MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia, momentoEm, momentosDaLua, periodoEm, type MomentoDaLua, type MomentoId } from '@/lib/metas-do-ceu/periodos';
import { TEXTOS_DOS_MOMENTOS, TEXTOS_EM_REVISAO } from '@/lib/metas-do-ceu/textos';
import { useAppStore } from '@/stores/appStore';
import { LeiturasDoCiclo } from './LeiturasDoCiclo';
import { Anteriores, Escrever, MetaDoPeriodo, ParaFechar } from './Pecas';
import { dia } from './formato';
import './metas-do-ceu.css';

/** O disco de cada momento: Nova, Quarto Crescente, Cheia, Quarto Minguante. */
const DISCO: Record<MomentoId, { angulo: number; crescendo: boolean }> = {
  semear: { angulo: 180, crescendo: true }, agir: { angulo: 90, crescendo: true }, ver: { angulo: 0, crescendo: false }, soltar: { angulo: 90, crescendo: false },
};

/** A linha que a pessoa escreve num momento que já chegou. */
function Linha({ meta, momento }: { readonly meta: MetaDoCeu; readonly momento: MomentoDaLua }) {
  const anotarMomento = useAppStore(state => state.anotarMomento);
  const [mudando, setMudando] = useState(false);
  const escrita = meta.momentos?.[momento.id], { pergunta, verbo } = TEXTOS_DOS_MOMENTOS[momento.id];
  if (escrita && !mudando) {
    return <div className="mc-meta"><p className="mc-prazo">{pergunta}</p><p className="mc-texto" data-menor="">{escrita}</p>
      <div className="mc-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setMudando(true)}>Mudar a linha</button></div></div>;
  }
  return <Escrever rotulo={`a linha de ${verbo}`} pergunta={pergunta} inicial={escrita} limite={LIMITE_DA_NOTA} guardar="Guardar a linha"
    aoGuardar={texto => { anotarMomento(meta.id, momento.id, texto); setMudando(false); }}
    aoCancelar={escrita ? () => setMudando(false) : undefined} />;
}

/** A intenção do ciclo e os quatro momentos dela (ADR-015). As fases não são metas novas. Não pontua. */
export function IntencaoDaLua({ now, south }: { readonly now: Date; readonly south: boolean }) {
  const titulo = useId();
  const hoje = chaveDoDia(now);
  const metas = useAppStore(state => state.metasDoCeu);
  const ciclo = useMemo(() => periodoEm('moon', hoje), [hoje]);
  const momentos = useMemo(() => momentosDaLua(ciclo), [ciclo]);
  const agora = momentoEm(momentos, hoje);
  const [escolhido, setEscolhido] = useState<MomentoId | null>(null);
  const momento = momentos.find(item => item.id === (escolhido ?? agora.id)) ?? agora;
  const meta = metaDe(metas, ciclo), textos = TEXTOS_DOS_MOMENTOS[momento.id];

  return (
    <section className="mc mc-lua" aria-labelledby={titulo}>
      <h3 id={titulo} className="mc-titulo">Intenção da Lua</h3>
      <ParaFechar metas={paraFechar(metas, hoje).filter(item => item.tipo === 'moon')} />
      <div className="mc-carta ds-pane" data-element="agua">
        <p className="mc-rotulo">Ciclo de {dia(ciclo.inicio)} a {dia(ciclo.fim)}</p>
        <MetaDoPeriodo key={ciclo.id} tipo="moon" meta={meta} hoje={hoje} rotulo="a intenção" guardar="Definir a intenção" pergunta={TEXTOS_DOS_MOMENTOS.semear.pergunta} />

        <div className="mc-momentos" role="group" aria-label="Momentos do ciclo">
          {momentos.map(item => {
            const { verbo, fase } = TEXTOS_DOS_MOMENTOS[item.id], disco = DISCO[item.id];
            return (
              <button key={item.id} type="button" className="mc-momento elemental-press" data-atual={item.id === agora.id || undefined} data-passou={item.fim < hoje || undefined}
                aria-pressed={item.id === momento.id} onClick={() => setEscolhido(item.id)}
                aria-label={`${verbo}, ${fase}, de ${dia(item.inicio)} a ${dia(item.fim)}${item.id === agora.id ? ', momento de agora' : ''}${meta?.momentos?.[item.id] ? ', com uma linha' : ''}`}>
                <span className="mc-disco"><MoonDisc phaseAngle={disco.angulo} waxing={disco.crescendo} south={south} /></span>
                <strong>{verbo}</strong>
              </button>
            );
          })}
        </div>

        <div className="mc-etapa" key={momento.id}>
          <h4>{textos.verbo}</h4>
          <p className="mc-convite">{textos.convite}</p>
          {momento.inicio > hoje ? <p className="mc-prazo">Começa em {dia(momento.inicio)}, com {textos.fase === 'Lua Nova' || textos.fase === 'Lua Cheia' ? 'a' : 'o'} {textos.fase}.</p>
            // Semear é a própria intenção: não pede outra linha.
            : meta && momento.id !== 'semear' ? <Linha key={`${meta.id}-${momento.id}`} meta={meta} momento={momento} />
              : <p className="mc-prazo">{meta
                ? `A sua semente é a intenção aí em cima. ${momentos[1].inicio > hoje ? `A primeira linha abre em ${dia(momentos[1].inicio)}, no Agir: uma frase sua em cada momento seguinte.` : 'Os momentos seguintes pedem uma frase cada.'}`
                : 'Escreva a intenção aí em cima. Dá para começar em qualquer momento do ciclo.'}</p>}
        </div>
        <LeiturasDoCiclo inicio={ciclo.inicio} fim={ciclo.fim} />
        {TEXTOS_EM_REVISAO ? <p className="mc-prazo">Textos da Lua em revisão.</p> : null}
      </div>
      <Anteriores metas={metas} tipos={['moon']} hoje={hoje} titulo="Intenções que passaram" />
    </section>
  );
}
