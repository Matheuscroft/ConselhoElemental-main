/** Que figura mostra cada item: pelo nome, por uma lista de palavras dentro do app, e sem ela pelo corredor. Só desenho, nada é gravado. Puro. */
import { chaveDoNome } from './corredores';
import type { CorredorId, ItemDeLista, Lista, ModuloDeOrigem } from './tipos';

/** A ordem é a da folha de retratos (`/listas/figuras.webp`), da esquerda para a direita, em linhas de seis. */
export const RETRATOS = [
  'maca', 'banana', 'tomate', 'cenoura', 'folhas', 'uva', 'laranja', 'limao', 'batata', 'cebola', 'abacaxi', 'milho',
  'pao', 'bolo', 'carne', 'peixe', 'leite', 'queijo', 'ovo', 'saco', 'pote', 'lata', 'chocolate', 'cafe',
  'sorvete', 'garrafa', 'agua', 'limpeza', 'papel', 'sabonete', 'tubo', 'osso', 'racao', 'remedio', 'ferramenta', 'embrulho',
  'iogurte', 'requeijao', 'manteiga', 'presunto', 'linguica', 'bife', 'morango', 'pera', 'brocolis', 'suco', 'molho', 'marmita',
] as const;
export type Retrato = (typeof RETRATOS)[number];
export const COLUNAS_DOS_RETRATOS = 6;

const PALAVRAS: Partial<Record<Retrato, string>> = {
  maca: 'maçã, pêssego, ameixa, goiaba, manga, melancia, fruta',
  banana: 'banana',
  tomate: 'tomate, pimentão, caqui',
  cenoura: 'cenoura, beterraba, rabanete',
  folhas: 'alface, rúcula, agrião, espinafre, couve, repolho, salsinha, coentro, hortelã, manjericão, cebolinha, verdura, salada, legume, quiabo, vagem, abobrinha, pepino, chuchu, jiló',
  uva: 'uva, açaí, mirtilo, amora, azeitona',
  laranja: 'laranja, tangerina, mexerica, bergamota, mamão, melão, abóbora, maracujá, damasco',
  limao: 'limão, abacate, kiwi',
  batata: 'batata, batata doce, mandioca, aipim, macaxeira, inhame, gengibre, cogumelo',
  cebola: 'cebola, alho, berinjela',
  abacaxi: 'abacaxi',
  milho: 'milho, milho verde, pipoca',
  pao: 'pão, baguete, torrada, bisnaguinha, broa, croissant, rosca, pão de queijo',
  bolo: 'bolo, torta, sonho, mistura para bolo, pudim, panetone',
  carne: 'frango, coxa, sobrecoxa, asa de frango, peru, chester, nugget',
  peixe: 'peixe, tilápia, salmão, camarão, sardinha fresca',
  leite: 'leite, creme de leite',
  queijo: 'queijo, mussarela, muçarela, parmesão, ricota, pizza',
  ovo: 'ovo',
  saco: 'arroz, feijão, farinha, farinha de trigo, açúcar, sal, fubá, lentilha, ervilha, grão de bico, aveia, granola, cereal, amido de milho, tapioca, polvilho, cuscuz, farofa, macarrão, massa, cimento, areia, argamassa, cal, gesso',
  pote: 'mel, geleia, doce de leite, pasta de amendoim, maionese, molho, mostarda, palmito, tempero, orégano, canela, pimenta do reino, castanha, amendoim, biscoito, bolacha',
  lata: 'atum, sardinha, milho em lata, leite condensado, leite em pó, achocolatado, refrigerante, coca, guaraná, cerveja, energético, tinta, verniz',
  chocolate: 'chocolate, bombom, bala, barrinha',
  cafe: 'café, chá, filtro de café',
  sorvete: 'sorvete, picolé, polpa, gelo',
  garrafa: 'vinho, azeite, óleo, vinagre, shoyu, espumante, cachaça, vodka, gin',
  agua: 'água, água mineral, água com gás, água de coco, isotônico, kombucha, chá gelado, mate gelado',
  limpeza: 'detergente, amaciante, água sanitária, desinfetante, multiuso, limpador, limpa vidro, álcool, desengordurante, alvejante, sabão líquido, inseticida, sabão em pó',
  papel: 'papel higiênico, papel toalha, guardanapo, lenço, papel alumínio, papel filme, fralda, absorvente, algodão, gaze',
  sabonete: 'sabonete, sabão, sabão em barra, esponja, bucha',
  tubo: 'creme dental, pasta de dente, creme, hidratante, protetor solar, pomada, shampoo, xampu, condicionador, desodorante, enxaguante, gel',
  osso: 'osso, petisco, brinquedo de cachorro, coleira',
  racao: 'ração, sachê de gato, sachê para gato, areia de gato, tapete higiênico, areia higiênica',
  remedio: 'remédio, vitamina, comprimido, dipirona, paracetamol, ibuprofeno, xarope, antialérgico, curativo, termômetro, soro, colírio, antipulga',
  ferramenta: 'martelo, prego, parafuso, chave, furadeira, serrote, pincel, rolo, lixa, broca, bucha de parede, tijolo, cano, fita isolante, lâmpada, pilha, tomada',
  iogurte: 'iogurte, bebida láctea, coalhada, leite fermentado, kefir, danoninho',
  requeijao: 'requeijão, cream cheese, nata',
  manteiga: 'manteiga, margarina',
  presunto: 'presunto, mortadela, salame, peito de peru, blanquet, frios',
  linguica: 'linguiça, salsicha, calabresa, bacon, paio',
  bife: 'carne, carne moída, bife, porco, lombo, costela, picanha, alcatra, patinho, acém, maminha, hambúrguer',
  morango: 'morango, framboesa, cereja',
  pera: 'pera',
  brocolis: 'brócolis, couve flor',
  suco: 'suco, néctar, leite de coco, leite de aveia, leite de soja, leite de amêndoas',
  molho: 'molho de tomate, passata, ketchup, extrato de tomate',
  marmita: 'marmita, sobra, resto, almoço, janta, jantar, arroz pronto, feijão pronto, feijão cozido, arroz cozido, comida pronta, lasanha, sopa, estrogonofe',
};
/** Tudo o que o app sabe desenhar, para completar o que a pessoa escreve. */
export const CONHECIDOS: readonly string[] = Object.values(PALAVRAS).flatMap(lista => lista.split(',').map(frase => frase.trim()));
const FRASES = (Object.entries(PALAVRAS) as Array<[Retrato, string]>).flatMap(([retrato, lista]) => lista.split(',').map(frase => ({ retrato, chave: ` ${chaveDoNome(frase)} ` })))
  .sort((a, b) => b.chave.length - a.chave.length);

