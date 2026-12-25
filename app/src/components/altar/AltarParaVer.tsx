/** O altar para ver (ADR-031, seção 4): a mesa com os quatro elementos, que se acendem no dia em que se pratica com eles, e os objetos consagrados, que a pessoa arruma como quiser. */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Move, Plus } from 'lucide-react';
import { ELEMENTS } from '@/constants';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { voltaDaLua } from '@/lib/altar/cena';
import { comigoNoDia } from '@/lib/altar/consagrados';
import { ELEMENTOS_DA_MESA, acesosNoDia, osDaMesa, type NaMesa } from '@/lib/altar/mesa';
import { PRATICAS_DO_ALTAR, type Pratica } from '@/lib/altar/praticas';
import { botaoDeConsagrar, mesaDosCaminhos } from '@/lib/altar/meus-caminhos';
import type { Caminho, LugarNaMesa } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import type { ElementId } from '@/types';
import { montarCena } from './cena-ritual';
import { fazer } from './fazer';
import { MATERIAIS_DO_LIVRO } from './Materiais';

/** A água vem com qualquer prática; estas são as mais simples de cada um. */
const COMECOS: Readonly<Record<ElementId, readonly string[]>> = { terra: ['aterramento'], agua: ['contemplar-agua', 'gratidao'], fogo: ['trataka'], ar: ['respiracao'] };
const PASSO: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
const lista = (nomes: readonly string[]) => nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;

/** O céu de trás, com a Lua de hoje: um quadro só, sem ficar rodando. */
function Ceu() {
  const lugar = useRef<HTMLDivElement>(null), [hemisferio] = useHemisphereView(), sul = hemisferio === 'south';
  useEffect(() => {
    const caixa = lugar.current!, tela = document.createElement('canvas'), volta = voltaDaLua(Date.now()); caixa.append(tela);
    const cena = montarCena(tela, { luzes: [], lua: sul ? 1 - volta : volta, parado: true, aoPerder: () => tela.remove() });
    if (cena) cena.ir('lua'); else tela.remove();
    return () => { cena?.desmontar(); tela.remove(); };
  }, [sul]);
  return <div ref={lugar} className="altar-mesa-ceu" aria-hidden="true" />;
}

function Peca({ item, comigo, chegou, arrumando, aoAbrir }: { item: NaMesa; comigo: boolean; chegou: boolean; arrumando: boolean; aoAbrir: () => void }) {
  const [solto, setSolto] = useState<LugarNaMesa | null>(null), pega = useRef<{ x: number; y: number; de: LugarNaMesa } | null>(null), { desenho, nome } = item, lugar = solto ?? item.lugar;
  const por = (novo: LugarNaMesa) => fazer(() => useAppStore.getState().porNaMesa(item.id, novo));
  const pegar = (evento: PointerEvent<HTMLButtonElement>) => { if (!arrumando) return; evento.currentTarget.setPointerCapture(evento.pointerId); pega.current = { x: evento.clientX, y: evento.clientY, de: item.lugar }; setSolto(item.lugar); };
  const levar = (evento: PointerEvent<HTMLButtonElement>) => {
    if (!pega.current) return;
    const { width, height } = evento.currentTarget.parentElement!.getBoundingClientRect(), { x, y, de } = pega.current, preso = (valor: number) => Math.min(100, Math.max(0, valor));
    setSolto({ x: preso(de.x + (evento.clientX - x) / width * 100), y: preso(de.y + (evento.clientY - y) / height * 100) });
  };
  const largar = () => { if (pega.current && solto) por(solto); pega.current = null; setSolto(null); };
  const teclar = (evento: KeyboardEvent) => { const passo = arrumando && PASSO[evento.key]; if (!passo) return; evento.preventDefault(); por({ x: item.lugar.x + passo[0], y: item.lugar.y + passo[1] }); };
  return <button type="button" className="altar-mesa-objeto" data-tipo={item.tipo} data-comigo={comigo || undefined} data-chegou={chegou || undefined} data-solto={solto ? '' : undefined} style={{ '--x': lugar.x, '--y': lugar.y, zIndex: 10 + Math.round(lugar.y) } as CSSProperties}
    aria-label={arrumando ? `Mover ${nome}: arraste ou use as setas` : `${nome}${comigo ? ', com você hoje' : ''}`} onClick={() => { if (!arrumando) aoAbrir(); }} onPointerDown={pegar} onPointerMove={levar} onPointerUp={largar} onPointerCancel={() => { pega.current = null; setSolto(null); }} onKeyDown={teclar}>
    <img src={desenho} alt="" draggable={false} />
  </button>;
}

