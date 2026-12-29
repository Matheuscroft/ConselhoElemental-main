/** As doze palavras gregas do Corpus (Matheus, 26/12/2026): nous, gnose e as outras, uma aberta por vez. `/altar?compendio=corpus-hermeticum&palavra=nous` já abre nela. */
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PALAVRAS_DO_CORPUS } from '@/lib/altar/guias/hermetismo';

export function PalavrasDoCorpus() {
  const [params] = useSearchParams(), pedida = PALAVRAS_DO_CORPUS.find(item => item.id === params.get('palavra')), lugar = useRef<HTMLElement>(null);
  const [id, setId] = useState(pedida?.id ?? PALAVRAS_DO_CORPUS[0].id), palavra = PALAVRAS_DO_CORPUS.find(item => item.id === id)!;
  useEffect(() => { if (pedida) lugar.current?.scrollIntoView({ block: 'start' }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <section ref={lugar} className="ds-moldura" aria-labelledby="corpus-palavras">
    <h2 id="corpus-palavras" className="ds-titulo-ornado">As palavras gregas</h2>
    <p>Os textos foram escritos em grego, e doze palavras guardam quase tudo. Toque em uma.</p>
    <div className="ds-fichas" role="group" aria-label="Escolher a palavra">{PALAVRAS_DO_CORPUS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="elemental-hoje corpus-palavra">
      <p lang="el" className="corpus-grego" aria-hidden="true">{palavra.grego}</p>
      <h3>{palavra.nome}</h3><p className="altar-frase">{palavra.curto}</p>
      <dl><div><dt>O que quer dizer</dt><dd>{palavra.texto}</dd></div><div><dt>Onde aparece</dt><dd>{palavra.onde}</dd></div><div><dt>Observe em você</dt><dd>{palavra.observe}</dd></div></dl>
    </div>
    <nav className="compendio-ligacoes" aria-label="Mais sobre a gnose"><Link className="ds-elo" to="/altar?gnosticismo=gnoses">Uma palavra, várias gnoses</Link><Link className="ds-elo" to="/altar?gnosticismo=demiurgo">O demiurgo dos gnósticos</Link></nav>
  </section>;
}
