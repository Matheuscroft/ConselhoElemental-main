/** O céu das oito da noite, redondo, para quem olha para cima: as estrelas nos lugares reais, a Via Láctea com as manchas e as quatro figuras por cima. Gira até a época pedida. */
import { useEffect, useRef } from 'react';
import { ESTRELAS, LATITUDE, daViaLactea, horaDoCeu, noDesenho, type Lugar, type Ponto } from '@/lib/altar/guias/ceu-estrelas';
import { RISCOS, macia, noCeu, type FiguraId } from '@/lib/altar/guias/ceu-figuras';

const FIGURAS = (Object.keys(RISCOS) as FiguraId[]).map(id => {
  const risco = RISCOS[id], leva = (pontos: readonly Ponto[], fecha: boolean) => macia(pontos, fecha).map(ponto => noCeu(risco, ponto));
  return { id, centro: risco.centro, cheias: [...risco.partes, risco.corpo].map(parte => leva(parte, true)), riscos: risco.tracos.map(traco => leva(traco, false)) };
});
/** A Via Láctea em tufos: mais larga e clara no miolo, quase nada do lado oposto. */
const TUFOS = Array.from({ length: 150 }, (_, i) => i * 2.4).flatMap(longe => [-1, 0, 1].map(lado => {
  const perto = Math.cos(longe * Math.PI / 180) * .5 + .5, sorte = Math.sin(longe * 12.9 + lado * 78.2) * .5 + .5;
  return { onde: daViaLactea(longe, lado * (3.4 + perto * 3) + sorte * 2 - 1), raio: 5 + perto * 5 + sorte * 2, claro: (.055 + perto * .12 + (longe > 280 && longe < 312 ? .05 : 0)) * (lado ? .7 : 1) };
}));
/** As manchas escuras: a cabeça da Ema e a fenda que corre da Águia ao Escorpião. `[longe, alto, raio]`. */
const MANCHAS = ([[302.6, -.6, 3.6], [303.6, .4, 2.6], [308, .8, 2.2], [316, 1, 2.4], [325, 1.4, 2.6], [334, 1.8, 2.8], [342, 2, 3], [350, 2.6, 3.4], [357, 3.4, 3.6], [4, 3.8, 3.6], [11, 3.6, 3.4], [18, 3.4, 3.2], [25, 3, 3], [32, 2.2, 3], [39, 1.6, 2.8], [47, .8, 2.6], [56, .4, 2.6], [65, .4, 2.4], [74, .8, 2.4]] as const).flatMap(([longe, alto, raio], i, todas) => {
  const [l2, a2, r2] = todas[i + 1] ?? [longe, alto, raio], passo = ((l2 - longe) % 360 + 360) % 360;
  return i < 1 || !passo ? [{ onde: daViaLactea(longe, alto), raio }] : [0, .25, .5, .75].map(t => ({ onde: daViaLactea(longe + passo * t, alto + (a2 - alto) * t + Math.sin((longe + passo * t) * 1.7) * .5), raio: raio + (r2 - raio) * t }));
});
const COPAS = Array.from({ length: 96 }, (_, i) => ({ giro: i / 96 * Math.PI * 2, raio: .026 + (Math.sin(i * 7.3) * .5 + .5) * .03 }));

function sopro(cor: string) { const tela = document.createElement('canvas'); tela.width = tela.height = 64; const g = tela.getContext('2d')!, luz = g.createRadialGradient(32, 32, 0, 32, 32, 32); luz.addColorStop(0, `rgb(${cor} / 1)`); luz.addColorStop(.5, `rgb(${cor} / .42)`); luz.addColorStop(1, `rgb(${cor} / 0)`); g.fillStyle = luz; g.fillRect(0, 0, 64, 64); return tela; }

