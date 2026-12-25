/** As estrelas da magia cerimonial (ADR-031, seção 31): a tela mostra o risco e a pessoa repete com o dedo. Nada fica guardado e nada vale ponto. */
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { Seletor } from '@/components/ui/Seletor';
import { PLANETAS_DO_RITUAL, tracosDoPlaneta, type PlanetaDoRitual } from '@/lib/altar/guias/cerimonial-rituais';
import { TEXTOS_DO_CERIMONIAL } from '@/lib/altar/guias/cerimonial';
import { PONTAS, comprimento, conferir, pentagrama, pontasDoPentagrama, type Modo, type PoderId, type PontaId, type Ponto } from '@/lib/altar/tracados';

const PODERES: readonly { id: PoderId; nome: string; cor: string; divino: string }[] = [
  { id: 'terra', nome: 'Terra', cor: '#a7d67a', divino: 'Adonai' }, { id: 'ar', nome: 'Ar', cor: '#ffe071', divino: 'YHVH' }, { id: 'agua', nome: 'Água', cor: '#7cb8ff', divino: 'El' }, { id: 'fogo', nome: 'Fogo', cor: '#ff8a5c', divino: 'Elohim' },
  { id: 'ativo', nome: 'Espírito ativo', cor: '#ffffff', divino: 'Eheieh' }, { id: 'passivo', nome: 'Espírito passivo', cor: '#d8d2f2', divino: 'Agla' },
];
const MODOS = [{ valor: 'banir', rotulo: 'Banir' }, { valor: 'invocar', rotulo: 'Invocar' }] as const;
const PONTA: Readonly<Record<PontaId, { nome: string; onde: string; dx: number; dy: number }>> = { espirito: { nome: 'Espírito', onde: 'o alto', dx: 0, dy: -.13 }, agua: { nome: 'Água', onde: 'a direita, em cima', dx: .1, dy: -.13 }, fogo: { nome: 'Fogo', onde: 'a direita, embaixo', dx: .1, dy: .25 }, terra: { nome: 'Terra', onde: 'a esquerda, embaixo', dx: -.1, dy: .25 }, ar: { nome: 'Ar', onde: 'a esquerda, em cima', dx: -.1, dy: -.13 } };
const linha = (pontos: readonly Ponto[]) => pontos.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ');
const nomeDoPoder = (id: PoderId) => PODERES.find(item => item.id === id)!.nome;

/** O risco que se faz sozinho: cada traço espera o anterior. A `key` de quem usa recomeça. */
function Risco({ tracos }: { tracos: readonly (readonly Ponto[])[] }) {
  const antes = tracos.map((_, i) => tracos.slice(0, i).reduce((soma, traco) => soma + comprimento(traco), 0));
  return <g className="estrela-risco" aria-hidden="true">{tracos.map((traco, i) => { const tamanho = comprimento(traco); return <polyline key={i} points={linha(traco)} style={{ '--tamanho': tamanho, '--dura': `${(tamanho * .42).toFixed(2)}s`, '--em': `${(antes[i] * .42 + .3).toFixed(2)}s` } as CSSProperties} />; })}</g>;
}

/** O quadro mede 3 de lado. O texto entra cem vezes menor, para usar os tamanhos de letra do app. */
const aqui = (x: number, y: number) => ({ transform: `translate(${x} ${y}) scale(.01)` });

