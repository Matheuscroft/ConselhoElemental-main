/**
 * Plantas que fazem mal aos bichos (ADR-029, fase 3). Lista curta, só com o que os estudos em `FONTES` dizem, em palavras nossas.
 * Mudar uma linha pede reler a fonte. Regras:
 * - `grave`: o esperado é dano ao coração, rins, fígado, sangue ou nervos. `mal`: o esperado é irritação ou mal-estar, mesmo que
 *   casos raros piorem. Na dúvida entre as fontes, vale a mais séria.
 * - Só entram os bichos de que a fonte fala; para os outros, o app diz que não sabe.
 * - Fora da lista não quer dizer segura: o app nunca diz que uma planta é segura.
 */
import type { Especie } from '../bestiario/tipos';
import type { Planta } from './tipos';

export const FONTES = {
  siroka: { titulo: 'Toxicity of House Plants to Pet Animals', autoria: 'Siroka, 2023', url: 'https://doi.org/10.3390/toxins15050346' },
  nagy: { titulo: 'Emerging Plant Intoxications in Domestic Animals', autoria: 'Nagy e outros, 2023', url: 'https://doi.org/10.3390/toxins15070442' },
  cortinovis: { titulo: 'Household Food Items Toxic to Dogs and Cats', autoria: 'Cortinovis e Caloni, 2016', url: 'https://doi.org/10.3389/fvets.2016.00026' },
  domina: { titulo: 'Main Poisonous and Allergenic Plant Species in Sicilian Gardens and Parks', autoria: 'Domina e outros, 2024', url: 'https://doi.org/10.3390/plants13071031' },
  pohanka: { titulo: 'Ricin as a Biothreat Agent', autoria: 'Pohanka, 2026', url: 'https://doi.org/10.1155/bmri/5594252' },
} as const;
export type Fonte = keyof typeof FONTES;

export interface PlantaToxica {
  id: string; nome: string; cientifico: string;
  /** Outros jeitos de escrever. Um nome que serve a mais de uma planta aparece em todas: a pessoa confirma. */
  outros?: readonly string[];
  grave?: readonly Especie[]; mal?: readonly Especie[]; efeito: string; fontes: readonly Fonte[];
}

/** De quem a revisão das plantas de casa fala: cães e gatos, e também aves de gaiola, coelhos e roedores. */
const DE_CASA = ['cachorro', 'gato', 'ave', 'roedor'] as const, CAO_E_GATO = ['cachorro', 'gato'] as const;
const CRISTAIS = 'Tem cristais que espetam a boca: dor, baba, inchaço e vômito. O inchaço na garganta pode atrapalhar a respiração.';
const SAPONINAS = 'Irrita a boca e a barriga: baba, vômito, diarreia, fraqueza e falta de apetite.';
const CORACAO = 'Mexe com o ritmo do coração. Começa com baba e vômito e pode matar.';
const RINS = 'Pode parar os rins do gato em poucos dias. Uma ou duas folhas, uma flor ou o pólen já bastam.';
const BULBO = 'O bulbo é a parte mais forte. Causa vômito e diarreia e, em quantidade, altera o coração e os músculos.';
const LATEX = 'O leite da planta irrita a pele, os olhos e a boca, com baba e vômito. Costuma ser leve.';
const PELE = 'Pode irritar a pele e a boca ou dar alergia.';
const SANGUE = 'Destrói as células do sangue e causa anemia, às vezes só dias depois. Vale crua, cozida ou em pó, e também aos poucos.';

