import { lazy, Suspense, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Seletor } from '@/components/ui/Seletor';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { Contagem } from '@/components/motion/Contagem';
import { MoonDisc } from '@/components/temporal/celestial/MoonDisc';
import type { LunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { luzDaLua, porcentagemIluminada } from '@/lib/temporal/ceu-dos-ciclos';
import { ABERTURA_DA_TELA_MS, useDeZero, useEntradaDaCena } from '@/components/mais/useCenaDaTela';
import './ceu-paginas.css';

const MoonScene = lazy(() => import('@/components/temporal/celestial/MoonScene'));

const DIA_MS = 86_400_000;
/** A synodic month, in days. */
const MES_LUNAR = 29.53;

const dataCurta = (data: Date) => data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const hora = (data: Date) => data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Small deterministic generator: the same sky every time, so a redraw never reshuffles the stars. */
function semente(valor: number) {
  let s = valor >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Estrela { readonly x: number; readonly y: number; readonly tamanho: number; readonly atraso: number; readonly ciclo: number }

const ESTRELAS: readonly Estrela[] = (() => {
  const rnd = semente(2026);
  return Array.from({ length: 30 }, () => ({
    x: Math.round(rnd() * 1000) / 10,
    y: Math.round(rnd() * 1000) / 10,
    tamanho: rnd() < 0.2 ? 3 : 2,
    atraso: Math.round(rnd() * 90) / 10,
    ciclo: 4 + Math.round(rnd() * 30) / 10,
  }));
})();

const diaDoCiclo = (longitude: number) => Math.min(30, Math.floor((longitude / 360) * MES_LUNAR) + 1);

/** Days from now to `data`, in whole days (rounded up), and the hours when it is less than a day. */
function faltam(data: Date, agora: Date) {
  const ms = Math.max(0, data.getTime() - agora.getTime());
  return { dias: Math.ceil(ms / DIA_MS), horas: Math.max(1, Math.ceil(ms / 3_600_000)) };
}

/** The eight names of the month, with the phase angle and side each disc is drawn with (the Sun-Moon angle falls to 0 at full). */
const FASES = [
  { nome: 'Lua Nova', chave: 'nova', graus: 0 },
  { nome: 'Lua Crescente', chave: 'crescente', graus: 45 },
  { nome: 'Quarto Crescente', chave: 'quarto-crescente', graus: 90 },
  { nome: 'Gibosa Crescente', chave: 'gibosa', graus: 135 },
  { nome: 'Lua Cheia', chave: 'cheia', graus: 180 },
  { nome: 'Gibosa Minguante', chave: 'minguante', graus: 225 },
  { nome: 'Quarto Minguante', chave: 'quarto-minguante', graus: 270 },
  { nome: 'Lua Balsâmica', chave: 'balsamica', graus: 315 },
] as const;

const PASSO = 45;
/** Radius of the settings (the phase seats), in percent of the dial's square. */
const RAIO_MARCAS = 40;
const DIAS_NO_ARO = 29;
const CHAVE_DICA = 'ce:lua-dica-aro';

/** The hint to drag the ring is shown once per device; storage can be blocked, so every touch is guarded. */
function dicaJaVista() {
  try { return localStorage.getItem(CHAVE_DICA) === '1'; } catch { return false; }
}

type Marco = { readonly name: string; readonly quarter: number; readonly at: Date };

/** Which of the eight phases is current: by name, and by the angle if the name is not one of the eight. */
function faseAtual(moon: LunarSnapshot) {
  const porNome = FASES.findIndex((f) => f.nome === moon.name);
  return porNome >= 0 ? porNome : Math.round((moon.longitude % 360) / PASSO) % 8;
}

export interface LuaPalcoProps {
  readonly moon: LunarSnapshot;
  readonly south: boolean;
  readonly now: Date;
  readonly proxima: Marco | undefined;
  readonly proximas: readonly Marco[];
  readonly hemisphere: 'north' | 'south';
  readonly onHemisphere: (valor: 'north' | 'south') => void;
  readonly onAtualizar: () => void;
}

/**
 * The Moon as the protagonist: the real sphere in a sky of its own stars, its
 * halo and two slow rings, and over its lower edge the screen's one pane of
 * glass with the phase, the share that is lit and what comes next. It reads
 * the same snapshot the page always read.
 */
export function LuaPalco({ moon, south, now, proxima, proximas, hemisphere, onHemisphere, onAtualizar }: LuaPalcoProps) {
  const entrada = useEntradaDaCena();
  const luz = luzDaLua({ illuminated: moon.illuminated, waxing: moon.waxing }, south);
  const porcentagem = porcentagemIluminada(moon.illuminated);
  const mostrada = useDeZero(porcentagem, ABERTURA_DA_TELA_MS / 2, entrada === 'plena');
  const falta = proxima ? faltam(proxima.at, now) : null;
  const diasParaProxima = useDeZero(falta?.dias ?? 0, ABERTURA_DA_TELA_MS / 2, entrada === 'plena');
  const timeLabel = hora(now);

  // The mirror: step 0 is the phase of today, steps 1 to 7 the phases that follow; the ring turns the chosen one to the top.
  const atual = faseAtual(moon);
  const [passo, setPasso] = useState(0);
  const [giro, setGiro] = useState(0);
  const [arrastando, setArrastando] = useState(false);
  const [dicaVista, setDicaVista] = useState(dicaJaVista);
  const interagiu = () => {
    if (dicaVista) return;
    setDicaVista(true);
    try { localStorage.setItem(CHAVE_DICA, '1'); } catch { /* storage blocked: the hint just returns next time */ }
  };
  const aroRef = useRef<HTMLDivElement>(null);
  const arrasto = useRef<{ ultimo: number; soma: number; inicio: number } | null>(null);
  const escolher = (valor: number) => {
    interagiu();
    const limpo = Math.max(0, Math.min(7, valor));
    setPasso(limpo);
    setGiro(-limpo * PASSO);
  };
  const anguloDoDedo = (evento: PointerEvent) => {
    const caixa = aroRef.current?.getBoundingClientRect();
    if (!caixa) return 0;
    return (Math.atan2(evento.clientY - (caixa.top + caixa.height / 2), evento.clientX - (caixa.left + caixa.width / 2)) * 180) / Math.PI;
  };
  const aoPressionar = (evento: PointerEvent<SVGSVGElement>) => {
    evento.currentTarget.setPointerCapture(evento.pointerId);
    arrasto.current = { ultimo: anguloDoDedo(evento), soma: 0, inicio: giro };
    interagiu();
    setArrastando(true);
  };
  const aoArrastar = (evento: PointerEvent<SVGSVGElement>) => {
    const atualArrasto = arrasto.current;
    if (!atualArrasto) return;
    const angulo = anguloDoDedo(evento);
    let delta = angulo - atualArrasto.ultimo;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    atualArrasto.ultimo = angulo;
    atualArrasto.soma += delta;
    const novo = Math.max(-7 * PASSO, Math.min(0, atualArrasto.inicio + atualArrasto.soma));
    setGiro(novo);
    setPasso(Math.round(-novo / PASSO));
  };
  const aoSoltar = () => {
    if (!arrasto.current) return;
    arrasto.current = null;
    setArrastando(false);
    setGiro(-passo * PASSO);
  };
  const aoTeclar = (evento: KeyboardEvent) => {
    const mapa: Record<string, number> = { ArrowRight: passo + 1, ArrowUp: passo + 1, ArrowLeft: passo - 1, ArrowDown: passo - 1, Home: 0, End: 7 };
    if (!(evento.key in mapa)) return;
    evento.preventDefault();
    escolher(mapa[evento.key]);
  };

  const indiceEscolhido = (atual + passo) % 8;
  const escolhida = FASES[indiceEscolhido];
  const marcoDaFase = (indice: number) => proximas.find((e) => e.quarter === (indice % 2 === 0 ? indice / 2 : ((indice + 1) % 8) / 2));
  const marco = passo > 0 ? marcoDaFase(indiceEscolhido) : undefined;
  const quandoEscolhida = passo === 0
    ? `Fase de hoje, ${dataCurta(now)}`
    : marco
      ? (indiceEscolhido % 2 === 0 ? `${dataCurta(marco.at)}, ${hora(marco.at)}` : `Até ${dataCurta(marco.at)}`)
      : 'Nas próximas semanas';

  return (
    <section className="lua-palco" aria-labelledby="lunar-phase-title" style={{ '--lua-halo': luz.halo.toFixed(3), '--lua-estrelas': luz.estrelas.toFixed(3) } as CSSProperties}>
      <div className="lua-ceu">
        <div className="lua-estrelas" aria-hidden="true">
          {ESTRELAS.map((e, i) => (
            <span key={i} className="lua-estrela" style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.tamanho, height: e.tamanho, '--e-atraso': e.atraso, '--e-ciclo': e.ciclo } as CSSProperties} />
          ))}
        </div>
        <div className="lua-mostrador">
          <span className="lua-alidade" aria-hidden="true" />
          <div
            ref={aroRef}
            className="lua-aro"
            data-arrastando={arrastando || undefined}
            role="slider"
            tabIndex={0}
            aria-label="Fases da Lua. Arraste o aro ou use as setas para ver as próximas fases."
            aria-valuemin={0}
            aria-valuemax={7}
            aria-valuenow={passo}
            aria-valuetext={`${escolhida.nome}${passo === 0 ? ', agora' : ''}, ${quandoEscolhida}`}
            onKeyDown={aoTeclar}
          >
            <div className="lua-anel" aria-hidden="true"><span className="lua-vao" /></div>
            <div className="lua-halo" aria-hidden="true" />
            <div
              className="lua-esfera"
              role="img"
              aria-label={`${moon.name}, ${(moon.illuminated * 100).toFixed(1)}% iluminada. Vista de referência do hemisfério ${south ? 'Sul' : 'Norte'}.`}
            >
              <div className="lua-real" data-visivel={passo === 0 || undefined}>
                <Suspense fallback={<div className="celestial-moon-render"><div className="celestial-moon-fallback"><MoonDisc phaseAngle={moon.phaseAngle} waxing={moon.waxing} south={south} /></div></div>}>
                  <MoonScene moon={moon} south={south} />
                </Suspense>
              </div>
              {FASES.map((fase, indice) => (
                <span key={fase.nome} className="lua-mascara" data-visivel={(indice === indiceEscolhido && passo > 0) || undefined} aria-hidden="true">
                  <MoonDisc phaseAngle={Math.abs(180 - fase.graus)} waxing={fase.graus < 180} south={south} />
                </span>
              ))}
            </div>
            <div className="lua-aro-giro" data-parado={arrastando || undefined} style={{ transform: `rotate(${giro}deg)` }} aria-hidden="true">
              <svg className="lua-marcas" viewBox="0 0 100 100">
                <circle className="lua-gravura" cx="50" cy="50" r="44.6" />
                {Array.from({ length: DIAS_NO_ARO }, (_, k) => (
                  <line key={k} className="lua-dia" data-hoje={k === 0 || undefined} x1="50" y1={k === 0 ? 1.4 : 2.6} x2="50" y2="4.6" transform={`rotate(${(k * 360) / DIAS_NO_ARO} 50 50)`} />
                ))}
              </svg>
              {Array.from({ length: 8 }, (_, ordem) => {
                const angulo = ordem * PASSO;
                const fase = FASES[(atual + ordem) % 8];
                const radianos = (angulo * Math.PI) / 180;
                return (
                  <span
                    key={ordem}
                    className="lua-engaste"
                    data-escolhida={ordem === passo || undefined}
                    data-agora={ordem === 0 || undefined}
                    style={{ left: `${50 + RAIO_MARCAS * Math.sin(radianos)}%`, top: `${50 - RAIO_MARCAS * Math.cos(radianos)}%`, transform: `translate(-50%, -50%) rotate(${-giro}deg) scale(${ordem === passo ? 1.2 : 1})` }}
                  >
                    <span className="lua-engaste-fase"><MoonDisc phaseAngle={Math.abs(180 - fase.graus)} waxing={fase.graus < 180} south={south} /></span>
                    {ordem === 0 ? <i className="lua-gema" /> : null}
                  </span>
                );
              })}
            </div>
            <svg className="lua-aro-aro" viewBox="0 0 100 100" aria-hidden="true" onPointerDown={aoPressionar} onPointerMove={aoArrastar} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}>
              <circle className="lua-aro-faixa" cx="50" cy="50" r="41.5" />
            </svg>
          </div>
        </div>
        <div className="lua-legenda">
          <button type="button" className="lua-seta" onClick={() => escolher(passo - 1)} disabled={passo === 0} aria-label="Fase anterior"><ChevronLeft size={22} aria-hidden="true" /></button>
          <div className="lua-legenda-texto" aria-hidden="true">
            <span className="lua-legenda-nome">{escolhida.nome}</span>
            <span className="lua-legenda-agora" data-visivel={passo === 0 || undefined}><i className="lua-gema" />agora</span>
          </div>
          <button type="button" className="lua-seta" onClick={() => escolher(passo + 1)} disabled={passo === 7} aria-label="Próxima fase"><ChevronRight size={22} aria-hidden="true" /></button>
        </div>
        <p className="lua-dica" data-oculta={dicaVista || undefined} aria-hidden="true">arraste o aro</p>
      </div>

      <div className="cena-vidro lua-vidro">
        <span className="cena-vidro-luz" aria-hidden="true" />
        <div className="lua-painel ds-glass-float" data-luz="">
          <div className="lua-cabeca">
            <div className="lua-nome">
              <p className="temporal-eyebrow">{passo === 0 ? `Lua agora · ${dataCurta(now)}` : 'Fase escolhida'}</p>
              <h3 id="lunar-phase-title" aria-live="polite">{escolhida.nome}</h3>
              {passo > 0 ? <p className="lua-quando">{quandoEscolhida}</p> : null}
            </div>
            {passo === 0 ? (
              <p className="lua-pct" aria-hidden="true">
                <span className="lua-pct-numero"><Contagem valor={mostrada} formatar={(v) => v.toLocaleString('pt-BR')} /><small>%</small></span>
                <span className="lua-pct-rotulo">iluminada</span>
              </p>
            ) : null}
          </div>
          {passo === 0 ? (
            <>
              <p className="lunar-description">{moon.waxing ? 'A porção iluminada está aumentando ao longo do ciclo.' : 'A porção iluminada está diminuindo ao longo do ciclo.'}</p>
              <dl className="lua-fatos">
                <div><dt>Distância da Terra</dt><dd>{Math.round(moon.distanceKm).toLocaleString('pt-BR')}<small>km</small></dd></div>
                <div><dt>Dia do ciclo</dt><dd>{diaDoCiclo(moon.longitude)}<small>de cerca de 30</small></dd></div>
              </dl>
            </>
          ) : (
            <>
              <p className="lunar-description">Hoje a Lua está {moon.name.toLowerCase()}, com {porcentagem.toLocaleString('pt-BR')}% iluminada, no dia {diaDoCiclo(moon.longitude)} do ciclo.</p>
              <button type="button" className="lua-volta" onClick={() => escolher(0)}>Voltar para agora</button>
            </>
          )}
          {passo === 0 && proxima && falta ? (
            <div className="lua-proxima">
              <MoonDisc phaseAngle={proxima.quarter === 0 ? 180 : proxima.quarter === 2 ? 0 : 90} waxing={proxima.quarter < 2} south={south} />
              <div>
                <span>Próxima fase</span>
                <strong>{proxima.name}</strong>
                <time dateTime={proxima.at.toISOString()}>
                  {falta.dias >= 1
                    ? <>em <Contagem valor={diasParaProxima} /> {falta.dias === 1 ? 'dia' : 'dias'}</>
                    : <>em {falta.horas} {falta.horas === 1 ? 'hora' : 'horas'}</>}
                  {' · '}{dataCurta(proxima.at)}, {hora(proxima.at)}
                </time>
              </div>
            </div>
          ) : null}
          <div className="temporal-select"><span>Orientação de referência</span><Seletor forma="trilho" rotulo="Orientação de referência" value={hemisphere} onChange={(valor) => onHemisphere(valor === 'north' ? 'north' : 'south')} opcoes={[{ valor: 'south', rotulo: 'Hemisfério Sul' }, { valor: 'north', rotulo: 'Hemisfério Norte' }]} /></div>
          <div className="lunar-update"><span>Atualizada às <time dateTime={now.toISOString()}>{timeLabel}</time><small>Atualização automática a cada minuto</small></span><button type="button" className="temporal-icon-button" onClick={onAtualizar} aria-label="Atualizar Lua agora"><RefreshCw size={17} /></button></div>
        </div>
      </div>
    </section>
  );
}

