/** Em que corredor um item costuma ficar, por uma lista de palavras dentro do app. Só sugere: a pessoa troca, e a troca vale. Puro. */
import type { CorredorId } from './tipos';

/** Sem acento, sem maiúscula e no singular simples: "Pães" e "pão" são a mesma chave. */
export function chaveDoNome(nome: string): string {
  return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(palavra =>
    palavra.length < 4 ? palavra
      : /(oes|aes)$/.test(palavra) ? `${palavra.slice(0, -3)}ao`
        : /ns$/.test(palavra) ? `${palavra.slice(0, -2)}m`
          : /eis$/.test(palavra) ? `${palavra.slice(0, -3)}el`
            : /s$/.test(palavra) && !/ss$/.test(palavra) ? palavra.slice(0, -1) : palavra).join(' ');
}

const PALAVRAS: Record<Exclude<CorredorId, 'outros'>, string> = {
  hortifruti: 'banana, maçã, pera, uva, laranja, limão, mamão, manga, melancia, melão, abacaxi, abacate, morango, kiwi, goiaba, maracujá, ameixa, pêssego, tangerina, mexerica, bergamota, coco verde, fruta, tomate, cebola, cebolinha, alho, batata, batata doce, mandioca, aipim, macaxeira, inhame, cenoura, beterraba, chuchu, abobrinha, abóbora, berinjela, pepino, pimentão, quiabo, jiló, vagem, brócolis, couve, couve flor, repolho, alface, rúcula, agrião, espinafre, salsinha, coentro, hortelã, manjericão, gengibre, rabanete, milho verde, cogumelo, verdura, legume, salada',
  padaria: 'pão, pão de forma, pão francês, pãozinho, bisnaguinha, baguete, torrada, bolo, sonho, croissant, broa, pão de sal, pão integral, rosca',
  carnes: 'carne, carne moída, bife, frango, peito de frango, coxa, sobrecoxa, asa de frango, linguiça, salsicha, bacon, presunto, mortadela, salame, peito de peru, peixe, tilápia, salmão, sardinha fresca, camarão, porco, lombo, costela, picanha, alcatra, patinho, acém, músculo, fígado, hambúrguer, carne seca, peru, frios',
  laticinios: 'leite, queijo, mussarela, muçarela, requeijão, iogurte, manteiga, margarina, cream cheese, ricota, parmesão, coalhada, ovo, nata, leite fermentado, bebida láctea, creme de ricota, petit suisse',
  mercearia: 'arroz, feijão, macarrão, massa, lasanha, farinha, farinha de trigo, farofa, açúcar, adoçante, sal, óleo, azeite, vinagre, café, chá, achocolatado, leite condensado, creme de leite, leite de coco, leite em pó, coco ralado, molho de tomate, extrato de tomate, molho, ketchup, mostarda, maionese, shoyu, tempero, caldo, orégano, pimenta do reino, canela, fermento, amido de milho, maisena, fubá, cuscuz, tapioca, polvilho, aveia, granola, cereal, biscoito, bolacha, chocolate, bombom, bala, doce de leite, geleia, mel, pasta de amendoim, amendoim, castanha, atum, sardinha, milho, ervilha, lentilha, grão de bico, azeitona, palmito, milho em lata, pipoca, salgadinho, gelatina, pudim, mistura para bolo, sopa, miojo, macarrão instantâneo, barrinha, whey',
  congelados: 'sorvete, açaí, pizza, pizza congelada, lasanha congelada, nugget, batata congelada, pão de queijo, polpa, polpa de fruta, legume congelado, gelo, hambúrguer congelado, salgado congelado',
  bebidas: 'água, água mineral, água com gás, água de coco, suco, refrigerante, coca, guaraná, cerveja, vinho, energético, isotônico, vodka, cachaça, gin, espumante, chá gelado, mate gelado, kombucha',
  limpeza: 'detergente, sabão, sabão em pó, sabão líquido, sabão em barra, amaciante, água sanitária, desinfetante, multiuso, limpador, limpa vidro, álcool, esponja, bucha, palha de aço, bombril, pano, pano de chão, pano de prato, saco de lixo, vassoura, rodo, balde, lustra móvel, papel toalha, papel alumínio, papel filme, guardanapo, inseticida, vela, fósforo, filtro de café, pilha, lâmpada, luva, desengordurante, tira mancha, alvejante, veja',
  higiene: 'sabonete, shampoo, xampu, condicionador, creme dental, pasta de dente, escova de dente, fio dental, enxaguante, desodorante, papel higiênico, absorvente, algodão, cotonete, haste flexível, lâmina, barbeador, aparelho de barbear, creme de barbear, hidratante, creme, protetor solar, lenço umedecido, lenço de papel, fralda, acetona, esmalte, creme de pentear, perfume, camisinha, preservativo, curativo',
  pet: 'ração, areia de gato, areia higiênica, petisco, sachê de gato, sachê para gato, tapete higiênico, coleira, antipulga, osso para cachorro, brinquedo de cachorro',
};
const FRASES = (Object.entries(PALAVRAS) as Array<[CorredorId, string]>).flatMap(([corredor, lista]) => lista.split(',').map(frase => ({ corredor, chave: ` ${chaveDoNome(frase)} ` })))
  .sort((a, b) => b.chave.length - a.chave.length);

/** O corredor sugerido. A frase mais longa vence: "leite de coco" é mercearia, "leite" é laticínio. */
export function corredorSugerido(nome: string): CorredorId {
  const chave = ` ${chaveDoNome(nome)} `;
  return FRASES.find(frase => chave.includes(frase.chave))?.corredor ?? 'outros';
}
