import { useState } from 'react';
import { LIMITES } from '@/lib/oraculo/leitura';
import { EMBARALHAR_NO_MEU_BARALHO, ETAPAS_DO_RITUAL, IDEIAS_DE_PERGUNTA, SOBRE_A_PERGUNTA, etapaDoRitual, numeroDaEtapa, type EtapaDoRitual } from '@/lib/oraculo/ritual';

const TOTAL = ETAPAS_DO_RITUAL.length;

function Cabeca({ etapa }: { etapa: EtapaDoRitual }) {
  return <p className="orac-ritual-passo">Passo {numeroDaEtapa(etapa)} de {TOTAL} · <strong>{etapaDoRitual(etapa).nome}</strong></p>;
}

/** Os dois passos antes da leitura: respirar e formular a pergunta. Cada um pode ser pulado. */
export function RitualDeAbertura({ perguntaInicial, rotuloFinal, aoTerminar, aoCancelar }: { perguntaInicial: string; rotuloFinal: string; aoTerminar: (pergunta: string) => void; aoCancelar: () => void }) {
  const [etapa, setEtapa] = useState<'respirar' | 'pergunta'>('respirar'), [pergunta, setPergunta] = useState(perguntaInicial);
  if (etapa === 'respirar') return <section className="orac-ritual" aria-label="Ritual de leitura">
    <Cabeca etapa="respirar" />
    <div className="orac-respiro" aria-hidden="true"><span /></div>
    <p>{etapaDoRitual('respirar').texto}</p>
    <div className="orac-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setEtapa('pergunta')}>Seguir</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEtapa('pergunta')}>Pular este passo</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Voltar</button>
    </div>
  </section>;
  return <section className="orac-ritual" aria-label="Ritual de leitura">
    <Cabeca etapa="pergunta" />
    <p>{etapaDoRitual('pergunta').texto}</p>
    <label className="orac-campo ds-campo"><span>Sua pergunta (opcional)</span>
      <textarea rows={3} maxLength={LIMITES.pergunta} value={pergunta} onChange={event => setPergunta(event.target.value)} placeholder="O que preciso enxergar sobre…" /></label>
    <div className="orac-ideias" role="group" aria-label="Ideias de pergunta">
      {IDEIAS_DE_PERGUNTA.map(ideia => <button key={ideia} type="button" className="ds-elo" onClick={() => setPergunta(ideia)}>{ideia}</button>)}
    </div>
    <p className="orac-nota">{SOBRE_A_PERGUNTA}</p>
    <div className="orac-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoTerminar(pergunta)}>{rotuloFinal}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoTerminar('')}>Seguir sem pergunta</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEtapa('respirar')}>Voltar</button>
    </div>
  </section>;
}

/** O passo da mesa, num quadro discreto; dá para esconder o ritual a qualquer momento. */
export function PassoNaMesa({ etapa, fisica, aoEsconder }: { etapa: EtapaDoRitual; fisica: boolean; aoEsconder: () => void }) {
  const texto = etapa === 'embaralhar' && fisica ? EMBARALHAR_NO_MEU_BARALHO : etapaDoRitual(etapa).texto;
  return <aside className="orac-ritual orac-ritual-mesa" aria-label="Ritual de leitura">
    <Cabeca etapa={etapa} />
    <p>{texto}</p>
    <button type="button" className="ds-elo" onClick={aoEsconder}>Esconder o ritual</button>
  </aside>;
}
