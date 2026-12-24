import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/**
 * What each opening downloads first. The script at the top of `index.html` already knows, from the address
 * and the saved access, which screen comes next; the build hands it the files of each one, so they come in
 * parallel with the startup instead of after it. Whoever is arriving gets the entry screens alone: the app,
 * by far the heaviest piece, is left for when they are on screen. The app itself comes whole: its core first,
 * then, at low priority, what the core imports (`resto`) and the page everyone lands on (`santuario`), which
 * would otherwise be three trips to the network, each one waiting for the one before.
 * Downloading runs nothing: no store is created and no progress is read before the startup guards.
 */
export const TELAS = {
  app: ['bootstrap-app', 'mount-account-resume', 'mount-account-app'],
  santuario: ['ElementalPreview'],
  'boas-vindas': ['mount-entry-welcome'],
  acesso: ['mount-account-workspace'],
  recuperar: ['mount-account-recovery'],
} as const;
export const LUGAR = '/*baixa*/{}';
/** Where the page receives the sheet of the entry scene. */
export const FOLHA = '<!--altar-->';

interface Pedaco { type: string; name?: string; isEntry?: boolean; imports?: string[]; viteMetadata?: { importedCss?: Set<string> } }

/** The files of each opening: the pieces themselves and what they import, never the same file in two lists that come together. */
export function arquivosPorTela(bundle: Record<string, Pedaco>): Record<keyof typeof TELAS | 'resto', string[]> {
  const doNome = (nome: string) => {
    const achado = Object.keys(bundle).find((arquivo) => bundle[arquivo].type === 'chunk' && bundle[arquivo].name === nome);
    if (!achado) throw new Error(`A abertura procura o pedaço "${nome}", que não existe nesta compilação.`);
    return achado;
  };
  const comImportados = (arquivo: string, vistos = new Set<string>()) => {
    const pedaco = bundle[arquivo];
    // The startup itself (the entry) is already in the page.
    if (!pedaco || pedaco.isEntry || vistos.has(arquivo)) return vistos;
    vistos.add(arquivo);
    for (const outro of pedaco.imports ?? []) comImportados(outro, vistos);
    for (const folha of pedaco.viteMetadata?.importedCss ?? []) vistos.add(folha);
    return vistos;
  };
  const rotas = (nomes: Iterable<string>, fora: { has(nome: string): boolean } = new Set<string>()) => [...nomes].filter((arquivo) => !fora.has(arquivo)).map((arquivo) => `/${arquivo}`);
  const nucleo = new Set(TELAS.app.map(doNome));
  const inteiro = new Set<string>();
  for (const arquivo of nucleo) comImportados(arquivo, inteiro);
  return {
    app: rotas(nucleo),
    resto: rotas(inteiro, nucleo),
    santuario: rotas(comImportados(doNome(TELAS.santuario[0])), inteiro),
    'boas-vindas': rotas(comImportados(doNome(TELAS['boas-vindas'][0]))),
    acesso: rotas(comImportados(doNome(TELAS.acesso[0]))),
    recuperar: rotas(comImportados(doNome(TELAS.recuperar[0]))),
  };
}

/** The sheet of the entry scene (the wizard, the galaxy, the crystals), small enough to live in the page: the opening is already that scene before any file arrives. */
export function folhaDoAltar(raiz: string): string {
  const folha = readFileSync(`${raiz}/src/components/entry/altar.css`, 'utf8');
  return `<style>${folha.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,>]) ?/g, '$1').replace(/;\}/g, '}').trim()}</style>`;
}

export function bootPreload(): Plugin[] {
  let raiz = '.';
  return [{
    name: 'conselho-cena-da-entrada',
    configResolved(config) { raiz = config.root; },
    transformIndexHtml: { order: 'post', handler: (html) => html.replace(FOLHA, () => folhaDoAltar(raiz)) },
  }, {
    name: 'conselho-boot-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        if (!html.includes(LUGAR)) throw new Error('O script da cabeça de index.html perdeu o lugar da lista de arquivos da abertura.');
        return html.replace(LUGAR, () => JSON.stringify(arquivosPorTela(ctx.bundle as unknown as Record<string, Pedaco>)));
      },
    },
  }];
}
