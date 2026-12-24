/**
 * As 24 runas do futhark antigo e os 64 hexagramas do I Ching (ADR-014, outras artes). O nome e um sentido curto, sem previsão. Os nomes
 * das runas são reconstruídos, e o uso delas como oráculo é em boa parte moderno. Textos em rascunho. Puro.
 */
export interface Runa { id: string; sinal: string; nome: string; sentido: string; /** O desenho é igual de cabeça para baixo. */ simetrica?: true }
const r = (sinal: string, nome: string, sentido: string, simetrica?: true): Runa => ({ id: nome.toLowerCase(), sinal, nome, sentido, ...(simetrica ? { simetrica } : {}) });
export const RUNAS: readonly Runa[] = [
  r('ᚠ', 'Fehu', 'gado, riqueza que circula'), r('ᚢ', 'Uruz', 'auroque, força bruta'), r('ᚦ', 'Thurisaz', 'gigante ou espinho, o que barra'), r('ᚨ', 'Ansuz', 'um deus, a palavra'),
  r('ᚱ', 'Raidho', 'cavalgada, viagem'), r('ᚲ', 'Kenaz', 'tocha, saber'), r('ᚷ', 'Gebo', 'presente, troca', true), r('ᚹ', 'Wunjo', 'alegria'),
  r('ᚺ', 'Hagalaz', 'granizo, o que rompe', true), r('ᚾ', 'Nauthiz', 'necessidade', true), r('ᛁ', 'Isa', 'gelo, pausa', true), r('ᛃ', 'Jera', 'ano, colheita', true),
  r('ᛇ', 'Eihwaz', 'teixo, o que resiste', true), r('ᛈ', 'Perthro', 'sentido incerto, talvez o copo de dados', undefined), r('ᛉ', 'Algiz', 'alce, proteção'), r('ᛊ', 'Sowilo', 'sol', true),
  r('ᛏ', 'Tiwaz', 'o deus Tyr, o que é justo'), r('ᛒ', 'Berkano', 'bétula, o que brota'), r('ᛖ', 'Ehwaz', 'cavalo, parceria'), r('ᛗ', 'Mannaz', 'gente'),
  r('ᛚ', 'Laguz', 'água, lago'), r('ᛜ', 'Ingwaz', 'o deus Ing, semente', true), r('ᛞ', 'Dagaz', 'dia, clareza', true), r('ᛟ', 'Othala', 'herança, lar'),
];
export const runaPorId = (id: string) => RUNAS.find(runa => runa.id === id);

export interface Hexagrama { numero: number; chines: string; pinyin: string; nome: string }
const HEX = `乾 Qián|Força criadora;坤 Kūn|Receptividade;屯 Zhūn|Dificuldade no começo;蒙 Méng|Inexperiência;需 Xū|Espera;訟 Sòng|Conflito;師 Shī|Exército;比 Bǐ|União
小畜 Xiǎo Chù|Pequena contenção;履 Lǚ|Conduta;泰 Tài|Paz;否 Pǐ|Estagnação;同人 Tóng Rén|Companheiros;大有 Dà Yǒu|Grande posse;謙 Qiān|Modéstia;豫 Yù|Entusiasmo
隨 Suí|Seguir;蠱 Gǔ|Consertar o que se estragou;臨 Lín|Aproximação;觀 Guān|Contemplação;噬嗑 Shì Kè|Morder;賁 Bì|Beleza;剝 Bō|Desmoronar;復 Fù|Retorno
無妄 Wú Wàng|Inocência;大畜 Dà Chù|Grande contenção;頤 Yí|Nutrição;大過 Dà Guò|Grande excesso;坎 Kǎn|Abismo;離 Lí|Fogo que adere;咸 Xián|Influência;恆 Héng|Duração
遯 Dùn|Retirada;大壯 Dà Zhuàng|Grande força;晉 Jìn|Progresso;明夷 Míng Yí|Luz ferida;家人 Jiā Rén|Família;睽 Kuí|Oposição;蹇 Jiǎn|Obstáculo;解 Xiè|Alívio
損 Sǔn|Diminuição;益 Yì|Aumento;夬 Guài|Decisão;姤 Gòu|Encontro;萃 Cuì|Reunião;升 Shēng|Subida;困 Kùn|Aperto;井 Jǐng|Poço
革 Gé|Mudança profunda;鼎 Dǐng|Caldeirão;震 Zhèn|Trovão;艮 Gèn|Quietude;漸 Jiàn|Avanço gradual;歸妹 Guī Mèi|A noiva;豐 Fēng|Plenitude;旅 Lǚ|Viajante
巽 Xùn|Vento suave;兌 Duì|Alegria;渙 Huàn|Dispersão;節 Jié|Limite;中孚 Zhōng Fú|Verdade interior;小過 Xiǎo Guò|Pequeno excesso;既濟 Jì Jì|Já completo;未濟 Wèi Jì|Ainda não completo`;
export const HEXAGRAMAS: readonly Hexagrama[] = HEX.split(/[;\n]/).map((linha, i) => {
  const [antes, nome] = linha.split('|'), [chines, ...pinyin] = antes.split(' ');
  return { numero: i + 1, chines, pinyin: pinyin.join(' '), nome };
});

/** De baixo para cima, `1` inteira e `0` partida. */
const TRIGRAMAS = ['111', '100', '010', '001', '000', '011', '101', '110'] as const;
export const NOME_DO_TRIGRAMA: Readonly<Record<string, string>> = { 111: 'Céu', 100: 'Trovão', '010': 'Água', '001': 'Montanha', '000': 'Terra', '011': 'Vento', 101: 'Fogo', 110: 'Lago' };
/** A ordem do rei Wen. Linha: trigrama de baixo; coluna: o de cima, os dois na ordem de `TRIGRAMAS`. */
const REI_WEN = [
  [1, 34, 5, 26, 11, 9, 14, 43], [25, 51, 3, 27, 24, 42, 21, 17], [6, 40, 29, 4, 7, 59, 64, 47], [33, 62, 39, 52, 15, 53, 56, 31],
  [12, 16, 8, 23, 2, 20, 35, 45], [44, 32, 48, 18, 46, 57, 50, 28], [13, 55, 63, 22, 36, 37, 30, 49], [10, 54, 60, 41, 19, 61, 38, 58],
];
/** `linhas`: seis, de baixo para cima, `true` para a inteira. */
export function hexagramaDe(linhas: readonly boolean[]): Hexagrama {
  const bits = linhas.map(linha => linha ? '1' : '0').join(''), baixo = TRIGRAMAS.indexOf(bits.slice(0, 3) as typeof TRIGRAMAS[number]), cima = TRIGRAMAS.indexOf(bits.slice(3) as typeof TRIGRAMAS[number]);
  if (linhas.length !== 6) throw new Error('Um hexagrama tem seis linhas.');
  return HEXAGRAMAS[REI_WEN[baixo][cima] - 1];
}
