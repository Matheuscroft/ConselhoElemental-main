/** Os cinco elementos chineses num desenho que se toca: a volta é o ciclo que gera; a estrela, o que contém. A escolhida acende as suas quatro ligações. */
import type { CSSProperties } from 'react';
import { ELEMENTS } from '@/constants';
import { COMPARACAO, FASES, quemContem, quemGera, type FaseId } from '@/lib/altar/guias/fases';
import type { Cena } from '@/lib/altar/guias/tipos';

const RAIO = 37;
const ponto = (graus: number, raio: number) => { const a = (graus - 90) * Math.PI / 180; return [50 + Math.cos(a) * raio, 50 + Math.sin(a) * raio] as const; };
/** Uma linha com a ponta de seta no fim, no rumo dado. */
const ponta = (x: number, y: number, rumo: number) => <path className="fases-ponta" d="M0 0L-3-1.8L-3 1.8Z" transform={`translate(${x} ${y}) rotate(${rumo})`} />;
export const corDaFase = (id: string) => ({ '--sefira': FASES[id as FaseId].cor }) as CSSProperties;

/** Decorativo: o nome fica ao lado. */
export const DesenhoDaFase = ({ id }: { id: string }) => <img className="roda-desenho" src={`/compendio/fases/${id}.webp`} alt="" width={400} height={400} loading="lazy" decoding="async" />;

export function CincoFases({ cenas, atual, aoEscolher }: { cenas: readonly Cena[]; atual: number; aoEscolher: (indice: number) => void }) {
  const escolhida = cenas[atual].id as FaseId, ids = cenas.map(cena => cena.id as FaseId);
  return <nav className="roda fases" aria-label="Escolher a fase" style={corDaFase(escolhida)}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {ids.map(id => { const { angulo, gera } = FASES[id], fim = angulo + 72 - 20, [a, b] = ponto(angulo + 18, RAIO), [c, d] = ponto(fim, RAIO); return <g key={id} data-aceso={id === escolhida || gera === escolhida || undefined}><path d={`M${a} ${b}A${RAIO} ${RAIO} 0 0 1 ${c} ${d}`} />{ponta(c, d, fim + 2)}</g>; })}
      {ids.map(id => { const { angulo, contem } = FASES[id], [a, b] = ponto(angulo, RAIO), [c, d] = ponto(FASES[contem].angulo, RAIO), l = Math.hypot(c - a, d - b), [u, v] = [(c - a) / l, (d - b) / l], x = c - u * 13, y = d - v * 13; return <g key={id} className="fases-contem" data-aceso={id === escolhida || contem === escolhida || undefined}><line x1={a + u * 12} y1={b + v * 12} x2={x} y2={y} />{ponta(x, y, Math.atan2(v, u) * 180 / Math.PI)}</g>; })}
    </svg>
    <p className="roda-meio"><strong lang="zh">{FASES[escolhida].sinal}</strong><small lang="zh-Latn">{FASES[escolhida].som}</small></p>
    {cenas.map((cena, i) => { const [x, y] = ponto(FASES[cena.id as FaseId].angulo, RAIO); return <button key={cena.id} type="button" aria-current={i === atual || undefined} style={{ ...corDaFase(cena.id), insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }} onClick={() => aoEscolher(i)}>
      <i aria-hidden="true"><img src={`/compendio/fases/${cena.id}.webp`} alt="" width={400} height={400} decoding="async" /></i><span>{cena.nome}</span>
    </button>; })}
  </nav>;
}
export const LegendaDasFases = () => <p className="liceu-nota altar-quieto fases-legenda"><span><i aria-hidden="true" />gera</span><span><i data-contem aria-hidden="true" />contém</span></p>;

/** As quatro ligações da fase, em palavras, e o que a tradição associa a ela. Tocar leva à outra. */
export function LigacoesDaFase({ id, cenas, aoEscolher }: { id: string; cenas: readonly Cena[]; aoEscolher: (indice: number) => void }) {
  const fase = FASES[id as FaseId], mae = quemGera(id as FaseId), freio = quemContem(id as FaseId);
  const linhas = [
    { rotulo: 'Se falta, cuide de', outra: mae, texto: FASES[mae].comoGera }, { rotulo: 'Se sobra, chame', outra: freio, texto: FASES[freio].comoContem },
    { rotulo: 'Ela alimenta', outra: fase.gera, texto: fase.comoGera }, { rotulo: 'Ela contém', outra: fase.contem, texto: fase.comoContem },
  ];
  const lista = [['Estação', fase.estacao], ['Cor', fase.corNaTradicao], ['Direção', fase.direcao], ['Sabor', fase.sabor], ['Planeta', fase.planeta], ['Dia, na Ásia', fase.dia], ['Idade da vida', fase.idade], ['Virtude', fase.virtude], ['Emoção', fase.emocao]];
  return <>
    <ul className="liceu-lista liceu-fios fases-ligacoes">{linhas.map(({ rotulo, outra, texto }) => { const indice = cenas.findIndex(cena => cena.id === outra); return <li key={rotulo}><button type="button" className="altar-pratica" style={corDaFase(outra)} onClick={() => aoEscolher(indice)}><b lang="zh" aria-hidden="true">{FASES[outra].sinal}</b><span><strong>{rotulo} {cenas[indice].nome}</strong><small>{texto}</small></span></button></li>; })}</ul>
    <details className="altar-grupo"><summary>Na tradição <small>{lista.length}</small></summary><dl className="fases-lista">{lista.map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>{valor}</dd></div>)}</dl></details>
  </>;
}

/** O que os cinco têm a ver com os quatro elementos do app. */
export function ComparacaoComOApp({ cenas }: { cenas: readonly Cena[] }) {
  const nome = (id: FaseId) => cenas.find(cena => cena.id === id)!.nome;
  return <section className="ds-moldura fases-comparar" aria-labelledby="guia-comparar">
    <h2 id="guia-comparar" className="ds-titulo-ornado">E os elementos do app?</h2>
    <p>São outra família. Fogo, Terra, Água e Ar vêm da Grécia antiga, e no app dividem as áreas da sua vida. Os cinco chineses contam em que momento algo está.</p>
    <ul className="liceu-lista liceu-fios">{COMPARACAO.map(({ aqui, la, selo, texto }) => <li key={aqui}><p className="fases-par"><strong>{ELEMENTS[aqui].name} do app</strong><span>{la.map(id => <b key={id} style={corDaFase(id)}><i lang="zh" aria-hidden="true">{FASES[id].sinal}</i>{nome(id)}</b>)}</span></p><small>{selo}</small><p>{texto}</p></li>)}</ul>
    <p><strong>Dá para usar os dois juntos.</strong> O elemento do app diz em que área da vida você está. A fase diz do que essa área precisa agora: começar, mostrar, sustentar, cortar ou descansar.</p>
    <p className="liceu-nota">Seus pontos seguem só os quatro do app.</p>
  </section>;
}
