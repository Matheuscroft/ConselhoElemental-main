import { useId, useState } from 'react';
import { PenLine } from 'lucide-react';
import { NAIPES, type Carta } from '@/lib/oraculo/cartas';
import { buscarCartas } from '@/lib/oraculo/diario';
import type { Livro } from './acervo';
import { FrenteDaCarta, SinalDoNaipe, VersoDaCarta } from './Carta';
import { FichaDaCarta } from './FichaDaCarta';
import { SobreAsCartas } from './SobreAsCartas';

/** As cartas em grupos (maiores e naipes), com busca por nome. Serve para estudar e para registrar uma leitura física. */
export function GradeDeCartas({ aoEscolher, usadas, acao, comNota, versos }: { aoEscolher: (carta: Carta) => void; /** Já estão na mesa: não podem sair de novo. */ usadas?: ReadonlySet<string>; /** O que o toque faz, para o leitor de tela. */ acao: string; /** As que têm a minha anotação ganham uma marca. */ comNota?: ReadonlySet<string>; /** O baralho fechado, um grupo por vez, escolhido nas pílulas. */ versos?: boolean }) {
  const id = useId(), [termo, setTermo] = useState(''), [filtro, setFiltro] = useState('maiores');
  const cartas = buscarCartas(termo);
  const grupos = [
    { id: 'maiores', nome: 'Arcanos maiores', naipe: null, cartas: cartas.filter(carta => carta.tipo === 'maior') },
    ...NAIPES.map(naipe => ({ id: naipe.id, nome: naipe.nome, naipe: naipe.id, cartas: cartas.filter(carta => carta.tipo === 'menor' && carta.naipe === naipe.id) })),
  ].filter(grupo => grupo.cartas.length && (!versos || !!termo || grupo.id === filtro));
  return <div className="orac-grade" data-versos={versos ? '' : undefined}>
    {versos && <div className="orac-filtros" role="group" data-curto="" aria-label="Grupo de cartas">
      {[{ id: 'maiores', nome: 'Arcanos maiores' }, ...NAIPES].map(grupo => <button key={grupo.id} type="button" className="ds-botao" data-tipo="secundario" aria-pressed={!termo && filtro === grupo.id}
        onClick={() => { setTermo(''); setFiltro(grupo.id); }}>{grupo.nome}</button>)}
    </div>}
    <label className="orac-campo ds-campo"><span>Procurar carta</span>
      <input type="search" value={termo} onChange={event => setTermo(event.target.value)} placeholder="Estrela, 3 de copas, rainha" /></label>
    <p className="sr-only" role="status">{termo ? `${cartas.length} ${cartas.length === 1 ? 'carta encontrada' : 'cartas encontradas'}` : ''}</p>
    {!grupos.length && <p className="orac-nota">Nenhuma carta com esse nome. Tente só o naipe ou só a figura.</p>}
    {grupos.map(grupo => <section key={grupo.id} aria-labelledby={`${id}-${grupo.id}`}>
      <h3 id={`${id}-${grupo.id}`}>{grupo.naipe && <SinalDoNaipe naipe={grupo.naipe} tamanho={18} />}{grupo.nome}</h3>
      <ul>{grupo.cartas.map(carta => <li key={carta.id}>
        <button type="button" disabled={usadas?.has(carta.id)} aria-label={usadas?.has(carta.id) ? `${carta.nome}, já está na mesa` : `${acao} ${carta.nome}${comNota?.has(carta.id) ? ', com anotação' : ''}`} onClick={() => aoEscolher(carta)}>{versos ? <VersoDaCarta /> : <FrenteDaCarta carta={carta} />}<span>{comNota?.has(carta.id) && <PenLine size={12} aria-hidden="true" />}{carta.nome}</span></button>
      </li>)}</ul>
    </section>)}
  </div>;
}

export function Baralho({ livro }: { livro?: Livro }) {
  const [aberta, setAberta] = useState<Carta | null>(null);
  const comNota = new Set(livro?.notas.map(nota => nota.carta));
  // Abrir uma leitura a partir da ficha fecha a ficha; o "voltar" da leitura devolve às cartas.
  const doLivro = livro && { ...livro, aoAbrir: (id: string) => { setAberta(null); livro.aoAbrir(id); } };
  return <>
    <GradeDeCartas aoEscolher={setAberta} acao="Ler sobre" comNota={comNota} versos />
    <SobreAsCartas />
    <FichaDaCarta carta={aberta} onClose={() => setAberta(null)} livro={doLivro} />
  </>;
}
