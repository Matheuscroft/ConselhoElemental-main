/**
 * As ferramentas do cuidado, em 3D e feitas por código: a tesoura, a navalha, o esmalte. Aparecem dentro do espelho vivo e foram
 * fotografadas para os ícones (`public/espelho`). Cabem numa caixa de 2 por 2.4, de frente para +z. `mover` é o gesto de cada uma.
 */
import { BufferAttribute, CapsuleGeometry, Color, DoubleSide, Group, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, SphereGeometry, type BufferGeometry } from 'three';
import { Bancada, aro, bloco, bola, fio, haste, pedraLapidada, placaDe, sorte, torno, tornoMacio, type Materiais, type P2 } from '@/components/reliquias/oficina';
import type { FerramentaId, FrascoId, TipoDeFrasco } from '@/lib/espelho/ferramentas';
import { criarFrasco } from './frascos';

export interface Ferramenta { grupo: Group; /** O gesto da peça: `t` em segundos e `forca` de 0 (parada) a 1 (em uso). */ mover?: (t: number, forca: number) => void; /** O que ela tem de seu, além das geometrias do grupo. */ soltar?: () => void }

const DEITA = [Math.PI / 2, 0, 0] as const, VOLTA = Math.PI * 2;

/**
 * A bancada só conhece os materiais das relíquias. Aqui, alguns trocam de papel: `pedra` é esmalte azul, `couro` são cerdas,
 * `fundo` é borracha escura, `liquido` é creme, `areia` é verniz de romã, `luz` é cristal âmbar e a prata e o latão são polidos.
 */
export function materiaisDoCuidado(base: Materiais): Materiais {
  const esmalte = new MeshPhysicalMaterial({ color: '#16306e', roughness: .22, metalness: .15, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.1 });
  const cerdas = new MeshStandardMaterial({ color: '#c9a77c', roughness: .82, metalness: 0, vertexColors: true });
  const borracha = new MeshStandardMaterial({ color: '#0d1426', roughness: .5, metalness: .1, side: DoubleSide });
  const creme = new MeshPhysicalMaterial({ color: '#f6ead6', roughness: .38, metalness: 0, clearcoat: .5, clearcoatRoughness: .3 });
  const osso = new MeshPhysicalMaterial({ color: '#e9dcc3', roughness: .36, metalness: 0, clearcoat: .6, clearcoatRoughness: .25 });
  const roma = new MeshPhysicalMaterial({ color: '#8d1638', roughness: .12, metalness: .2, clearcoat: 1, clearcoatRoughness: .04, emissive: '#3a0415', emissiveIntensity: .6, envMapIntensity: 1.3 });
  const ambar = new MeshPhysicalMaterial({ color: '#d98a2e', roughness: .1, metalness: .55, clearcoat: 1, clearcoatRoughness: .05, emissive: '#5a2a04', emissiveIntensity: .7, flatShading: true });
  const aco = new MeshStandardMaterial({ color: '#c9dcff', roughness: .3, metalness: .72, emissive: '#1a2438', side: DoubleSide }), polido = new MeshStandardMaterial({ color: '#eebc62', roughness: .27, metalness: 1, side: DoubleSide });
  const proprios = { pedra: esmalte, couro: cerdas, fundo: borracha, liquido: creme, marfim: osso, areia: roma, luz: ambar, prata: aco, latao: polido };
  return { ...base, ...proprios, cor: base.cor, dispose() { Object.values(proprios).forEach(item => item.dispose()); base.dispose(); } };
}

