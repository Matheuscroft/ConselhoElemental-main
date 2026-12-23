/**
 * O guarda-roupa vivo: as peças da pessoa penduradas num varão de ouro. A da frente encara quem olha e as vizinhas ficam de lado, como
 * num armário cheio. O pano balança com o arraste; a peça esquecida perde a cor e ganha a visita de uma mariposa de luz.
 */
import { BufferAttribute, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry } from 'three';
import { Bancada, aro, bola, fio, haste, pedraLapidada, placaDe } from '@/components/reliquias/oficina';
import type { AmpulhetaEmCena, RoupaEmCena } from '@/components/foco/cena-comum';
import { TIPOS_DE_ROUPA } from '@/lib/espelho/roupas';
import type { ElementId } from '@/types';
import { balancar, criarCamarim, pendulo, type Pendulo } from './camarim';
import type { RoupaViva } from './roupas';

const VARAO = 1.41, LADOS = 5, VOLTA = Math.PI * 2, DEITA = [Math.PI / 2, 0, 0] as const;
interface Cabide { roupa: RoupaViva; cor: string; p: Pendulo; x: number; vx: number; giro: number; vg: number; sono: number; medalha: Group; papel: Group }
const tipoCerto = (tipo: string) => TIPOS_DE_ROUPA.find(item => item === tipo) ?? 'dobrada';

