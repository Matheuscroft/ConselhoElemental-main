/**
 * Ao voltar, a tela abre na altura em que estava, no botão que foi tocado (pedido de Matheus, 27/12/2026). Vale para o voltar do celular e do navegador e para os
 * elos com a seta de voltar. Ir para uma página nova continua abrindo no topo. Fica só na memória, enquanto o app está aberto.
 */
export type Movimento = 'PUSH' | 'REPLACE' | 'POP';
/** O que foi tocado: serve para achar o mesmo botão mesmo que a tela tenha mudado de tamanho. */
export interface Marca { tipo: 'a' | 'button'; chave: string; /** Entre os de mesma chave, qual deles. */ vez: number; /** Distância do alto da janela, em px. */ topo: number }
export interface Parada { key: string; url: string; y: number; marca?: Marca }
export interface Percurso { paradas: readonly Parada[]; onde: number }

const MUITAS = 60;
export const PERCURSO_VAZIO: Percurso = { paradas: [], onde: -1 };

/** Dá um passo no percurso. `volta` é a parada a reabrir na mesma altura; sem ela, a página é nova. */
export function andar({ paradas, onde }: Percurso, movimento: Movimento, key: string, url: string, peloEloDeVoltar = false): { percurso: Percurso; volta?: Parada } {
  if (paradas[onde]?.key === key) return { percurso: { paradas, onde } };
  if (movimento === 'POP') {
    const i = paradas.findIndex(parada => parada.key === key);
    return i < 0 ? { percurso: { paradas: [{ key, url, y: 0 }], onde: 0 } } : { percurso: { paradas, onde: i }, volta: paradas[i] };
  }
  if (movimento === 'REPLACE' && onde >= 0) return { percurso: { paradas: paradas.map((parada, i) => i === onde ? { key, url, y: parada.y } : parada), onde } };
  const antes = paradas.slice(0, onde + 1), volta = peloEloDeVoltar ? [...antes].reverse().find(parada => parada.url === url) : undefined;
  const depois = [...antes, { key, url, y: volta?.y ?? 0, marca: volta?.marca }].slice(-MUITAS);
  return { percurso: { paradas: depois, onde: depois.length - 1 }, volta };
}

/** Guarda na parada atual a altura e, quando houve toque, o que foi tocado. */
export const guardarLugar = ({ paradas, onde }: Percurso, y: number, marca?: Marca): Percurso => ({ onde, paradas: paradas.map((parada, i) => i === onde ? { ...parada, y, marca } : parada) });

const chaveDe = (peca: Element) => (peca.tagName === 'A' ? peca.getAttribute('href') : peca.getAttribute('aria-label') ?? peca.textContent)?.trim().slice(0, 120) ?? '';
const iguais = (tipo: Marca['tipo'], chave: string) => [...document.querySelectorAll(tipo)].filter(peca => chaveDe(peca) === chave);

export function marcar(peca: Element): Marca {
  const tipo = peca.tagName === 'A' ? 'a' : 'button', chave = chaveDe(peca);
  return { tipo, chave, vez: iguais(tipo, chave).findIndex(igual => igual === peca), topo: peca.getBoundingClientRect().top };
}
/** Os elos de voltar do app trazem a seta para a esquerda. */
export const ehEloDeVoltar = (peca: Element) => peca.tagName === 'A' && peca.querySelector('.lucide-arrow-left, .lucide-chevron-left') !== null;

/** A altura certa agora: a do botão tocado, se ele já está na tela; senão, a que ficou guardada. */
function alturaDe({ y, marca }: Parada): { y: number; achou: boolean } {
  if (!marca) return { y, achou: true };
  const achados = iguais(marca.tipo, marca.chave), peca = achados[marca.vez] ?? achados[0];
  if (!peca) return { y, achou: false };
  // Uma lista que estava aberta volta fechada: abre de novo, para o botão aparecer.
  for (let grupo = peca.closest('details'); grupo; grupo = grupo.parentElement?.closest('details') ?? null) grupo.open = true;
  const caixa = peca.getBoundingClientRect();
  return caixa.height ? { y: Math.max(0, caixa.top + window.scrollY - marca.topo), achou: true } : { y, achou: false };
}

const DESISTE = 3000, FIRME = 400, TOQUES = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/** Leva à parada e segura ali enquanto a página termina de abrir. Qualquer toque da pessoa solta na hora. Devolve como parar. */
export function voltarPara(parada: Parada, aoParar: () => void): () => void {
  let quadro = 0, parou = false, desde = performance.now(); const inicio = desde;
  const parar = () => {
    if (parou) return;
    parou = true; cancelAnimationFrame(quadro);
    for (const toque of TOQUES) window.removeEventListener(toque, parar, true);
    aoParar();
  };
  const passo = () => {
    if (parou) return;
    const agora = performance.now(), { y, achou } = alturaDe(parada), cabe = Math.max(0, document.documentElement.scrollHeight - window.innerHeight), alvo = Math.min(y, cabe);
    if (Math.abs(window.scrollY - alvo) > 1) { window.scrollTo({ top: alvo, left: 0, behavior: 'instant' }); desde = agora; }
    if ((achou && y <= cabe + 1 && agora - desde > FIRME) || agora - inicio > DESISTE) parar(); else quadro = requestAnimationFrame(passo);
  };
  for (const toque of TOQUES) window.addEventListener(toque, parar, { capture: true, passive: true });
  passo();
  return parar;
}