/** Cerdas: um corpo macio riscado de alto a baixo, com a raiz escura e a ponta clara. */
function cerdas(perfil: readonly P2[], raiz: string, ponta: string, achata = 1): BufferGeometry {
  const lados = 72, g = tornoMacio(perfil, lados, 30), pos = g.getAttribute('position'), cor = new Float32Array(pos.count * 3), a = new Color(raiz), b = new Color(ponta), c = new Color();
  const baixo = perfil[0][1], alto = perfil[perfil.length - 1][1];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), h = (y - baixo) / (alto - baixo), fatia = Math.floor(i / 31) % lados, risco = sorte(fatia * 3 + 5);
    const cresce = 1 + (risco - .5) * .13 * Math.min(1, h * 2); pos.setXYZ(i, x * cresce, y + (sorte(fatia + 40) - .5) * .05 * h, z * cresce * achata);
    c.copy(a).lerp(b, Math.min(1, h * 1.15)).multiplyScalar(.62 + risco * .55); c.toArray(cor, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(cor, 3)); g.computeVertexNormals();
  return g;
}
/** Forma fechada por pontos, com curvas suaves entre eles. */
function contorno(pontos: readonly P2[]): Shape { const s = new Shape(); pontos.forEach(([x, y], i) => { if (i) s.lineTo(x, y); else s.moveTo(x, y); }); s.closePath(); return s; }
const furo = (x: number, y: number, r: number) => { const p = new Path(); p.absarc(x, y, r, 0, VOLTA, true); return p; };
const anelado = (b: Bancada, y: number, r: number, metal: 'ouro' | 'latao' = 'ouro') => b.por(metal, aro(r, .022, 40), { giro: DEITA, em: [0, y, 0] });
const simples = (b: Bancada, m: Materiais, giro: readonly [number, number, number] = [0, 0, 0], y = 0): Ferramenta => { const dentro = b.montar(m), grupo = new Group(); dentro.rotation.set(...giro); dentro.position.y = y; grupo.add(dentro); return { grupo }; };

function tesoura(m: Materiais): Ferramenta {
  const grupo = new Group(), inclina = new Group(); inclina.rotation.z = -.5; inclina.position.y = .05; grupo.add(inclina);
  const metade = (lado: 1 | -1) => {
    const b = new Bancada(), z = lado * .028, dono = new Group();
    const lamina = new Shape(); lamina.moveTo(-.085 * lado, -.12); lamina.quadraticCurveTo(-.15 * lado, .5, -.012 * lado, 1.32); lamina.lineTo(.035 * lado, 1.3); lamina.lineTo(.075 * lado, -.1); lamina.closePath();
    b.por('prata', placaDe(lamina, .045, .014, 16), { em: [0, 0, z] });
    b.por('ouro', fio([[0, -.06, z], [.07 * lado, -.3, z], [.2 * lado, -.55, z], [.3 * lado, -.72, z]], .062, 30, false, 14));
    b.por('ouro', aro(.235, .052, 48), { em: [.4 * lado, -.96, z], escala: [1, 1.18, 1], giro: [0, 0, 0] });
    b.por('ouro', bola(.06), { em: [.3 * lado, -.72, z] });
    if (lado > 0) b.por('ouro', fio([[.56, -1.14, z], [.68, -1.24, z], [.75, -1.2, z]], .032, 16, false, 10)).por('ouro', bola(.045), { em: [.75, -1.2, z] });
    dono.add(b.montar(m)); inclina.add(dono); return dono;
  };
  const a = metade(1), b = metade(-1), eixo = new Bancada().por('ouro', haste(.085, .15, 28), { giro: DEITA }).por('gema', pedraLapidada(.055, .07), { giro: DEITA, em: [0, 0, .085] });
  inclina.add(eixo.montar(m));
  const abrir = (g: number) => { a.rotation.z = g; b.rotation.z = -g; }; abrir(.2);
  return { grupo, mover: (t, forca) => { const c = Math.max(0, Math.sin(t * 5.5)); abrir(.2 + forca * (.12 - c * .3)); } };
}

function navalha(m: Materiais): Ferramenta {
  const grupo = new Group(), dentro = new Group(); dentro.rotation.set(0, 0, .62); dentro.position.set(.12, -.1, 0); grupo.add(dentro);
  const cabo = new Shape(); cabo.moveTo(-.1, .1); cabo.bezierCurveTo(-.2, -.35, -.19, -1, -.02, -1.32); cabo.bezierCurveTo(.06, -1.42, .2, -1.34, .18, -1.2); cabo.bezierCurveTo(.1, -.85, .08, -.3, .13, .1); cabo.quadraticCurveTo(.01, .2, -.1, .1);
  const b = new Bancada();
  for (const z of [-.062, .062]) b.por('pedra', placaDe(cabo, .05, .018, 18), { em: [0, 0, z] });
  b.por('ouro', haste(.05, .2, 20), { giro: DEITA, em: [.01, .03, 0] }).por('ouro', haste(.035, .2, 16), { giro: DEITA, em: [.05, -1.22, 0] }).por('ouro', haste(.03, .2, 16), { giro: DEITA, em: [-.04, -.6, 0] });
  dentro.add(b.montar(m));
  const folha = new Group(), lamina = new Shape(); folha.position.set(.01, .03, 0);
  lamina.moveTo(-.07, .16); lamina.lineTo(-.2, .34); lamina.lineTo(-.23, 1.22); lamina.quadraticCurveTo(-.12, 1.36, .1, 1.3); lamina.lineTo(.13, .3); lamina.lineTo(.07, .1); lamina.lineTo(.06, -.1); lamina.lineTo(-.05, -.1); lamina.closePath();
  folha.add(new Bancada().por('prata', placaDe(lamina, .055, .024, 14)).por('ouro', bloco(.05, .92, .075, .012), { em: [.115, .78, 0] }).por('ouro', fio([[.02, -.08, 0], [.1, -.24, 0], [.2, -.34, 0]], .032, 14, false, 10)).montar(m));
  folha.rotation.z = -1.05; dentro.add(folha);
  return { grupo, mover: (t, forca) => { folha.rotation.z = -1.05 + Math.sin(t * 2.4) * .22 * forca; } };
}

