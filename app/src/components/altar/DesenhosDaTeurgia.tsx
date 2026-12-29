/** Os desenhos que se tocam na Teurgia: o pavio que acende sem encostar, a escada das seis luzes, o jardim do Sol e a oração em três tempos. Nada aqui se guarda nem toca sozinho. */
import { useState, type CSSProperties } from 'react';
import { ArrowRight, Flame, RotateCcw } from 'lucide-react';
import { CORRENTE, LUZES, TEMPOS, TEXTOS_DA_TEURGIA, eloDe, luzDe } from '@/lib/altar/guias/teurgia';

type Desenho = (id: string) => string;

/** A vela apagada sobe até perto da lamparina; a fumaça leva o fogo até ela. */
export function Pavio({ desenho }: { desenho: Desenho }) {
  const [aceso, setAceso] = useState(false);
  return <section className="goe-abertura" aria-label="O pavio de Proclo">
    <div className="teu-pavio" data-aceso={aceso || undefined}>
      <img src={desenho('pavio')} alt="" width={960} height={720} decoding="async" />
      <svg viewBox="0 0 1200 900" aria-hidden="true">
        <defs><linearGradient id="teu-cera" x1="0" x2="1"><stop offset="0" stopColor="#8a6a80" /><stop offset=".4" stopColor="#fff6e2" /><stop offset="1" stopColor="#7a5a78" /></linearGradient><radialGradient id="teu-luz"><stop offset="0" stopColor="#ffe6a8" stopOpacity=".9" /><stop offset="1" stopColor="#ffb05a" stopOpacity="0" /></radialGradient></defs>
        <path className="teu-fumaca" pathLength={1} d="M600 566C580 530 624 500 604 462 594 440 606 424 600 408" />
        <g className="teu-vela">
          <circle className="teu-clarao" cx={600} cy={540} r={230} fill="url(#teu-luz)" />
          <path d="M556 640Q600 622 644 640V1010H556Z" fill="url(#teu-cera)" /><ellipse cx={600} cy={640} rx={44} ry={13} fill="#fff8ea" />
          <path d="M600 640V578" stroke="#3a2430" strokeWidth={8} strokeLinecap="round" /><circle className="teu-brasa" cx={600} cy={578} r={8} />
          <g className="teu-chama"><path d="M600 590C560 590 566 536 594 474 604 516 642 540 600 590Z" fill="#ffa640" /><path d="M600 588C578 588 582 552 597 516 604 542 622 560 600 588Z" fill="#fff6d0" /></g>
        </g>
      </svg>
    </div>
    <p className="goe-fala" aria-live="polite">{aceso ? TEXTOS_DA_TEURGIA.aceso : TEXTOS_DA_TEURGIA.apagado}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={aceso ? undefined : 'primario'} onClick={() => setAceso(!aceso)}>{aceso ? <><RotateCcw size={16} aria-hidden="true" />Apagar e ver de novo</> : <><Flame size={16} aria-hidden="true" />Aproximar o pavio</>}</button></div>
  </section>;
}

/** A escada do chão ao céu. Cada patamar abre a luz de quem mora ali. */
export function EscadaDasLuzes({ aberta, desenho, aoAbrir }: { aberta: string; desenho: Desenho; aoAbrir: (id: string) => void }) {
  const luz = luzDe(aberta);
  return <>
    <div className="teu-escada" role="group" aria-label="As seis luzes, de cima para baixo">
      <img src={desenho('escada')} alt="" width={960} height={1440} loading="lazy" decoding="async" />
      {LUZES.map(item => <button key={item.id} type="button" aria-pressed={item.id === luz?.id} style={{ '--x': `${item.x}%`, '--y': `${item.y}%` } as CSSProperties} onClick={() => aoAbrir(item.id)}><span>{item.nome}</span></button>)}
    </div>
    <div className="goe-conta" aria-live="polite">{luz && <>
      <div key={luz.id} className="teu-luz" data-luz={luz.id}><img src={desenho(`luz-${luz.id}`)} alt="" width={960} height={720} decoding="async" /></div>
      <h3>{luz.nome}</h3>
      <dl><div><dt>Como aparece</dt><dd>{luz.aparece}</dd></div><div><dt>O que deixa em quem vê</dt><dd>{luz.deixa}</dd></div></dl>
    </>}</div>
  </>;
}

