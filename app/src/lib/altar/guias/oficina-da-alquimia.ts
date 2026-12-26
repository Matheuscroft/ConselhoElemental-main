/**
 * A espagíria e o laboratório em casa, duas salas da Alquimia (Matheus, 25/12/2026). A espagíria é história e uso por dentro: não há receita de remédio. O
 * laboratório traz quatro receitas de cozinha e de perfume, que Matheus aprovou como exceção à regra "nada para ingerir", só como comida e sem promessa de
 * cura. Os cuidados saem das fontes citadas. Destilar, cinza e óleo essencial ficam só contados. Nada é guardado nem vale pontos. Puro.
 */
import type { Cena } from './tipos';

export type ParteId = 'enxofre' | 'mercurio' | 'sal';
/** As três partes da planta, onde ficam no desenho, em cem partes, e o que cada uma é numa situação. */
export const PARTES_DA_PLANTA: readonly { id: ParteId; nome: string; curto: string; x: number; y: number; naPlanta: string; comoTiravam: string; emVoce: string; pergunta: string; exemplo: string }[] = [
  { id: 'enxofre', nome: 'Enxofre, a alma', curto: 'Alma', x: 50, y: 34, naPlanta: 'O óleo: o cheiro e a cor, o que faz a planta ser ela.', comoTiravam: 'Com o vapor, que leva o óleo.', emVoce: 'O que eu sinto.', pergunta: 'O que eu senti?', exemplo: 'Fiquei com vergonha' },
  { id: 'mercurio', nome: 'Mercúrio, o espírito', curto: 'Espírito', x: 21, y: 85, naPlanta: 'O álcool, que nasce quando a planta fermenta.', comoTiravam: 'Fermentando e destilando.', emVoce: 'O que eu penso.', pergunta: 'O que eu pensei?', exemplo: 'Que ela não me respeita' },
  { id: 'sal', nome: 'Sal, o corpo', curto: 'Corpo', x: 79, y: 85, naPlanta: 'O que sobra da cinza, branco e firme.', comoTiravam: 'Queimando o resto e lavando a cinza.', emVoce: 'O que aconteceu.', pergunta: 'O que aconteceu?', exemplo: 'Ela chegou uma hora depois' },
];
/** O toque que junta as três, no pé da planta. */
export const LUGAR_DE_JUNTAR = { x: 50, y: 68 } as const;
/** A ordem de perguntar é a contrária da do desenho: primeiro o fato. */
export const ORDEM_DE_SEPARAR: readonly ParteId[] = ['sal', 'enxofre', 'mercurio'];

export type Separado = Readonly<Partial<Record<ParteId, string>>>;
export const separouTudo = (partes: Separado) => ORDEM_DE_SEPARAR.every(id => partes[id]?.trim());
export const LIMITE_DA_PARTE = 160;

export const JUNTAR: Pick<Cena, 'nome' | 'observe' | 'gestos'> = {
  nome: 'Separar e juntar', observe: 'Depois de limpar cada parte, o que muda?', gestos: ['Escrever só o que aconteceu, sem opinião', 'Dizer a alguém o que eu senti', 'Perguntar se o que pensei é verdade'],
};