const pincelDeBarba = (m: Materiais) => simples(new Bancada()
  .por('pedra', tornoMacio([[0, -1.12], [.3, -1.1], [.36, -.98], [.26, -.78], [.17, -.56], [.25, -.3], [.31, -.16]], 48, 40)).por('ouro', torno([[.33, -.18], [.35, -.1], [.33, .04], [.3, .08]], 48))
  .por('couro', cerdas([[.27, .02], [.35, .35], [.46, .72], [.42, .98], [.22, 1.12], [0, 1.15]], '#3a2516', '#f3e2c4')).por('ouro', aro(.34, .024, 48), { giro: DEITA, em: [0, -1.02, 0] }), m, [.12, 0, -.34]);

const pincelMacio = (m: Materiais) => simples(anelado(new Bancada()
  .por('pedra', tornoMacio([[0, -1.3], [.05, -1.28], [.1, -.9], [.095, -.4], [.13, -.1]], 32, 30)).por('ouro', tornoMacio([[.13, -.12], [.15, -.06], [.2, .2], [.23, .3]], 40, 20))
  .por('couro', cerdas([[.21, .26], [.34, .52], [.42, .82], [.34, 1.08], [.14, 1.22], [0, 1.24]], '#4a2030', '#ffd7c9')), .02, .165), m, [.12, 0, -.5], -.02);

const pincelDeTinta = (m: Materiais) => { const b = new Bancada()
  .por('pedra', bloco(.17, 1.1, .1, .03), { em: [0, -.32, 0] }).por('ouro', bloco(.46, .16, .13, .02), { em: [0, .3, 0] }).por('ouro', bloco(.24, .1, .12, .02), { em: [0, .19, 0] })
  .por('couro', cerdas([[.23, .36], [.25, .7], [.235, .98], [.2, 1.02], [0, 1.03]], '#241318', '#a5532e', .26)).por('ouro', torno([[0, -1.28], [.04, -1.24], [.05, -.88]], 20));
  return simples(b, m, [.08, .2, -.46], .06); };

const pote = (m: Materiais) => { const b = new Bancada()
  .por('pedra', tornoMacio([[0, -.86], [.62, -.86], [.74, -.74], [.76, -.4], [.72, -.06], [.64, .02]], 64, 40)).por('ouro', torno([[.66, -.02], [.7, .02], [.7, .1], [.62, .12], [.6, .06]], 64)).por('ouro', aro(.755, .018, 64), { giro: DEITA, em: [0, -.62, 0] })
  .por('liquido', tornoMacio([[.61, .06], [.5, .12], [.34, .18], [.22, .3], [.1, .37], [0, .46]], 48, 30))
  .por('ouro', placaDe((() => { const s = new Shape(); s.absarc(0, 0, .2, 0, VOLTA, false); s.holes.push(furo(0, 0, .15)); return s; })(), .03, .008, 30), { em: [0, -.42, .755] }).por('gema', pedraLapidada(.1, .08), { giro: DEITA, em: [0, -.42, .75] });
  b.por('latao', tornoMacio([[0, .16], [.3, .14], [.62, .08], [.7, 0], [.7, -.1], [.64, -.1]], 64, 30), { giro: [1.12, 0, -.3], em: [.36, .66, -.56] }).por('ouro', aro(.69, .03, 64), { giro: [1.12 - Math.PI / 2, 0, -.3], em: [.35, .62, -.6] }).por('gema', pedraLapidada(.13, .14), { giro: [1.12, 0, -.3], em: [.4, .74, -.42] });
  return simples(b, m, [.34, -.12, 0], .1); };