const DO_CORREDOR: Record<CorredorId, Retrato> = {
  hortifruti: 'maca', padaria: 'pao', carnes: 'carne', laticinios: 'leite', mercearia: 'saco', congelados: 'sorvete', bebidas: 'agua', limpeza: 'limpeza', higiene: 'tubo', pet: 'racao', outros: 'embrulho',
};
export const retratoDoCorredor = (corredor: CorredorId): Retrato => DO_CORREDOR[corredor];

/** Vence a que aparece primeiro no nome ("bolo de cenoura" é bolo) e, no mesmo lugar, a mais longa ("água sanitária" é produto de limpeza, "água" é bebida). */
/** O que o nome não diz, o módulo de onde ele veio diz: dos Elixires é remédio, de um bem da Morada é peça. */
const DA_ORIGEM = { botica: 'remedio', espelho: 'tubo', caldeirao: null, morada: 'ferramenta', jardim: null, boca: 'tubo', bestiario: null } as const satisfies Record<ModuloDeOrigem, Retrato | null>;
export function retratoDoItem(item: Pick<ItemDeLista, 'nome' | 'corredor' | 'origem'>): Retrato {
  const chave = ` ${chaveDoNome(item.nome)} `;
  let melhor: Retrato | null = null, onde = Infinity;
  for (const frase of FRASES) { const em = chave.indexOf(frase.chave); if (em >= 0 && em < onde) { onde = em; melhor = frase.retrato; } }
  const { origem } = item, daOrigem = origem && (origem.modulo !== 'morada' || origem.id) ? DA_ORIGEM[origem.modulo] : null;
  return melhor ?? daOrigem ?? DO_CORREDOR[item.corredor ?? 'outros'];
}

/** A figura de uma lista criada pela pessoa, pelo título. */
const DAS_LISTAS: ReadonlyArray<{ palavras: readonly string[]; retrato: Retrato }> = [
  { palavras: ['farmacia', 'remedio', 'saude'], retrato: 'remedio' }, { palavras: ['pet', 'gato', 'cachorro', 'racao'], retrato: 'osso' },
  { palavras: ['construcao', 'obra', 'reforma', 'casa', 'ferramenta'], retrato: 'ferramenta' }, { palavras: ['feira', 'hortifruti', 'sacolao'], retrato: 'maca' },
  { palavras: ['padaria'], retrato: 'pao' }, { palavras: ['churrasco', 'acougue'], retrato: 'carne' }, { palavras: ['festa', 'aniversario'], retrato: 'bolo' },
];
export function retratoDaLista(lista: Pick<Lista, 'titulo'>): Retrato {
  const palavras = chaveDoNome(lista.titulo).split(' ');
  return DAS_LISTAS.find(opcao => opcao.palavras.some(palavra => palavras.includes(palavra)))?.retrato ?? 'embrulho';
}
