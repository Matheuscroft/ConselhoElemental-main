/**
 * As runas por dentro (ADR-031, seção 18): o que é antigo e o que é leitura de hoje, a escrita e a runa composta. Os nomes e sinais são os
 * do Oráculo (`runas-e-hexagramas.ts`). Não prevê, não promete e não dá pontos. Textos em rascunho, até Matheus revisar. Puro.
 */
import { RUNAS as DO_ORACULO, type Runa } from '@/lib/oraculo/runas-e-hexagramas';
import { semAcento } from './caminhos';
import { TRACOS_DAS_RUNAS, type Reta } from './runas-tracos';

export interface RunaPorDentro extends Runa { som: string; /** O que os poemas medievais dizem dela. */ poemas: string; hoje: string; duvida?: string; cuidado?: string; retas: readonly Reta[] }
const NAZISMO = 'O nazismo usou esta runa, e grupos de ódio ainda usam.';
const SO_INGLES = 'Só o poema inglês fala dela.';
type Texto = Omit<RunaPorDentro, keyof Runa | 'retas'>;
const TEXTOS: Readonly<Record<string, Texto>> = {
  fehu: { som: 'f', poemas: 'A riqueza alegra, mas põe parentes em briga. O poema inglês manda repartir.', hoje: 'Sustento, ganho, o que circula.' },
  uruz: { som: 'u', poemas: 'No poema inglês é o auroque, boi selvagem que luta com os chifres. Nos nórdicos, é chuva fina ou escória de ferro.', hoje: 'Vigor, saúde, força crua.', duvida: 'O nome antigo é incerto.' },
  thurisaz: { som: 'th, como no inglês "thing"', poemas: 'Um gigante que traz desgraça, nos poemas nórdicos. Um espinho que fere quem toca, no inglês.', hoje: 'Barreira, defesa, conflito.', duvida: 'O nome antigo é incerto.' },
  ansuz: { som: 'a', poemas: 'O deus que governa Valhalla, no islandês. A foz de um rio, no norueguês. A boca, de onde vem a fala, no inglês.', hoje: 'Palavra, conselho, inspiração.' },
  raidho: { som: 'r', poemas: 'Cavalgar parece fácil para quem está em casa. É alegria de quem monta e cansaço do cavalo.', hoje: 'Viagem, rumo, ritmo.' },
  kenaz: { som: 'k', poemas: 'A tocha que ilumina a casa, no inglês. Uma ferida que adoece crianças, nos nórdicos.', hoje: 'Luz, saber, criação.', duvida: 'O nome antigo é incerto. "Tocha" vem só do inglês.' },
  gebo: { som: 'g, como em "gato"', poemas: `${SO_INGLES} Dar traz honra e ampara quem não tem nada.`, hoje: 'Troca, presente, parceria.' },
  wunjo: { som: 'w, como o "u" de "quase"', poemas: `${SO_INGLES} A alegria é de quem vive sem dor e tem uma boa casa.`, hoje: 'Alegria, harmonia, pertencer.' },
  hagalaz: { som: 'h soprado, como no inglês "house"', poemas: 'O mais frio dos grãos. Cai do céu, o vento o joga, e depois vira água.', hoje: 'Ruptura, o que vem de fora e muda tudo.' },
  nauthiz: { som: 'n', poemas: 'O aperto que deixa pouca escolha. No inglês, ajuda quem lhe dá ouvidos a tempo.', hoje: 'Necessidade, limite, paciência.' },
  isa: { som: 'i', poemas: 'Ponte larga e telhado das ondas. Brilha como joia, e escorrega.', hoje: 'Pausa, silêncio, o que está parado.' },
  jera: { som: 'i curto, como em "iate"', poemas: 'O ano bom, com o campo crescido e fruto para ricos e pobres.', hoje: 'Colheita, tempo certo, ciclo.' },
  eihwaz: { som: 'uma vogal entre "e" e "i"', poemas: 'O teixo, árvore verde no inverno e firme na raiz. Dá um bom arco.', hoje: 'Resistência, passagem, raiz.', duvida: 'Ninguém sabe ao certo que som ela tinha.' },
  perthro: { som: 'p', poemas: `${SO_INGLES} É jogo e riso entre guerreiros, sem dizer o que é.`, hoje: 'Acaso, segredo, sorte.', duvida: 'O sentido do nome se perdeu.' },
  algiz: { som: 'z, no fim das palavras', poemas: `${SO_INGLES} É um junco do brejo que corta quem o agarra.`, hoje: 'Proteção, alerta.', duvida: 'O nome original se perdeu, e "proteção" é leitura moderna.', cuidado: NAZISMO },
  sowilo: { som: 's', poemas: 'O sol é a esperança de quem navega e derrete o gelo.', hoje: 'Clareza, energia, vitória.', cuidado: NAZISMO },
  tiwaz: { som: 't', poemas: 'O deus Tyr, de uma mão só. No inglês, uma estrela-guia que nunca falha.', hoje: 'Justiça, coragem, palavra cumprida.', cuidado: NAZISMO },
  berkano: { som: 'b', poemas: 'A bétula de folha verde, que não dá fruto e mesmo assim brota.', hoje: 'Nascimento, cuidado, recomeço.' },
  ehwaz: { som: 'e', poemas: `${SO_INGLES} O cavalo é alegria dos nobres e consolo de quem não para.`, hoje: 'Parceria, confiança, movimento.' },
  mannaz: { som: 'm', poemas: 'A pessoa é a alegria dos seus, e também é feita de pó.', hoje: 'Gente, comunidade, você mesmo.' },
  laguz: { som: 'l', poemas: 'Queda-d’água, casa dos peixes, mar que assusta quem navega.', hoje: 'Emoção, intuição, fluir.', duvida: 'O nome antigo é incerto.' },
  ingwaz: { som: 'ng, como no fim de "sangue"', poemas: `${SO_INGLES} Ing foi visto entre os daneses e partiu pelas ondas no seu carro.`, hoje: 'Semente, descanso que prepara.' },
  dagaz: { som: 'd', poemas: `${SO_INGLES} A luz do dia dá esperança a ricos e pobres.`, hoje: 'Virada, clareza, despertar.' },
  othala: { som: 'o', poemas: `${SO_INGLES} A terra da família é querida por quem vive bem nela.`, hoje: 'Herança, lar, raízes.', cuidado: NAZISMO },
};
export const RUNAS: readonly RunaPorDentro[] = DO_ORACULO.map(runa => ({ ...runa, ...TEXTOS[runa.id], retas: TRACOS_DAS_RUNAS[runa.id] }));
export const buscarRunas = (busca: string): readonly RunaPorDentro[] => { const alvo = semAcento(busca.trim()); return alvo ? RUNAS.filter(runa => semAcento(`${runa.nome} ${runa.sentido}`).includes(alvo)) : []; };
export const runaPorDentro = (id: string | null | undefined) => RUNAS.find(runa => runa.id === id);
/** A ordem antiga vai em três grupos de oito, os "ættir". */
export const GRUPOS_DE_RUNAS = ['Primeiro grupo de oito', 'Segundo grupo de oito', 'Terceiro grupo de oito'].map((nome, i) => ({ nome, runas: RUNAS.slice(i * 8, i * 8 + 8) }));
export const desenhoDaRuna = (id: string) => `/compendio/runas/${id}.webp`;
export const FONTES_DAS_RUNAS = [
  { nome: 'Poemas rúnicos', url: 'https://en.wikisource.org/wiki/Rune_poems' }, { nome: 'Futhark antigo', url: 'https://en.wikipedia.org/wiki/Elder_Futhark' },
  { nome: 'Magia rúnica', url: 'https://en.wikipedia.org/wiki/Runic_magic' }, { nome: 'Uso por grupos de ódio (ADL)', url: 'https://www.adl.org/resources/hate-symbol/othala-rune' },
] as const;
export const HISTORIA_DAS_RUNAS = [
  { nome: 'O que são', texto: 'Um alfabeto dos povos germânicos e nórdicos, com inscrições desde cerca do ano 160. Este conjunto, o futhark antigo, tem 24 letras. A lista em ordem mais antiga está numa pedra de Kylver, na Suécia, de cerca do ano 400.' },
  { nome: 'O que é antigo', texto: 'O som, a ordem e boa parte dos nomes. Os nomes foram refeitos por estudiosos, a partir de poemas medievais. O uso em amuletos também é antigo, e um poema nórdico ensina runas de vitória, de cura e de fala.' },
  { nome: 'O que é moderno', texto: 'O jeito de ler a sorte com elas. Tácito, no ano 98, descreve um sorteio com sinais em madeira, mas não se sabe se eram runas. A runa em branco é do século XX.' },
] as const;

