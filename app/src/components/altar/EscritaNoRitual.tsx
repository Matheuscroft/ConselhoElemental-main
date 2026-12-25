/** Escrever ou desenhar no próprio passo do ritual. Nada disto é guardado até a pessoa anotar no diário. */
import { useState } from 'react';
import { Wind } from 'lucide-react';
import { Seletor } from '@/components/ui/Seletor';
import { LIMITES } from '@/lib/altar/tipos';
import { QuadroDoSigilo } from './QuadroDoSigilo';

type Tracos = number[][];
export function EscritaNoRitual({ texto, aoEscrever, tracos, aoDesenhar, letras, comecarDesenhando }: { texto: string; aoEscrever: (texto: string) => void; tracos: Tracos; aoDesenhar: (tracos: Tracos) => void; /** O que sobrou da frase escrita antes, para juntar num símbolo. */ letras?: string; comecarDesenhando: boolean }) {
  const [modo, setModo] = useState(comecarDesenhando ? 'desenhar' : 'escrever'), [solto, setSolto] = useState('');
  return <div className="altar-escrita">
    <Seletor forma="trilho" rotulo="Escrever ou desenhar" opcoes={[{ valor: 'escrever', rotulo: 'Escrever' }, { valor: 'desenhar', rotulo: 'Desenhar' }]} value={modo} onChange={setModo} />
    {letras && <p className="liceu-nota">Sem as letras repetidas: <strong className="altar-letras">{letras}</strong></p>}
    {modo === 'desenhar' ? <QuadroDoSigilo tracos={tracos} aoMudar={aoDesenhar} /> : <>
      <div className="altar-papel">
        <textarea rows={3} aria-label="Escreva aqui" placeholder="Escreva aqui, ou no papel" maxLength={LIMITES.texto} value={texto} onChange={e => { setSolto(''); aoEscrever(e.target.value); }} />
        {solto && <p key={solto} className="altar-solto" aria-hidden="true">{solto}</p>}
      </div>
      {texto.trim() ? <button type="button" className="ds-elo" onClick={() => { setSolto(texto); aoEscrever(''); }}><Wind size={16} aria-hidden="true" />Soltar</button>
        : solto && <p role="status">Solto. Não ficou guardado.</p>}
    </>}
  </div>;
}
