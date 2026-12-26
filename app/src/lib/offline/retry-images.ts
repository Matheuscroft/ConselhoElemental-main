/**
 * Uma imagem do app que falha ao carregar (rede que oscilou, troca de versão no meio) ficava quebrada até a pessoa sair
 * da tela. Aqui ela é pedida de novo, com espera crescente, e outra vez quando a conexão ou o app voltam. Só as imagens
 * servidas pelo próprio app: foto da pessoa e capa de fora têm o seu tratamento. O mesmo endereço, para não duplicar a cópia do aparelho.
 */
export const ESPERAS_MS = [1_000, 4_000, 15_000] as const;

export function retryImages(surface: Window = window) {
  const { document } = surface, falhas = new Map<HTMLImageElement, { src: string; vezes: number }>();
  const pedir = (img: HTMLImageElement) => {
    const falha = falhas.get(img), src = img.getAttribute('src');
    // Saiu da tela, trocou de imagem ou já abriu: não há o que refazer.
    if (!falha || !src || !img.isConnected || falha.src !== src || img.naturalWidth > 0) { falhas.delete(img); return; }
    if (surface.navigator.onLine) img.setAttribute('src', src);
  };
  const deNovo = () => { for (const [img, falha] of [...falhas]) { falha.vezes = 0; pedir(img); } };
  // `error` e `load` de imagem não sobem pela página: só se escutam na captura.
  document.addEventListener('error', evento => {
    const img = evento.target as HTMLImageElement | null, src = img?.tagName === 'IMG' ? img.getAttribute('src') : null;
    if (!img || !src || !/^\/(?!\/)/.test(src)) return;
    const antes = falhas.get(img), falha = antes?.src === src ? antes : { src, vezes: 0 }, espera = ESPERAS_MS[falha.vezes++];
    falhas.set(img, falha);
    if (espera) surface.setTimeout(() => pedir(img), espera);
  }, true);
  document.addEventListener('load', evento => { falhas.delete(evento.target as HTMLImageElement); }, true);
  surface.addEventListener('online', deNovo);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') deNovo(); });
}
