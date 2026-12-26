/**
 * The special effect between the epigraph and the book: every letter breaks into gold sparks, the sparks turn in a
 * slow eddy over the dark and land on the Seal of the closed book, drawing it. Canvas 2D, one pre-drawn spark, no
 * allocation per frame; everything follows real time, so a slow device draws fewer frames, never a slower effect.
 */
export interface Ponto { readonly x: number; readonly y: number }

export interface Faiscas {
  /** Slow motes that keep the dark alive while there is only text. */
  repousar(): void;
  /** Break `palavras` (elements with text, still on screen) and carry them to `alvo`. Resolves when the drawing has faded. */
  voar(palavras: readonly HTMLElement[], alvo: readonly Ponto[], aoPousar: () => void): Promise<void>;
  dispose(): void;
}

/** Seconds: the letters loosen, turn, land; then the Seal they drew sinks into the leather. */
export const TEMPOS_FAISCAS = { solta: 0.35, voo: 1.5, atraso: 0.75, brilho: 0.9 } as const;
const MAXIMO = 1300;

function desenharFaisca(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,250,232,1)'); r.addColorStop(0.16, 'rgba(255,226,158,.95)'); r.addColorStop(0.42, 'rgba(222,168,84,.28)'); r.addColorStop(1, 'rgba(190,120,40,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  return c;
}

/** Points inside the letters themselves, read from a drawing of the same words at the same place. */
function pontosDasLetras(palavras: readonly HTMLElement[], w: number, h: number): Ponto[] {
  const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return [];
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  for (const p of palavras) {
    const r = p.getBoundingClientRect(), e = getComputedStyle(p);
    g.font = `${e.fontWeight} ${e.fontSize} ${e.fontFamily}`;
    const m = g.measureText(p.textContent ?? '');
    const subida = m.fontBoundingBoxAscent ?? r.height * 0.75, descida = m.fontBoundingBoxDescent ?? r.height * 0.25;
    g.fillText(p.textContent ?? '', r.left, r.top + (r.height - subida - descida) / 2 + subida);
  }
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const todos: Ponto[] = [];
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (px[(y * c.width + x) * 4 + 3] > 120) todos.push({ x, y });
  // sorteio sem repetir: a mesma densidade em toda letra, seja qual for o tamanho
  for (let i = todos.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [todos[i], todos[j]] = [todos[j], todos[i]]; }
  return todos.slice(0, MAXIMO);
}

const suave = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export function criarFaiscas(canvas: HTMLCanvasElement): Faiscas {
  const g = canvas.getContext('2d');
  const faisca = desenharFaisca();
  let w = 0, h = 0, id = 0, vivo = true;
  let desenhar: ((t: number, dt: number) => boolean) | null = null;
  let antes = 0;
  const medir = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    g?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  medir();
  window.addEventListener('resize', medir);
  const quadro = (agora: number) => {
    id = 0;
    if (!vivo || !g || !desenhar) return;
    const dt = Math.min(0.05, antes ? (agora - antes) / 1000 : 0.016);
    antes = agora;
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    if (desenhar(agora / 1000, dt)) id = requestAnimationFrame(quadro);
    else desenhar = null;
  };
  const rodar = (fn: (t: number, dt: number) => boolean) => { desenhar = fn; antes = 0; if (!id) id = requestAnimationFrame(quadro); };
  const pingo = (x: number, y: number, r: number, a: number) => { if (a <= 0.01 || !g) return; g.globalAlpha = Math.min(1, a); g.drawImage(faisca, x - r, y - r, r * 2, r * 2); };

  const poeira = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), v: 0.006 + Math.random() * 0.014, f: Math.random() * 6.3, r: 1.2 + Math.random() * 2.6 }));
  const desenharPoeira = (t: number, dt: number, forca: number) => {
    for (const p of poeira) {
      p.y -= p.v * dt; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      pingo((p.x + Math.sin(t * 0.3 + p.f) * 0.012) * w, p.y * h, p.r * 2, forca * (0.16 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.1 + p.f))));
    }
  };

  return {
    repousar() { rodar((t, dt) => { desenharPoeira(t, dt, 1); return true; }); },
    voar(palavras, alvo, aoPousar) {
      const de = pontosDasLetras(palavras, w, h);
      if (!g || !de.length || !alvo.length) { aoPousar(); return Promise.resolve(); }
      const cx = alvo.reduce((a, p) => a + p.x, 0) / alvo.length, cy = alvo.reduce((a, p) => a + p.y, 0) / alvo.length;
      const largura = Math.max(1, w);
      const graos = de.map((p, i) => {
        const a = alvo[i % alvo.length];
        // a frase se desfaz na ordem em que foi dita: de cima para baixo, da esquerda para a direita
        const ordem = (p.y / Math.max(1, h)) * 0.7 + (p.x / largura) * 0.3;
        return { x: p.x, y: p.y, ax: a.x + (Math.random() - 0.5) * 2.4, ay: a.y + (Math.random() - 0.5) * 1.8, espera: ordem * TEMPOS_FAISCAS.atraso + Math.random() * 0.16, giro: (0.5 + Math.random() * 0.9) * (p.x > cx ? 1 : -1), r: 2 + Math.random() * 2.6, f: Math.random() * 6.3 };
      });
      const T = TEMPOS_FAISCAS;
      const pouso = T.solta + T.atraso + T.voo;
      return new Promise((resolver) => {
        let t0 = 0, pousou = false;
        rodar((agora, dt) => {
          t0 ||= agora;
          const t = agora - t0;
          desenharPoeira(agora, dt, Math.max(0, 1 - t / 1.2));
          const fim = Math.max(0, 1 - Math.max(0, t - pouso) / T.brilho);
          for (const p of graos) {
            const s = Math.max(0, t - p.espera);
            const solto = Math.min(1, s / T.solta);
            const k = suave(Math.min(1, Math.max(0, s - T.solta * 0.6) / T.voo));
            // solta: um tremor que sobe; voo: a reta até o Selo, torcida em volta dele (o redemoinho)
            const sobe = solto * (1 - k) * 14;
            const dx = p.x - p.ax, dy = p.y - sobe - p.ay;
            const giro = p.giro * Math.sin(k * Math.PI) * 1.15;
            const c = Math.cos(giro) * (1 - k), n = Math.sin(giro) * (1 - k);
            const x = p.ax + dx * c - dy * n + Math.sin(agora * 5 + p.f) * solto * (1 - k) * 2.2;
            const y = p.ay + dx * n + dy * c;
            const cintila = 0.72 + 0.28 * Math.sin(agora * 9 + p.f);
            pingo(x, y, p.r * (1 + Math.sin(k * Math.PI) * 0.7) * (k >= 1 ? 0.6 + fim * 0.5 : 1), (0.5 + 0.4 * solto) * cintila * fim);
          }
          if (t >= pouso) {
            // o clarão curto do Selo desenhado
            pingo(cx, cy, 150 * (1.25 - fim * 0.25), 0.34 * fim * fim);
            if (!pousou) { pousou = true; aoPousar(); }
          }
          if (t < pouso + T.brilho) return true;
          resolver();
          return false;
        });
      });
    },
    dispose() { vivo = false; if (id) cancelAnimationFrame(id); window.removeEventListener('resize', medir); },
  };
}