const cera = (m: Materiais) => { const b = new Bancada()
  .por('latao', tornoMacio([[0, -.86], [.56, -.86], [.66, -.74], [.68, -.2], [.62, -.08]], 56, 30)).por('ouro', aro(.63, .04, 56), { giro: DEITA, em: [0, -.08, 0] }).por('liquido', torno([[.61, -.12], [.3, -.09], [0, -.08]], 48))
  .por('madeira', placaDe((() => { const s = new Shape(); s.moveTo(-.06, -.7); s.lineTo(-.1, .7); s.absarc(0, .72, .1, Math.PI, 0, true); s.lineTo(.06, -.7); s.closePath(); return s; })(), .04, .012, 16), { giro: [-.12, .2, -.36], em: [.28, .42, .05] })
  .por('ouro', fio([[-.66, -.3, 0], [-.95, -.32, 0], [-.98, -.6, 0], [-.66, -.66, 0]], .045, 24, false, 12)).por('gema', pedraLapidada(.1, .08), { giro: DEITA, em: [0, -.5, .67] });
  return simples(b, m, [.32, -.1, 0], .12); };

function pinca(m: Materiais): Ferramenta {
  const grupo = new Group(), dentro = new Group(); dentro.rotation.set(0, .35, -.5); grupo.add(dentro);
  const perna = (lado: 1 | -1) => {
    const g = new Group(), s = new Shape(); s.moveTo(-.09, 0); s.bezierCurveTo(-.13, -.7, -.1, -1.4, -.028, -2.1); s.lineTo(.028, -2.1); s.bezierCurveTo(.1, -1.4, .13, -.7, .09, 0); s.closePath();
    const chapa = placaDe(s, .05, .014, 14), p = chapa.getAttribute('position'); for (let i = 0; i < p.count; i++) { const h = -p.getY(i) / 2.1; p.setZ(i, p.getZ(i) + lado * (Math.sin(Math.min(1, h * 1.02) * Math.PI) * .22 + .02)); } chapa.computeVertexNormals();
    g.add(new Bancada().por('latao', chapa).montar(m)); g.position.y = 1.02; dentro.add(g); return g;
  };
  const a = perna(1), b = perna(-1); dentro.add(new Bancada().por('latao', bloco(.2, .24, .12, .03), { em: [0, 1.06, 0] }).por('gema', pedraLapidada(.07, .06), { giro: DEITA, em: [0, 1.06, .06] }).montar(m));
  dentro.rotation.y = 1.0;
  const abrir = (g: number) => { a.rotation.x = -g; b.rotation.x = g; }; abrir(.03);
  return { grupo, mover: (t, forca) => abrir(.03 - forca * .025 * (1 + Math.sin(t * 6))) };
}

const esmalte = (m: Materiais) => simples(anelado(new Bancada()
  .por('areia', tornoMacio([[0, -1.0], [.46, -1.0], [.56, -.88], [.57, -.4], [.46, -.14], [.26, -.02], [.22, .06]], 56, 40)).por('ouro', torno([[.2, .04], [.24, .06], [.24, .16], [.2, .18]], 40))
  .por('pedra', tornoMacio([[.22, .16], [.23, .24], [.17, .7], [.14, 1.06], [.09, 1.13], [0, 1.14]], 40, 30)).por('ouro', bola(.05), { em: [0, 1.16, 0] }), .26, .225), m, [.16, 0, -.2], -.06);

