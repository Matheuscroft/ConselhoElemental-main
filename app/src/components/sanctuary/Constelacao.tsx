import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as TecladoReact, type PointerEvent as PonteiroReact } from 'react';
import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { createMaterialEffect } from '@/components/elemental/material-effects';
import { ELEMENT_ORDER as ORDER, elementHref } from '@/components/elemental/navigation';
import { AREAS, ELEMENTS, type ElementId } from '@/constants';
import { ACENTO } from '@/lib/design/palette';
import { progressoDoNivel, niveisDosElementos } from '@/lib/cerimonia/nivel';
import { useAppStore } from '@/stores/appStore';
import { auraScale, useZodiacPreference, type ZodiacModality } from '@/lib/sanctuary/zodiac';
import { AnelXp } from './AnelXp';
import { Mago } from '@/components/personagem/Mago';
import { camadasDoMago, lerPersonagem } from '@/lib/personagem/personagem';
import { pulsoDe } from '@/lib/personagem/pulso';
import { useParalaxe } from './useCenaViva';
import type { CenaEfeitos, OrbeEstado, PalcoDosEfeitos } from './orbes-tipos';
import {
  FASE_FRENTE, LIMIAR_ARRASTO, PAUSA_APOS_GESTO_MS, alvoDoEncaixe, avancoAutomatico, cargaDosPendentes,
  emRepousoDaMola, encaixeMaisProximo, faseDoArrastoPx, faseParaFrente, indiceDaFrente,
  passoDaMola, velocidadeSuavizada,
} from './constelacao-fisica';
import {
  FONTE_DO_CORPO_ELEMENTAL, JANELA_DO_BUSTO, PROFUNDIDADE_DO_ROTULO, enquadrar, estadosDasOrbes, marcosDoMago, opacidadeDaProfundidade,
  posicionarRotulos, type CaixaDoAvatar, type Enquadramento, type FonteDoAvatar, type Retangulo,
} from './santuario-enquadramento';
import { dataLocal, pendentesDeHoje, textoDePendentes, vertentesDoElemento } from './constelacao-dados';

/**
 * Once per opening of the app, like the entrance of the scene: the hint to
 * drag is a welcome, and said every time it would be noise.
 */
let dicaJaVista = false;

/** The aura costs a shader and three.js, so it arrives after the page does. */
const AuraElemental = lazy(() => import('@/components/sanctuary/AuraElemental'));

/** Before anyone gives a birth date the aura still burns, in the app's gold. */
export const AURA_SEM_SIGNO = { colour: '#d6b66f', modality: 'fixo' as ZodiacModality };

const XP_DO_ELEMENTO: Record<ElementId, 'xp_fire' | 'xp_water' | 'xp_air' | 'xp_earth'> = {
  fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air', terra: 'xp_earth',
};

export function ElementSigil({ id, className }: { id: ElementId; className?: string }) {
  const down = id === 'agua' || id === 'terra';
  return <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={down ? 'M7 10H41L24 39Z' : 'M24 8L41 37H7Z'} strokeLinejoin="round" />
    {(id === 'terra' || id === 'ar') && <path d={down ? 'M8 20H40' : 'M8 27H40'} />}
  </svg>;
}