export interface Receita extends Pick<Cena, 'id' | 'nome' | 'tema' | 'observe' | 'gestos'> {
  tempo: string; /** O que se compra, com o nome que vai para o mercado. */ leva: readonly string[]; tambem: string; passos: readonly string[]; pronto: string; fora: string; cuidado: string; alquimia: string;
}
export const RECEITAS: readonly Receita[] = [
  { id: 'casa-vinagre', nome: 'Vinagre de maçã', tema: 'O doce vira álcool, e o álcool vira azedo', tempo: 'De 3 a 4 semanas', leva: ['Maçãs maduras'], tambem: 'Vidro grande bem lavado, pano fino, elástico e filtro de café.',
    passos: ['Lave as maçãs, tire o que estiver machucado e bata ou rale.', 'Coe num pano limpo e fique só com o suco.', 'Encha até três quartos do vidro. Cubra com o pano e o elástico, sem tampa.', 'Deixe entre 16 e 27 graus, longe do Sol. Mexa todo dia com colher limpa.', 'Quando cheirar a vinagre, prove um pouco por dia, até ficar azedo como você gosta.', 'Coe no filtro de café, tampe e guarde na geladeira.'],
    pronto: 'Cheira e tem gosto de vinagre. A nata lisa que se forma é a "mãe do vinagre", e não faz mal.', fora: 'Mofo peludo, de qualquer cor, ou cheiro de podre.', cuidado: 'Serve para salada e comida, e não para conserva fora da geladeira: a acidez varia. No meio do caminho há álcool: longe de crianças. Não use pote de metal comum nem feche com tampa, porque sai gás.',
    alquimia: 'É a fermentação: a matéria parece estragar e vira outra coisa.', observe: 'O que em mim precisa azedar um pouco antes de ficar bom?', gestos: ['Mexer o vinagre', 'Comprar maçãs maduras', 'Provar e anotar como está'] },
  { id: 'casa-pao', nome: 'Fermento natural', tema: 'Farinha, água e tempo', tempo: 'De 5 dias a 2 semanas', leva: ['Farinha integral', 'Farinha de trigo'], tambem: 'Pote de vidro com folga, colher e água sem cheiro de cloro.',
    passos: ['Misture 50 g de farinha integral e 50 g de água. Cubra sem apertar.', 'Um dia depois, guarde 50 g da mistura e jogue fora o resto.', 'Junte 50 g de farinha de trigo e 50 g de água. Mexa bem.', 'Repita todo dia. Quando começar a crescer, faça duas vezes por dia.', 'Quando dobrar de tamanho em 6 a 8 horas, está pronto para o pão.', 'Guarde na geladeira e alimente uma vez por semana.'],
    pronto: 'Dobra de tamanho, tem bolhas e cheiro azedo e limpo.', fora: 'Mofo, ou risco rosa ou laranja. Não raspe: jogue tudo fora e comece de novo.', cuidado: 'Não prove a massa crua: farinha crua pode ter bactéria. Só se come depois de assar. Quem não pode com glúten também não pode com este pão.',
    alquimia: 'Um punhado do velho acorda a massa nova. Alquimistas falavam em fermentar o metal.', observe: 'O que cresce em mim quando cuido um pouco por dia?', gestos: ['Alimentar o fermento', 'Assar um pão', 'Dar um pote de fermento a alguém'] },
  { id: 'casa-sal', nome: 'Sal de ervas', tema: 'O cheiro da planta guardado no sal', tempo: 'Quinze minutos, mais a secagem', leva: ['Sal grosso', 'Alecrim', 'Tomilho'], tambem: 'Pilão ou liquidificador seco, e pote com tampa.',
    passos: ['Seque as ervas: um ramo pendurado, à sombra, até quebrar entre os dedos.', 'Tire as folhas e jogue fora os talos.', 'Para quatro partes de sal, ponha uma de erva seca.', 'Soque no pilão até o cheiro subir.', 'Guarde num pote seco e fechado, com a data.'],
    pronto: 'Solto, seco e cheiroso.', fora: 'Se empedrar com umidade ou aparecer mofo.', cuidado: 'Continua sendo sal: quem tem pressão alta usa pouco. Só ervas de cozinha, que você conhece ou comprou.',
    alquimia: 'O sal era o corpo, o que guarda e dá firmeza. Aqui ele guarda o cheiro.', observe: 'O que eu quero guardar deste ano?', gestos: ['Pendurar um ramo para secar', 'Fazer um pote de sal de ervas', 'Cozinhar com menos sal e mais erva'] },
  { id: 'casa-oleo', nome: 'Óleo perfumado', tema: 'A alma da planta, que passa para o óleo', tempo: 'De 2 a 4 semanas', leva: ['Lavanda seca', 'Óleo de girassol'], tambem: 'Dois vidros secos, pano fino e etiqueta.',
    passos: ['Use só erva bem seca. Água na planta estraga o óleo.', 'Encha metade do vidro com a erva e cubra com o óleo, sem nada para fora.', 'Feche e deixe num lugar escuro. Balance de vez em quando.', 'Coe no pano, passe para o vidro limpo e ponha a data. Guarde na geladeira.', 'Escreva na etiqueta: "não é de comer".'],
    pronto: 'O óleo cheira à planta.', fora: 'Se ficar turvo, com cheiro de ranço ou com mofo.', cuidado: 'É para perfumar e para a pele, e não para comer: erva guardada em óleo pode criar a toxina do botulismo. Teste antes uma gota no braço e espere um dia. Não passe em ferida, no olho nem em bebê. Grávidas perguntam antes a quem as acompanha.',
    alquimia: 'O enxofre, a alma, era o que dava cheiro e cor. O óleo puxa isso da planta.', observe: 'Que cheiro me faz lembrar de quem eu sou?', gestos: ['Pôr a erva no óleo', 'Fazer uma massagem nas mãos', 'Coar o óleo e pôr a data'] },
];

export const TEXTOS_DA_OFICINA = {
  espagiria: 'A alquimia das plantas. Separa-se a planta em três, limpa-se cada parte e junta-se tudo de novo. Toque numa parte.',
  juntar: 'Limpas, as três voltam a ser uma só. Para os espagiristas, a planta voltava mais inteira do que era.',
  separar: 'O mesmo caminho serve para um nó do dia. Escreva só o que quiser: nada fica guardado.',
  limpar: 'O fato, o que você sentiu e o que você pensou são coisas diferentes. Qual delas dá para mudar?',
  historia: 'Paracelso, médico suíço do século XVI, usou esse método para fazer remédios. O nome costuma ser explicado pelo grego "separar" e "juntar", mas há historiadores que discordam. Ela não é aceita pela medicina de hoje.',
  garrafada: 'Garrafada é outra coisa: a planta só fica de molho, sem separar nem juntar.',
  casa: 'Quatro transformações que cabem na cozinha. É comida e perfume, e não remédio.',
  soContado: 'Ficou só na história: destilar álcool, que pega fogo e pode dar bebida com veneno; tirar sal da cinza, que queima a pele; e óleo essencial puro, que pede muita planta e aparelho.',
  higiene: 'Mãos, vidros e panos bem lavados e secos. Na dúvida, jogue fora.',
  deOnde: 'Os passos e os cuidados vêm das fontes. "O que a alquimia via" e as perguntas são do app, em rascunho.',
  fontesDaEspagiria: [
    { nome: 'Espagíria', url: 'https://en.wikipedia.org/wiki/Spagyric' },
    { nome: 'A origem do nome em disputa (Springer)', url: 'https://link.springer.com/chapter/10.1007/978-3-031-76398-4_3' },
  ],
  fontesDaCasa: [
    { nome: 'Vinagre em casa (Penn State Extension)', url: 'https://extension.psu.edu/making-cider-vinegar-at-home' },
    { nome: 'Fermento natural (King Arthur)', url: 'https://www.kingarthurbaking.com/recipes/sourdough-starter-recipe' },
    { nome: 'Fermento que estragou (King Arthur)', url: 'https://www.kingarthurbaking.com/blog/2018/03/09/sourdough-starter-troubleshooting' },
    { nome: 'Ervas em óleo (Oregon State University)', url: 'https://extension.oregonstate.edu/catalog/pub/sp-50-701-herbs-vegetables-oil' },
  ],
} as const;