function cortador(m: Materiais): Ferramenta {
  // Duas chapas que nascem juntas no pé, se afastam e fecham os lábios na ponta; a alavanca gira no pino.
  const chapa = (lado: 1 | -1) => {
    const s = new Shape(); s.moveTo(-.19, -1.05); s.quadraticCurveTo(0, -1.17, .19, -1.05); s.lineTo(.2, .6); s.quadraticCurveTo(.2, .86, .28, 1.02); s.quadraticCurveTo(0, 1.14, -.28, 1.02); s.quadraticCurveTo(-.2, .86, -.2, .6); s.lineTo(-.2, 0); s.closePath(); s.holes.push(furo(0, .62, .07));
    const g = placaDe(s, .045, .012, 14), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), h = Math.max(0, Math.min(1, (y + 1.05) / 1.75)), labio = Math.max(0, (y - .78) / .3); p.setZ(i, p.getZ(i) + lado * (.024 + h * h * .2 - labio * labio * .2)); }
    g.computeVertexNormals(); return g;
  };
  const grupo = new Group(), dentro = new Group(), alavanca = new Group(), a = new Shape(); dentro.rotation.set(.3, -1.25, -.62, 'ZYX'); grupo.add(dentro);
  dentro.add(new Bancada().por('prata', chapa(1)).por('prata', chapa(-1)).por('ouro', haste(.05, .72, 20), { giro: DEITA, em: [0, .62, .1] }).por('ouro', haste(.09, .04, 24), { giro: DEITA, em: [0, .62, -.25] }).montar(m));
  a.moveTo(-.12, .16); a.quadraticCurveTo(-.17, -.8, -.13, -1.66); a.quadraticCurveTo(0, -1.8, .13, -1.66); a.quadraticCurveTo(.17, -.8, .12, .16); a.quadraticCurveTo(0, .28, -.12, .16);
  const b = new Bancada().por('latao', placaDe(a, .055, .02, 14)).por('gema', pedraLapidada(.075, .07), { giro: DEITA, em: [0, 0, .03] }); for (let i = 0; i < 6; i++) b.por('ouro', bloco(.2, .03, .03, .008), { em: [0, -1.12 - i * .075, .034] });
  alavanca.add(b.montar(m)); alavanca.position.set(0, .62, .44); alavanca.rotation.x = .26; dentro.add(alavanca);
  return { grupo, mover: (t, forca) => { alavanca.rotation.x = .26 - forca * .1 * (1 + Math.sin(t * 5)); } };
}

const barbeador = (m: Materiais) => { const b = new Bancada().por('ouro', tornoMacio([[0, -1.3], [.1, -1.28], [.13, -1.18], [.1, -1.08]], 32, 16)).por('pedra', tornoMacio([[.1, -1.08], [.13, -.7], [.11, -.1], [.09, .3]], 32, 24)).por('ouro', torno([[.1, .28], [.14, .32], [.1, .4], [.07, .72]], 32));
  for (let i = 0; i < 4; i++) anelado(b, -.95 + i * .36, .128 - i * .004);
  b.por('ouro', tornoMacio([[0, .1], [.2, .08], [.3, 0], [.28, -.03], [0, -.02]], 40, 20), { escala: [2, 1, 1], em: [0, .84, 0] }).por('prata', bloco(1.14, .025, .5, .008), { em: [0, .79, 0] }).por('ouro', bloco(1.12, .06, .42, .02), { em: [0, .74, 0] });
  for (let i = 0; i < 13; i++) b.por('latao', bloco(.04, .07, .52, .01), { em: [-.48 + i * .08, .73, 0] });
  return simples(b, m, [.5, .3, -.42], .02); };

const escova = (m: Materiais) => { const b = new Bancada().por('pedra', new CapsuleGeometry(.105, 1.45, 8, 24), { escala: [1, 1, .72], em: [0, -.42, 0] }).por('ouro', bloco(.24, .62, .1, .045), { em: [0, .86, 0] }).por('ouro', fio([[0, .3, 0], [0, .42, -.02], [0, .58, 0]], .06, 12, false, 14)).por('ouro', aro(.108, .02, 32), { giro: DEITA, em: [0, .16, 0], escala: [1, 1, .8] }).por('ouro', aro(.108, .02, 32), { giro: DEITA, em: [0, -.96, 0], escala: [1, 1, .8] });
  for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) b.por(i % 3 === 1 ? 'pedra' : 'liquido', haste(.031, .24 + (i % 2) * .03, 8), { giro: DEITA, em: [(k - 1) * .068, .64 + i * .074, .16] });
  return simples(b, m, [.1, -.75, -.42], .08); };

const pente = (m: Materiais) => { const b = new Bancada().por('ouro', bloco(2.05, .16, .1, .045), { em: [0, .42, 0] }).por('marfim', bloco(1.98, .24, .07, .02), { em: [0, .25, 0] });
  const dentes = 30; for (let i = 0; i < dentes; i++) { const x = -.94 + i * (1.88 / (dentes - 1)), longo = .78 - Math.pow(Math.abs(x), 3) * .14; b.por('marfim', haste(.012, longo, 8, .022), { em: [x, .15 - longo / 2, 0] }); }
  for (const x of [-.96, .96]) b.por('marfim', bloco(.075, .74, .07, .02), { em: [x, -.16, 0] });
  b.por('gema', pedraLapidada(.085, .06), { giro: DEITA, em: [0, .42, .05] }); for (const x of [-.6, -.3, .3, .6]) b.por('latao', bola(.032), { em: [x, .42, .055] });
  return simples(b, m, [.1, -.3, .36]); };