// ---------- escrever ----------

export const LIMITE_DA_ESCRITA = 60;
/** Do som do português para a runa mais próxima. A ordem importa: os pares vêm antes das letras. */
const SONS: readonly (readonly [RegExp, readonly string[]])[] = [
  [/^lh/, ['laguz', 'jera']], [/^nh/, ['nauthiz', 'jera']], [/^(ch|sh)/, ['sowilo']], [/^ph/, ['fehu']], [/^th/, ['tiwaz']], [/^ng(?![aeiou])/, ['ingwaz']],
  [/^qu(?=[ei])/, ['kenaz']], [/^qu/, ['kenaz', 'wunjo']], [/^gu(?=[ei])/, ['gebo']], [/^g(?=[ei])/, ['jera']], [/^c(?=[ei])/, ['sowilo']],
  [/^a/, ['ansuz']], [/^b/, ['berkano']], [/^[ckq]/, ['kenaz']], [/^d/, ['dagaz']], [/^e/, ['ehwaz']], [/^f/, ['fehu']], [/^g/, ['gebo']], [/^h/, []], [/^[iy]/, ['isa']], [/^j/, ['jera']],
  [/^l/, ['laguz']], [/^m/, ['mannaz']], [/^n/, ['nauthiz']], [/^o/, ['othala']], [/^p/, ['perthro']], [/^r/, ['raidho']], [/^[sx]/, ['sowilo']], [/^t/, ['tiwaz']], [/^u/, ['uruz']], [/^[vw]/, ['wunjo']], [/^z/, ['algiz']],
];
/** Uma lista de palavras, cada uma com as suas runas. Letra dobrada vira uma só, como era costume; o "h" mudo não se escreve. */
export function escreverEmRunas(texto: string): string[][] {
  // O "ç" perde o rabinho junto com os acentos: vira "s" antes disso.
  return semAcento(texto.slice(0, LIMITE_DA_ESCRITA).normalize('NFC').replace(/[çÇ]/g, 's')).split(/[^a-z]+/).filter(Boolean).map(palavra => {
    const runas: string[] = [];
    for (let resto = palavra; resto;) {
      const [padrao, ids] = SONS.find(([regra]) => regra.test(resto))!;
      for (const id of ids) if (runas.at(-1) !== id) runas.push(id);
      resto = resto.slice(padrao.exec(resto)![0].length);
    }
    return runas;
  }).filter(runas => runas.length);
}
const SEPARA = ' ᛫ ';
export const emSinais = (palavras: readonly (readonly string[])[]) => palavras.map(runas => runas.map(id => runaPorDentro(id)!.sinal).join('')).join(SEPARA);

