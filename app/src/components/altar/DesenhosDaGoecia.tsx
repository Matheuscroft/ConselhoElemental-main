/** Os três desenhos que se tocam na Goécia: o vaso que se abre, a máscara que se arrasta e o círculo no chão. Nada aqui se guarda nem toca sozinho. */
import { useState, type CSSProperties } from 'react';
import { LockOpen, RotateCcw } from 'lucide-react';
import { desenhoDaGravura, desenhoDoSelo, ESPIRITOS } from '@/lib/altar/espiritos';
import { PARTES, ROSTOS, TEXTOS_DA_GOECIA, parteDe, rostoDe, type ParteId } from '@/lib/altar/guias/goecia';

const CORES = ['#ffd27a', '#ff9a6a', '#ffe9b0', '#c9a2ff', '#8fccff', '#ff86a8'];
/** Para onde vai cada um dos 72: em cem partes da figura, em leque e sem sair do quadro. */
const LUZES = Array.from({ length: 72 }, (_, i) => { const t = (i * .618034) % 1, a = -Math.PI * (-.04 + 1.08 * t), r = 17 + 31 * ((i * .41421) % 1); return { x: 50 + Math.cos(a) * r, y: 25 + Math.sin(a) * r * .47, n: i % 24, cor: CORES[i % CORES.length] }; });

/** O vaso, fechado ou aberto. As 72 luzes são da página, para sair uma a uma. */
export function VasoDeBronze({ desenho }: { desenho: (id: string) => string }) {
  const [aberto, setAberto] = useState(false);
  return <section className="goe-abertura" aria-label="O vaso de Salomão">
    <div className="goe-vaso" data-aberto={aberto || undefined}>
      <img src={desenho('vaso')} alt="" width={960} height={720} decoding="async" /><img src={desenho('vaso-aberto')} alt="" width={960} height={720} decoding="async" />
      <div aria-hidden="true">{LUZES.map((luz, i) => <i key={i} style={{ '--x': `${luz.x}%`, '--y': `${luz.y}%`, '--n': luz.n, '--cor': luz.cor } as CSSProperties} />)}</div>
    </div>
    <p className="goe-fala" aria-live="polite">{aberto ? TEXTOS_DA_GOECIA.aberto : TEXTOS_DA_GOECIA.fechado}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={aberto ? undefined : 'primario'} onClick={() => setAberto(!aberto)}>{aberto ? <><RotateCcw size={16} aria-hidden="true" />Fechar de novo</> : <><LockOpen size={16} aria-hidden="true" />Quebrar o selo</>}</button></div>
  </section>;
}

/** Por cima, a gravura de 1863; por baixo, quem era antes. O dedo arrasta a divisa. */
export function Mascara({ aberta, desenho, aoAbrir }: { aberta: string; desenho: (id: string) => string; aoAbrir: (id: string) => void }) {
  const rosto = rostoDe(aberta) ?? ROSTOS[0], espirito = ESPIRITOS.find(item => item.id === rosto.id)!, [corte, setCorte] = useState(55), gravura = espirito.gravuras[0];
  return <>
    <div className="cenas-gestos goe-fichas" role="group" aria-label="Escolher um espírito">{ROSTOS.map(item => <button key={item.id} type="button" aria-pressed={item.id === rosto.id} onClick={() => { setCorte(55); aoAbrir(item.id); }}>{ESPIRITOS.find(outro => outro.id === item.id)!.nome}</button>)}</div>
    <div className="goe-mascara" style={{ '--corte': `${corte}%` } as CSSProperties}>
      <img src={desenho(`deus-${rosto.id}`)} alt="" width={600} height={692} loading="lazy" decoding="async" />
      <div className="goe-papel"><img src={gravura ? desenhoDaGravura(gravura) : desenhoDoSelo(espirito.selos[0])} alt="" data-selo={!gravura || undefined} loading="lazy" decoding="async" /></div>
      <i aria-hidden="true" />
      <span data-lado="livro" aria-hidden="true">{gravura ? '1863' : 'O selo'}</span><span data-lado="antes" aria-hidden="true">Antes</span>
      <input type="range" min={0} max={100} value={corte} onChange={evento => setCorte(Number(evento.target.value))} aria-label={`Arrastar entre ${espirito.nome} e ${rosto.antes}`} aria-valuetext={corte > 85 ? espirito.nome : corte < 15 ? rosto.antes : `Metade ${espirito.nome}, metade ${rosto.antes}`} />
    </div>
    <div className="goe-conta" aria-live="polite"><h3>{espirito.nome}, antes {rosto.antes}</h3><p className="goe-tema">{rosto.tema}</p><p>{rosto.texto}</p><p className="goe-tema">{rosto.certeza}</p></div>
  </>;
}