const contaGotas = (m: Materiais) => simples(anelado(anelado(new Bancada()
  .por('pedra', tornoMacio([[0, -1.12], [.42, -1.12], [.5, -1.0], [.5, -.3], [.4, -.08], [.2, .02], [.18, .14]], 56, 40)).por('ouro', torno([[.2, .1], [.25, .12], [.25, .4], [.2, .44]], 48)).por('fundo', tornoMacio([[.13, .42], [.14, .5], [.18, .72], [.15, .98], [0, 1.08]], 32, 24))
  .por('ouro', placaDe((() => { const s = new Shape(); s.moveTo(0, .26); s.bezierCurveTo(.06, .12, .16, 0, .16, -.1); s.absarc(0, -.1, .16, 0, Math.PI, true); s.bezierCurveTo(-.16, 0, -.06, .12, 0, .26); return s; })(), .03, .01, 16), { em: [0, -.62, .5] }), .2, .25), .33, .25), m, [.16, 0, .24]);

const perfume = (m: Materiais) => { const b = new Bancada().por('luz', torno([[0, -.98], [.5, -.98], [.7, -.72], [.72, -.3], [.5, .02], [.24, .1]], 8), { giro: [0, Math.PI / 8, 0] }).por('ouro', torno([[.2, .06], [.24, .08], [.24, .2], [.16, .24], [.13, .34]], 40)).por('ouro', bola(.05), { em: [0, .86, 0] });
  b.por('vidro', torno([[.14, .34], [.26, .52], [.2, .72], [.04, .84]], 8)).por('ouro', aro(.73, .02, 8), { giro: DEITA, em: [0, -.5, 0] });
  b.por('ouro', fio([[.2, .16, 0], [.5, .3, .1], [.78, .16, .12], [.92, -.12, .1]], .026, 30, false, 10)).por('fundo', new SphereGeometry(.17, 24, 18), { em: [.95, -.28, .1], escala: 1 });
  return simples(b, m, [.18, -.1, 0], .06); };

const cabide = (m: Materiais) => { const b = new Bancada().por('ouro', fio([[0, .34, 0], [0, .56, 0], [.18, .7, 0], [.2, .92, 0], [.02, 1.06, 0], [-.18, .94, 0]], .045, 50, false, 14)).por('ouro', bola(.05), { em: [-.18, .94, 0] });
  const s = contorno([[0, .4], [.12, .36], [1.02, -.2], [1.08, -.34], [1, -.42], [.88, -.36], [0, .16], [-.88, -.36], [-1, -.42], [-1.08, -.34], [-1.02, -.2], [-.12, .36]]);
  b.por('madeira', placaDe(s, .13, .045, 12)).por('ouro', haste(.035, 1.8, 16), { giro: [0, 0, Math.PI / 2], em: [0, -.4, 0] }).por('gema', pedraLapidada(.075, .06), { giro: DEITA, em: [0, .26, .065] });
  return simples(b, m, [0, -.35, 0], -.24); };