// ---------- juntar ----------

export type Forma = 'tronco' | 'pilha';
export const FORMAS: readonly { id: Forma; nome: string }[] = [{ id: 'tronco', nome: 'No mesmo tronco' }, { id: 'pilha', nome: 'Uma sobre a outra' }];
export const MAIOR_COMPOSTA = 3;
const deLado = (retas: readonly Reta[]) => { const soma = retas.reduce((total, [a, , c]) => total + a + c, 0); return Math.abs(soma) > .01; };
/**
 * A runa composta: duas ou três numa figura só, no quadro de 0 a 1000 do sigilo. No mesmo tronco, a segunda vira para o outro lado, para as
 * duas aparecerem (as inscrições antigas viravam as letras assim). Na pilha, uma fica sobre a outra, na mesma haste.
 */
export function juntarRunas(ids: readonly string[], forma: Forma): number[][] {
  const escolhidas = [...new Set(ids)].slice(0, MAIOR_COMPOSTA).flatMap(id => runaPorDentro(id) ?? []), n = escolhidas.length, vistas = new Set<string>(), tracos: number[][] = [];
  const pilha = forma === 'pilha' && n > 1, alto = pilha ? 400 / n : 400, largo = pilha ? 400 / Math.sqrt(n) : 400;
  escolhidas.forEach((runa, i) => {
    const lado = !pilha && i === 1 && deLado(runa.retas) ? -1 : 1, meio = pilha ? 100 + alto * (2 * i + 1) : 500;
    for (const [a, b, c, d] of runa.retas) {
      const de = [Math.round(500 + a * lado * largo), Math.round(meio - b * alto)], ate = [Math.round(500 + c * lado * largo), Math.round(meio - d * alto)], chave = [de.join(), ate.join()].sort().join('|');
      if (!vistas.has(chave)) { vistas.add(chave); tracos.push([...de, ...ate]); }
    }
  });
  return tracos;
}
export const nomeDaComposta = (ids: readonly string[]) => ids.flatMap(id => runaPorDentro(id)?.nome ?? []).join(', ').replace(/, ([^,]*)$/, ' e $1');