export function EstrelaDeCinco() {
  const [poder, setPoder] = useState<PoderId>('terra'), [modo, setModo] = useState<Modo>('banir'), [vez, setVez] = useState(0), [gesto, setGesto] = useState<Ponto[]>([]), [solto, setSolto] = useState(false), quadro = useRef<SVGSVGElement>(null);
  const { cor, nome, divino } = PODERES.find(item => item.id === poder)!, pontos = pentagrama(poder, modo), ordem = pontasDoPentagrama(poder, modo), juizo = solto && gesto.length > 5 ? conferir(gesto, poder, modo) : null;
  const ponto = (evento: PointerEvent): Ponto => { const caixa = quadro.current!.getBoundingClientRect(); return [(evento.clientX - caixa.left) / caixa.width * 3 - 1.5, (evento.clientY - caixa.top) / caixa.height * 3 - 1.5]; };
  const limpar = () => { setGesto([]); setSolto(false); }, mudar = (acao: () => void) => { acao(); limpar(); setVez(vez + 1); };
  const recado = !juizo ? '' : juizo.certo ? `Certo. É a estrela de ${modo} ${nome}.` : juizo.foi ? `Você fez a de ${juizo.foi.modo} ${nomeDoPoder(juizo.foi.poder)}. Olhe a primeira linha e tente de novo.` : juizo.pontas.length < 6 ? 'Faltou ponta. É uma linha só, que passa pelas cinco e volta ao começo.' : 'A ordem mudou no caminho. Siga os números.';
  return <section className="ds-moldura" aria-labelledby="cerimonial-cinco">
    <h2 id="cerimonial-cinco" className="ds-titulo-ornado">A de cinco pontas</h2>
    <p>{TEXTOS_DO_CERIMONIAL.estrelas}</p>
    <Seletor forma="trilho" rotulo="Banir ou invocar" opcoes={MODOS} value={modo} onChange={valor => mudar(() => setModo(valor as Modo))} />
    <div className="taoismo-ordens" role="group" aria-label="Escolher o elemento">{PODERES.map(item => <button key={item.id} type="button" aria-pressed={item.id === poder} onClick={() => mudar(() => setPoder(item.id))}>{item.nome}</button>)}</div>
    <svg ref={quadro} className="estrela-quadro" viewBox="-1.5 -1.5 3 3" style={{ '--cor': cor } as CSSProperties} role="img" aria-label={`Estrela de ${modo} ${nome}. Quadro para riscar com o dedo.`}
      onPointerDown={evento => { if (evento.button) return; evento.currentTarget.setPointerCapture?.(evento.pointerId); setSolto(false); setGesto([ponto(evento)]); }}
      onPointerMove={evento => { if (!gesto.length || solto) return; const novo = ponto(evento), fim = gesto.at(-1)!; if (Math.hypot(novo[0] - fim[0], novo[1] - fim[1]) > .03) setGesto([...gesto, novo]); }} onPointerUp={() => setSolto(true)} onPointerCancel={limpar}>
      <circle className="estrela-roda" r={1.02} />
      <polyline className="estrela-guia" points={linha(pontos)} />
      {!gesto.length && <Risco key={`${poder}-${modo}-${vez}`} tracos={[pontos]} />}
      {gesto.length > 0 && <polyline className="estrela-dedo" data-certo={juizo ? juizo.certo ? 'sim' : 'nao' : undefined} points={linha(gesto)} />}
      {(Object.keys(PONTAS) as PontaId[]).map(id => { const [x, y] = PONTAS[id], { nome: elemento, dx, dy } = PONTA[id], n = ordem.indexOf(id) + 1; return <g key={id}><circle className="estrela-ponta" cx={x} cy={y} r={.095} data-primeira={n === 1 || undefined} /><text className="estrela-numero" {...aqui(x, y + .045)}>{n}</text><text className="estrela-nome" {...aqui(x + dx - Math.sign(dx) * .14, y + dy)} textAnchor={dx > 0 ? 'start' : dx < 0 ? 'end' : 'middle'}>{elemento}</text></g>; })}
    </svg>
    <p className="cerimonial-recado" role="status">{recado || 'Veja o risco e repita com o dedo, numa linha só.'}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => mudar(() => {})}><RotateCcw size={16} aria-hidden="true" />Ver de novo</button></div>
    <dl>
      <div><dt>A ordem</dt><dd>Comece por {PONTA[ordem[0]].onde}. Depois: {ordem.slice(1, 5).map(id => PONTA[id].onde).join('; ')}. Volte ao começo.</dd></div>
      <div><dt>O nome</dt><dd>No ritual maior, entoa-se {divino} no centro dela.</dd></div>
      <div><dt>Banir ou invocar?</dt><dd>{TEXTOS_DO_CERIMONIAL.paraQue}</dd></div>
    </dl>
    <p className="liceu-nota">{TEXTOS_DO_CERIMONIAL.curiosidade}</p>
  </section>;
}

export function EstrelaDeSeis() {
  const [planeta, setPlaneta] = useState<PlanetaDoRitual>('sol'), [modo, setModo] = useState<Modo>('invocar'), [vez, setVez] = useState(0), escolhido = PLANETAS_DO_RITUAL.find(item => item.id === planeta)!;
  return <section className="ds-moldura" aria-labelledby="cerimonial-seis">
    <h2 id="cerimonial-seis" className="ds-titulo-ornado">A de seis pontas</h2>
    <p>{TEXTOS_DO_CERIMONIAL.seis}</p>
    <Seletor forma="trilho" rotulo="Banir ou invocar com seis pontas" opcoes={MODOS} value={modo} onChange={valor => { setModo(valor as Modo); setVez(vez + 1); }} />
    <div className="taoismo-ordens" role="group" aria-label="Escolher o planeta">{PLANETAS_DO_RITUAL.map(item => <button key={item.id} type="button" aria-pressed={item.id === planeta} onClick={() => { setPlaneta(item.id); setVez(vez + 1); }}>{item.nome}</button>)}</div>
    <svg className="estrela-quadro" data-parado="" viewBox="-1.5 -1.5 3 3" style={{ '--cor': '#ffd877' } as CSSProperties} role="img" aria-label={`Hexagrama de ${modo}, ${escolhido.nome}`}>
      <circle className="estrela-roda" r={1.02} />
      <Risco key={`${planeta}-${modo}-${vez}`} tracos={tracosDoPlaneta(planeta, modo)} />
      {([['saturno', 0], ['jupiter', 60], ['venus', 120], ['lua', 180], ['mercurio', 240], ['marte', 300]] as const).map(([id, graus]) => { const a = graus * Math.PI / 180; return <text key={id} className="estrela-planeta" data-aceso={planeta === id || planeta === 'sol' || undefined} {...aqui(Math.sin(a) * 1.25, -Math.cos(a) * 1.25 + .09)}>{`${PLANETAS_DO_RITUAL.find(item => item.id === id)!.sinal}\uFE0E`}</text>; })}
      <text className="estrela-planeta" data-aceso={planeta === 'sol' || undefined} {...aqui(0, .09)}>{'☉\uFE0E'}</text>
    </svg>
    <dl><div><dt>{escolhido.nome}</dt><dd>Fala de {escolhido.para}. O dia é {escolhido.dia}.</dd></div><div><dt>Como se risca</dt><dd>{planeta === 'sol' ? 'As seis estrelas, uma sobre a outra.' : `Um triângulo a partir da ponta de ${escolhido.nome} e outro a partir da ponta oposta.`} {modo === 'invocar' ? 'Para invocar, siga o relógio.' : 'Para banir, vá ao contrário do relógio.'}</dd></div></dl>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setVez(vez + 1)}><RotateCcw size={16} aria-hidden="true" />Ver de novo</button></div>
  </section>;
}
