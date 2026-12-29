/** "Avanço, cedo ou escuto?" (ADR-031, seção 38): três forças treinadas do tai chi e quatro perguntas que sugerem uma. Mora na página do Taoismo. Nada é guardado nem vale pontos. */
import { useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { JEITOS, PERGUNTAS_DO_JEITO, TEXTOS_DO_JIN, jeitoPorId, qualJeito, type Jeito, type JeitoId } from '@/lib/altar/guias/jin';

const cena = (id: JeitoId) => `/compendio/taoismo/cenas/jin-${id}.webp`;

export function AvancoCedoEscuto({ aoUsar }: { aoUsar: (jeito: Jeito) => void }) {
  const [aberto, setAberto] = useState<JeitoId>('escutar'), [respostas, setRespostas] = useState<readonly (boolean | undefined)[]>([]), jeito = jeitoPorId(aberto), sugerido = qualJeito(respostas);
  const responder = (i: number, sim: boolean) => { const novas = PERGUNTAS_DO_JEITO.map((_, j) => j === i ? sim : respostas[j]), qual = qualJeito(novas); setRespostas(novas); if (qual) setAberto(qual); };
  return <section className="ds-moldura taoismo-jin" aria-labelledby="taoismo-jin">
    <h2 id="taoismo-jin" className="ds-titulo-ornado">Avanço, cedo ou escuto?</h2>
    <p>{TEXTOS_DO_JIN.abertura}</p>
    <div className="bruxaria-perguntas">
      <p>{TEXTOS_DO_JIN.perguntas}</p>
      {PERGUNTAS_DO_JEITO.map((pergunta, i) => <div key={pergunta} role="group" aria-labelledby={`taoismo-jin-${i}`}>
        <h3 id={`taoismo-jin-${i}`}>{pergunta}</h3>
        <div className="ds-fichas ds-fichas--linha">{([['Sim', true], ['Não', false]] as const).map(([nome, sim]) => <button key={nome} type="button" aria-pressed={respostas[i] === sim} onClick={() => responder(i, sim)}>{nome}</button>)}</div>
      </div>)}
    </div>
    <div role="status" className="elemental-hoje">{sugerido && <><p className="altar-frase">Parece hora de {jeitoPorId(sugerido).nome.toLowerCase()}.</p><p className="liceu-nota altar-quieto">{TEXTOS_DO_JIN.sugestao}</p></>}</div>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Ver cada jeito">{JEITOS.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberto} onClick={() => setAberto(item.id)}>{item.nome}</button>)}</div>
    <article className="taoismo-jeito" aria-label={jeito.nome}>
      <img className="bruxaria-cena" src={cena(jeito.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <h3>{jeito.nome}</h3>
      <p>{jeito.jin}</p>
      <dl>
        <div><dt>No treino</dt><dd>{jeito.noTreino}</dd></div>
        <div><dt>Na vida real</dt><dd>{jeito.naVida}</dd></div>
        <div><dt>Ajuda</dt><dd>{jeito.serve}</dd></div>
        <div><dt>Atrapalha</dt><dd>{jeito.atrapalha}</dd></div>
        <div><dt>Observe em você</dt><dd>{jeito.observe}</dd></div>
      </dl>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(jeito)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    </article>
    <p className="altar-aviso">{TEXTOS_DO_JIN.aviso}</p>
    <p className="liceu-nota">{TEXTOS_DO_JIN.palavras}</p>
    <details className="altar-grupo"><summary>De onde vem</summary><p>{TEXTOS_DO_JIN.deOnde}</p><p className="compendio-fontes">{TEXTOS_DO_JIN.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
  </section>;
}
