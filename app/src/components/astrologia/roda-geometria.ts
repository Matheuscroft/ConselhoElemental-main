/**
 * Onde cada coisa cai na roda. O ponto `base` (o Ascendente, ou 0° de Áries sem a hora) fica à esquerda e o
 * zodíaco corre no sentido anti-horário, como nos mapas impressos.
 */
export const CENTRO = 180;

export function pontoDaRoda(longitude: number, base: number, raio: number): [number, number] {
  const angulo = (180 + longitude - base) * Math.PI / 180;
  const casas = (n: number) => Math.round(n * 100) / 100;
  return [casas(CENTRO + raio * Math.cos(angulo)), casas(CENTRO - raio * Math.sin(angulo))];
}

/**
 * Afasta os glifos que se sobreporiam, sem trocar a ordem: cada grupo apertado se abre em volta do próprio meio.
 * Devolve a longitude onde desenhar cada um, na ordem recebida.
 */
export function espalhar(longitudes: readonly number[], minimo = 11): number[] {
  const itens = longitudes.map((longitude, indice) => ({ indice, longitude: ((longitude % 360) + 360) % 360 })).sort((a, b) => a.longitude - b.longitude);
  const n = itens.length;
  if (!n) return [];
  // Começa depois do maior vazio, para nenhum grupo atravessar a emenda de 360°.
  let inicio = 0;
  let maior = -1;
  for (let i = 0; i < n; i += 1) {
    const vazio = (itens[i].longitude - itens[(i + n - 1) % n].longitude + 360) % 360;
    if (vazio > maior) { maior = vazio; inicio = i; }
  }
  const fila = Array.from({ length: n }, (_, i) => itens[(inicio + i) % n]);
  const origem = fila[0].longitude;
  const retas = fila.map(item => (item.longitude - origem + 360) % 360);
  const grupos: { soma: number; quantos: number }[] = [];
  for (const posicao of retas) {
    let grupo = { soma: posicao, quantos: 1 };
    while (grupos.length) {
      const anterior = grupos[grupos.length - 1];
      const fimDoAnterior = anterior.soma / anterior.quantos + (anterior.quantos - 1) * minimo / 2;
      if (grupo.soma / grupo.quantos - (grupo.quantos - 1) * minimo / 2 - fimDoAnterior >= minimo) break;
      grupos.pop();
      grupo = { soma: anterior.soma + grupo.soma, quantos: anterior.quantos + grupo.quantos };
    }
    grupos.push(grupo);
  }
  const abertas = grupos.flatMap(({ soma, quantos }) => Array.from({ length: quantos }, (_, i) => soma / quantos + (i - (quantos - 1) / 2) * minimo));
  const saida = new Array<number>(n);
  fila.forEach((item, i) => { saida[item.indice] = (abertas[i] + origem + 360) % 360; });
  return saida;
}
