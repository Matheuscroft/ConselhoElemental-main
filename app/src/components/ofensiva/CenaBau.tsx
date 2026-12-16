import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { imagemDaReliquia, Nicho } from '@/components/reliquias/Nicho';
import { TEMPOS } from '@/components/reliquias/tempos';
import type { CenaDoBau, FaseDoBau, Lugar } from '@/components/reliquias/bau-cena';
import { tocarAbertura, tocarConquista, tocarSelo, tocarToque } from '@/lib/audio';
import { AURA } from '@/lib/design/palette';
import { DURATION } from '@/lib/motion/motion';
import type { BauAberto, ItemDaEstante } from '@/lib/ofensiva/reliquias';
import './cena-bau.css';

type Etapa = 'prepara' | 'chega' | 'espera' | 'abre' | 'mostra' | 'guarda' | 'guardada';
const NOMES = { fogo: 'Fogo', agua: 'Água', ar: 'Ar', terra: 'Terra' } as const;

export interface CenaBauProps {
  readonly bau: BauAberto;
  /** The shelf with this relic already in it. */
  readonly itens: readonly ItemDaEstante[];
  /** The small chest over the week, where the big one comes from. */
  readonly de: Lugar | null;
  readonly despedida: string;
  readonly reduzido: boolean;
  /** The big chest is about to leave the week: the scene under this one can go. */
  readonly onChegar: () => void;
  readonly onFechar: () => void;
}

/** How long the small chest calls from the week before it leaves for the middle. */
const CHAMADO = Math.round(DURATION.conjure * 3);

