/**
 * Uma interface só: a do celular (Fábio, 04/12/2026).
 *
 * No PC e no tablet o app é a mesma tela de celular numa coluna centralizada. Este plugin faz o
 * CSS (inclusive o do Tailwind) enxergar a coluna, e não a janela:
 * - `min-width` acima de 480px nunca vale: o layout de tela larga some do build;
 * - `max-width` a partir de 480px sempre vale: o ajuste de celular também vale no PC;
 * - `vw` passa a medir a coluna (`--app-vw`);
 * - o que é `position: fixed` e atravessa a janela fica dentro da coluna.
 * Para uma regra que precise mesmo da janela, ponha antes dela o comentário `so-mobile: manter`.
 */
const TETO = 480;
const MARCA = 'so-mobile: manter';
const BORDA = 'max(0px, calc((100% - var(--app-largura, 480px)) / 2))';

const emPx = (numero, unidade) => Number(numero) * (unidade === 'px' ? 1 : 16);
const mantido = (node) => {
  for (let atual = node; atual && atual.type !== 'root'; atual = atual.parent) {
    const antes = atual.prev();
    if (antes?.type === 'comment' && antes.text.includes(MARCA)) return true;
  }
  return false;
};

/** Returns the query as the column sees it: null when it never matches, '' when it always does. */
export function consultaNaColuna(consulta) {
  if (/\bnot\b/.test(consulta)) return consulta;
  const partes = consulta.split(/\s+and\s+|\band(?=\()/).map((parte) => parte.trim()).filter(Boolean);
  const restam = [];
  for (const parte of partes) {
    const largura = parte.match(/^\(\s*(min|max)-width\s*:\s*([\d.]+)(px|r?em)\s*\)$/);
    if (largura) {
      const [, limite, numero, unidade] = largura;
      const px = emPx(numero, unidade);
      if (limite === 'min' && px > TETO) return null;
      if (limite === 'max' && px >= TETO - 0.5) continue;
    }
    restam.push(parte);
  }
  const soTipo = restam.length === 1 && /^(only\s+)?(screen|all)$/.test(restam[0]);
  return soTipo && partes.length > 1 ? '' : restam.join(' and ');
}

export const trocarVw = (valor) => valor.replace(
  /(^|[^\w-])(-?(?:\d*\.)?\d+)[sld]?vw\b/g,
  (_, antes, numero) => `${antes}calc(${numero} * var(--app-vw, 1vw))`,
);

const comprimento = (valor) => /^(0|-?[\d.]+(px|rem|em))$/.test(valor);
const somar = (valor) => (valor === '0' ? BORDA : `calc(${valor} + ${BORDA})`);

function prenderNaColuna(regra) {
  const decls = regra.nodes.filter((node) => node.type === 'decl');
  if (!decls.some((d) => d.prop === 'position' && d.value === 'fixed')) return;
  const por = (nome) => decls.find((d) => d.prop === nome);
  const inset = por('inset');
  if (inset && comprimento(inset.value)) inset.cloneAfter({ prop: 'inset-inline', value: somar(inset.value) });
  const juntos = por('inset-inline');
  if (juntos && comprimento(juntos.value)) juntos.value = somar(juntos.value);
  for (const [a, b] of [['left', 'right'], ['inset-inline-start', 'inset-inline-end']]) {
    const inicio = por(a);
    const fim = por(b);
    if (inicio && fim && comprimento(inicio.value) && comprimento(fim.value)) {
      inicio.value = somar(inicio.value);
      fim.value = somar(fim.value);
    }
  }
}

export default function soMobile() {
  return {
    postcssPlugin: 'so-mobile',
    OnceExit(root) {
      root.walkAtRules('media', (regra) => {
        if (mantido(regra)) return;
        const partes = regra.params.split(',').map((parte) => consultaNaColuna(parte.trim()));
        if (partes.includes('')) { regra.replaceWith(regra.nodes ?? []); return; }
        const vivas = partes.filter((parte) => parte !== null);
        if (vivas.length) regra.params = vivas.join(', ');
        else regra.remove();
      });
      root.walkRules((regra) => { if (!mantido(regra)) prenderNaColuna(regra); });
      root.walkDecls((decl) => {
        if (decl.prop !== '--app-vw' && decl.value.includes('vw') && !mantido(decl.parent)) decl.value = trocarVw(decl.value);
      });
    },
  };
}
soMobile.postcss = true;