const HORAS = ['Antes de amanhecer', 'O Sol nasce', 'Manhã', 'Meio-dia', 'Tarde', 'O Sol se põe', 'Noite'];
/** O dia que se arrasta. O lótus abre com a altura do Sol e o heliotrópio se vira para ele. */
export function JardimDoSol({ aberta, desenho, aoAbrir }: { aberta: string; desenho: Desenho; aoAbrir: (id: string) => void }) {
  const [hora, setHora] = useState(22), elo = eloDe(aberta), t = hora / 100, altura = Math.max(0, Math.sin(Math.PI * (t * 1.16 - .08))), sol = { x: 60 + t * 1080, y: 560 - altura * 460 };
  const momento = HORAS[hora < 7 ? 0 : hora < 20 ? 1 : hora < 42 ? 2 : hora < 59 ? 3 : hora < 80 ? 4 : hora < 94 ? 5 : 6], abre = altura ** .8, vira = Math.atan2(sol.x - 716, 560 - sol.y + 40) * 180 / Math.PI, foco = (id: string) => ({ 'data-foco': elo?.id === id || undefined, onClick: () => aoAbrir(id) });
  return <>
    <div className="teu-jardim">
      <img src={desenho('jardim')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <svg viewBox="0 0 1200 900" aria-hidden="true">
        <defs><radialGradient id="teu-sol"><stop offset="0" stopColor="#fffbe0" /><stop offset=".22" stopColor="#ffe08a" /><stop offset=".3" stopColor="#ffd070" stopOpacity=".5" /><stop offset="1" stopColor="#ffc050" stopOpacity="0" /></radialGradient><linearGradient id="teu-petala" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fff2c0" /><stop offset=".35" stopColor="#cfe0ff" /><stop offset="1" stopColor="#6a8af0" /></linearGradient><clipPath id="teu-ceu"><path clipRule="evenodd" d="M0 0H1200V512H0ZM190 316a134 128 0 1 0 268 0 134 128 0 1 0 -268 0Z" /></clipPath></defs>
        <rect width={1200} height={900} fill="#1a1450" opacity={.62 * (1 - Math.min(1, altura * 1.9))} />
        <circle cx={sol.x} cy={sol.y} r={190} fill="url(#teu-sol)" clipPath="url(#teu-ceu)" />
        {[['galo', 40, 210, 160, 180], ['louro', 200, 180, 250, 330], ['pedra', 506, 460, 160, 180], ['leao', 740, 410, 440, 230], ['palmeira', 830, 40, 360, 360]].map(([id, x, y, w, h]) => <rect key={id} className="teu-toque" x={x} y={y} width={w} height={h} rx={26} {...foco(String(id))} />)}
        <g {...foco('lotus')}><rect className="teu-toque" x={300} y={650} width={240} height={200} rx={26} />{[-4, -3, -2, -1, 4, 3, 2, 1, 0].map(k => <path key={k} d="M0 0C-34 -34 -32 -96 0 -136 32 -96 34 -34 0 0Z" transform={`translate(420 826) rotate(${k * (3 + 17 * abre)}) scale(${.86 + .14 * abre} 1)`} fill="url(#teu-petala)" stroke="#3a4a9c" strokeWidth={2.4} />)}</g>
        <g {...foco('heliotropio')}><rect className="teu-toque" x={650} y={430} width={130} height={250} rx={26} /><path d="M716 668C712 620 720 590 716 560" stroke="#3a6a3a" strokeWidth={9} fill="none" strokeLinecap="round" /><path d="M716 640C680 636 664 616 660 596 692 596 712 612 716 640ZM716 620C752 616 768 596 772 576 740 576 720 592 716 620Z" fill="#5a9a4a" /><path d="M676 652H756L744 706H688Z" fill="#c8683a" stroke="#6a2c1c" strokeWidth={3} />
          <g transform={`rotate(${Math.max(-78, Math.min(78, vira))} 716 560)`}><path d="M716 562V520" stroke="#3a6a3a" strokeWidth={8} />{Array.from({ length: 19 }, (_, i) => { const a = i * 2.399963, r = 8.4 * Math.sqrt(i); return <circle key={i} cx={716 + Math.cos(a) * r} cy={496 + Math.sin(a) * r * .72} r={9} fill={i % 3 ? '#8a5ad0' : '#c8a0ff'} stroke="#4a2a8a" strokeWidth={1.6} />; })}</g></g>
      </svg>
      <span aria-hidden="true">{momento}</span>
    </div>
    <label className="ds-campo"><span>A hora do dia</span><input type="range" min={0} max={100} value={hora} onChange={evento => setHora(Number(evento.target.value))} aria-valuetext={momento} /></label>
    <div className="cenas-gestos goe-fichas" role="group" aria-label="A corrente do Sol">{CORRENTE.map(item => <button key={item.id} type="button" aria-pressed={item.id === elo?.id} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>
    <div className="goe-conta" aria-live="polite">{elo ? <><h3>{elo.nome}</h3><p>{elo.texto}</p></> : <p>{TEXTOS_DA_TEURGIA.natureza}</p>}</div>
  </>;
}

/** Três velas que se acendem, uma por tempo. */
export function OracaoEmTresTempos({ aoTerminar }: { aoTerminar: () => void }) {
  const [passo, setPasso] = useState(0), tempo = TEMPOS[passo];
  return <>
    <ol className="teu-tempos" aria-label="Os três tempos">{TEMPOS.map((item, i) => <li key={item.id} data-aceso={i <= passo && i < 3 || undefined} aria-current={i === passo ? 'step' : undefined}><i aria-hidden="true" /><span>{item.nome}</span></li>)}</ol>
    <div className="goe-conta" aria-live="polite">{tempo ? <><h3>{tempo.nome}</h3><p className="goe-tema">{tempo.antes}</p><p>{tempo.hoje}</p></> : <p>{TEXTOS_DA_TEURGIA.selada}</p>}</div>
    <div className="liceu-acoes liceu-acoes-centro">{tempo ? <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setPasso(passo + 1)}><ArrowRight size={16} aria-hidden="true" />{passo < 2 ? 'Próximo tempo' : 'Terminar'}</button> : <><button type="button" className="ds-botao" data-tipo="primario" onClick={aoTerminar}>Levar para o dia</button><button type="button" className="ds-botao" onClick={() => setPasso(0)}><RotateCcw size={16} aria-hidden="true" />Recomeçar</button></>}</div>
  </>;
}