export function montarGuardaRoupa(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  const camarim = criarCamarim(canvas, elemento, { altura: 3.42, largura: 3.1, meio: .1, chao: -1.46, teto: 1.62 }); if (!camarim) return null;
  const { cena, materiais, atelie, grupos, usados, u } = camarim;
  const varao = new Bancada().por('ouro', haste(.042, 9, 20), { giro: [0, 0, Math.PI / 2], em: [0, VARAO, 0] }).montar(materiais); cena.add(varao); grupos.push(varao);
  // "Usei hoje": uma medalha de ouro no pescoço do cabide. "Mandei cuidar": um bilhete de papel.
  const medalha = new Bancada().por('ouro', haste(.11, .03, 32), { giro: DEITA }).por('gema', pedraLapidada(.06, .05), { giro: DEITA, em: [0, 0, .02] }).por('latao', aro(.11, .014, 40), { em: [0, 0, .01] }).por('latao', fio([[0, .11, 0], [.03, .2, -.02], [0, .28, -.04]], .009, 14, false, 6)).montar(materiais); grupos.push(medalha);
  const folha = new Shape(); folha.moveTo(-.12, -.34); folha.lineTo(.12, -.34); folha.lineTo(.12, -.04); folha.lineTo(.05, .04); folha.lineTo(-.05, .04); folha.lineTo(-.12, -.04); folha.closePath();
  const papel = new Bancada().por('liquido', placaDe(folha, .016, .004, 3)).por('ouro', aro(.022, .009, 18), { em: [0, 0, .012] }).por('latao', fio([[0, 0, 0], [-.03, .12, -.04], [-.08, .2, -.1]], .007, 14, false, 6)); for (const y of [-.12, -.19, -.26]) papel.por('fundo', haste(.006, .15, 6), { giro: [0, 0, Math.PI / 2], em: [0, y, .01] }); const bilhete = papel.montar(materiais); grupos.push(bilhete);
  // A mariposa: quatro asas que clareiam para a ponta, e um halo.
  const cima = new Shape(); cima.moveTo(.006, .01); cima.bezierCurveTo(.03, .09, .1, .16, .17, .15); cima.bezierCurveTo(.185, .09, .15, .02, .1, -.005); cima.bezierCurveTo(.06, -.02, .02, -.005, .006, .01);
  const baixo = new Shape(); baixo.moveTo(.006, 0); baixo.bezierCurveTo(.05, -.01, .1, -.02, .115, -.06); baixo.bezierCurveTo(.11, -.1, .07, -.13, .055, -.12); baixo.bezierCurveTo(.03, -.09, .01, -.04, .006, 0);
  const desenho = new ShapeGeometry([cima, baixo], 10), pontos = desenho.getAttribute('position'), tintas = new Float32Array(pontos.count * 3), dentro = new Color('#7a3d0c'), fora = new Color('#ffe9b4'), tinta = new Color();
  for (let i = 0; i < pontos.count; i++) tinta.copy(dentro).lerp(fora, Math.min(1, Math.hypot(pontos.getX(i), pontos.getY(i)) * 6.5)).toArray(tintas, i * 3); desenho.setAttribute('color', new BufferAttribute(tintas, 3));
  const luz = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, opacity: 0 }), escura = new MeshBasicMaterial({ color: '#3a1c08', transparent: true, opacity: 0 }), corpo = bola(.013).scale(.8, 3.4, .8), mariposa = new Group(), asas = [1, -1].map(lado => { const dono = new Group(); dono.scale.x = lado; dono.add(new Mesh(desenho, luz)); mariposa.add(dono); return dono; }); mariposa.add(new Mesh(corpo, escura)); mariposa.scale.setScalar(1.15); cena.add(mariposa); usados.push(luz, escura, desenho, corpo);
  const halo = camarim.halo('#ff9d3a', .62, .3); mariposa.add(halo);

  const cabides = new Map<string, Cabide>();
  const tirar = (id: string, item: Cabide) => { cena.remove(item.roupa.grupo); item.roupa.soltar(); cabides.delete(id); };
  const por = (peca: RoupaEmCena, x: number, giro: number): Cabide => {
    const tipo = tipoCerto(peca.tipo), antes = cabides.get(peca.id); if (antes?.roupa.tipo === tipo) return antes; if (antes) tirar(peca.id, antes);
    const roupa = atelie.criar(tipo, peca.cor), dela = medalha.clone(), nota = bilhete.clone(), sombra = camarim.sombra(1.9, 3); dela.position.set(0, .72, .3); nota.position.set(.3, .5, .34); sombra.position.set(.1, -.1, -.6); sombra.renderOrder = -1; roupa.grupo.add(dela, nota);
    const novo: Cabide = { roupa, cor: peca.cor, p: pendulo(), x, vx: 0, giro, vg: 0, sono: peca.parada ? 1 : 0, medalha: dela, papel: nota }; cabides.set(peca.id, novo); cena.add(roupa.grupo); return novo;
  };
  const fundo = camarim.sombra(2.3, 3.4); fundo.position.set(.12, -.05, -.8); cena.add(fundo);

  let onde = NaN, giraEm = 9, asaT = 0, aquecendo = 0;
  return {
    medir: camarim.medir,
    virar: aoChegar => { giraEm = 0; aoChegar?.(); },
    rajada: quanto => { camarim.faisca(quanto); giraEm = 0; },
    desenhar: (dt, _giro, estado) => {
      const parada = dt === 0, lista = estado.guarda?.pecas ?? [], alvo = estado.guarda?.onde.current ?? 0, ir = (de: number, para: number, r: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * r));
      if (Number.isNaN(onde)) onde = alvo; onde = ir(onde, alvo, 9); giraEm += dt; const t = u.uT.value, vivos = new Set<string>(); let sonoDaFrente = 0;
      lista.forEach((peca, i) => {
        const longe = i - onde; if (Math.abs(longe) > LADOS) return;
        const lado = Math.sign(longe), k = Math.min(1, Math.abs(longe)), curva = k * k * (3 - 2 * k), alem = Math.max(0, Math.abs(longe) - 1), x = lado * (curva * 1.02 + alem * .33);
        const volta = giraEm < 1.7 ? (1 - Math.pow(1 - giraEm / 1.7, 3)) * VOLTA * (1 - curva) : 0, giro = lado * curva * -1.12 + (parada ? 0 : Math.sin(t * .55 + i) * .1 * (1 - curva)) + volta;
        const item = por(peca, x, giro), { roupa } = item; vivos.add(peca.id); roupa.grupo.visible = true;
        if (item.cor !== peca.cor) { item.cor = peca.cor; roupa.pintar(peca.cor); }
        if (dt) { const vx = (x - item.x) / dt, vg = (giro - item.giro) / dt; const ax = Math.max(-60, Math.min(60, (vx - item.vx) / dt)) * .16, az = Math.max(-60, Math.min(60, (vg - item.vg) / dt)) * .035; item.vx = vx; item.vg = vg; const c = Math.cos(giro), s = Math.sin(giro); balancar(item.p, ax * c + Math.sin(t * .9 + i * 2) * .22, ax * s + az, dt); } else balancar(item.p, 0, 0, 0);
        item.x = x; item.giro = giro; item.sono = ir(item.sono, peca.parada ? 1 : 0, 2.2); roupa.adormecer(item.sono); roupa.balancar(item.p.x, item.p.z, t);
        roupa.grupo.position.set(x, 0, (1 - curva) * .34 - alem * .02); roupa.grupo.rotation.y = giro; if (roupa.gancho) roupa.gancho.rotation.y = Math.PI / 2 - giro;
        roupa.grupo.position.y = VARAO * (1 - (1 + (1 - curva) * .04)); roupa.grupo.scale.setScalar(1 + (1 - curva) * .04);
        item.medalha.visible = peca.hoje; item.papel.visible = peca.cuidando; item.medalha.rotation.z = item.p.x * 1.2; item.papel.rotation.z = item.p.x * 1.6 + (parada ? 0 : Math.sin(t * 1.4 + i) * .05);
        if (k < .5) sonoDaFrente = item.sono;
      });
      for (const [id, item] of cabides) if (!vivos.has(id)) { if (lista.some(peca => peca.id === id)) item.roupa.grupo.visible = false; else tirar(id, item); }
      // Um molde por vez, com a cena já na tela.
      if (dt && ++aquecendo % 6 === 0) lista.some(peca => atelie.aquecer(tipoCerto(peca.tipo)));
      // Ela dá voltas perto da peça esquecida e pousa de vez em quando.
      asaT += dt; const pousa = Math.max(0, Math.sin(asaT * .32)) ** 6, bate = parada ? .5 : Math.abs(Math.sin(asaT * (15 - pousa * 12.5))); luz.opacity = ir(luz.opacity, sonoDaFrente > .5 ? .95 : 0, 2.5); escura.opacity = luz.opacity; halo.scale.setScalar(.62 * luz.opacity); mariposa.visible = luz.opacity > .02;
      mariposa.position.set(.34 + Math.sin(asaT * .9) * .55 * (1 - pousa), .42 + Math.sin(asaT * 1.7) * .3 * (1 - pousa) + Math.sin(asaT * 5) * .03 * (1 - pousa), .8 + Math.cos(asaT * .9) * .25); mariposa.rotation.set(.35, Math.cos(asaT * .9) * -.7, Math.sin(asaT * 1.3) * .4); asas.forEach((dono, i) => { dono.rotation.y = (i ? 1 : -1) * bate * 1.15; });
      camarim.pintar(dt);
    },
    soltar: () => { for (const [id, item] of [...cabides]) tirar(id, item); camarim.soltar(); },
  };
}