/** A toalha enrolada, com a barra bordada e a fita. */
const toalha = (m: Materiais) => {
  const b = new Bancada().por('liquido', tornoMacio([[0, -.86], [.5, -.86], [.68, -.82], [.725, -.68], [.72, -.3], [.73, 0], [.72, .3], [.725, .68], [.68, .82], [.5, .86], [0, .86]], 64, 60), { giro: DEITA });
  // O rolo, nas duas pontas: uma volta de pano sobre a outra.
  for (const z of [-.83, .83]) b.por('liquido', fio(Array.from({ length: 90 }, (_, i): [number, number, number] => { const k = i / 89, a = k * 3.1 * VOLTA + 1, r = .05 + k * .59; return [Math.cos(a) * r, Math.sin(a) * r, z]; }), .078, 240, false, 10));
  for (const z of [-.52, .52]) { b.por('pedra', haste(.742, .17, 64), { giro: DEITA, em: [0, 0, z] }); for (const lado of [-1, 1]) b.por('ouro', aro(.744, .017, 64), { em: [0, 0, z + lado * .085] }); }
  b.por('ouro', aro(.755, .036, 64)).por('gema', pedraLapidada(.13, .11), { em: [0, .8, 0] }).por('ouro', aro(.13, .02, 28), { giro: DEITA, em: [0, .78, 0] });
  return simples(b, m, [.3, .72, 0]);
};
/** O chuveiro de ouro: as gotas caem quando ele está em uso. */
function chuveiro(m: Materiais): Ferramenta {
  const grupo = new Group(), dentro = new Group(), agua = new Group(); dentro.rotation.set(.18, -.35, 0); grupo.add(dentro);
  const b = new Bancada().por('ouro', torno([[0, .26], [.62, .26], [.68, .3], [.66, .38], [.3, .52], [.13, .62], [.12, .78]], 64)).por('latao', aro(.67, .03, 64), { giro: DEITA, em: [0, .31, 0] }).por('pedra', torno([[0, .255], [.56, .255], [.56, .24], [0, .24]], 56)).por('ouro', fio([[0, .74, 0], [0, .98, 0], [-.16, 1.12, 0], [-.6, 1.14, 0], [-1, 1.12, 0]], .085, 40, false, 18)).por('gema', pedraLapidada(.1, .1), { em: [0, 1.2, 0] }).por('ouro', torno([[0, -.1], [.2, -.1], [.22, 0], [.14, .06], [0, .06]], 40), { giro: [0, 0, Math.PI / 2], em: [-1, 1.12, 0] });
  for (let i = 0; i < 18; i++) { const a = i * 2.4, r = .1 + Math.sqrt(i / 18) * .44; b.por('ouro', bola(.026), { em: [Math.cos(a) * r, .235, Math.sin(a) * r] }); }
  dentro.add(b.montar(m), agua); const molde = new Bancada().por('prata', tornoMacio([[0, -.09], [.05, -.06], [.055, -.01], [.02, .08], [0, .13]], 16, 14)).montar(m), quedas: { no: Group; de: number }[] = [];
  for (let i = 0; i < 16; i++) { const no = molde.clone(), a = i * 2.4, r = .1 + Math.sqrt(i / 16) * .44; no.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); no.scale.setScalar(.7 + sorte(i) * .5); quedas.push({ no, de: sorte(i + 30) }); agua.add(no); }
  const cair = (t: number) => { for (const { no, de } of quedas) { const k = (t * .55 + de) % 1; no.position.y = .12 - k * k * 1.3; } }; cair(0);
  return { grupo, mover: (t, forca) => cair(t * (1 + forca * .8)) };
}
/** O frasco de um produto, centrado e no tamanho das outras ferramentas; o gesto balança o líquido. */
function doFrasco(tipo: TipoDeFrasco, m: Materiais): Ferramenta {
  const frasco = criarFrasco(tipo, m), grupo = new Group(), dentro = new Group(), escala = Math.min(1.16, 2.2 / (frasco.topo - frasco.pe)); frasco.grupo.position.y = -(frasco.topo + frasco.pe) / 2; dentro.add(frasco.grupo); dentro.scale.setScalar(escala); dentro.rotation.x = .16; grupo.add(dentro);
  return { grupo, mover: (t, forca) => { frasco.onda(Math.sin(t * 5.2) * .2 * forca + Math.sin(t * 1.1) * .02, 0, t); dentro.rotation.z = Math.sin(t * 5.2 - .6) * .07 * forca; }, soltar: frasco.soltar };
}

const FEITAS: Record<Exclude<FerramentaId, FrascoId>, (m: Materiais) => Ferramenta> = { tesoura, navalha, 'pincel-de-barba': pincelDeBarba, pincel: pincelMacio, 'pincel-de-tinta': pincelDeTinta, pote, cera, pinca, esmalte, cortador, barbeador, escova, pente, 'conta-gotas': contaGotas, perfume, cabide, toalha, chuveiro };

const ehFrasco = (id: FerramentaId): id is FrascoId => id.startsWith('frasco-');
/** Monta a ferramenta. Os materiais vêm de `materiaisDoCuidado`. */
export const criarFerramenta = (id: FerramentaId, materiais: Materiais): Ferramenta => ehFrasco(id) ? doFrasco(id.slice(7) as TipoDeFrasco, materiais) : FEITAS[id](materiais);
