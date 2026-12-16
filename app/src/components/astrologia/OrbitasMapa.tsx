import { useId, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { GLIFOS_SIGNO, SIGNOS_CEU } from '@/components/elemental/glifos-ceu';
import { lunarDiscPath, lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { ASTROS, nomeDoAstro, type AstroId } from '@/lib/astrologia/astros';
import {
  amostra, ANO_MS, elongacaoDaLua, emVoltaDoSol, orbitaDe, PLANETAS, vistoDaTerra, VOLTA_EM_DIAS,
  type CorpoEmOrbita, type NoSol,
} from '@/lib/astrologia/orbitas';
import { diferenca, elementoDoSigno, indiceDoSigno, SIGNOS } from '@/lib/astrologia/zodiaco';
import { caminho, comprimidaDaTerra, comprimidaDoSol, polar, posicionarNomes, umaCasa, type Marca, type Ponto } from './orbitas-geometria';

export type Foco = AstroId | 'geral';
export type Vista = 'sol' | 'terra';
export type Escala = 'comprimida' | 'real';

const DIA_MS = 86_400_000;
type Desenhado = AstroId | 'terra';

const CORES: Record<Desenhado, string> = {
  sol: '#f3cf73', lua: '#d9d7d0', terra: '#6ba3d6', mercurio: '#b9a998', venus: '#ead6a6', marte: '#d4704b',
  jupiter: '#d9ab7d', saturno: '#dfc78d', urano: '#93cfd3', netuno: '#6d8fe0', plutao: '#cbb7a3',
};
const RAIOS: Record<Desenhado, number> = { sol: 13, lua: 6, terra: 6, mercurio: 4, venus: 6, marte: 5, jupiter: 10, saturno: 8, urano: 7, netuno: 7, plutao: 4 };
const nomeDe = (id: Desenhado) => id === 'terra' ? 'Terra' : nomeDoAstro(id);
/** Visto da Terra: quantos anos de caminho mostrar, e de quantos em quantos dias há um ponto. */
const CAMINHO: Record<Exclude<AstroId, 'lua'>, { anos: number; passo: number }> = {
  sol: { anos: 1, passo: 4 }, mercurio: { anos: 1, passo: 1.5 }, venus: { anos: 8, passo: 4 }, marte: { anos: 15, passo: 5 },
  jupiter: { anos: 12, passo: 8 }, saturno: { anos: 30, passo: 10 }, urano: { anos: 84, passo: 15 }, netuno: { anos: 165, passo: 20 }, plutao: { anos: 248, passo: 25 },
};

const linha = (chave: string, pontos: readonly Ponto[], cor: string, espessura: number, opacidade: number, tracejado?: string) =>
  <path key={chave} d={caminho(pontos)} fill="none" stroke={cor} strokeWidth={espessura} strokeLinecap="round" strokeLinejoin="round" opacity={opacidade} strokeDasharray={tracejado} />;

const simbolo = (signo: number, [x, y]: Ponto, tamanho: number, classe: string) =>
  <path d={GLIFOS_SIGNO[SIGNOS_CEU[signo]].traco} className={classe} transform={`translate(${umaCasa(x - tamanho / 2)} ${umaCasa(y - tamanho / 2)}) scale(${tamanho / 24})`} />;

/** As estrelas do fundo, sempre nos mesmos lugares. */
function estrelasDoFundo(largura: number, altura: number) {
  let semente = 7;
  const sorte = () => (semente = semente * 16807 % 2147483647) / 2147483647;
  return <g className="orb-estrelas">{Array.from({ length: 90 }, (_, i) => <circle key={i} cx={umaCasa(sorte() * largura)} cy={umaCasa(sorte() * altura)} r={umaCasa(.4 + sorte() * .8)} opacity={umaCasa(.15 + sorte() * .45)} />)}</g>;
}

/** Um astro com o lado escuro virado para longe do Sol, que está em `sol`. */
function Corpo({ id, em: [x, y], raio: r, sol, brilho }: { id: Desenhado; em: Ponto; raio: number; sol?: Ponto; brilho?: string }) {
  if (id === 'sol') return <><circle cx={x} cy={y} r={r * 3} fill={`url(#${brilho})`} /><circle cx={x} cy={y} r={r} fill={CORES.sol} /></>;
  const angulo = sol ? Math.atan2(sol[1] - y, sol[0] - x) * 180 / Math.PI : 0;
  return <g transform={`translate(${umaCasa(x)} ${umaCasa(y)})`}>
    {id === 'saturno' && <ellipse rx={r * 1.9} ry={r * .6} transform="rotate(-18)" fill="none" stroke={CORES.saturno} strokeWidth={r * .25} opacity=".75" />}
    <circle r={r} fill={CORES[id]} />
    {id === 'jupiter' && <path d={`M${-r * .94} ${-r * .34}H${r * .94}M${-r * .94} ${r * .34}H${r * .94}`} stroke="#9c6b45" strokeWidth={r * .22} opacity=".7" />}
    {sol && <path className="orb-sombra" d={`M0 ${-r}A${r} ${r} 0 0 0 0 ${r}Z`} transform={`rotate(${umaCasa(angulo)})`} />}
  </g>;
}

/** A Lua com a fase que se vê da Terra, o mesmo desenho do disco da leitura. */
function LuaComFase({ em: [x, y], raio, quando, sul }: { em: Ponto; raio: number; quando: number; sul: boolean }) {
  const { phaseAngle, waxing } = lunarSnapshot(new Date(quando));
  return <g className="orb-lua" transform={`translate(${umaCasa(x)} ${umaCasa(y)}) scale(${raio / 48}) rotate(${sul ? 180 : 0}) translate(-50 -50)`}>
    <circle cx="50" cy="50" r="48" />
    <path d={lunarDiscPath(phaseAngle)} transform={waxing ? undefined : 'translate(100 0) scale(-1 1)'} />
  </g>;
}

interface Props {
  foco: Foco;
  vista: Vista;
  escala: Escala;
  quando: number;
  /** O centro do período da barra: o caminho visto da Terra se desenha em volta dele. */
  ancora: number;
  largura: number;
  altura: number;
  retrogrado: (id: AstroId) => boolean;
  hemisferioSul: boolean;
  descricao: string;
  onEscolher: (id: AstroId) => void;
}

interface Alvo extends Marca { cor?: 'retro' | 'ouro' | 'apagada' }
interface Cena {
  desenho: ReactNode;
  marcas: Alvo[];
  /** Nomes de apoio (as fases da Lua): só entram onde não encostam no nome de um astro. */
  apoio?: { nome: string; x: number; y: number }[];
}

/**
 * O mapa das órbitas. É a vista de relance: o que ele mostra está escrito na leitura ao lado, que é o caminho do
 * teclado e do leitor de tela. Por isso o toque aqui é só um atalho.
 */
export function OrbitasMapa(props: Props) {
  const { foco, vista, escala, quando, ancora, largura: W, altura: H, retrogrado, hemisferioSul, descricao, onEscolher } = props;
  const brilho = useId();
  const centro: Ponto = [W / 2, H / 2];
  const fora = Math.min(W, H) / 2 - 8;
  const estreito = W < 500;
  const [lados] = useState(() => new Map<string, number>());
  const estrelas = useMemo(() => estrelasDoFundo(W, H), [W, H]);

  /** O anel dos signos, com a Terra no centro. */
  const anel = (marcado: number) => Array.from({ length: 12 }, (_, i) => {
    const R = fora, r = fora - 30;
    const [a, b, c, d] = [polar(centro, i * 30, R), polar(centro, i * 30 + 30, R), polar(centro, i * 30 + 30, r), polar(centro, i * 30, r)].map(p => p.map(umaCasa).join(' '));
    return <g key={i} data-marcado={i === marcado || undefined}>
      <path className="orb-signo" data-elemento={elementoDoSigno(i)} d={`M${a}A${R} ${R} 0 0 0 ${b}L${c}A${r} ${r} 0 0 1 ${d}Z`} />
      {simbolo(i, polar(centro, i * 30 + 15, R - 15), 18, 'orb-glifo')}
    </g>;
  });

  /** A linha da Terra até o anel, na direção do astro. */
  const mira = (longitude: number) => {
    const p = polar(centro, longitude, fora - 30);
    return <><path className="orb-mira" d={caminho([centro, p])} /><circle className="orb-ouro" cx={p[0]} cy={p[1]} r="4" /></>;
  };

  /* As órbitas e os caminhos só se refazem quando muda o astro, a vista ou o tamanho, nunca a cada passo do tempo. */
  const fundoDoSol = useMemo(() => {
    if (vista !== 'sol' || foco === 'lua') return null;
    const geral = foco === 'geral';
    const eu: Exclude<CorpoEmOrbita, 'sol' | 'lua'> | null = geral ? null : foco === 'sol' ? 'terra' : foco;
    const raio = fora - (geral ? 4 : estreito ? 50 : 64);
    const maximo = eu ? Math.max(orbitaDe(eu).maximo, orbitaDe('terra').maximo) : 49.6;
    const real = !geral || escala === 'real';
    const projeta = (p: NoSol): Ponto => {
      const k = real ? raio / maximo : comprimidaDoSol(p.distancia) * raio / Math.hypot(p.x, p.y);
      return [W / 2 - p.x * k, H / 2 + p.y * k];
    };
    const corpos = (['terra', ...PLANETAS] as Exclude<CorpoEmOrbita, 'sol' | 'lua'>[])
      .filter(id => geral || id === eu || orbitaDe(id).maximo < maximo * 1.12);
    const orbitas = corpos.map(id => linha(id, orbitaDe(id).pontos.map(projeta), id === eu ? 'var(--latao)' : CORES[id], id === eu ? 1.4 : 1, id === eu ? .75 : geral ? .42 : .24));
    return { geral, eu, real, projeta, corpos, orbitas };
  }, [vista, foco, escala, W, H, fora, estreito]);

  const longo = foco !== 'geral' && foco !== 'lua' ? CAMINHO[foco] : null;
  const primeiro = longo ? Math.floor((ancora - longo.anos * ANO_MS / 2) / DIA_MS / longo.passo) : 0;
  const fundoDaTerra = useMemo(() => {
    if (vista !== 'terra' || !longo || foco === 'geral' || foco === 'lua') return null;
    const n = Math.ceil(longo.anos * ANO_MS / DIA_MS / longo.passo);
    const amostras = Array.from({ length: n + 1 }, (_, i) => amostra(foco, primeiro + i, longo.passo));
    const porUnidade = (fora - 44) / (Math.max(...amostras.map(a => a.distancia)) * 1.01);
    const ponto = (a: { longitude: number; distancia: number }) => polar([W / 2, H / 2], a.longitude, a.distancia * porUnidade);
    const partes: ReactNode[] = [];
    let atual: Ponto[] = [];
    let atras: boolean | null = null;
    const fecha = () => {
      if (atual.length > 1) partes.push(linha(String(partes.length), atual, atras ? 'var(--orb-retro)' : 'var(--latao)', atras ? 1.6 : 1, atras ? .8 : longo.anos > 60 ? .35 : .5));
    };
    for (let i = 1; i < amostras.length; i += 1) {
      const agoraAtras = foco !== 'sol' && diferenca(amostras[i].longitude, amostras[i - 1].longitude) < 0;
      if (agoraAtras !== atras) { fecha(); atual = [ponto(amostras[i - 1])]; atras = agoraAtras; }
      atual.push(ponto(amostras[i]));
    }
    fecha();
    return { ponto, porUnidade, partes };
  }, [vista, foco, longo, primeiro, fora, W, H]);

  function cenaDoSol(): Cena {
    const { geral, eu, real, projeta, corpos, orbitas } = fundoDoSol!;
    /* O rastro é o pedaço da volta percorrido até a data. */
    const rastro = (id: Exclude<CorpoEmOrbita, 'sol' | 'lua'>, fracao: number) =>
      linha(`r-${id}`, Array.from({ length: 25 }, (_, i) => projeta(emVoltaDoSol(id, quando - (1 - i / 24) * fracao * VOLTA_EM_DIAS[id] * DIA_MS))),
        CORES[id], id === eu ? 3.5 : 2, id === eu ? .9 : .6);
    const onde = new Map(corpos.map(id => [id, projeta(emVoltaDoSol(id, quando))]));
    const terra = onde.get('terra')!;

    let apontado: { desenho: ReactNode; marca: Alvo } | null = null;
    if (!geral && foco !== 'geral') {
      // Sai da Terra, passa pelo astro e aponta o signo. Aqui não há anel: ele mostraria o signo errado.
      const alvo = foco === 'sol' ? centro : onde.get(foco as Exclude<CorpoEmOrbita, 'sol' | 'lua'>)!;
      const m = Math.hypot(alvo[0] - terra[0], alvo[1] - terra[1]) || 1;
      const u = [(alvo[0] - terra[0]) / m, (alvo[1] - terra[1]) / m];
      const R = fora - 16;
      const a = [terra[0] - centro[0], terra[1] - centro[1]];
      const q = a[0] * u[0] + a[1] * u[1];
      const k = -q + Math.sqrt(Math.max(0, q * q - (a[0] * a[0] + a[1] * a[1]) + R * R));
      const fim: Ponto = [terra[0] + u[0] * k, terra[1] + u[1] * k];
      const signo = indiceDoSigno(vistoDaTerra(foco, quando).longitude);
      apontado = {
        desenho: <><path className="orb-mira" d={caminho([terra, fim])} /><circle className="orb-selo" cx={fim[0]} cy={fim[1]} r="15" />{simbolo(signo, fim, 18, 'orb-glifo')}</>,
        marca: { id: 'signo', x: fim[0], y: fim[1], r: 15, nome: SIGNOS[signo], cor: 'ouro' },
      };
    }

    const distTerra = Math.hypot(terra[0] - centro[0], terra[1] - centro[1]);
    const raioDoSol = geral ? (real ? 3 : estreito ? 7 : 11) : Math.min(13, Math.max(4, distTerra * .4));
    const marcas: Alvo[] = [];
    const desenhos: ReactNode[] = [];
    for (const id of corpos) {
      const em = onde.get(id)!;
      const perto = Math.hypot(em[0] - centro[0], em[1] - centro[1]);
      const r = id === eu ? RAIOS[id] * 1.25 : geral ? RAIOS[id] * (real && perto < 40 ? .35 : estreito ? .8 : 1) : id === 'terra' ? Math.min(6, Math.max(2.5, perto / 5)) : 0;
      if (!r) continue;
      desenhos.push(<Corpo key={id} id={id} em={em} raio={r} sol={centro} />);
      marcas.push({ id, x: em[0], y: em[1], r, nome: geral && real && perto < 40 ? undefined : nomeDe(id), cor: id !== 'terra' && retrogrado(id) ? 'retro' : undefined });
    }
    marcas.sort((a, b) => Number(b.id === eu) - Number(a.id === eu));
    marcas.push({ id: 'sol', x: centro[0], y: centro[1], r: raioDoSol, nome: geral && (real || estreito) ? undefined : 'Sol' });
    if (apontado) marcas.push(apontado.marca);
    return {
      desenho: <>{orbitas}{geral ? corpos.map(id => rastro(id, .06)) : <>{rastro(eu!, .12)}{eu !== 'terra' && rastro('terra', .12)}</>}{apontado?.desenho}<Corpo id="sol" em={centro} raio={raioDoSol} brilho={brilho} />{desenhos}</>,
      marcas,
    };
  }

  function cenaGeralDaTerra(): Cena {
    const ri = fora - 30;
    const posicoes = ASTROS.map(({ id }) => {
      const v = vistoDaTerra(id, quando);
      return { id, longitude: v.longitude, raio: id === 'lua' ? ri * .085 + 6 : ri * comprimidaDaTerra(v.distancia) };
    });
    // Os últimos quatro meses de cada um.
    const k0 = Math.floor(quando / DIA_MS / 5);
    const rastros = posicoes.filter(p => p.id !== 'lua').map(p => <g key={p.id}>
      {linha('r', [...Array.from({ length: 25 }, (_, i) => { const a = amostra(p.id, k0 - 24 + i, 5); return polar(centro, a.longitude, ri * comprimidaDaTerra(a.distancia)); }), polar(centro, p.longitude, p.raio)], CORES[p.id], 2, .5)}
      {linha('m', [polar(centro, p.longitude, ri), polar(centro, p.longitude, ri - 8)], CORES[p.id], 2.5, 1)}
    </g>);
    const sol = polar(centro, posicoes[0].longitude, posicoes[0].raio);
    const marcas: Alvo[] = posicoes.map(p => {
      const [x, y] = polar(centro, p.longitude, p.raio);
      return { id: p.id, x, y, r: RAIOS[p.id] * (estreito ? .75 : 1), nome: nomeDoAstro(p.id), cor: retrogrado(p.id) ? 'retro' : undefined };
    });
    return {
      desenho: <>{anel(-1)}{rastros}<Corpo id="terra" em={centro} raio={estreito ? 7 : 9} sol={sol} />
        {marcas.map(m => <Corpo key={m.id} id={m.id as AstroId} em={[m.x, m.y]} raio={m.r} sol={m.id === 'sol' ? undefined : sol} brilho={brilho} />)}</>,
      marcas: [...marcas, { id: 'terra', x: centro[0], y: centro[1], r: 9 }],
    };
  }

  function cenaDeUmNaTerra(id: Exclude<AstroId, 'lua'>): Cena {
    const { ponto, porUnidade, partes } = fundoDaTerra!;
    const { anos, passo } = CAMINHO[id];
    const agora = vistoDaTerra(id, quando);
    const kt = Math.floor(quando / DIA_MS / passo);
    const atras = Math.ceil((anos > 20 ? 500 : anos > 1 ? 200 : 60) / passo);
    const em = ponto(agora);
    const percorrido = [...Array.from({ length: atras + 1 }, (_, i) => ponto(amostra(id, kt - atras + i, passo))), em];
    const doSol = vistoDaTerra('sol', quando);
    const sol = polar(centro, doSol.longitude, doSol.distancia * porUnidade);
    const solNoDesenho = doSol.distancia * porUnidade;
    const raio = RAIOS[id] * 1.25;
    const raioDoSol = Math.min(13, Math.max(4, solNoDesenho / 4));
    const marcas: Alvo[] = [
      { id, x: em[0], y: em[1], r: raio, nome: nomeDoAstro(id), cor: retrogrado(id) ? 'retro' : undefined },
      { id: 'terra', x: centro[0], y: centro[1], r: 7, nome: 'Terra' },
      ...(id === 'sol' ? [] : [{ id: 'sol', x: sol[0], y: sol[1], r: raioDoSol, nome: 'Sol' }]),
    ];
    return {
      desenho: <>{anel(indiceDoSigno(agora.longitude))}{partes}{linha('percorrido', percorrido, CORES[id], 3.5, .9)}{mira(agora.longitude)}
        {id !== 'sol' && <Corpo id="sol" em={sol} raio={raioDoSol} brilho={brilho} />}
        <Corpo id="terra" em={centro} raio={id !== 'sol' && solNoDesenho < 22 ? 4 : 7} sol={sol} />
        <Corpo id={id} em={em} raio={raio} sol={id === 'sol' ? undefined : sol} brilho={brilho} /></>,
      marcas,
    };
  }

  function cenaDaLua(): Cena {
    const ri = fora - 30;
    const lua = vistoDaTerra('lua', quando);
    const doSol = vistoDaTerra('sol', quando).longitude;
    const borda = ri - 62;
    const ponto = (a: { longitude: number; distancia: number }) => polar(centro, a.longitude, a.distancia * borda / .002718);
    const longe = polar(centro, doSol, fora * 40);
    const k0 = Math.floor(quando / DIA_MS * 2);
    const em = ponto(lua);
    const percorrido = [...Array.from({ length: 28 }, (_, i) => ponto(amostra('lua', k0 - 27 + i, .5))), em];
    const porVir = [em, ...Array.from({ length: 28 }, (_, i) => ponto(amostra('lua', k0 + 1 + i, .5)))];
    const sol = polar(centro, doSol, ri - 20);
    const raioDaTerra = Math.min(26, ri / 6);
    const elongacao = elongacaoDaLua(quando);
    const nomesDasFases = ([['nova', 0], ['crescente', 90], ['cheia', 180], ['minguante', 270]] as const)
      .filter(([, angulo]) => Math.abs(diferenca(angulo, elongacao)) > 24)
      .map(([nome, angulo]) => { const [x, y] = polar(centro, doSol + angulo, borda + 18); return { nome, x, y: y + 4 }; });
    return {
      desenho: <>{anel(indiceDoSigno(lua.longitude))}
        {linha('eixo', [sol, polar(centro, doSol + 180, ri)], 'var(--latao)', 1, .4, '2 5')}
        {linha('porVir', porVir, 'rgb(var(--el-muted))', 1, .6, '3 5')}
        {linha('percorrido', percorrido, CORES.lua, 2.5, .8)}{mira(lua.longitude)}
        <Corpo id="sol" em={sol} raio={13} brilho={brilho} /><Corpo id="terra" em={centro} raio={raioDaTerra} sol={longe} />
        <LuaComFase em={em} raio={raioDaTerra * .6} quando={quando} sul={hemisferioSul} /></>,
      apoio: nomesDasFases,
      marcas: [
        { id: 'lua', x: em[0], y: em[1], r: raioDaTerra * .6, nome: 'Lua' },
        { id: 'terra', x: centro[0], y: centro[1], r: raioDaTerra, nome: 'Terra' },
        { id: 'sol', x: sol[0], y: sol[1], r: 13, nome: 'Sol' },
      ],
    };
  }

  const cena = foco === 'lua' ? cenaDaLua() : vista === 'sol' ? cenaDoSol() : foco === 'geral' ? cenaGeralDaTerra() : cenaDeUmNaTerra(foco);
  const rotulos = posicionarNomes(cena.marcas, W, H, lados);
  const corDe = new Map(cena.marcas.map(m => [m.id, m.cor]));
  const apoio = (cena.apoio ?? []).filter(({ nome, x, y }) => {
    const meia = nome.length * 3.7;
    return rotulos.every(({ caixa }) => x + meia <= caixa[0] || x - meia >= caixa[2] || y + 4 <= caixa[1] || y - 12 >= caixa[3]);
  });

  const tocar = (evento: MouseEvent<SVGSVGElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    const x = (evento.clientX - caixa.left) * W / caixa.width;
    const y = (evento.clientY - caixa.top) * H / caixa.height;
    const [maisPerto] = cena.marcas.filter(m => ASTROS.some(a => a.id === m.id))
      .map(m => ({ id: m.id as AstroId, d: Math.hypot(m.x - x, m.y - y) })).sort((a, b) => a.d - b.d);
    if (maisPerto && maisPerto.d < 28 && maisPerto.id !== foco) onEscolher(maisPerto.id);
  };

  return <svg className="orb-ceu" viewBox={`0 0 ${W} ${H}`} style={{ height: H }} role="img" aria-label={descricao} onClick={tocar}>
    <defs><radialGradient id={brilho}><stop offset="0" stopColor={CORES.sol} stopOpacity=".55" /><stop offset="1" stopColor={CORES.sol} stopOpacity="0" /></radialGradient></defs>
    {estrelas}
    {cena.desenho}
    {apoio.map(a => <text key={a.nome} className="orb-rotulo apagada" x={umaCasa(a.x)} y={umaCasa(a.y)} textAnchor="middle">{a.nome}</text>)}
    {rotulos.map(r => <text key={r.id} className={`orb-rotulo ${corDe.get(r.id) ?? ''}`} x={umaCasa(r.x)} y={umaCasa(r.y)} textAnchor={r.ancora}>{r.nome}</text>)}
  </svg>;
}
