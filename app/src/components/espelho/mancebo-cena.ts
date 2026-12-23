/** Os looks, montados: cada combinação vestida num mancebo de madeira e ouro, da cabeça aos pés. Arrastar passa para o próximo, que chega girando. */
import { Group } from 'three';
import { Bancada, aro, bola, fio, haste, pedraLapidada, torno, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import type { AmpulhetaEmCena, LookEmCena } from '@/components/foco/cena-comum';
import { TIPOS_DE_ROUPA, lugarNoLook, type LugarNoLook, type TipoDeRoupa } from '@/lib/espelho/roupas';
import type { ElementId } from '@/types';
import { balancar, criarCamarim, pendulo, type Pendulo } from './camarim';
import type { RoupaViva } from './roupas';

const CHAO = -2.16, PASSO = 1.85, VOLTA = Math.PI * 2;
interface Pose { em: readonly [number, number, number]; escala: number }
const POSES: Record<Exclude<LugarNoLook, 'lado'>, Pose> = { corpo: { em: [0, .34, 0], escala: .96 }, casaco: { em: [0, .35, .01], escala: 1.03 }, pernas: { em: [0, -.96, 0], escala: .84 }, pes: { em: [.02, CHAO + .1, .42], escala: 1 }, cabeca: { em: [0, 1.96, .02], escala: .92 }, pescoco: { em: [0, .52, .2], escala: .74 } };
/** O chão da bandeja de cada calçado, para o solado encostar no piso do mancebo. */
const SOLA: Partial<Record<TipoDeRoupa, number>> = { tenis: .72, bota: .86 };
interface Vestido { grupo: Group; roupas: RoupaViva[]; assinatura: string; p: Pendulo; x: number; vx: number; medalha: Group }

export function montarMancebo(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  const camarim = criarCamarim(canvas, elemento, { altura: 4.42, largura: 3.6, meio: -.12, chao: CHAO - .12, teto: 1.98 }); if (!camarim) return null;
  const { cena, materiais, atelie, grupos, u } = camarim;
  // O mancebo: o pé torneado, a coluna, os ombros e o pináculo com a pedra.
  const b = new Bancada(); b.por('madeira', torno([[0, CHAO - .12], [.78, CHAO - .12], [.8, CHAO - .06], [.76, CHAO], [0, CHAO + .01]], 64)).por('ouro', aro(.78, .022, 72), { giro: [Math.PI / 2, 0, 0], em: [0, CHAO - .02, 0] })
    .por('madeira', tornoMacio([[.1, CHAO], [.07, CHAO + .3], [.045, CHAO + .6], [.05, -.4], [.045, 1.1], [.05, 1.3]] as P2[], 24, 30)).por('ouro', aro(.075, .02, 28), { giro: [Math.PI / 2, 0, 0], em: [0, CHAO + .32, 0] }).por('madeira', fio([[-.44, 1.03, 0], [-.3, 1.13, 0], [0, 1.24, 0], [.3, 1.13, 0], [.44, 1.03, 0]], .05, 40, false, 12))
    .por('ouro', tornoMacio([[.05, 1.28], [.09, 1.34], [.05, 1.4], [.03, 1.46]] as P2[], 28, 20)).por('gema', pedraLapidada(.075, .14), { em: [0, 1.52, 0] });
  for (const l of [1, -1]) b.por('ouro', bola(.055), { em: [l * .45, 1.02, 0] });
  const molde = b.montar(materiais); grupos.push(molde);
  // O braço de ouro de onde pende o que se leva na mão.
  const braco = new Bancada(); for (const l of [1, -1]) braco.por('ouro', fio([[0, 1.18, -.12], [l * .5, 1.3, -.1], [l * .92, 1.22, 0], [l * 1.0, 1.08, .04], [l * 1.04, 1.16, .05]], .022, 50, false, 9)); const bracos = braco.montar(materiais); grupos.push(bracos);
  const medalha = new Bancada().por('ouro', haste(.13, .035, 32), { giro: [Math.PI / 2, 0, 0] }).por('gema', pedraLapidada(.07, .06), { giro: [Math.PI / 2, 0, 0], em: [0, 0, .02] }).montar(materiais); grupos.push(medalha);

  const vestidos = new Map<string, Vestido>();
  const despir = (id: string, item: Vestido) => { cena.remove(item.grupo); item.roupas.forEach(roupa => roupa.soltar()); vestidos.delete(id); };
  const vestir = (look: LookEmCena, x: number): Vestido => {
    const assinatura = look.pecas.map(peca => `${peca.id}${peca.tipo}${peca.cor}`).join(), antes = vestidos.get(look.id); if (antes?.assinatura === assinatura) return antes; if (antes) despir(look.id, antes);
    const grupo = new Group(), roupas: RoupaViva[] = [], ocupado = new Set<LugarNoLook>(); let lados = 0; grupo.add(molde.clone());
    const casaco = look.pecas.some(peca => ['agasalho', 'jaqueta', 'moletom'].includes(peca.tipo));
    for (const peca of look.pecas) {
      const tipo = TIPOS_DE_ROUPA.find(item => item === peca.tipo) ?? 'dobrada', lugar = lugarNoLook(tipo), solto = lugar === 'lado' || ocupado.has(lugar);
      if (solto) { if (lados > 1) continue; const roupa = atelie.criar(tipo, peca.cor), l = lados ? -1 : 1; if (!lados) grupo.add(bracos.clone()); roupa.grupo.scale.setScalar(.46); roupa.grupo.position.set(l * 1.02, 1.12 - 1.42 * .46, .08); roupas.push(roupa); grupo.add(roupa.grupo); lados++; continue; }
      const roupa = atelie.criar(tipo, peca.cor, true), { em, escala } = POSES[lugar], g = roupa.grupo; g.scale.set(escala * (lugar === 'corpo' && casaco ? .9 : 1), escala, escala * (lugar === 'corpo' && casaco ? .92 : 1)); g.position.set(em[0], em[1] + (SOLA[tipo] ?? 0) - (lugar === 'pes' ? .1 : 0) + (tipo === 'saia' || tipo === 'short' ? .13 : 0), em[2]); ocupado.add(lugar); roupas.push(roupa); grupo.add(g);
    }
    const dela = medalha.clone(); dela.position.set(-.3, .72, .36); grupo.add(dela); const sombra = camarim.sombra(2.6, 1.5); sombra.rotation.x = -Math.PI / 2; sombra.position.set(.1, CHAO - .1, .1); grupo.add(sombra);
    const novo: Vestido = { grupo, roupas, assinatura, p: pendulo(), x, vx: 0, medalha: dela }; vestidos.set(look.id, novo); cena.add(grupo); return novo;
  };

  let onde = NaN, giraEm = 9;
  return {
    medir: camarim.medir,
    virar: aoChegar => { giraEm = 0; aoChegar?.(); },
    rajada: quanto => { camarim.faisca(quanto); giraEm = 0; },
    desenhar: (dt, _giro, estado) => {
      const parada = dt === 0, lista = estado.guarda?.looks ?? [], alvo = estado.guarda?.onde.current ?? 0; if (Number.isNaN(onde) || parada) onde = alvo; onde += (alvo - onde) * (1 - Math.exp(-dt * 7)); giraEm += dt;
      const t = u.uT.value, vivos = new Set<string>();
      lista.forEach((look, i) => {
        const longe = i - onde; const perto = Math.abs(longe); if (perto > 2.02) return;
        const x = longe * PASSO, item = vestir(look, x), volta = giraEm < 1.8 && perto < .5 ? (1 - Math.pow(1 - giraEm / 1.8, 3)) * VOLTA : 0; vivos.add(look.id); item.grupo.visible = true;
        const vx = dt ? (x - item.x) / dt : 0, ax = dt ? Math.max(-60, Math.min(60, (vx - item.vx) / dt)) * .07 : 0; item.x = x; item.vx = vx;
        const giro = longe * -.75 + (parada ? .18 : Math.sin(t * .5) * .42 * (1 - Math.min(1, perto) * .7)) + volta, c = Math.cos(giro), s = Math.sin(giro); balancar(item.p, ax * c + Math.sin(t * .8) * .12, ax * s, dt);
        const tamanho = 1 - Math.min(1, perto) * .2; item.grupo.position.set(x, CHAO * (1 - tamanho), -.25 * Math.min(1, perto)); item.grupo.scale.setScalar(tamanho); item.grupo.rotation.y = giro; item.medalha.visible = look.hoje;
        for (const roupa of item.roupas) roupa.balancar(item.p.x * .5, item.p.z * .5, t);
      });
      for (const [id, item] of vestidos) if (!vivos.has(id)) { if (lista.some(look => look.id === id)) item.grupo.visible = false; else despir(id, item); }
      camarim.pintar(dt);
    },
    soltar: () => { for (const [id, item] of [...vestidos]) despir(id, item); camarim.soltar(); },
  };
}