/** The art of one orb in 2D. With the WebGL scene running it is hidden, never removed: the layout and the touch target stay. */
function ElementMagic({ id, animated = false }: { id: ElementId; animated?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <span className={`ep-magic ep-magic-${id}`} aria-hidden="true">
    <span className="ep-magic-aura" />
    {failed ? <ElementSigil id={id} className="ep-magic-fallback" /> : <>
      <img className="ep-magic-image" src={`/sanctuary/elements/${id}-v1.webp`} alt="" width={1254} height={1254} draggable={false} decoding="async" onError={() => setFailed(true)} />
      {animated && <canvas className="ep-material-canvas" data-element-effect={id} width={192} height={192} />}
    </>}
  </span>;
}

/** Pixels of canvas beyond each side of the orbit (kept below the page's side padding, so nothing scrolls). */
const MARGEM_GL = 18;
/** The parallax of each layer, in px per unit of --par-x/--par-y (the stylesheet's numbers): the canvas and the links move with +9/+5. */
const PARALAXE = { canvas: [9, 5], palco: [-5, -3], anel: [0, 0] } as const;

/** Where each orb and its name stand: CSS variables only, so the browser never lays the page out again. */
function pintar(alvos: readonly HTMLElement[], estados: readonly OrbeEstado[], rotulos: readonly ({ x: number; y: number } | null)[]) {
  alvos.forEach((alvo) => {
    const indice = Number(alvo.dataset.orbita);
    const e = estados[indice];
    if (!e) return;
    if (e.profundidade < 0) alvo.dataset.tras = ''; else delete alvo.dataset.tras;
    alvo.style.setProperty('--orbe-x', `${e.x.toFixed(2)}px`);
    alvo.style.setProperty('--orbe-y', `${e.y.toFixed(2)}px`);
    alvo.style.setProperty('--orbe-d', `${e.diametro.toFixed(2)}px`);
    alvo.style.setProperty('--orbe-alvo', `${Math.max(48, e.diametro * 1.1).toFixed(1)}px`);
    alvo.style.setProperty('--orbit-opacity', opacidadeDaProfundidade(e.profundidade).toFixed(3));
    alvo.style.zIndex = String(Math.round(e.profundidade * 90) + 100);
    const rotulo = rotulos[indice];
    if (rotulo) {
      delete alvo.dataset.rotuloOculto;
      alvo.style.setProperty('--rotulo-x', `${rotulo.x.toFixed(1)}px`);
      alvo.style.setProperty('--rotulo-y', `${rotulo.y.toFixed(1)}px`);
    } else alvo.dataset.rotuloOculto = '';
  });
}

/** The avatar as drawn: its element's box in the orbit after the CSS scale, and where its bust fades. */
function caixaDoAvatar(orbit: HTMLElement): { caixa: CaixaDoAvatar; palco: Retangulo; corpo: HTMLElement } | null {
  const palco = orbit.querySelector<HTMLElement>('.ep-avatar-stage');
  const corpo = palco?.querySelector<HTMLElement>('.ep-elemental-body');
  if (!palco || !corpo || !palco.offsetWidth || !corpo.offsetWidth) return null;
  const estilo = getComputedStyle(corpo);
  const escala = Number.parseFloat(estilo.scale) || 1;
  const [ox, oy] = estilo.transformOrigin.split(' ').map((v) => Number.parseFloat(v) || 0);
  const x = palco.offsetLeft + corpo.offsetLeft;
  const y = palco.offsetTop + corpo.offsetTop;
  const mago = corpo.classList.contains('ep-mago-torso');
  return {
    caixa: {
      x: x + ox - ox * escala,
      y: y + oy - oy * escala,
      w: corpo.offsetWidth * escala,
      h: corpo.offsetHeight * escala,
      escalaCss: escala,
      // The bust fades from 78% down (the stylesheet's mask); the whole body never does.
      fade: mago ? [0.78, 1] : [0.995, 1],
    },
    palco: { x: palco.offsetLeft, y: palco.offsetTop, w: palco.offsetWidth, h: palco.offsetHeight },
    corpo,
  };
}

const lerParalaxe = (orbit: HTMLElement) => ({
  x: Number.parseFloat(orbit.style.getPropertyValue('--par-x')) || 0,
  y: Number.parseFloat(orbit.style.getPropertyValue('--par-y')) || 0,
});

/** The card of the orb in front: what that element is for this person, and the way in. */
function CartaoDeFoco({ id, pendentes }: { id: ElementId; pendentes: number }) {
  const user = useAppStore((state) => state.user);
  const customAreas = useAppStore((state) => state.customAreas);
  // Every area belongs to everyone (01/12/2026): the ones shown first are where something was recorded.
  const getAreaScores = useAppStore((state) => state.getAreaScores);
  const comRegistros = getAreaScores().filter((score) => score.score > 0).map((score) => score.areaId);
  const nome = ELEMENTS[id].name;
  const xp = user[XP_DO_ELEMENTO[id]] ?? 0;
  const progresso = progressoDoNivel(xp);
  const vertentes = vertentesDoElemento(id, [...AREAS, ...customAreas], comRegistros, 2);
  const format = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  return <section className="ep-foco ds-pane material-vidro" data-element={id} aria-label="Elemento em foco" style={{ '--element-accent': ACENTO[id] } as CSSProperties}>
    <div className="ep-foco-corpo" key={id}>
      <div className="ep-foco-topo">
        <svg className="ep-foco-anel" viewBox="0 0 40 40" aria-hidden="true">
          <circle className="ep-foco-trilho" cx="20" cy="20" r="16" pathLength="1" />
          <circle className="ep-foco-fio" cx="20" cy="20" r="16" pathLength="1" style={{ strokeDasharray: `${progresso.fracao} 1` }} />
        </svg>
        <div className="ep-foco-texto">
          <p className="ep-foco-nome">{nome}</p>
          <p className="ep-foco-nivel">Nível {progresso.nivel} · faltam {format(progresso.faltam)} XP</p>
        </div>
        <Link className="ds-botao ep-foco-entrar" data-tipo="secundario" to={elementHref(id)} aria-label={`Entrar em ${nome}`}>
          Entrar <ArcaneIcon name="seta" size={16} />
        </Link>
      </div>
      {vertentes.total > 0 || pendentes > 0 ? <div className="ep-foco-base">
        {vertentes.total > 0 ? <ul className="ep-foco-vertentes" aria-label={`Vertentes de ${nome}`}>
          {vertentes.nomes.map((area) => <li key={area}>{area}</li>)}
          {vertentes.restantes > 0 ? <li className="ep-foco-mais">+{vertentes.restantes}</li> : null}
        </ul> : null}
        {pendentes > 0 ? <p className="ep-foco-pendencia"><span className="ep-foco-ponto" aria-hidden="true" />{textoDePendentes(pendentes)}</p> : null}
      </div> : null}
    </div>
  </section>;
}

type Modo = 'auto' | 'arrasto' | 'mola';

interface Arrasto { id: number; x0: number; y0: number; x: number; t: number; ativo: boolean }

/**
 * The four elements as a constellation around the mage. They turn slowly in
 * front of the body; the one at the front is in focus and tells what it is in
 * a card below. A drag turns them and lands on the nearest one; a tap enters
 * it. The pixels of the orbs are drawn by a WebGL scene when the device can
 * hold it, and by the 2D art otherwise; the links people touch are always the
 * same real links.
 */
export function Constelacao({ fracao }: { fracao: number }) {
  const orbitRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cenaRef = useRef<CenaEfeitos | null>(null);
  const palcoRef = useRef<PalcoDosEfeitos | null>(null);
  const [gl, setGl] = useState<'pendente' | 'ativo' | 'recuo'>('pendente');
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [foco, setFoco] = useState(0);
  const [anuncio, setAnuncio] = useState('');
  const [dica, setDica] = useState(() => !dicaJaVista);

  const user = useAppStore((state) => state.user);
  const tasks = useAppStore((state) => state.tasks);
  const mago = lerPersonagem(user.personagem);
  const camadasDoCorpo = mago ? camadasDoMago(mago) : ['/sanctuary/elemental-body-v1.png'];
  const chaveDoCorpo = `${mago?.forma ?? 'corpo'}|${mago?.chapeu ? 'chapeu' : 'sem'}|${camadasDoCorpo.join('|')}`;
  const getLevelProgress = useAppStore((state) => state.getLevelProgress);
  // The aura is the person's: their sign gives it colour, their level its reach.
  const { profile: perfil } = useZodiacPreference();
  const nivelDoMago = getLevelProgress().level;
  const niveis = useMemo(() => niveisDosElementos(user), [user]);
  const pendentes = useMemo(() => pendentesDeHoje(tasks, dataLocal(new Date())), [tasks]);
  const cargas = useMemo(() => ORDER.map((id) => cargaDosPendentes(pendentes[id] ?? 0)), [pendentes]);

  // The loop reads these every frame; none of them is a reason to render.
  const fase = useRef(FASE_FRENTE);
  const velocidade = useRef(0);
  const modo = useRef<Modo>('auto');
  const alvo = useRef(FASE_FRENTE);
  const pausaAte = useRef(0);
  const enq = useRef<Enquadramento | null>(null);
  const pairando = useRef(-1);
  const tocado = useRef(-1);
  const comFoco = useRef(false);
  const interagiu = useRef(false);
  const sujo = useRef(true);
  const frente = useRef(0);
  const arrasto = useRef<Arrasto | null>(null);
  const cliqueBloqueado = useRef(false);
  const reduzidoRef = useRef(reducedMotion);
  const cargasRef = useRef(cargas);
  const tamanhosDosRotulos = useRef<{ w: number; h: number }[]>([]);
  const obstaculos = useRef<Retangulo[]>([]);
  const rotulosAtuais = useRef<({ x: number; y: number } | null)[]>([null, null, null, null]);
  /** A name is still gliding to its place: keep drawing after the orbs stop, or it freezes halfway, over an orb. */
  const rotulosAndando = useRef(false);
  reduzidoRef.current = reducedMotion;
  cargasRef.current = cargas;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const esconderDica = useCallback(() => {
    dicaJaVista = true;
    setDica(false);
  }, []);
  useEffect(() => {
    if (!dica) return;
    const fim = window.setTimeout(esconderDica, 9000);
    return () => window.clearTimeout(fim);
  }, [dica, esconderDica]);

  const anunciar = useCallback(() => {
    if (!interagiu.current) return;
    interagiu.current = false;
    const id = ORDER[indiceDaFrente(fase.current)];
    setAnuncio(`${ELEMENTS[id].name} em foco`);
  }, []);

  /** Brings orb `indice` to the front: a short spring, or at once when motion is not wanted. */
  const levarAFrente = useCallback((indice: number) => {
    const destino = faseParaFrente(indice, modo.current === 'mola' ? alvo.current : fase.current);
    if (modo.current === 'mola' && destino === alvo.current) return;
    interagiu.current = true;
    pausaAte.current = performance.now() + PAUSA_APOS_GESTO_MS;
    alvo.current = destino;
    if (reduzidoRef.current) {
      fase.current = destino;
      velocidade.current = 0;
      modo.current = 'auto';
      sujo.current = true;
      anunciar();
    } else modo.current = 'mola';
  }, [anunciar]);

  // The aura is the person's: their sign gives it colour, their level its reach (the rule stays: colour from the sign, reach from the level).
  const aura = { cor: perfil?.colour ?? AURA_SEM_SIGNO.colour, escala: auraScale(nivelDoMago), modalidade: perfil?.modality ?? AURA_SEM_SIGNO.modality };
  const auraRef = useRef(aura);
  auraRef.current = aura;
  useEffect(() => { cenaRef.current?.definirAura(auraRef.current); }, [aura.cor, aura.escala, aura.modalidade, gl]);

  // WebGL scene: dynamic, so the page never waits for it, and any failure is just the 2D art.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let vivo = true;
    let cena: CenaEfeitos | null = null;
    let observador: ResizeObserver | undefined;
    const recuar = () => {
      cena?.parar();
      cena = null;
      cenaRef.current = null;
      if (vivo) setGl('recuo');
    };
    (async () => {
      try {
        const modulo = await import('@/components/sanctuary/orbes-cena');
        if (!vivo) return;
        cena = modulo.criarCenaEfeitos(canvas, { elementos: ORDER, reduzido: reducedMotion, aoDegradar: recuar });
        if (!cena) { setGl('recuo'); return; }
        cenaRef.current = cena;
        if (palcoRef.current) cena.definirPalco(palcoRef.current);
        cena.definirAura(auraRef.current);
        sujo.current = true;
        setGl('ativo');
        observador = new ResizeObserver(() => { cena?.redimensionar(); sujo.current = true; });
        observador.observe(canvas);
      } catch {
        recuar();
      }
    })();
    return () => {
      vivo = false;
      observador?.disconnect();
      cena?.parar();
      cenaRef.current = null;
    };
  }, [reducedMotion]);

  const glAtivo = gl === 'ativo';

  // Laid out before the first paint, so no orb is ever seen in the corner.
  useLayoutEffect(() => {
    const orbit = orbitRef.current;
    if (!orbit) return;
    const alvos = [...orbit.querySelectorAll<HTMLElement>('[data-orbita]')];
    const nomes = ORDER.map((id) => orbit.querySelector<HTMLElement>(`#ep-entry-${id} .ep-portal-name`));
    let corpo: HTMLElement | null = null;
    const fonte: FonteDoAvatar = mago
      ? { imagem: { w: 864, h: 1152 }, janela: JANELA_DO_BUSTO, marcos: marcosDoMago(mago.forma, mago.chapeu) }
      : FONTE_DO_CORPO_ELEMENTAL;

    const medir = () => {
      const largura = orbit.clientWidth;
      const altura = orbit.clientHeight;
      const avatar = caixaDoAvatar(orbit);
      if (!largura || !altura || !avatar) return;
      corpo = avatar.corpo;
      const e = enquadrar(fonte, avatar.caixa, largura, altura);
      enq.current = e;
      orbit.style.setProperty('--orbita-cx', `${e.orbita.cx.toFixed(1)}px`);
      orbit.style.setProperty('--orbita-cy', `${e.orbita.cy.toFixed(1)}px`);
      orbit.style.setProperty('--orbita-rx', `${e.orbita.rx.toFixed(1)}px`);
      orbit.style.setProperty('--orbita-ry', `${e.orbita.ry.toFixed(1)}px`);
      tamanhosDosRotulos.current = nomes.map((n) => ({ w: n?.offsetWidth ?? 0, h: n?.offsetHeight ?? 0 }));
      // What a name must not cover: the hint to drag, and the face.
      const caixaDaOrbita = orbit.getBoundingClientRect();
      const dicaEl = orbit.querySelector<HTMLElement>('.ep-gesto-dica');
      const r = dicaEl?.getBoundingClientRect();
      obstaculos.current = [
        { x: e.rosto.x - e.rosto.rx, y: e.rosto.y - e.rosto.ry, w: e.rosto.rx * 2, h: e.rosto.ry * 2 },
        { x: e.pingente.x - e.pingente.r - 6, y: e.pingente.y - e.pingente.r - 6, w: e.pingente.r * 2 + 12, h: e.pingente.r * 2 + 12 },
        ...(r && r.width ? [{ x: r.left - caixaDaOrbita.left - 10, y: r.top - caixaDaOrbita.top - 10, w: r.width + 20, h: r.height + 14 }] : []),
      ];
      const m = MARGEM_GL;
      palcoRef.current = {
        camadas: camadasDoCorpo,
        imagem: fonte.imagem,
        origem: { x: e.origem.x + m, y: e.origem.y },
        escala: e.escala,
        janela: { x: avatar.caixa.x + m, y: avatar.caixa.y, w: avatar.caixa.w, h: avatar.caixa.h },
        fade: e.fade,
        rosto: { ...e.rosto, x: e.rosto.x + m },
        pingente: { ...e.pingente, x: e.pingente.x + m },
        palco: { ...avatar.palco, x: avatar.palco.x + m },
        // The ring engraved on the floor (AnelXp): 92% of the orbit wide, 16% tall, on its floor.
        anel: { x: largura / 2 + m, y: altura * 0.92, rx: largura * 0.4508, ry: altura * 0.07 },
        orbita: { ...e.orbita, cx: e.orbita.cx + m },
        vivo: Boolean(mago),
      };
      cenaRef.current?.definirPalco(palcoRef.current);
      sujo.current = true;
    };
    medir();

    // The 2D material effects are only worth their cost while they are the ones seen.
    const superficies = reducedMotion || glAtivo ? [] : [...orbit.querySelectorAll<HTMLCanvasElement>('[data-element-effect]')].flatMap((canvas) => {
      const id = ORDER.find((element) => element === canvas.dataset.elementEffect);
      const superficie = id && createMaterialEffect(canvas, id, canvas.parentElement?.querySelector('img') ?? null);
      return superficie ? [superficie] : [];
    });
    const observador = new ResizeObserver(() => { medir(); superficies.forEach((s) => s.resize()); });
    observador.observe(orbit);
    const palco = orbit.querySelector('.ep-avatar-stage');
    if (palco) observador.observe(palco);
    orbit.querySelectorAll('[data-element-effect]').forEach((canvas) => observador.observe(canvas));

    const estadosDaCena: OrbeEstado[] = [];
    const desenhar = (relogio: number, mexeu: boolean) => {
      const e = enq.current;
      if (!e) return;
      const reduzido = reduzidoRef.current;
      const estados = estadosDasOrbes(ORDER, fase.current, e, cargasRef.current, tocado.current >= 0 ? tocado.current : pairando.current);
      if (mexeu || sujo.current || rotulosAndando.current) {
        let andando = false;
        const postos = posicionarRotulos(
          estados.map((o, indice) => ({ indice, x: o.x, y: o.y, raio: o.diametro / 2, profundidade: o.profundidade })),
          tamanhosDosRotulos.current,
          obstaculos.current,
          { x: 2, y: 0, w: e.largura - 4, h: e.altura },
        );
        // The names glide to a new place instead of jumping; under reduced motion they go at once.
        const rotulos = postos.map((p, i) => {
          if (!p.caixa || estados[i].profundidade < PROFUNDIDADE_DO_ROTULO) { rotulosAtuais.current[i] = null; return null; }
          const alvo = { x: p.caixa.x - estados[i].x, y: p.caixa.y - estados[i].y };
          const atual = rotulosAtuais.current[i];
          const k = reduzido || !atual ? 1 : 0.28;
          const novo = atual ? { x: atual.x + (alvo.x - atual.x) * k, y: atual.y + (alvo.y - atual.y) * k } : alvo;
          if (Math.abs(alvo.x - novo.x) > 0.3 || Math.abs(alvo.y - novo.y) > 0.3) andando = true;
          rotulosAtuais.current[i] = novo;
          return novo;
        });
        rotulosAndando.current = andando;
        pintar(alvos, estados, rotulos);
      }
      const cena = cenaRef.current;
      if (cena && (!reduzido || sujo.current)) {
        const par = reduzido ? { x: 0, y: 0 } : lerParalaxe(orbit);
        const pulso = pulsoDe(corpo);
        estadosDaCena.length = 0;
        for (const o of estados) estadosDaCena.push({ ...o, x: o.x + MARGEM_GL });
        cena.atualizar({
          estados: estadosDaCena,
          segundos: relogio,
          paralaxeAvatar: { x: par.x * (PARALAXE.palco[0] - PARALAXE.canvas[0]), y: par.y * (PARALAXE.palco[1] - PARALAXE.canvas[1]) },
          paralaxeChao: { x: par.x * (PARALAXE.anel[0] - PARALAXE.canvas[0]), y: par.y * (PARALAXE.anel[1] - PARALAXE.canvas[1]) },
          vida: pulso ? { t: pulso.t, giroY: pulso.giroY } : null,
        });
        // The quality step it settled on, for whoever measures the page.
        const nivel = String(cena.qualidade());
        const canvas = canvasRef.current;
        if (canvas && canvas.dataset.qualidade !== nivel) canvas.dataset.qualidade = nivel;
      }
    };
    desenhar(0, true);

    let quadro = 0;
    let anterior: number | undefined;
    let visivel = false;
    let relogio = 0;
    const tick = (agora: number) => {
      const reduzido = reduzidoRef.current;
      // Keep the phase when paused; never catch up after a hidden tab or a long frame.
      const dt = anterior === undefined ? 0 : Math.min((agora - anterior) / 1000, 0.064);
      anterior = agora;
      relogio += dt;
      let mexeu = false;
      if (modo.current === 'mola') {
        const proximo = passoDaMola(fase.current, velocidade.current, alvo.current, dt);
        fase.current = proximo.fase;
        velocidade.current = proximo.velocidade;
        if (emRepousoDaMola(fase.current, velocidade.current, alvo.current)) {
          fase.current = alvo.current;
          velocidade.current = 0;
          modo.current = 'auto';
          pausaAte.current = agora + PAUSA_APOS_GESTO_MS;
          anunciar();
        }
        mexeu = true;
      } else if (modo.current === 'auto' && !reduzido && pairando.current < 0 && !comFoco.current && agora >= pausaAte.current && dt > 0) {
        fase.current += avancoAutomatico(dt);
        mexeu = true;
      }
      const naFrente = indiceDaFrente(fase.current);
      if (naFrente !== frente.current) { frente.current = naFrente; setFoco(naFrente); }
      if (cenaRef.current || mexeu || sujo.current || rotulosAndando.current) desenhar(relogio, mexeu);
      if (!cenaRef.current && superficies.length) superficies.forEach((s) => s.paint(relogio));
      sujo.current = false;
      quadro = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(quadro);
      anterior = undefined;
      orbit.dataset.motionPaused = String(!visivel || document.hidden);
      if (visivel && !document.hidden) quadro = requestAnimationFrame(tick);
    };
    const interseccao = new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; sync(); });
    interseccao.observe(orbit);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(quadro);
      interseccao.disconnect();
      observador.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
    // `chaveDoCorpo` covers the figure (its images, form and hat): a new figure is measured again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, glAtivo, anunciar, chaveDoCorpo]);

  // A name that changes size (the one in front is larger) is measured again.
  useLayoutEffect(() => {
    const orbit = orbitRef.current;
    if (!orbit) return;
    tamanhosDosRotulos.current = ORDER.map((id) => {
      const n = orbit.querySelector<HTMLElement>(`#ep-entry-${id} .ep-portal-name`);
      return { w: n?.offsetWidth ?? 0, h: n?.offsetHeight ?? 0 };
    });
    sujo.current = true;
  }, [foco, pendentes]);

  // Depth: the scene leans a few pixels toward the finger, or with the phone.
  useParalaxe(orbitRef, !reducedMotion);

  const indiceDoAlvo = (alvoDoEvento: EventTarget | null) => {
    const el = (alvoDoEvento as HTMLElement | null)?.closest?.<HTMLElement>('[data-indice]');
    return el ? Number(el.dataset.indice) : -1;
  };

  const aoPressionar = (evento: PonteiroReact<HTMLDivElement>) => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    cliqueBloqueado.current = false;
    tocado.current = indiceDoAlvo(evento.target);
    arrasto.current = { id: evento.pointerId, x0: evento.clientX, y0: evento.clientY, x: evento.clientX, t: evento.timeStamp, ativo: false };
  };
  const aoMover = (evento: PonteiroReact<HTMLDivElement>) => {
    const a = arrasto.current;
    if (!a || a.id !== evento.pointerId) return;
    if (!a.ativo) {
      const dx = evento.clientX - a.x0;
      const dy = evento.clientY - a.y0;
      if (Math.abs(dx) < LIMIAR_ARRASTO || Math.abs(dx) < Math.abs(dy)) return;
      a.ativo = true;
      a.x = evento.clientX;
      a.t = evento.timeStamp;
      modo.current = 'arrasto';
      velocidade.current = 0;
      cliqueBloqueado.current = true;
      interagiu.current = true;
      tocado.current = -1;
      esconderDica();
      try { evento.currentTarget.setPointerCapture(evento.pointerId); } catch { /* the pointer is already gone */ }
      return;
    }
    const delta = faseDoArrastoPx(evento.clientX - a.x, enq.current?.orbita.rx ?? 120);
    const segundos = (evento.timeStamp - a.t) / 1000;
    fase.current += delta;
    velocidade.current = velocidadeSuavizada(velocidade.current, delta, segundos);
    a.x = evento.clientX;
    a.t = evento.timeStamp;
    sujo.current = true;
  };
  const aoSoltar = (evento: PonteiroReact<HTMLDivElement>) => {
    const a = arrasto.current;
    if (!a || a.id !== evento.pointerId) return;
    arrasto.current = null;
    tocado.current = -1;
    if (!a.ativo) return;
    try { evento.currentTarget.releasePointerCapture(evento.pointerId); } catch { /* already released */ }
    // A finger that rested before lifting throws nothing.
    const velocidadeFinal = evento.timeStamp - a.t > 100 || evento.type === 'pointercancel' ? 0 : velocidade.current;
    pausaAte.current = performance.now() + PAUSA_APOS_GESTO_MS;
    if (reduzidoRef.current) {
      fase.current = encaixeMaisProximo(fase.current);
      velocidade.current = 0;
      modo.current = 'auto';
      sujo.current = true;
      anunciar();
    } else {
      alvo.current = alvoDoEncaixe(fase.current, velocidadeFinal);
      velocidade.current = velocidadeFinal;
      modo.current = 'mola';
    }
  };

  const aoTeclar = (evento: TecladoReact<HTMLElement>) => {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const indice = indiceDoAlvo(evento.target);
    if (evento.key === ' ' && indice >= 0) {
      evento.preventDefault();
      (evento.target as HTMLElement).closest('a')?.click();
      return;
    }
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    evento.preventDefault();
    esconderDica();
    // The orb standing at the right of the front is the next one to arrive when going right.
    const atual = indiceDaFrente(modo.current === 'mola' ? alvo.current : fase.current);
    const proximo = (atual + (evento.key === 'ArrowRight' ? 3 : 1)) % 4;
    levarAFrente(proximo);
    document.getElementById(`ep-entry-${ORDER[proximo]}`)?.focus({ preventScroll: true });
  };

  const emFoco = ORDER[foco];

  return <div className="ep-character-section">
    <div ref={orbitRef} className="ep-orbit" data-gl={glAtivo ? 'true' : 'false'} data-motion-paused={reducedMotion} aria-label="Personagem e portais elementais"
      onPointerDown={aoPressionar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}
      onClickCapture={(evento) => { if (cliqueBloqueado.current) { cliqueBloqueado.current = false; evento.preventDefault(); evento.stopPropagation(); } }}
      onDragStart={(evento) => evento.preventDefault()}
      onPointerLeave={() => { pairando.current = -1; }}
      onFocusCapture={(evento) => {
        comFoco.current = true;
        const indice = indiceDoAlvo(evento.target);
        // Tab moves the focus; the orb follows it. A mouse press must not: the orb would slide from under the finger.
        if (indice >= 0 && indice !== indiceDaFrente(modo.current === 'mola' ? alvo.current : fase.current) && (evento.target as HTMLElement).matches(':focus-visible')) levarAFrente(indice);
      }}
      onBlurCapture={(evento) => { if (!evento.currentTarget.contains(evento.relatedTarget)) comFoco.current = false; }}>
      <div className="ep-orbit-track ep-orbit-track-outer" aria-hidden="true" />
      <div className="ep-orbit-track ep-orbit-track-inner" aria-hidden="true" />
      <div className="ep-chao" aria-hidden="true" />
      <AnelXp fracao={fracao} />
      <div className="ep-avatar-stage">
        <div className="ep-avatar-halo" aria-hidden="true" />
        {/* With the effects scene the aura is drawn there; until it starts, or if it gives up, the plain gradient holds its place. */}
        {glAtivo ? null : <Suspense fallback={null}>
          <AuraElemental colour={aura.cor} modality={aura.modalidade} scale={aura.escala} reducedMotion={reducedMotion} soGradiente />
        </Suspense>}
        {/* The created mage shows from the bust up; without one, the elemental body stays. */}
        {mago ? <Mago escolhas={mago} quadro="busto" className="ep-elemental-body ep-mago-torso" rotulo={`${user.name}, seu mago`} />
          : <img className="ep-elemental-body" src="/sanctuary/elemental-body-v1.png" width={913} height={1723} alt="Personagem elemental com vestes escuras, detalhes dourados e cristal luminoso" draggable={false} />}
        {/* The 2D tint is masked by the elemental body: only that body, and only without the scene's own light. */}
        {glAtivo || mago ? null : <div className="ep-corpo-tinge" key={emFoco} style={{ '--element-accent': ACENTO[emFoco] } as CSSProperties} aria-hidden="true" />}
      </div>
      <div className="ep-arte-2d" aria-hidden="true">{ORDER.map((id, index) => (
        <div key={id} className="ep-arte-pos" data-orbita={index} data-pendente={(pendentes[id] ?? 0) > 0 ? '' : undefined}
          style={{ '--element-accent': ACENTO[id], '--ordem': index, '--carga': cargas[index] } as CSSProperties}>
          <div className="ep-arte"><ElementMagic id={id} animated /></div>
        </div>
      ))}</div>
      <canvas ref={canvasRef} className="ep-efeitos-gl" aria-hidden="true" />
      <nav className="ep-portals" aria-label="Escolha um elemento" onKeyDown={aoTeclar}>{ORDER.map((id, index) => {
        const pendente = pendentes[id] ?? 0;
        const nome = ELEMENTS[id].name;
        return <div key={id} className="ep-orbit-position" data-orbita={index} data-frente={index === foco ? '' : undefined} data-pendente={pendente > 0 ? '' : undefined}
          style={{ '--element-accent': ACENTO[id], '--ordem': index, '--carga': cargas[index] } as CSSProperties}>
          <Link id={`ep-entry-${id}`} to={elementHref(id)} className="ep-portal" draggable={false} data-indice={index}
            aria-label={`${nome}, nível ${niveis[id]}${pendente > 0 ? `, ${textoDePendentes(pendente)}` : ''}`}
            onPointerEnter={(evento) => { if (evento.pointerType === 'mouse') pairando.current = index; }}
            onPointerLeave={() => { pairando.current = -1; }}>
            <span className="ep-portal-name">{nome}{pendente > 0 ? <span className="ep-portal-ponto" aria-hidden="true" /> : null}</span>
          </Link>
        </div>;
      })}</nav>
      {dica ? <p className="ep-gesto-dica ds-pane" aria-hidden="true"><span>‹</span> arraste para girar <span>›</span></p> : null}
    </div>
    <CartaoDeFoco id={emFoco} pendentes={pendentes[emFoco] ?? 0} />
    <p className="sr-only" aria-live="polite">{anuncio}</p>
  </div>;
}