const pontas = (n: number, passo: number, r: number, giro = -90) => Array.from({ length: n }, (_, i) => { const a = (giro + i * passo * 360 / n) * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`; }).join(' ');
const CX = 150, CY = 244, seis = [pontas(3, 1, 17), pontas(3, 1, 17, 90)], cinco = pontas(5, 2, 17);
/** A serpente dá quase três voltas entre os dois aros. */
const SERPENTE = Array.from({ length: 140 }, (_, i) => { const t = i / 139, a = -1.2 + t * 2.85 * 2 * Math.PI, r = 88 + t * 27; return `${i ? 'L' : 'M'}${(CX + Math.cos(a) * r).toFixed(1)} ${(CY + Math.sin(a) * r).toFixed(1)}`; }).join('');

/** O círculo e o triângulo do livro, vistos de cima. Os botões embaixo dizem o mesmo que o toque no desenho. */
export function DesenhoNoChao({ aberta, desenho, aoAbrir }: { aberta: string; desenho: (id: string) => string; aoAbrir: (id: string) => void }) {
  const parte = parteDe(aberta), grupo = (id: ParteId) => ({ 'data-parte': id, 'data-foco': parte?.id === id || undefined, onClick: () => aoAbrir(id) });
  return <>
    <div className="goe-chao" data-foco={parte?.id}>
      <img src={desenho('chao')} alt="" width={960} height={1248} loading="lazy" decoding="async" />
      <svg viewBox="0 0 300 390" aria-hidden="true">
        <g {...grupo('circulo')}><circle cx={CX} cy={CY} r={122} className="goe-fundo" /><circle cx={CX} cy={CY} r={122} /><circle cx={CX} cy={CY} r={81} /></g>
        <g {...grupo('serpente')}><path d={SERPENTE} className="goe-alvo" /><path d={SERPENTE} className="goe-corpo" /><path d={SERPENTE} className="goe-letras" /><path className="goe-cabeca" d="M0 -5 C6 -5 11 -2 13 0 C11 2 6 5 0 5 C-4 3 -4 -3 0 -5Z" transform="translate(130.2 356.7) rotate(188)" /></g>
        <g {...grupo('estrelas')}>{[[0, -54], [54, 0], [0, 54], [-54, 0]].map(([x, y]) => <g key={`${x}${y}`} transform={`translate(${CX + x} ${CY + y})`}><circle r={20} className="goe-alvo-cheio" />{seis.map(p => <polygon key={p} points={p} />)}<circle r={2.2} className="goe-ponto" /></g>)}{[[22.5, 117.5], [277.5, 117.5], [22.5, 360], [277.5, 360]].map(([x, y]) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}><circle r={22} className="goe-alvo-cheio" /><polygon points={cinco} /></g>)}</g>
        <g {...grupo('mestre')}><rect x={CX - 22} y={CY - 22} width={44} height={44} className="goe-mestre" /></g>
        <g {...grupo('triangulo')}><polygon points="150,8 205,104 95,104" className="goe-fundo" /><polygon points="150,8 205,104 95,104" /><circle cx={150} cy={72} r={17} className="goe-verde" /></g>
        <g {...grupo('disco')} transform="translate(46 50)"><circle r={24} className="goe-alvo-cheio" /><circle r={18} className="goe-ouro" /><circle r={13} /><circle r={4} /></g>
        <g {...grupo('vaso')} transform="translate(254 50)"><circle r={26} className="goe-alvo-cheio" /><path className="goe-bronze" d="M-8 22 H8 L6 18 C20 13 23 -4 15 -11 C11 -15 9 -15 9 -19 L12 -23 H-12 L-9 -19 C-9 -15 -11 -15 -15 -11 C-23 -4 -20 13 -6 18Z" /><path className="goe-faixa" d="M-20 -3 Q0 -7 20 -3 V4 Q0 0 -20 4Z" /></g>
      </svg>
    </div>
    <div className="cenas-gestos goe-fichas" role="group" aria-label="As partes do desenho">{PARTES.map(item => <button key={item.id} type="button" aria-pressed={item.id === parte?.id} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>
    <div className="goe-conta" aria-live="polite">{parte ? <><h3>{parte.nome}</h3><p>{parte.texto}</p><p className="altar-frase">{parte.simbolo}</p></> : <p>{TEXTOS_DA_GOECIA.chao}</p>}</div>
  </>;
}
