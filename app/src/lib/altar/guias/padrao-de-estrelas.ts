/**
 * O padrão de estrelas de oito pontas (ADR-031, seção 61), calculado: um círculo, oito pontos, dois quadrados e a estrela que se repete.
 * Lado a lado, as estrelas se tocam pelas pontas, e no vão entre elas aparecem cruzes. Puro.
 */
export const LADO_DO_PADRAO = 480, RAIO = 48, FILAS = 5;
const n = (valor: number) => Math.round(valor * 100) / 100;

const pontos = (quantos: number, raio: number, inicio = 0) => Array.from({ length: quantos }, (_, i): readonly [number, number] => { const a = (inicio + i * 360 / quantos) * Math.PI / 180; return [n(raio * Math.sin(a)), n(-raio * Math.cos(a))]; });
const juntar = (lista: readonly (readonly [number, number])[]) => lista.map(ponto => ponto.join(',')).join(' ');

/** Os oito pontos do círculo, a partir do alto. */
export const OITO = pontos(8, RAIO);
/** Os dois quadrados: um apoiado na ponta, o outro no lado. */
export const QUADRADOS_DA_ESTRELA = [juntar(pontos(4, RAIO)), juntar(pontos(4, RAIO, 45))] as const;
/** As reentrâncias ficam onde os lados dos quadrados se cruzam. */
const DENTRO = pontos(8, RAIO * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8), 22.5);
export const ESTRELA = juntar(OITO.flatMap((ponto, i) => [ponto, DENTRO[i]]));
export const MIOLO = juntar(DENTRO.map(([x, y]) => [n(x * .62), n(y * .62)] as const));

/** Onde fica cada estrela, e em que onda ela aparece a partir da do meio (0). */
export const ESTRELAS: readonly { x: number; y: number; onda: number }[] = Array.from({ length: FILAS * FILAS }, (_, i) => { const coluna = i % FILAS - 2, linha = Math.floor(i / FILAS) - 2; return { x: LADO_DO_PADRAO / 2 + coluna * RAIO * 2, y: LADO_DO_PADRAO / 2 + linha * RAIO * 2, onda: Math.max(Math.abs(coluna), Math.abs(linha)) }; });
