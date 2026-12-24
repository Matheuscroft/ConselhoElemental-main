/** Mark only deliberate in-page filter/disclosure changes, never ordinary route navigation. */
export const DISCOVERY_NAVIGATION_OPTIONS = {
  replace: true,
  preventScrollReset: true,
  state: { discoveryFilter: true },
};

/** Para quem só troca de cena na mesma página (as leis, as esferas, a Árvore): `state: MESMO_LUGAR`. */
export const MESMO_LUGAR = { mesmoLugar: true };
export const preserveSamePlace = (previousPath: string | undefined, pathname: string, state: unknown) => previousPath === pathname
  && typeof state === 'object' && state !== null && 'mesmoLugar' in state && state.mesmoLugar === true;

export function preserveDiscoveryScroll(previousPath: string | undefined, pathname: string, state: unknown) {
  return previousPath === pathname && pathname === '/mapa'
    && typeof state === 'object' && state !== null
    && 'discoveryFilter' in state && state.discoveryFilter === true;
}
