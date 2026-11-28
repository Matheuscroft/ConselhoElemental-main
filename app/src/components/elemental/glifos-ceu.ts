/** Glifos do céu: as 8 fases da Lua e os 12 signos. Grade 24x24, só M L H V A Z, sem cor própria (vem de currentColor). */
export interface GlifoLuaDados { traco: string; luz: string | null }
export interface GlifoSignoDados { traco: string }

const CIRCULO_R8 = 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z';

export const FASES_LUA = ['nova', 'crescente', 'quarto-crescente', 'gibosa', 'cheia', 'minguante', 'quarto-minguante', 'balsamica'] as const;
export type FaseLua = (typeof FASES_LUA)[number];

/** Traço do círculo r8 e a 'luz' sempre preenchida, vista do Hemisfério Norte (no Sul o componente gira 180°). */
export const GLIFOS_LUA: Record<FaseLua, GlifoLuaDados> = {
  nova: { traco: CIRCULO_R8, luz: null },
  crescente: { traco: CIRCULO_R8, luz: 'M12 4A8 8 0 0 1 12 20 4 8 0 0 0 12 4Z' },
  'quarto-crescente': { traco: CIRCULO_R8, luz: 'M12 4A8 8 0 0 1 12 20Z' },
  gibosa: { traco: CIRCULO_R8, luz: 'M12 4A8 8 0 0 1 12 20 4 8 0 0 1 12 4Z' },
  cheia: { traco: CIRCULO_R8, luz: CIRCULO_R8 },
  minguante: { traco: CIRCULO_R8, luz: 'M12 4A8 8 0 0 0 12 20 4 8 0 0 0 12 4Z' },
  'quarto-minguante': { traco: CIRCULO_R8, luz: 'M12 4A8 8 0 0 0 12 20Z' },
  balsamica: { traco: CIRCULO_R8, luz: 'M12 4A8 8 0 0 0 12 20 4 8 0 0 1 12 4Z' },
};

export const SIGNOS_CEU = ['aries', 'touro', 'gemeos', 'cancer', 'leao', 'virgem', 'libra', 'escorpiao', 'sagitario', 'capricornio', 'aquario', 'peixes'] as const;
export type SignoCeu = (typeof SIGNOS_CEU)[number];

export const GLIFOS_SIGNO: Record<SignoCeu, GlifoSignoDados> = {
  aries: { traco: 'M12 20.5V9 M12 9A3.75 3.75 0 0 0 4.5 9v1.8 M12 9A3.75 3.75 0 0 1 19.5 9v1.8' },
  touro: { traco: `M12 10a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z M5 4A7.1 7.1 0 0 0 19 4` },
  gemeos: { traco: 'M6 4.5A14 14 0 0 0 18 4.5 M6 19.5A14 14 0 0 1 18 19.5 M9.5 5.6V18.4 M14.5 5.6V18.4' },
  cancer: { traco: 'M7.5 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z M7.5 6.5A10 10 0 0 1 20.5 8 M16.5 12.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z M16.5 17.5A10 10 0 0 1 3.5 16' },
  leao: { traco: 'M7.5 12.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 1 0 0-5.6Z M10.3 15V9A4 4 0 0 1 18.3 9L15.8 16.8A2.2 2.2 0 0 0 20 17.6' },
  virgem: { traco: 'M4 7.5V17 M4 9.5A2.5 2.5 0 0 1 9 9.5V17 M9 9.5A2.5 2.5 0 0 1 14 9.5V19.5 M14 11.5A3.5 3.5 0 0 1 17.5 15L12.5 20' },
  libra: { traco: 'M4 19.5h16 M4 15.5h4.5A3.8 3.8 0 1 1 15.5 15.5H20' },
  escorpiao: { traco: 'M4 7.5V17 M4 9.5A2.5 2.5 0 0 1 9 9.5V17 M9 9.5A2.5 2.5 0 0 1 14 9.5V16.5A2 2 0 0 0 16 18.5H20 M18 16.5 20 18.5 18 20.5' },
  sagitario: { traco: 'M5 19 19 5 M12 5h7v7 M8 11 13 16' },
  capricornio: { traco: 'M3.5 6.5 7 15.5 10.5 6.5V17a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M13.5 20 10.5 22' },
  aquario: { traco: 'M3 10 6 7.5 9 10 12 7.5 15 10 18 7.5 21 10 M3 16 6 13.5 9 16 12 13.5 15 16 18 13.5 21 16' },
  peixes: { traco: 'M6 4A11 11 0 0 1 6 20 M18 4A11 11 0 0 0 18 20 M4.5 12h15' },
};

/** O calendário recebe a fase como nome e emoji (constants/index.ts, que não muda); estes mapas só leem. Emoji por escape para o arquivo não carregar emoji. */
export const FASE_POR_NOME: Record<string, FaseLua> = {
  'Lua Nova': 'nova', 'Lua Crescente': 'crescente', 'Quarto Crescente': 'quarto-crescente', 'Lua Gibosa': 'gibosa',
  'Lua Cheia': 'cheia', 'Lua Minguante': 'minguante', 'Quarto Minguante': 'quarto-minguante', 'Lua Balsâmica': 'balsamica',
};
export const FASE_POR_EMOJI: Record<string, FaseLua> = {
  '\u{1F311}': 'nova', '\u{1F312}': 'crescente', '\u{1F313}': 'quarto-crescente', '\u{1F314}': 'gibosa',
  '\u{1F315}': 'cheia', '\u{1F316}': 'minguante', '\u{1F317}': 'quarto-minguante', '\u{1F318}': 'balsamica',
};
/** Nome (Áries) e caractere (U+2648 a U+2653) do signo para a chave do glifo. */
export const SIGNO_POR_NOME: Record<string, SignoCeu> = {
  'Áries': 'aries', 'Touro': 'touro', 'Gêmeos': 'gemeos', 'Câncer': 'cancer', 'Leão': 'leao', 'Virgem': 'virgem',
  'Libra': 'libra', 'Escorpião': 'escorpiao', 'Sagitário': 'sagitario', 'Capricórnio': 'capricornio', 'Aquário': 'aquario', 'Peixes': 'peixes',
};
export const SIGNO_POR_CARACTERE: Record<string, SignoCeu> = Object.fromEntries(
  SIGNOS_CEU.map((chave, indice) => [String.fromCodePoint(0x2648 + indice), chave]),
);

export const faseDaLua = (nomeOuEmoji: string | null | undefined): FaseLua | null =>
  (nomeOuEmoji ? FASE_POR_NOME[nomeOuEmoji] ?? FASE_POR_EMOJI[nomeOuEmoji.replace(/️/g, '')] ?? null : null);
export const signoDoCeu = (nomeOuCaractere: string | null | undefined): SignoCeu | null =>
  (nomeOuCaractere ? SIGNO_POR_NOME[nomeOuCaractere] ?? SIGNO_POR_CARACTERE[nomeOuCaractere.replace(/︎|️/g, '')] ?? null : null);