export const TOXICAS: readonly PlantaToxica[] = [
  { id: 'lirio', nome: 'Lírio', cientifico: 'Lilium', outros: ['açucena', 'lilium'], grave: ['gato'], mal: ['cachorro'], efeito: `${RINS} Em cães, costuma ser só mal-estar na barriga.`, fontes: ['siroka', 'nagy'] },
  { id: 'lirio-de-um-dia', nome: 'Lírio-de-um-dia', cientifico: 'Hemerocallis', outros: ['lírio', 'lírio de São José', 'hemerocallis', 'hemerocale'], grave: ['gato'], efeito: RINS, fontes: ['nagy'] },
  { id: 'cica', nome: 'Cica ou sagu-de-jardim', cientifico: 'Cycas revoluta', outros: ['cica', 'cycas', 'sagu de jardim', 'palmeira sagu'], grave: CAO_E_GATO, efeito: 'Ataca o fígado e os nervos. A semente é a pior parte. Muitos cães que comem não sobrevivem.', fontes: ['nagy'] },
  { id: 'espirradeira', nome: 'Espirradeira', cientifico: 'Nerium oleander', outros: ['oleandro', 'loendro'], grave: DE_CASA, efeito: CORACAO, fontes: ['siroka'] },
  { id: 'rosa-do-deserto', nome: 'Rosa-do-deserto', cientifico: 'Adenium obesum', outros: ['adenium'], grave: DE_CASA, efeito: CORACAO, fontes: ['siroka'] },
  { id: 'flor-da-fortuna', nome: 'Flor-da-fortuna', cientifico: 'Kalanchoe', outros: ['kalanchoe', 'calanchoê', 'calanchoe', 'kalandiva', 'folha da fortuna', 'planta da fortuna'], grave: DE_CASA, efeito: CORACAO, fontes: ['siroka'] },
  { id: 'azaleia', nome: 'Azaleia ou rododendro', cientifico: 'Rhododendron', outros: ['azaleia', 'azálea', 'rododendro', 'rhododendron'], grave: DE_CASA, efeito: 'Mexe com os nervos e o coração: baba, vômito, fraqueza, falta de ar e convulsão.', fontes: ['siroka'] },
  { id: 'gloriosa', nome: 'Gloriosa', cientifico: 'Gloriosa superba', outros: ['lírio trepador'], grave: DE_CASA, efeito: 'Todas as partes são perigosas: vômito e diarreia fortes, choque, convulsão e paralisia.', fontes: ['siroka'] },
  { id: 'ciclame', nome: 'Ciclame', cientifico: 'Cyclamen', outros: ['ciclâmen', 'cyclamen', 'ciclamen'], grave: DE_CASA, efeito: 'A batata da raiz destrói as células do sangue. Causa vômito e diarreia e, às vezes, convulsão.', fontes: ['siroka'] },
  { id: 'amarilis', nome: 'Amarílis', cientifico: 'Hippeastrum e Amaryllis', outros: ['açucena', 'amaryllis', 'hippeastrum'], grave: DE_CASA, efeito: BULBO, fontes: ['siroka'] },
  { id: 'clivia', nome: 'Clívia', cientifico: 'Clivia miniata', grave: DE_CASA, efeito: BULBO, fontes: ['siroka'] },
  { id: 'narciso', nome: 'Narciso', cientifico: 'Narcissus', outros: ['narcissus'], grave: DE_CASA, efeito: BULBO, fontes: ['siroka'] },
  { id: 'jacinto', nome: 'Jacinto', cientifico: 'Hyacinthus', grave: DE_CASA, efeito: BULBO, fontes: ['siroka'] },
  { id: 'tulipa', nome: 'Tulipa', cientifico: 'Tulipa', grave: DE_CASA, efeito: BULBO, fontes: ['siroka'] },
  { id: 'camara', nome: 'Camará ou lantana', cientifico: 'Lantana camara', outros: ['camará', 'cambará', 'lantana'], grave: CAO_E_GATO, efeito: 'Ataca o fígado. Folhas e frutos são as partes mais fortes. Fraqueza e falta de apetite vêm antes dos sinais piores.', fontes: ['nagy'] },
  { id: 'cinamomo', nome: 'Cinamomo ou santa-bárbara', cientifico: 'Melia azedarach', outros: ['cinamomo', 'santa bárbara', 'amargoseira'], grave: ['cachorro', 'ave', 'roedor'], efeito: 'Poucos frutos já podem matar um cão pequeno. Vômito e diarreia em uma ou duas horas, depois tremor e convulsão.', fontes: ['nagy'] },
  { id: 'mamona', nome: 'Mamona', cientifico: 'Ricinus communis', outros: ['carrapateira', 'rícino'], grave: CAO_E_GATO, efeito: 'A semente tem um veneno muito forte. Vômito, diarreia e dor na barriga em poucas horas, e pode matar.', fontes: ['domina', 'pohanka'] },
  { id: 'nandina', nome: 'Nandina', cientifico: 'Nandina domestica', outros: ['bambu do céu', 'bambu celeste', 'avenca japonesa'], grave: CAO_E_GATO, efeito: 'Folhas e frutos verdes liberam cianeto quando mastigados: vômito, falta de ar e convulsão.', fontes: ['nagy'] },
  { id: 'cebola-e-alho', nome: 'Cebolinha, cebola, alho e alho-poró', cientifico: 'Allium', outros: ['cebolinha', 'cebola', 'alho', 'alho poró', 'ciboulette', 'nirá'], grave: CAO_E_GATO, efeito: SANGUE, fontes: ['cortinovis', 'nagy'] },
  { id: 'abacateiro', nome: 'Abacateiro', cientifico: 'Persea americana', outros: ['abacate'], grave: ['ave', 'roedor'], mal: CAO_E_GATO, efeito: 'Em aves, coelhos e roedores ataca o coração e pode matar em um dia. Cães e gatos costumam ter só vômito e diarreia; o caroço pode entalar.', fontes: ['siroka', 'nagy'] },
  { id: 'filodendro', nome: 'Filodendro', cientifico: 'Philodendron', outros: ['philodendron', 'imbé', 'pacová'], grave: ['gato'], mal: ['cachorro', 'ave', 'roedor'], efeito: `${CRISTAIS} Em gatos há casos com convulsão e dano aos rins.`, fontes: ['siroka'] },
  { id: 'comigo-ninguem-pode', nome: 'Comigo-ninguém-pode', cientifico: 'Dieffenbachia', outros: ['dieffenbachia', 'difenbáquia'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka'] },
  { id: 'jiboia', nome: 'Jiboia', cientifico: 'Epipremnum e Scindapsus', outros: ['gibóia', 'hera do diabo', 'epipremnum', 'pothos', 'scindapsus'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka'] },
  { id: 'costela-de-adao', nome: 'Costela-de-adão', cientifico: 'Monstera', outros: ['monstera'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka'] },
  { id: 'copo-de-leite', nome: 'Copo-de-leite', cientifico: 'Zantedeschia', outros: ['calla', 'zantedeschia'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka', 'nagy'] },
  { id: 'lirio-da-paz', nome: 'Lírio-da-paz', cientifico: 'Spathiphyllum', outros: ['lírio', 'spathiphyllum', 'espatifilo'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka', 'nagy'] },
  { id: 'anturio', nome: 'Antúrio', cientifico: 'Anthurium', outros: ['anthurium'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka', 'nagy'] },
  { id: 'tinhorao', nome: 'Tinhorão ou caládio', cientifico: 'Caladium', outros: ['tinhorão', 'caládio', 'caladium'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka'] },
  { id: 'singonio', nome: 'Singônio', cientifico: 'Syngonium', outros: ['syngonium'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka'] },
  { id: 'aglaonema', nome: 'Aglaonema ou café-de-salão', cientifico: 'Aglaonema', outros: ['aglaonema', 'café de salão'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka'] },
  { id: 'alocasia', nome: 'Alocásia ou orelha-de-elefante', cientifico: 'Alocasia', outros: ['alocásia', 'orelha de elefante'], mal: DE_CASA, efeito: CRISTAIS, fontes: ['siroka'] },
  { id: 'begonia', nome: 'Begônia', cientifico: 'Begonia', mal: DE_CASA, efeito: 'A raiz tem cristais que irritam a boca e a barriga: dor, baba e vômito.', fontes: ['siroka'] },
  { id: 'trevo', nome: 'Trevo de vaso', cientifico: 'Oxalis', outros: ['trevo', 'oxalis', 'azedinha'], mal: DE_CASA, efeito: 'Tem oxalatos, que irritam a boca e a barriga: dor, baba e vômito.', fontes: ['siroka'] },
  { id: 'espada-de-sao-jorge', nome: 'Espada-de-são-jorge', cientifico: 'Sansevieria', outros: ['espada de santa bárbara', 'espada de iansã', 'lança de são jorge', 'língua de sogra', 'sansevieria', 'sansevéria'], mal: DE_CASA, efeito: SAPONINAS, fontes: ['siroka'] },
  { id: 'dracena', nome: 'Dracena, pau-d\'água ou bambu-da-sorte', cientifico: 'Dracaena e Cordyline', outros: ['dracena', 'dracaena', 'pau d\'água', 'bambu da sorte', 'cordiline', 'cordyline'], mal: DE_CASA, efeito: SAPONINAS, fontes: ['siroka'] },
  { id: 'hera', nome: 'Hera', cientifico: 'Hedera helix', outros: ['hedera'], mal: DE_CASA, efeito: 'Queima a boca, com baba, vômito e diarreia, e pode irritar a pele.', fontes: ['siroka'] },
  { id: 'cheflera', nome: 'Cheflera', cientifico: 'Schefflera', outros: ['schefflera', 'chefléra'], mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
  { id: 'babosa', nome: 'Babosa', cientifico: 'Aloe', outros: ['aloe', 'aloe vera'], mal: DE_CASA, efeito: 'Solta o intestino: vômito e diarreia e, às vezes, queda do açúcar no sangue.', fontes: ['siroka'] },
  { id: 'bico-de-papagaio', nome: 'Bico-de-papagaio', cientifico: 'Euphorbia pulcherrima', outros: ['poinsétia', 'flor de natal'], mal: DE_CASA, efeito: LATEX, fontes: ['siroka'] },
  { id: 'coroa-de-cristo', nome: 'Coroa-de-cristo', cientifico: 'Euphorbia milii', mal: DE_CASA, efeito: LATEX, fontes: ['siroka'] },
  { id: 'croton', nome: 'Cróton', cientifico: 'Codiaeum variegatum', mal: DE_CASA, efeito: LATEX, fontes: ['siroka'] },
  { id: 'colar-de-perolas', nome: 'Colar-de-pérolas', cientifico: 'Senecio rowleyanus', outros: ['senecio'], mal: DE_CASA, efeito: 'Comer aos poucos, por muito tempo, pode ferir o fígado. Casos de uma vez só são raros.', fontes: ['siroka'] },
  { id: 'ficus', nome: 'Fícus ou figueira', cientifico: 'Ficus', outros: ['ficus', 'figueira', 'falsa seringueira'], mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
  { id: 'tradescantia', nome: 'Abacaxi-roxo, lambari-roxo ou dinheiro-em-penca', cientifico: 'Tradescantia e Callisia', outros: ['abacaxi roxo', 'lambari roxo', 'dinheiro em penca', 'tradescantia', 'trapoeraba'], mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
  { id: 'crisantemo', nome: 'Crisântemo', cientifico: 'Chrysanthemum', mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
  { id: 'geranio', nome: 'Gerânio', cientifico: 'Pelargonium', outros: ['pelargônio'], mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
  { id: 'coleus', nome: 'Cóleus', cientifico: 'Coleus', mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
  { id: 'arvore-da-felicidade', nome: 'Árvore-da-felicidade', cientifico: 'Polyscias', outros: ['arália', 'polyscias'], mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
  { id: 'bromelia', nome: 'Bromélia', cientifico: 'Aechmea, Vriesea e Tillandsia', outros: ['aechmea', 'vriesea', 'tillandsia'], mal: DE_CASA, efeito: 'Tem cristais que podem irritar a boca e a barriga: dor, baba e vômito.', fontes: ['siroka'] },
  { id: 'flor-de-cera', nome: 'Flor-de-cera', cientifico: 'Hoya', outros: ['hoya'], mal: DE_CASA, efeito: PELE, fontes: ['siroka'] },
];

/** A pessoa olhou a lista e a planta não está nela (ou não sabe): o app para de perguntar. */
export const FORA_DA_LISTA = 'outra';
export const toxicaPorId = (id: string | undefined) => TOXICAS.find(item => item.id === id);

/** Sem acento, sem hífen e sem o "s" do plural, com espaço nas pontas para comparar palavras inteiras. */
const normal = (texto: string) => ` ${texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(palavra => palavra.length > 3 ? palavra.replace(/s$/, '') : palavra).join(' ')} `;
const NOMES = TOXICAS.map(toxica => ({ toxica, nomes: [...new Set([toxica.nome, ...(toxica.outros ?? [])].map(normal))] }));

/** O que o nome escrito pode ser. "Lírio da paz" é só ele; "lírio" pode ser três, e a pessoa escolhe. As mais sérias vêm antes. */
export function sugestoesPeloNome(nome: string): PlantaToxica[] {
  const escrito = normal(nome), achados = NOMES.flatMap(({ toxica, nomes }) => nomes.filter(item => escrito.includes(item)).map(item => ({ toxica, item })));
  const inteiros = achados.filter(({ item }) => !achados.some(outro => outro.item.length > item.length && outro.item.includes(item)));
  return TOXICAS.filter(toxica => inteiros.some(achado => achado.toxica === toxica));
}

const NO_PLURAL: Record<Especie, string> = { cachorro: 'cachorros', gato: 'gatos', ave: 'aves', peixe: 'peixes', roedor: 'roedores', reptil: 'répteis', outro: 'outros bichos' };
const juntar = (especies: readonly Especie[]) => { const nomes = especies.map(especie => NO_PLURAL[especie]); return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0] ?? ''; };

export interface AvisoDePlanta { nivel: 'grave' | 'mal' | 'sem-informacao'; titulo: string; linhas: string[]; toxica: PlantaToxica }

/** O aviso para os bichos que moram na casa. Bicho de que a fonte não fala não some: o app diz que não sabe. */
export function avisoPara(toxica: PlantaToxica, especies: readonly Especie[]): AvisoDePlanta | null {
  const daCasa = [...new Set(especies)];
  if (!daCasa.length) return null;
  const grave = daCasa.filter(especie => toxica.grave?.includes(especie)), mal = daCasa.filter(especie => toxica.mal?.includes(especie));
  const sem = daCasa.filter(especie => !grave.includes(especie) && !mal.includes(especie));
  const deQuem = [...(toxica.grave ?? []), ...(toxica.mal ?? [])];
  return {
    toxica, nivel: grave.length ? 'grave' : mal.length ? 'mal' : 'sem-informacao',
    titulo: grave.length ? `Perigo grave para ${juntar(grave)}` : mal.length ? `Faz mal a ${juntar(mal)}` : `Faz mal a ${juntar(deQuem)}`,
    linhas: [toxica.efeito, ...(grave.length && mal.length ? [`Também faz mal a ${juntar(mal)}.`] : []), ...(sem.length ? [`Não achamos informação sobre ${juntar(sem)}. Na dúvida, deixe fora do alcance.`] : [])],
  };
}

/** A planta já confirmada na lista ou, se a pessoa ainda não disse, o que o nome sugere. */
export function toxicidadeDaPlanta(planta: Pick<Planta, 'nome' | 'especie'>): { toxica?: PlantaToxica; sugestoes: PlantaToxica[] } {
  const toxica = toxicaPorId(planta.especie);
  return { toxica, sugestoes: toxica || planta.especie ? [] : sugestoesPeloNome(planta.nome) };
}