/** Quanto cresce ao chegar perto. */
const PERTO = 1.5;
interface Pecas { claro: HTMLCanvasElement; escuro: HTMLCanvasElement; vidro: HTMLCanvasElement; letra: string }
function pintar(tela: HTMLCanvasElement, pecas: Pecas, agora: number, latitude: number, escolhida: FiguraId, perto: number) {
  const g = tela.getContext('2d')!, L = tela.width, quadro = L * .435, R = quadro * (1 + perto * PERTO), meio = L / 2, dela = noDesenho(...RISCOS[escolhida].centro, agora, latitude), cx = meio - dela.x * R * perto, cy = meio - dela.y * R * perto;
  const em = ([hora, grau]: Ponto) => { const { x, y, altura } = noDesenho(hora, grau, agora, latitude); return { x: cx + x * R, y: cy + y * R, altura, escala: R * (1 + x * x + y * y) / 2 * Math.PI / 180 }; };
  g.clearRect(0, 0, L, L); g.save(); g.beginPath(); g.arc(meio, meio, quadro * 1.06, 0, Math.PI * 2); g.clip();
  const noite = g.createRadialGradient(cx, cy, 0, cx, cy, R); noite.addColorStop(0, '#070b26'); noite.addColorStop(.7, '#121a4a'); noite.addColorStop(1, '#33376e'); g.fillStyle = noite; g.fillRect(0, 0, L, L);
  g.globalCompositeOperation = 'lighter';
  for (const { onde, raio, claro } of TUFOS) { const p = em(onde); if (p.altura < -8) continue; const r = raio * p.escala; g.globalAlpha = claro; g.drawImage(pecas.claro, p.x - r, p.y - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = .34;
  for (const { onde, raio } of MANCHAS) { const p = em(onde); if (p.altura < -8) continue; const r = raio * p.escala * 1.3; g.drawImage(pecas.escuro, p.x - r, p.y - r, r * 2, r * 2); }
  g.globalAlpha = 1;
  const v = pecas.vidro.getContext('2d')!;
  for (const figura of [...FIGURAS].sort((a, b) => Number(a.id === escolhida) - Number(b.id === escolhida))) {
    if (em(figura.centro).altura < -30) continue;
    const acesa = figura.id === escolhida, risca = (pontos: readonly Ponto[], fecha: boolean) => { v.beginPath(); for (const ponto of pontos) { const p = em(ponto); v.lineTo(p.x, p.y); } if (fecha) v.closePath(); };
    v.clearRect(0, 0, L, L); v.fillStyle = '#000'; v.lineJoin = v.lineCap = 'round'; v.strokeStyle = acesa ? '#ffe6a8' : '#b8c4ff'; v.lineWidth = L * (acesa ? .0085 : .006);
    for (const parte of figura.cheias) { risca(parte, true); v.stroke(); }
    // Fica só o fio de fora, sem as emendas entre o corpo e as pernas.
    v.globalCompositeOperation = 'destination-out'; for (const parte of figura.cheias) { risca(parte, true); v.fill(); } v.globalCompositeOperation = 'source-over';
    v.lineWidth = L * .005; for (const traco of figura.riscos) { risca(traco, false); v.stroke(); }
    g.globalAlpha = acesa ? 1 : .34; g.drawImage(pecas.vidro, 0, 0);
    // O corpo deixa ver as manchas da Via Láctea.
    v.clearRect(0, 0, L, L); v.fillStyle = acesa ? '#c8843c' : '#4a58a8'; for (const parte of figura.cheias) { risca(parte, true); v.fill(); } g.globalAlpha = acesa ? .36 : .16; g.drawImage(pecas.vidro, 0, 0);
  }
  g.globalAlpha = 1;
  for (const { hora, grau, brilho } of ESTRELAS) {
    const p = em([hora, grau]); if (p.altura < -1) continue; const r = L * Math.max(.0016, .0068 - brilho * .0012) * (1 + perto * .5);
    if (brilho < 1.7) { g.globalAlpha = .5; g.drawImage(pecas.claro, p.x - r * 4, p.y - r * 4, r * 8, r * 8); g.globalAlpha = 1; }
    g.fillStyle = [5.919, 4.599, 16.49].includes(hora) ? '#ffb48a' : '#ffffff'; g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // A mata em volta.
  g.fillStyle = '#0c1a22'; for (const { giro, raio } of COPAS) { g.beginPath(); g.arc(cx + Math.cos(giro) * R * 1.012, cy + Math.sin(giro) * R * 1.012, raio * R, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#0c1a22'; g.lineWidth = R * .06; g.beginPath(); g.arc(cx, cy, R * 1.04, 0, Math.PI * 2); g.stroke(); g.restore();
  g.globalAlpha = 1 - perto;
  g.fillStyle = '#ffe6a8'; g.font = `500 ${L * .036}px ${pecas.letra}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [nome, x, y] of [['N', 0, -1], ['S', 0, 1], ['L', -1, 0], ['O', 1, 0]] as const) g.fillText(nome, meio + x * L * .48, meio + y * L * .48);
  g.globalAlpha = 1;
}

export function CeuQueGira({ quinzena, lugar, figura, perto }: { quinzena: number; lugar: Lugar; figura: FiguraId; perto: boolean }) {
  const tela = useRef<HTMLCanvasElement>(null), pecas = useRef<Pecas | null>(null), hora = useRef(horaDoCeu(quinzena)), latitude = useRef(LATITUDE[lugar]), zoom = useRef(0);
  useEffect(() => {
    const no = tela.current; if (!no) return;
    pecas.current ??= { claro: sopro('214 224 255'), escuro: sopro('8 10 30'), vidro: document.createElement('canvas'), letra: getComputedStyle(no).fontFamily };
    const alvo = horaDoCeu(quinzena), chao = LATITUDE[lugar], parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let vez = 0;
    const mede = () => { const lado = Math.round(no.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (lado && no.width !== lado) { no.width = no.height = lado; pecas.current!.vidro.width = pecas.current!.vidro.height = lado; } };
    const quadro = () => {
      const falta = ((alvo - hora.current + 36) % 24) - 12, desce = chao - latitude.current, cresce = Number(perto) - zoom.current, chegou = parado || Math.abs(falta) + Math.abs(desce) / 10 + Math.abs(cresce) < .01;
      hora.current = chegou ? alvo : hora.current + falta * .12; latitude.current = chegou ? chao : latitude.current + desce * .12; zoom.current = chegou ? Number(perto) : zoom.current + cresce * .12;
      mede(); if (no.width) pintar(no, pecas.current!, hora.current, latitude.current, figura, zoom.current); if (!chegou) vez = requestAnimationFrame(quadro);
    };
    quadro();
    const olho = new ResizeObserver(() => { cancelAnimationFrame(vez); quadro(); }); olho.observe(no);
    return () => { cancelAnimationFrame(vez); olho.disconnect(); };
  }, [quinzena, lugar, figura, perto]);
  return <canvas ref={tela} className="povos-tela" aria-hidden="true" />;
}
