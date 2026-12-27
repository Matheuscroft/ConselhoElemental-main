/**
 * O céu da página "O céu dos povos daqui" (ADR-031): as estrelas mais fortes nos lugares reais (J2000), a conta do que está acima do chão às oito da noite
 * e a passagem para um desenho redondo, visto de quem olha para cima. Sem rede e sem localização: só duas latitudes, a do sul e a do norte do Brasil.
 */
/** `sigla da constelação, ascensão em horas, declinação em graus, brilho`. Quanto menor o brilho, mais forte a estrela. */
const LISTA = `
Cru 12.443 -63.10 .8;Cru 12.795 -59.69 1.2;Cru 12.519 -57.11 1.6;Cru 12.252 -58.75 2.8;Cru 12.356 -60.40 3.6
Cen 14.660 -60.83 -.1;Cen 14.064 -60.37 .6;Cen 14.111 -36.37 2.1;Cen 12.692 -48.96 2.2;Cen 13.665 -53.47 2.3;Cen 14.592 -42.16 2.3;Cen 13.926 -47.29 2.5;Cen 12.139 -50.72 2.6;Cen 13.343 -36.71 2.8;Cen 11.350 -54.49 3.9;Cen 14.986 -42.10 3.1
Mus 12.620 -69.14 2.7;Mus 12.771 -68.11 3.0;Mus 12.541 -72.13 3.8;Mus 13.038 -71.55 3.6
Car 6.399 -52.70 -.7;Car 9.220 -69.72 1.7;Car 8.375 -59.51 1.9;Car 9.285 -59.28 2.2;Car 10.716 -64.39 2.8;Car 9.785 -65.07 2.9;Car 10.229 -70.04 3.3;Car 7.946 -52.98 3.5
Vel 8.159 -47.34 1.7;Vel 8.745 -54.71 2.0;Vel 9.133 -43.43 2.2;Vel 9.369 -55.01 2.5;Vel 10.779 -49.42 2.7;Vel 9.948 -54.57 3.5;Vel 9.512 -40.47 3.6
Pup 8.060 -40.00 2.2;Pup 7.286 -37.10 2.7;Pup 8.126 -24.30 2.8;Pup 6.832 -50.61 2.9;Pup 6.629 -43.20 3.2;Pup 7.487 -43.30 3.3
TrA 16.811 -69.03 1.9;TrA 15.919 -63.43 2.8;TrA 15.315 -68.68 2.9
Ara 17.531 -49.88 2.9;Ara 17.422 -55.53 2.8;Ara 16.977 -55.99 3.1;Ara 16.830 -59.04 3.8
Lup 14.699 -47.39 2.3;Lup 14.976 -43.13 2.7;Lup 15.586 -41.17 2.8;Lup 15.356 -40.65 3.2;Lup 15.378 -44.69 3.4
Cir 14.708 -64.98 3.2;Nor 16.331 -50.16 4.0
Sco 16.490 -26.43 1.0;Sco 16.006 -22.62 2.3;Sco 15.981 -26.11 2.9;Sco 15.948 -29.21 3.9;Sco 16.091 -19.81 2.6;Sco 16.353 -25.59 2.9;Sco 16.598 -28.22 2.8;Sco 16.836 -34.29 2.3;Sco 16.864 -38.05 3.0;Sco 16.910 -42.36 3.6;Sco 17.203 -43.24 3.3;Sco 17.622 -43.00 1.9;Sco 17.793 -40.13 3.0;Sco 17.708 -39.03 2.4;Sco 17.560 -37.10 1.6;Sco 17.513 -37.30 2.7
Sgr 18.403 -34.38 1.8;Sgr 18.921 -26.30 2.1;Sgr 19.044 -29.88 2.6;Sgr 18.350 -29.83 2.7;Sgr 18.466 -25.42 2.8;Sgr 18.097 -30.42 3.0;Sgr 18.761 -26.99 3.2;Sgr 19.163 -21.02 2.9
Ori 5.919 7.41 .5;Ori 5.242 -8.20 .1;Ori 5.419 6.35 1.6;Ori 5.533 -.30 2.2;Ori 5.604 -1.20 1.7;Ori 5.679 -1.94 1.8;Ori 5.796 -9.67 2.1;Ori 5.585 9.93 3.4;Ori 5.590 -5.91 2.8;Ori 4.831 6.96 3.2;Ori 4.843 8.90 4.3;Ori 4.853 5.61 3.7;Ori 4.904 2.44 3.7;Ori 4.976 1.71 4.5;Ori 4.915 10.15 4.6
Tau 4.599 16.51 .9;Tau 4.330 15.63 3.6;Tau 4.382 17.54 3.8;Tau 4.477 19.18 3.5;Tau 4.478 15.87 3.4;Tau 5.438 28.61 1.7;Tau 5.627 21.14 3.0;Tau 4.011 12.49 3.4
Tau 3.791 24.11 2.9;Tau 3.819 24.05 3.6;Tau 3.747 24.11 3.7;Tau 3.763 24.37 3.9;Tau 3.772 23.95 4.2;Tau 3.753 24.47 4.3
CMa 6.752 -16.72 -1.5;CMa 6.977 -28.97 1.5;CMa 7.140 -26.39 1.8;CMa 6.378 -17.96 2.0;CMa 7.402 -29.30 2.4;CMi 7.655 5.22 .3;CMi 7.453 8.29 2.9
Gem 7.755 28.03 1.1;Gem 7.577 31.89 1.6;Gem 6.629 16.40 1.9;Gem 6.383 22.51 2.9;Gem 6.732 25.13 3.0
Aur 5.278 46.00 .1;Aur 5.992 44.95 1.9;Aur 5.995 37.21 2.6;Aur 4.950 33.17 2.7
Eri 1.629 -57.24 .5;Eri 5.131 -5.09 2.8;Eri 2.971 -40.30 2.9;Eri 3.967 -13.51 3.0;Lep 5.545 -17.82 2.6;Lep 5.471 -20.76 2.8;Col 5.661 -34.07 2.6
Cet .727 -17.99 2.0;Cet 3.038 4.09 2.5;Ari 2.120 23.46 2.0;Ari 1.911 20.81 2.6;PsA 22.961 -29.62 1.2;Gru 22.137 -46.96 1.7;Gru 22.711 -46.88 2.1;Phe .438 -42.31 2.4;Pav 20.427 -56.74 1.9;Hyi 1.980 -61.57 2.9;Hyi .429 -77.25 2.8;Tuc 22.308 -60.26 2.9
Cyg 20.690 45.28 1.3;Cyg 20.370 40.26 2.2;Cyg 19.750 45.13 2.9;Cyg 20.770 33.97 2.5;Cyg 19.512 27.96 3.1;Cyg 21.216 30.23 3.2;Cyg 20.953 41.17 3.9;Cyg 21.082 43.93 3.7;Cyg 21.246 38.05 3.7;Cyg 21.290 39.39 4.2;Cyg 21.780 49.31 4.2;Cyg 20.996 47.52 4.7
Cep 21.310 62.59 2.5;Cep 22.181 58.20 3.4;Cep 22.828 66.20 3.5;Cep 21.478 70.56 3.2
Cas .153 59.15 2.3;Cas .675 56.54 2.2;Cas .945 60.72 2.5;Cas 1.430 60.24 2.7;Cas 1.907 63.67 3.4;Cas .616 53.90 3.7;Cas .550 62.93 4.2;Cas 1.137 54.92 5.2
And .140 29.09 2.1;And 1.162 35.62 2.1;And 2.065 42.33 2.1;And 23.626 46.46 3.8;Per 3.405 49.86 1.8;Per 3.136 40.96 2.1;Per 3.079 53.51 2.9
Peg 21.736 9.88 2.4;Peg 23.063 28.08 2.4;Peg 23.079 15.21 2.5;Peg .221 15.18 2.8;Lyr 18.616 38.78 0;Lyr 18.982 32.69 3.2;Aql 19.846 8.87 .8;Aql 19.771 10.61 2.7;Aql 19.090 13.86 3.0;Aql 19.425 3.11 3.4;Aqr 21.526 -5.57 2.9;Aqr 22.096 -.32 3.0;Cap 21.784 -16.13 2.9
Leo 10.140 11.97 1.4;Leo 11.818 14.57 2.1;Leo 10.333 19.84 2.0;Leo 11.235 20.52 2.6;Vir 13.420 -11.16 1.0;Vir 12.694 -1.45 2.7;Vir 13.036 10.96 2.8;Boo 14.261 19.18 0;Boo 14.750 27.07 2.4;CrB 15.578 26.71 2.2;Crv 12.263 -17.54 2.6;Crv 12.573 -23.40 2.6;Crv 12.498 -16.52 2.9;Crv 12.169 -22.62 3.0;Hya 9.460 -8.66 2.0;Hya 13.315 -23.17 3.0;Lib 14.848 -16.04 2.8;Lib 15.283 -9.38 2.6
Oph 17.582 12.56 2.1;Oph 17.173 -15.72 2.4;Oph 16.619 -10.57 2.6;Oph 16.239 -3.69 2.7;Ser 15.738 6.43 2.6;Her 16.504 21.49 2.8;Her 16.688 31.60 2.8
UMa 11.062 61.75 1.8;UMa 11.031 56.38 2.4;UMa 11.897 53.69 2.4;UMa 12.257 57.03 3.3;UMa 12.900 55.96 1.8;UMa 13.399 54.93 2.2;UMa 13.792 49.31 1.9;UMi 2.530 89.26 2.0;UMi 14.845 74.16 2.1;Dra 17.943 51.49 2.2`;
export interface Estrela { sigla: string; hora: number; grau: number; brilho: number }
export const ESTRELAS: readonly Estrela[] = LISTA.trim().split(/[;\n]/).map(linha => { const [sigla, hora, grau, brilho] = linha.split(' '); return { sigla, hora: +hora, grau: +grau, brilho: +brilho }; });