export function AltarParaVer({ hoje, caminhos, chegou, aoAbrir, aoNovo, aoPraticar }: { hoje: string; /** Mudam a toalha e trazem duas peças, só de enfeite. */ caminhos: readonly Caminho[]; chegou?: string; aoAbrir: (objetoId: string) => void; aoNovo: () => void; aoPraticar: (pratica: Pratica) => void }) {
  const itens = useAppStore(state => state.altarItens), registros = useAppStore(state => state.altarRegistros), espelho = useAppStore(state => state.espelhoItens);
  const ir = useNavigate(), [arrumando, setArrumando] = useState(false), [visto, setVisto] = useState<ElementId | null>(null);
  const naMesa = osDaMesa(itens), acesos = acesosNoDia(registros, hoje), comigo = comigoNoDia(itens, registros, espelho, hoje), todos = acesos.size === 4, { toalha, pecas } = mesaDosCaminhos(caminhos);
  const comecos = visto && !acesos.has(visto) ? PRATICAS_DO_ALTAR.filter(item => COMECOS[visto].includes(item.id)) : [];
  const nomes = ELEMENTOS_DA_MESA.filter(item => acesos.has(item.id)).map(item => ELEMENTS[item.id].name);
  const frase = arrumando ? 'Arraste cada objeto para o lugar dele.' : visto ? acesos.has(visto) ? `${ELEMENTS[visto].name} está aceso: você praticou com ele hoje.` : `${ELEMENTS[visto].name} se acende quando você pratica com ele.`
    : todos ? 'Os quatro estão acesos, e o centro também.' : nomes.length ? `${lista(nomes)} ${nomes.length > 1 ? 'acesos' : 'aceso'} hoje.` : 'O seu altar. Toque num elemento para começar.';
  return <section className="altar-mesa" aria-label="O seu altar">
    <div className="altar-mesa-cena" data-arrumando={arrumando || undefined} data-centro={todos || undefined}>
      <Ceu />
      <span className="altar-mesa-centro" aria-hidden="true" />
      <img className="altar-mesa-tampo" src={`/altar/${toalha}.webp`} alt="" draggable={false} />
      {pecas.map((desenho, vez) => <img key={desenho} className="altar-mesa-enfeite" data-lado={vez ? 'direita' : 'esquerda'} src={desenho} alt="" draggable={false} />)}
      <div className="altar-mesa-fundo">{ELEMENTOS_DA_MESA.map(({ id, peca, nome }) => <button key={id} type="button" className="altar-mesa-elemento" data-element={id} data-aceso={acesos.has(id) || undefined} aria-pressed={visto === id} disabled={arrumando} aria-label={`${nome}, ${ELEMENTS[id].name}: ${acesos.has(id) ? 'aceso hoje' : 'apagado'}`} onClick={() => setVisto(visto === id ? null : id)}>
        <img src={`/altar/${peca}.webp`} alt="" draggable={false} />
        {acesos.has(id) && <span className="altar-mesa-vivo" aria-hidden="true">{id === 'ar' && <svg viewBox="0 0 40 80"><path d="M14 80C6 62 24 54 15 36S22 12 15 0" /><path d="M27 72C35 56 19 46 28 30S22 10 29 0" /></svg>}</span>}
      </button>)}</div>
      <div className="altar-mesa-frente">{naMesa.map(item => <Peca key={item.id} item={item} comigo={!!item.objeto && comigo.includes(item.objeto)} chegou={chegou === item.id} arrumando={arrumando} aoAbrir={() => item.objeto ? aoAbrir(item.id) : ir(MATERIAIS_DO_LIVRO)} />)}</div>
    </div>
    <p className="altar-mesa-frase" role="status">{frase}</p>
    <div className="liceu-acoes liceu-acoes-centro">
      {arrumando ? <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setArrumando(false)}><Check size={16} aria-hidden="true" />Pronto</button> : <>
        {comecos.map(pratica => <button key={pratica.id} type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoPraticar(pratica)}>{pratica.nome}</button>)}
        {!visto && <button type="button" className="ds-elo" onClick={aoNovo}><Plus size={16} aria-hidden="true" />{botaoDeConsagrar(caminhos)}</button>}
        {!visto && <Link className="ds-elo" to={MATERIAIS_DO_LIVRO}>Materiais</Link>}
        {!visto && naMesa.length > 0 && <button type="button" className="ds-elo" onClick={() => setArrumando(true)}><Move size={16} aria-hidden="true" />Arrumar</button>}
      </>}
    </div>
  </section>;
}
