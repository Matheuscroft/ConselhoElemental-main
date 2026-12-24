/**
 * Buscar a localização do aparelho e guardar a cidade mais próxima (Matheus, 24/12/2026). A posição exata não sai daqui: serve só para
 * achar a cidade na lista que já vem com o app, sem consultar serviço nenhum.
 */
import { carregarCidades, type ListaDeCidades } from '@/lib/astrologia/cidades';
import { guardarLugar, lugarDoCeu, type SanctuaryCity } from './sanctuary-city';

type Achada = Pick<SanctuaryCity, 'name' | 'region' | 'latitude' | 'longitude' | 'timeZone'>;
export type ResultadoDaBusca = 'ok' | 'negada' | 'falhou';

const RAD = Math.PI / 180, RAIO_DA_TERRA = 6371;
const distancia = (a: number, b: number, c: number, d: number) => {
  const h = Math.sin((c - a) * RAD / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin((d - b) * RAD / 2) ** 2;
  return 2 * RAIO_DA_TERRA * Math.asin(Math.min(1, Math.sqrt(h)));
};
/** Daqui para longe o nascer do sol já difere uns 10 minutos: vale a posição, arredondada, com o fuso do aparelho. */
const LONGE = 250;

export function cidadeMaisProxima(lista: ListaDeCidades, latitude: number, longitude: number, fusoDoAparelho: string): Achada {
  let melhor = lista.cidades[0], menor = Infinity;
  for (const cidade of lista.cidades) {
    if (Math.abs(cidade[2] - latitude) * 111 >= menor) continue;
    const d = distancia(latitude, longitude, cidade[2], cidade[3]);
    if (d < menor) { menor = d; melhor = cidade; }
  }
  if (menor > LONGE) return { name: 'Sua localização', region: '', latitude: Math.round(latitude), longitude: Math.round(longitude), timeZone: fusoDoAparelho };
  return { name: melhor[0], region: lista.regioes[melhor[1]], latitude: melhor[2], longitude: melhor[3], timeZone: lista.fusos[melhor[4]] };
}

/** Pede ao navegador, que pergunta à pessoa na primeira vez. */
export async function buscarLocalizacao(podeGuardar: () => boolean = () => true): Promise<ResultadoDaBusca> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return 'falhou';
  try {
    const { coords } = await new Promise<GeolocationPosition>((sim, nao) => navigator.geolocation.getCurrentPosition(sim, nao, { enableHighAccuracy: false, timeout: 15_000, maximumAge: 36e5 }));
    const achada = cidadeMaisProxima(await carregarCidades(), coords.latitude, coords.longitude, Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (podeGuardar()) guardarLugar(achada, 'localizacao');
    return 'ok';
  } catch (erro) { return (erro as GeolocationPositionError | undefined)?.code === 1 ? 'negada' : 'falhou'; }
}

const PEDIDA = 'ce:sanctuary:place:asked';
/**
 * Ao entrar no app: quem já liberou tem a cidade atualizada em silêncio; quem nunca respondeu é perguntado uma vez só. Quem escolheu a
 * cidade à mão, ou negou, não é incomodado: muda quando quiser, nas preferências.
 */
export async function localizarAoEntrar(): Promise<void> {
  const automatico = () => lugarDoCeu().origem !== 'escolha';
  if (typeof navigator === 'undefined' || !navigator.geolocation || !automatico()) return;
  const estado = await navigator.permissions?.query({ name: 'geolocation' }).then(permissao => permissao.state, () => 'prompt') ?? 'prompt';
  if (estado === 'denied') return;
  try {
    if (estado === 'prompt' && lugarDoCeu().origem === 'padrao') { if (window.localStorage.getItem(PEDIDA)) return; window.localStorage.setItem(PEDIDA, '1'); }
  } catch { return; }
  await buscarLocalizacao(automatico);
}
