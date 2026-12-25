/** As 24 runas, cada uma gravada num seixo diferente e com ouro no sulco. Os traços são os mesmos do app (`src/lib/altar/runas-tracos.ts`). */
import { TRACOS_DAS_RUNAS } from '../../src/lib/altar/runas-tracos.ts';

const n = valor => { const texto = valor.toFixed(4); return texto.includes('.') ? texto : `${texto}.`; };
/** Os tons de cada grupo de oito: ardósia, arenito e pedra do rio. */
const TONS = [['38., 42., 58.', '84., 92., 116.'], ['78., 58., 46.', '142., 112., 88.'], ['44., 58., 54.', '98., 118., 108.']];

export const RUNAS = Object.fromEntries(Object.entries(TRACOS_DAS_RUNAS).map(([id, retas], i) => {
  // O desenho vai para o centro da pedra: a haste nem sempre está no meio dele.
  const xs = retas.flatMap(([a, , c]) => [a, c]), meio = (Math.min(...xs) + Math.max(...xs)) / 2, s = Math.max(...xs) - Math.min(...xs) < 1 ? .52 : .47, [escuro, claro] = TONS[Math.floor(i / 8)];
  const sulco = retas.map(([a, b, c, d]) => `s = min(s, capsula(vec3(p.xy, 0.), vec3(${n((a - meio) * s)}, ${n(b * s)}, 0.), vec3(${n((c - meio) * s)}, ${n(d * s)}, 0.), 0., 0.));`).join(' ');
  // O sulco é raso: só tira a casca da pedra, e o fundo leva o ouro.
  const risco = `float s = 9.; ${sulco}`;
  return [id, {
    giro: `rz(ry(rx(p, -.1), ${n(.16 * Math.sin(i * 2.1))}), ${n(.05 * Math.sin(i * 1.7))})`, passos: 130,
    mapa: `${risco} float d = seixo(p, vec3(${n(Math.max(.8 + .05 * Math.sin(i * 1.3), Math.max(...xs) - Math.min(...xs) < 1 ? 0 : .86))}, ${n(.98 + .03 * Math.cos(i * 2.3))}, .36), .15, ${n(id === 'hagalaz' ? 12.4 : i * 3.7 + 1)}); return p.z > 0. ? smax(d, min(.056 - s, d + .075), .02)*.8 : d;`,
    material: `${risco} if (p.z > 0. && s < .058) { m.cor = k(240., 184., 84.); m.rug = .3; m.dentro = k(236., 172., 70.)*(.2 + .22*smoothstep(.05, .0, s)); } else { float f = fbm(p*2.6 + ${n(i * 1.9)}); m.cor = mix(k(${escuro}), k(${claro}), smoothstep(.25, .75, f)); m.cor *= .82 + .3*ruido(p*38.); m.rug = .42; }`,
  }];
}));
