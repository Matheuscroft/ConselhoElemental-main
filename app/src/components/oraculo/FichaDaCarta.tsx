import { useId, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { naipePorId, type Carta } from '@/lib/oraculo/cartas';
import { aparicoes, type NotaDaCarta } from '@/lib/oraculo/notas';
import { astrologiaDaCarta, FONTE_DAS_CORRESPONDENCIAS } from '@/lib/oraculo/astrologia';
import { TEXTOS_EM_REVISAO, textoDaCarta } from '@/lib/oraculo/textos';
import type { Livro } from './acervo';
import { Anotacao } from './Anotacao';
import { FrenteDaCarta } from './Carta';
import { LinhaDaLeitura } from './Diario';

/** O texto da carta no sentido em que saiu, com o que se vê na imagem. */
export function TextoDaCarta({ carta, invertida = false }: { carta: Carta; invertida?: boolean }) {
  const texto = textoDaCarta(carta.id, invertida);
  if (!texto) return null;
  return <div className="orac-texto">
    <p className="orac-palavras">{carta.palavras.join(', ')}</p>
    <p>{texto.texto}</p>
  </div>;
}

/** Na leitura, a minha anotação sobre a carta aparece junto do texto, para lembrar o que ela já foi para mim. */
export function MinhaNotaNaLeitura({ carta, notas }: { carta: string; notas: readonly NotaDaCarta[] }) {
  const nota = notas.find(item => item.carta === carta);
  return nota ? <p className="orac-minha-nota"><strong>Minha anotação sobre a carta</strong>{nota.texto}</p> : null;
}

const VEZES = 5;

/** O livro de tarô da pessoa: o que a carta é para ela e as leituras em que saiu. */
function MinhaAnotacao({ carta, livro }: { carta: Carta; livro: Livro }) {
  const id = useId(), [todas, setTodas] = useState(false);
  // A mesma carta não sai duas vezes numa leitura: cada aparição é uma leitura.
  const leituras = aparicoes(livro.leituras, carta.id).map(vez => vez.leitura);
  return <section className="orac-livro" aria-labelledby={`${id}-livro`}>
    <h3 id={`${id}-livro`}>Minha anotação</h3>
    <Anotacao rotulo="O que esta carta é para mim" linhas={3} valor={livro.notas.find(item => item.carta === carta.id)?.texto} aoMudar={texto => livro.anotar(carta.id, texto)} />
    <h3>Nas suas leituras</h3>
    {leituras.length
      ? <ul className="orac-linhas">{(todas ? leituras : leituras.slice(0, VEZES)).map(leitura => <LinhaDaLeitura key={leitura.id} leitura={leitura} hoje={livro.hoje} aoAbrir={() => livro.aoAbrir(leitura.id)} />)}</ul>
      : <p className="orac-nota">Esta carta ainda não saiu, aberta, numa leitura sua.</p>}
    {leituras.length > VEZES && <button type="button" className="ds-elo" onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `Ver todas (${leituras.length})`}</button>}
    <p className="orac-nota">A anotação grava sozinha e fica só na sua conta, fora de notificação e de IA.</p>
  </section>;
}

/** A carta aberta a partir do baralho: os dois sentidos, sem precisar de uma leitura, e o livro da pessoa quando houver. */
export function FichaDaCarta({ carta, onClose, livro }: { carta: Carta | null; onClose: () => void; livro?: Livro }) {
  return <Dialog open={!!carta} onOpenChange={aberta => { if (!aberta) onClose(); }}>
    {carta && <DialogContent showCloseButton={false} className="elemental-system orac orac-ficha ds-glass-float" onOpenAutoFocus={event => event.preventDefault()}>
      <Conteudo key={carta.id} carta={carta} livro={livro} />
    </DialogContent>}
  </Dialog>;
}

function Conteudo({ carta, livro }: { carta: Carta; livro?: Livro }) {
  const [invertida, setInvertida] = useState(false);
  const naipe = carta.tipo === 'menor' ? naipePorId(carta.naipe) : null;
  const simbolos = textoDaCarta(carta.id)?.simbolos ?? [];
  return <>
    <span className="orac-moldura orac-ficha-voltar"><DialogClose className="orac-pilula"><ArrowLeft size={16} aria-hidden="true" />{naipe ? naipe.nome : 'Arcanos maiores'}</DialogClose></span>
    <DialogHeader className="orac-titulo">
      <DialogTitle className="orac-ficha-titulo">{carta.nome}</DialogTitle>
      <DialogDescription>{carta.palavras.join(', ')}</DialogDescription>
    </DialogHeader>
    <div className="orac-ficha-carta"><FrenteDaCarta carta={carta} invertida={invertida} grande /></div>
    <div className="orac-sentidos" role="group" aria-label="Sentido da carta">
      <button type="button" aria-pressed={!invertida} onClick={() => setInvertida(false)}>Normal</button>
      <button type="button" aria-pressed={invertida} onClick={() => setInvertida(true)}>Invertida</button>
    </div>
    <h3 className="orac-secao-estrela">O que ela diz</h3>
    <p className="orac-nota">{naipe ? `${naipe.nome} fala de ${naipe.tema}.` : 'Arcano maior, acima dos quatro naipes.'}</p>
    <TextoDaCarta carta={carta} invertida={invertida} />
    {astrologiaDaCarta(carta) && <p className="orac-nota">Na astrologia da {FONTE_DAS_CORRESPONDENCIAS}: {astrologiaDaCarta(carta)}.</p>}
    <p className="orac-nota">Na imagem de 1909: {simbolos.join(', ')}.{TEXTOS_EM_REVISAO && ' Texto em revisão.'}</p>
    {livro && <MinhaAnotacao carta={carta} livro={livro} />}
  </>;
}
