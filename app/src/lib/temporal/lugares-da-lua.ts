/** Os lugares da Lua que dá para achar a olho nu, com o que cada um tem de melhor para contar. Puro e só de exibição. */
import type { VistaDaLua } from './lua-no-tempo';

export interface LugarDaLua { readonly id: string; readonly nome: string; /** Como vai escrito em cima da Lua. */ readonly curto: string; readonly cratera?: true; /** Graus; leste e norte positivos. Nos mares, um ponto de dentro deles onde o nome não encosta no vizinho. */ readonly lat: number; readonly lon: number; readonly fato: string }

export const LUGARES_DA_LUA: readonly LugarDaLua[] = [
  { id: 'chuvas', nome: 'Mar das Chuvas', curto: 'Chuvas', lat: 36, lon: -19, fato: 'Uma bacia de mais de mil quilômetros, aberta por um impacto há 3,9 bilhões de anos.' },
  { id: 'serenidade', nome: 'Mar da Serenidade', curto: 'Serenidade', lat: 26, lon: 19, fato: 'A Apollo 17 pousou na beira dele em dezembro de 1972.' },
  { id: 'tranquilidade', nome: 'Mar da Tranquilidade', curto: 'Tranquilidade', lat: 6, lon: 28, fato: 'Aqui pousou a Apollo 11, em 20 de julho de 1969.' },
  { id: 'crises', nome: 'Mar das Crises', curto: 'Crises', lat: 17, lon: 59.1, fato: 'Um dos primeiros a aparecer depois da Lua Nova, perto da beirada.' },
  { id: 'fecundidade', nome: 'Mar da Fecundidade', curto: 'Fecundidade', lat: -7.8, lon: 51.3, fato: 'Em 1970, a sonda Luna 16 levou daqui as primeiras amostras colhidas por um robô.' },
  { id: 'tormentas', nome: 'Oceano das Tormentas', curto: 'Tormentas', lat: 18.4, lon: -57.4, fato: 'O maior de todos: mais de 2.500 quilômetros de ponta a ponta.' },
  { id: 'nuvens', nome: 'Mar das Nuvens', curto: 'Nuvens', lat: -21.3, lon: -16.6, fato: 'Guarda crateras antigas, meio afundadas na lava.' },
  { id: 'copernico', nome: 'Cratera Copérnico', curto: 'Copérnico', cratera: true, lat: 9.6, lon: -20.1, fato: 'Mais de 90 quilômetros de largura, com as paredes em degraus.' },
  { id: 'tycho', nome: 'Cratera Tycho', curto: 'Tycho', cratera: true, lat: -43.3, lon: -11.4, fato: 'Jovem para a Lua: 108 milhões de anos. Na Cheia, os riscos claros dela atravessam o disco.' },
];

const GRAU = Math.PI / 180;
/**
 * Onde um lugar cai no disco, em raios da Lua (x para a direita, y para cima), e quanta luz do Sol chega nele (negativo é noite).
 * `face` é o ponto da Lua virado para nós, que balança alguns graus ao longo do mês; no hemisfério sul o disco dá meia-volta.
 */
export function noDisco({ lat, lon }: Pick<LugarDaLua, 'lat' | 'lon'>, { face, sol }: Pick<VistaDaLua, 'face' | 'sol'>, sul: boolean) {
  const f = lat * GRAU, l = lon * GRAU, [la, lo] = face, d = l - lo, lado = sul ? -1 : 1;
  const x = Math.cos(f) * Math.sin(d), y = Math.sin(f) * Math.cos(la) - Math.cos(f) * Math.sin(la) * Math.cos(d), z = Math.sin(f) * Math.sin(la) + Math.cos(f) * Math.cos(la) * Math.cos(d);
  return { x: x * lado, y: y * lado, luz: x * sol[0] + y * sol[1] + z * sol[2] };
}