const RAD = Math.PI / 180;
export type Ponto = readonly [x: number, y: number];
export type Lugar = 'sul' | 'norte';
/** Curitiba e Belém, em conta redonda. */
export const LATITUDE: Readonly<Record<Lugar, number>> = { sul: -25, norte: -1 };
/** As vinte e quatro metades de mês: 0 é a primeira quinzena de janeiro. */
export const QUINZENAS = 24;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeDaQuinzena = (q: number) => `${q % 2 ? 'fim' : 'começo'} de ${MESES[Math.floor(q / 2)]}`;
export const quinzenaDe = (dia: Date) => dia.getMonth() * 2 + (dia.getDate() > 15 ? 1 : 0);
/** Que hora do céu está passando no alto às oito da noite, no meio da quinzena. Em 22 de setembro, à meia-noite, é a hora zero. */
export const horaDoCeu = (q: number, relogio = 20) => { const dia = q * 365.25 / QUINZENAS + 7.6; return (((dia - 265.5) / 365.25 * 24 + relogio) % 24 + 24) % 24; };

/** Do lugar no céu para o desenho redondo: o alto da cabeça é (0, 0), o chão é o círculo de raio 1, o norte fica em cima e o leste à esquerda, como para quem olha para cima. */
export function noDesenho(hora: number, grau: number, agora: number, latitude: number): { x: number; y: number; altura: number } {
  const H = (agora - hora) * 15 * RAD, d = grau * RAD, f = latitude * RAD, seno = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(H);
  const leste = -Math.cos(d) * Math.sin(H), norte = Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H), k = 1 / Math.max(.02, 1 + seno);
  return { x: -leste * k, y: -norte * k, altura: Math.asin(Math.max(-1, Math.min(1, seno))) / RAD };
}
/** De um risco em volta de um centro, em graus (para a direita é oeste, para baixo é sul), para o lugar no céu. */
export function doRisco(centro: Ponto, [u, v]: Ponto): Ponto {
  const x = -u * RAD / 2, y = -v * RAD / 2, r2 = x * x + y * y, a = centro[0] * 15 * RAD, d = centro[1] * RAD, k = 2 / (1 + r2), seno = 1 - k * r2 / 1;
  const L = x * k, N = y * k, z = seno, grau = Math.asin(Math.max(-1, Math.min(1, N * Math.cos(d) + z * Math.sin(d)))), ra = a + Math.atan2(L, z * Math.cos(d) - N * Math.sin(d));
  return [((ra / RAD / 15) % 24 + 24) % 24, grau / RAD];
}
/** O contrário de `doRisco`: serve para pôr as estrelas embaixo do risco. */
export function noRisco(centro: Ponto, hora: number, grau: number): Ponto {
  const da = (hora - centro[0]) * 15 * RAD, d = grau * RAD, c = centro[1] * RAD, z = Math.sin(d) * Math.sin(c) + Math.cos(d) * Math.cos(c) * Math.cos(da), k = 2 / (1 + z);
  return [-Math.cos(d) * Math.sin(da) * k / RAD, -(Math.sin(d) * Math.cos(c) - Math.cos(d) * Math.sin(c) * Math.cos(da)) * k / RAD];
}
/** O caminho da Via Láctea: do lugar nela (0 é o miolo, em Sagitário) para o céu. */
export function daViaLactea(longe: number, alto = 0): Ponto {
  const l = longe * RAD, b = alto * RAD, polo = 27.128 * RAD, ra = 192.859 * RAD, no = 122.932 * RAD;
  const s = Math.sin(b) * Math.sin(polo) + Math.cos(b) * Math.cos(polo) * Math.cos(no - l), grau = Math.asin(s), a = ra + Math.atan2(Math.cos(b) * Math.sin(no - l), Math.sin(b) * Math.cos(polo) - Math.cos(b) * Math.sin(polo) * Math.cos(no - l));
  return [((a / RAD / 15) % 24 + 24) % 24, grau / RAD];
}