/** The month as a line that draws itself: eight discs, the stretch already travelled lit, and a marker where the Moon is. */
export function LuaCiclo({ moon, south }: { moon: LunarSnapshot; south: boolean }) {
  // The last disc is the balsamic one at 315 degrees; past it the line is full.
  const posicao = Math.min(moon.longitude, 315) / 315;
  return (
    <section className="lua-ciclo" aria-labelledby="lua-ciclo-titulo">
      <div className="temporal-section-heading"><h3 id="lua-ciclo-titulo">O ciclo do mês</h3><span>Dia {diaDoCiclo(moon.longitude)} de cerca de 30</span></div>
      <div className="lua-trilho" style={{ '--pos': posicao.toFixed(4) } as CSSProperties}>
        <span className="lua-linha" aria-hidden="true"><span className="lua-linha-feita" /></span>
        <span className="lua-agora-trilho" aria-hidden="true"><span className="lua-agora" /></span>
        <ol className="lua-fases">
          {FASES.map((fase) => {
            const atual = fase.nome === moon.name;
            return (
              <li key={fase.nome} className="lua-fase" data-atual={atual || undefined}>
                <MoonDisc phaseAngle={Math.abs(180 - fase.graus)} waxing={fase.graus < 180} south={south} />
                <span className="lua-fase-nome">{fase.nome}{atual ? ', fase atual' : ''}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