/** The chest of the seventh day: it comes to the middle, the person opens it, and the relic goes to the shelf. */
export function CenaBau({ bau, itens, de, despedida, reduzido, onChegar, onFechar }: CenaBauProps) {
  const { reliquia, vez } = bau;
  const [etapa, setEtapa] = useState<Etapa>(reduzido ? 'espera' : 'prepara');
  const [modo, setModo] = useState<'espera' | 'webgl' | 'imagem'>(reduzido ? 'imagem' : 'espera');
  const palco = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const lugares = useRef<HTMLUListElement>(null);
  const cena = useRef<CenaDoBau | null>(null);
  const origem = useRef(de);
  const [nasceu] = useState(() => performance.now());

  // The canvas. Without WebGL the same scene plays with the pictures.
  useEffect(() => {
    if (reduzido) return;
    const no = palco.current;
    if (!no) return;
    let vivo = true, quadro = 0;
    let criada: CenaDoBau | null = null;
    const laco = (agora: number) => { criada?.desenhar(agora); quadro = requestAnimationFrame(laco); };
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; };
    const seguir = () => { if (document.hidden) parar(); else if (!quadro && criada) quadro = requestAnimationFrame(laco); };
    const semWebgl = () => { parar(); criada?.dispose(); criada = null; cena.current = null; if (vivo) setModo('imagem'); };
    import('@/components/reliquias/bau-cena').then(({ criarCenaDoBau }) => {
      if (!vivo) return;
      criada = criarCenaDoBau({ palco: no, reliquia, de: origem.current, aoPerder: semWebgl });
      if (!criada) { semWebgl(); return; }
      // Everything is built and compiled under the week, while its chest is still shaking.
      return criada.pronta.then(() => {
        if (!vivo || !criada) return;
        cena.current = criada;
        setModo('webgl');
        seguir();
      });
    }).catch(semWebgl);
    document.addEventListener('visibilitychange', seguir);
    return () => { vivo = false; parar(); document.removeEventListener('visibilitychange', seguir); criada?.dispose(); cena.current = null; };
  }, [reduzido, reliquia]);

  // One clock for both ways of drawing it: each stage that moves by itself hands over to the next.
  useEffect(() => {
    if (modo === 'espera') return;
    const ids: number[] = [];
    const em = (ms: number, fn: () => void) => ids.push(window.setTimeout(fn, reduzido ? 0 : ms));
    if (etapa === 'prepara') em(Math.max(0, CHAMADO - (performance.now() - nasceu)), () => setEtapa('chega'));
    if (etapa === 'chega') em(TEMPOS.chega, () => { setEtapa('espera'); tocarToque(); });
    if (etapa === 'abre') {
      em(TEMPOS.trinco, () => { if (!reduzido) tocarToque(); });
      em(TEMPOS.estoura, () => { tocarAbertura(reliquia.elemento); });
      em(TEMPOS.abre, () => { setEtapa('mostra'); tocarConquista(); });
    }
    if (etapa === 'guarda') em(TEMPOS.guarda, () => { setEtapa('guardada'); tocarSelo(); });
    return () => ids.forEach(window.clearTimeout);
  }, [etapa, modo, reduzido, reliquia.elemento, nasceu]);

  useEffect(() => { if (etapa !== 'prepara') onChegar(); }, [etapa, onChegar]);

  useEffect(() => {
    const fase: FaseDoBau | null = etapa === 'guardada' || etapa === 'prepara' ? null : etapa;
    if (!fase) return;
    if (fase !== 'guarda') { cena.current?.fase(fase); return; }
    // The shelf is already laid out (only transparent), so its place can be measured before the flight.
    const alvo = lugares.current?.querySelector('[data-alvo] .rq-nicho')?.getBoundingClientRect(), base = palco.current?.getBoundingClientRect();
    cena.current?.fase('guarda', alvo && base ? { x: alvo.left + alvo.width / 2 - base.left, y: alvo.top + alvo.height / 2 - base.top, largura: alvo.width * 0.86 } : null);
  }, [etapa, modo]);

  const comBotao = etapa === 'espera' || etapa === 'mostra' || etapa === 'guardada';
  useEffect(() => { if (comBotao) botao.current?.focus(); }, [comBotao, etapa]);

  const avancar = useCallback(() => {
    if (etapa === 'espera') setEtapa('abre');
    else if (etapa === 'mostra') setEtapa('guarda');
    else if (etapa === 'guardada') onFechar();
  }, [etapa, onFechar]);

  const tem = itens.filter((i) => i.vezes > 0).length;
  const naEstante = etapa === 'guarda' || etapa === 'guardada';
  const rotulo = naEstante ? despedida : etapa === 'mostra' ? 'Guardar na estante' : 'Abrir o baú';
  const anuncio = etapa === 'espera' ? 'O baú da semana chegou.'
    : etapa === 'mostra' ? `Relíquia de ${NOMES[reliquia.elemento]}: ${reliquia.nome}. ${reliquia.frase}`
      : etapa === 'guardada' ? `${reliquia.nome} está na sua estante. ${tem} de ${itens.length} relíquias.` : '';

  return (
    <section className="mdd-cena bau" data-etapa={etapa} data-modo={modo} data-reduzido={reduzido || undefined} style={{ '--cor': AURA[reliquia.elemento], '--abre-em': `${TEMPOS.estoura}ms` } as CSSProperties}>
      <div className="mdd-sr" role="status" aria-live="polite">{anuncio}</div>
      <span className="bau-veu" aria-hidden="true" />
      <div ref={palco} className="bau-palco" aria-hidden="true">
        {modo === 'imagem' && (
          <span className="bau-imagem">
            <img className="bau-img-fechado" src="/reliquias/bau-fechado.webp" alt="" />
            <img className="bau-img-aberto" src="/reliquias/bau-aberto.webp" alt="" />
            <img className="bau-img-reliquia" src={imagemDaReliquia(reliquia.id)} alt="" />
          </span>
        )}
      </div>
      {/* The whole chest answers to a tap; the button below is the one for the keyboard and for screen readers. */}
      {etapa === 'espera' && <span className="bau-toque" onClick={avancar} />}

      <div className="bau-textos">
        <div className="bau-texto" data-visivel={etapa === 'espera' || undefined}>
          <h2 id="mdd-titulo-bau" className="bau-titulo">O baú da semana</h2>
          <p>Sete dias seguidos. O que está aqui dentro é seu.</p>
        </div>
        <div className="bau-texto bau-achado" data-visivel={etapa === 'mostra' || undefined} aria-hidden={etapa !== 'mostra'}>
          <span className="bau-kicker">{vez > 1 ? `Relíquia de ${NOMES[reliquia.elemento]} · ${vez}ª vez` : `Relíquia de ${NOMES[reliquia.elemento]}`}</span>
          <p className="bau-titulo">{reliquia.nome}</p>
          <p>{reliquia.frase}</p>
        </div>
      </div>

      <div className="bau-estante" data-visivel={naEstante || undefined} aria-hidden={!naEstante}>
        <p className="bau-kicker">Sua estante</p>
        <ul ref={lugares}>
          {itens.map((item, i) => {
            const alvo = item.reliquia.id === reliquia.id;
            return (
              <li key={item.reliquia.id} data-alvo={alvo || undefined} style={{ '--i': i } as CSSProperties}>
                <Nicho item={item} tem={alvo ? etapa === 'guardada' || vez > 1 : item.vezes > 0} chegou={alvo && etapa === 'guardada'} />
              </li>
            );
          })}
        </ul>
        <p className="bau-conta" data-visivel={etapa === 'guardada' || undefined}><b>{tem}</b> de {itens.length} relíquias. A estante fica no seu Grimório.</p>
      </div>

      <div className="mdd-rodape" data-visivel={comBotao || undefined}>
        <button ref={botao} type="button" className="ds-botao" data-tipo="primario" tabIndex={comBotao ? 0 : -1} onClick={avancar}>{rotulo}</button>
      </div>
    </section>
  );
}
