import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { naipePorId, type Carta } from '@/lib/oraculo/cartas';
import { TEXTOS_EM_REVISAO, textoDaCarta } from '@/lib/oraculo/textos';
import { FrenteDaCarta } from './Carta';

/** O texto da carta no sentido em que saiu, com o que se vê na imagem. */
export function TextoDaCarta({ carta, invertida = false }: { carta: Carta; invertida?: boolean }) {
  const texto = textoDaCarta(carta.id, invertida);
  if (!texto) return null;
  return <div className="orac-texto">
    <p className="orac-palavras">{carta.palavras.join(', ')}</p>
    <p>{texto.texto}</p>
    {texto.explicacao && <p className="orac-nota">{texto.explicacao}</p>}
  </div>;
}

/** A carta aberta a partir do baralho: os dois sentidos, sem precisar de uma leitura. */
export function FichaDaCarta({ carta, onClose }: { carta: Carta | null; onClose: () => void }) {
  return <Dialog open={!!carta} onOpenChange={aberta => { if (!aberta) onClose(); }}>
    {carta && <DialogContent className="elemental-system orac orac-ficha ds-glass-float" onOpenAutoFocus={event => event.preventDefault()}>
      <Conteudo key={carta.id} carta={carta} />
    </DialogContent>}
  </Dialog>;
}

function Conteudo({ carta }: { carta: Carta }) {
  const [invertida, setInvertida] = useState(false);
  const naipe = carta.tipo === 'menor' ? naipePorId(carta.naipe) : null;
  const simbolos = textoDaCarta(carta.id)?.simbolos ?? [];
  return <>
    <DialogHeader>
      <DialogTitle className="orac-ficha-titulo">{carta.nome}</DialogTitle>
      <DialogDescription>{naipe ? `${naipe.nome} fala de ${naipe.tema}.` : 'Arcano maior, acima dos quatro naipes.'}</DialogDescription>
    </DialogHeader>
    <div className="orac-ficha-carta"><FrenteDaCarta carta={carta} invertida={invertida} grande /></div>
    <div className="orac-sentidos" role="group" aria-label="Sentido da carta">
      <button type="button" aria-pressed={!invertida} onClick={() => setInvertida(false)}>Normal</button>
      <button type="button" aria-pressed={invertida} onClick={() => setInvertida(true)}>Invertida</button>
    </div>
    <TextoDaCarta carta={carta} invertida={invertida} />
    <p className="orac-nota">Na imagem de 1909: {simbolos.join(', ')}.{TEXTOS_EM_REVISAO && ' Texto em revisão.'}</p>
  </>;
}
