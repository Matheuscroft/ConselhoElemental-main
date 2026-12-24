/** Desenhos simples de alguns itens do Compêndio, para contemplar ou copiar no papel. Traçados por conta, sem arte de terceiros. */
import type { ReactNode } from 'react';

const volta = (raio: number, n: number, giro = -90) => Array.from({ length: n }, (_, i) => { const a = (giro + i * 360 / n) * Math.PI / 180; return [50 + raio * Math.cos(a), 50 + raio * Math.sin(a)] as const; });
const pontos = (lista: readonly (readonly [number, number])[]) => lista.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
const estrela = (n: number, passo: number) => { const v = volta(42, n); return pontos(v.map((_, i) => v[i * passo % n])); };
/** Dezenove círculos numa grade de seis lados, dentro de um maior. */
const FLOR = Array.from({ length: 5 }, (_, l) => l - 2).flatMap(q => Array.from({ length: 5 }, (_, l) => l - 2).filter(r => Math.abs(q + r) <= 2).map(r => [50 + 14 * (q + r / 2), 50 + 14 * r * Math.sqrt(3) / 2] as const));
const CUBO = [[50, 50] as const, ...volta(20, 6), ...volta(40, 6)];

const DESENHOS: Readonly<Record<string, ReactNode>> = {
  'Flor da vida': <>{FLOR.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={14} />)}<circle cx={50} cy={50} r={43} /></>,
  'Vesica piscis': <><circle cx={37} cy={50} r={26} /><circle cx={63} cy={50} r={26} /></>,
  Tetractys: <g className="cheio">{[1, 2, 3, 4].flatMap(linha => Array.from({ length: linha }, (_, i) => <circle key={`${linha}-${i}`} cx={50 + (i - (linha - 1) / 2) * 20} cy={6 + linha * 17.5} r={3.4} />))}</g>,
  'Cubo de Metatron': <>{CUBO.flatMap(([x, y], i) => CUBO.slice(i + 1).map(([a, b], j) => <line key={`${i}-${j}`} x1={x} y1={y} x2={a} y2={b} opacity={.35} />))}{CUBO.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={8} />)}</>,
  'Pentagrama e pentáculo': <><circle cx={50} cy={50} r={42} /><polygon points={estrela(5, 2)} /></>,
  'Hexagrama e Selo de Salomão': <><polygon points={pontos(volta(42, 3))} /><polygon points={pontos(volta(42, 3, 90))} /></>,
  Taijitu: <><circle cx={50} cy={50} r={40} /><path className="cheio" d="M50 10a40 40 0 0 1 0 80a20 20 0 0 1 0-40a20 20 0 0 0 0-40" /><circle className="cheio" cx={50} cy={30} r={5} /><circle className="vazio" cx={50} cy={70} r={5} /></>,
  'Roda do Darma': <><circle cx={50} cy={50} r={40} /><circle cx={50} cy={50} r={33} /><circle cx={50} cy={50} r={8} />{volta(33, 8).map(([x, y]) => <line key={`${x}-${y}`} x1={50 + (x - 50) * 8 / 33} y1={50 + (y - 50) * 8 / 33} x2={x} y2={y} />)}</>,
};

export const DesenhoSagrado = ({ nome }: { nome: string }) => DESENHOS[nome] ? <svg className="compendio-desenho" viewBox="0 0 100 100" aria-hidden="true">{DESENHOS[nome]}</svg> : null;
