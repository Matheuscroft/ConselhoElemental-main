/**
 * Umbanda (ADR-031, seção 49; Matheus, 26/12/2026): como é uma gira, quem chega, as linhas, de onde vem e a primeira visita.
 * É religião viva. Os guias aparecem pelos sinais (a mata, o cachimbo, o chapéu), nunca com rosto. Nada aqui ensina a incorporar, a riscar
 * ponto ou a fazer oferenda, e nenhum canto é copiado. As perguntas e os gestos são do app, em rascunho, até alguém de dentro ler.
 * O respeito e os tipos são também do Candomblé e da Quimbanda. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';

/** Um passo do desenho de abertura: o `id` é o nome do desenho. */
export interface PassoDoDesenho { id: string; nome: string; texto: string }
/** Uma pergunta, ou um nome, e o que se responde. */
export interface Resposta { id: string; nome: string; /** Uma palavra antes da resposta: "Invenção", "Às vezes". */ marca?: string; texto: string }
export const acharResposta = (itens: readonly Resposta[], id: string | null | undefined) => itens.find(item => item.id === id);

// ---------- a gira ----------

export const GIRA: readonly PassoDoDesenho[] = [
  { id: 'gira-fumaca', nome: 'A fumaça', texto: 'Antes de começar, ervas queimam na brasa. A fumaça passa pela casa e por cada pessoa.' },
  { id: 'gira-canto', nome: 'O canto', texto: 'Cada canto se chama ponto. Ele abre, chama e despede. Em muitas casas há tambor. Em outras, só voz e palma.' },
  { id: 'gira-chegada', nome: 'A chegada', texto: 'Os médiuns recebem os guias. A religião chama isso de incorporação.' },
  { id: 'gira-conversa', nome: 'A conversa', texto: 'O guia senta, escuta, dá um passe e aconselha. Quem ajuda ao lado é o cambone.' },
  { id: 'gira-despedida', nome: 'A despedida', texto: 'O canto leva os guias de volta. A casa agradece e fecha o trabalho.' },
];

// ---------- quem chega ----------

export const GUIAS: SalaDeCenas = {
  id: 'guias', nome: 'Quem chega', curto: 'Quem chega', lugar: 'O salão', x: 50, y: 50, uma: 'guia', tema: 'Nove jeitos de aconselhar', abertura: 'Os guias são espíritos que voltam para ajudar. Cada grupo tem um jeito, e a casa inteira muda quando ele chega. Aqui eles aparecem pelo que trazem na mão.',
  deOnde: 'Nem toda casa recebe todos. Os nomes, as festas e os costumes mudam de um terreiro para outro.',
  cenas: [
    { id: 'caboclo', nome: 'Caboclos', tema: 'A mata, o arco e as folhas', linhas: [['Quem são', 'Espíritos ligados aos povos indígenas e à mata. Chegam de cabeça erguida e falam firme.'], ['O que trazem', 'Coragem, rumo e o saber das folhas.']], observe: 'Onde você precisa falar com mais firmeza?', gestos: ['Caminhar quinze minutos perto de árvores', 'Dizer com clareza uma coisa que venho adiando'], cuidado: 'O caboclo é uma figura da religião. Os povos indígenas de hoje são muitos e têm as próprias crenças.' },
    { id: 'preto-velho', nome: 'Pretos-velhos', tema: 'O banquinho, o café e a arruda', linhas: [['Quem são', 'Ancestrais negros que viveram a escravidão no Brasil. Chegam curvados, sentam e falam baixo.'], ['O que trazem', 'Escuta, paciência e conselho. Muitas casas fazem festa para eles em 13 de maio.']], observe: 'Quem já te acalmou só de ouvir?', gestos: ['Ouvir alguém até o fim, sem interromper', 'Ligar para uma pessoa mais velha da família'], cuidado: 'O que se honra é a resistência e o saber deles. A escravidão não tem nada para ser celebrado.' },
    { id: 'crianca', nome: 'Crianças', tema: 'O doce, o pião e o riso', linhas: [['Quem são', 'Também chamadas de erês ou ibejada. Riem, brincam e pedem doce.'], ['O que trazem', 'Alegria e começo novo. A festa é no fim de setembro, com Cosme e Damião, e tem doce para a criançada.']], observe: 'Quando foi a última vez que você brincou?', gestos: ['Brincar meia hora com uma criança', 'Fazer algo só porque é divertido'] },
    { id: 'boiadeiro', nome: 'Boiadeiros', tema: 'O laço, o berrante e a estrada', linhas: [['Quem são', 'Gente do sertão e do gado, acostumada a dia longo.'], ['O que trazem', 'Força para tocar adiante o que empacou.']], observe: 'O que está empacado e só precisa de um empurrão?', gestos: ['Trabalhar vinte e cinco minutos numa tarefa parada', 'Recolher o que ficou espalhado pela casa'] },
    { id: 'marinheiro', nome: 'Marinheiros', tema: 'O barco, a corda e o balanço', linhas: [['Quem são', 'Gente do mar. Andam como se o chão ainda balançasse.'], ['O que trazem', 'Bom humor e equilíbrio para atravessar tempo instável.']], observe: 'Que onda você está tentando segurar em vez de atravessar?', gestos: ['Respirar fundo dez vezes antes de responder', 'Contar a alguém como estou de verdade'] },
    { id: 'baiano', nome: 'Baianos', tema: 'O coco, o chapéu e as fitas', linhas: [['Quem são', 'Uma homenagem ao povo da Bahia e do Nordeste. Falam direto e com graça.'], ['O que trazem', 'Ânimo, fé e resposta sem rodeio.']], observe: 'O que você já sabe, mas anda enfeitando?', gestos: ['Resolver hoje a pendência mais curta da lista', 'Cozinhar uma receita da minha família'] },
    { id: 'cigano', nome: 'Ciganos', tema: 'A estrada, o fogo e a música', linhas: [['Quem são', 'Espíritos ligados à viagem, à dança e à liberdade.'], ['O que trazem', 'Vontade de mudar e olho aberto para a chance que passa.']], observe: 'Do que você precisa se despedir para andar mais leve?', gestos: ['Separar cinco coisas para doar', 'Ir a um lugar perto de casa que ainda não conheço'], cuidado: 'Os povos ciganos existem, são vários e sofrem preconceito. A figura da religião não fala por eles.' },
    { id: 'malandro', nome: 'Malandros', tema: 'O chapéu, a rosa e a esquina', linhas: [['Quem são', 'O mais famoso é Zé Pelintra. Ele vem da jurema do Nordeste, e no Rio ganhou terno branco.'], ['O que trazem', 'Jogo de cintura, e respeito por quem tem pouco.'], ['Varia', 'Em algumas casas vêm junto dos exus. Em outras, têm linha própria.']], observe: 'Onde dá para ceder um pouco sem perder o que importa?', gestos: ['Resolver um atrito com conversa', 'Pagar um café para alguém'] },
    { id: 'esquerda', nome: 'Exus e pombagiras', tema: 'A porteira, a rua e as rosas', linhas: [['Quem são', 'Os guardas da porta e da encruzilhada. Já viveram como gente e conhecem o perigo.'], ['O que trazem', 'Proteção e papo reto.'], ['A esquerda', 'É o nome do lado em que trabalham. Não quer dizer maldade.']], observe: 'Que limite está faltando na sua porta?', gestos: ['Dizer não a um pedido que passa da conta', 'Trocar uma senha antiga'], atalho: { rotulo: 'A Quimbanda, onde eles estão no centro', para: '/altar?quimbanda=' } },
  ],
};
export const guiaDaUmbanda = (id: string | null | undefined) => GUIAS.cenas.find(item => item.id === id);

// ---------- umbanda e candomblé ----------

export interface LinhaDaComparacao { nome: string; umbanda: string; candomble: string }
export const COMPARACAO: readonly LinhaDaComparacao[] = [
  { nome: 'Quem chega', umbanda: 'Os guias: gente que já viveu', candomble: 'Os orixás, voduns ou inquices' },
  { nome: 'O que fazem', umbanda: 'Conversam e dão conselho', candomble: 'Dançam a própria história' },
  { nome: 'A língua', umbanda: 'Português', candomble: 'Línguas africanas, como o iorubá' },
  { nome: 'O conselho', umbanda: 'Vem do guia, na gira', candomble: 'Vem dos búzios, com quem dirige a casa' },
];

// ---------- de onde vem ----------

export const ORIGEM_DA_UMBANDA: SalaDeCenas = {
  id: 'origem', nome: 'De onde vem', curto: 'De onde vem', lugar: 'A estrada', x: 50, y: 50, uma: 'época', tema: 'Antes e depois de 1908', abertura: 'Há uma data que muita gente festeja, e há uma história bem mais antiga. As duas fazem parte.',
  deOnde: 'A história de 1908 foi escrita décadas depois. Pesquisadores discutem os detalhes, e para muitas casas ela é o nascimento da religião.',
  cenas: [
    { id: 'antes', nome: 'Antes do nome', tema: 'Do século 18 ao começo do 20', linhas: [['O que havia', 'Povos africanos e os filhos deles já se reuniam com tambor, transe e cura. O calundu de Luzia Pinta, em Minas, foi parar na Inquisição.'], ['O que mostra', 'A raiz negra e indígena vem primeiro. Muita versão da história deixou isso de lado.']], observe: 'Que história da sua família quase ninguém conta?', gestos: ['Perguntar a um parente de onde veio a família', 'Anotar uma história que ouvi quando criança'] },
    { id: 'mesa', nome: 'A flor na mesa', tema: '15 de novembro de 1908', linhas: [['O que se conta', 'Zélio de Moraes, de 17 anos, vai a uma sessão espírita e põe uma flor na mesa. Chegam espíritos de negros e de indígenas, e a mesa os manda embora. Um caboclo anuncia então uma casa em que todos possam falar.'], ['O que se discute', 'Uns dizem que foi em Niterói. Outros, numa casa de São Gonçalo. O relato veio bem depois.']], observe: 'Quem fica de fora das mesas em que você senta?', gestos: ['Convidar alguém que costuma ficar de fora', 'Dar a palavra a quem falou menos'] },
    { id: 'porta', nome: 'Muitas umbandas', tema: 'Dos anos 1920 até hoje', linhas: [['O que mudou', 'Ela cresce no Rio, ganha federação em 1939 e se espalha pelo país.'], ['Hoje', 'Há casas perto do Candomblé, outras perto do espiritismo. No Censo de 2022, Umbanda e Candomblé somam 1% do país, perto de 1,8 milhão de pessoas.']], observe: 'Em que você mudou sem deixar de ser você?', gestos: ['Conhecer um lugar da cidade que só vejo por fora', 'Cumprimentar um vizinho que ainda não conheço'] },
  ],
};

// ---------- a primeira visita ----------

export const VISITA: readonly Resposta[] = [
  { id: 'ir', nome: 'Posso ir sem ser da religião?', texto: 'Em geral, sim. Muitas casas têm gira aberta ao público. Confirme antes o dia e a hora.' },
  { id: 'roupa', nome: 'Que roupa eu uso?', texto: 'Roupa simples e clara, que cubra bem o corpo. Cada casa diz o que prefere.' },
  { id: 'pagar', nome: 'Tenho que pagar?', texto: 'O costume da Umbanda é a caridade: o atendimento não se cobra. A casa pode aceitar doação para as contas. Desconfie de preço alto e de pressa.' },
  { id: 'filmar', nome: 'Posso filmar?', texto: 'Só com licença da casa. Muita gente ali não quer aparecer.' },
  { id: 'incorporar', nome: 'E se eu passar mal?', texto: 'Avise quem estiver ao lado. A casa costuma saber cuidar, e ninguém é obrigado a desenvolver mediunidade. Desmaio que se repete ou voz que assusta também pede médico.' },
  { id: 'crianca-junto', nome: 'Posso levar criança?', texto: 'Muitas casas recebem crianças. Pergunte antes, porque a gira pode ir até tarde.' },
];

export const TEXTOS_DA_UMBANDA = {
  abertura: 'Uma religião nascida no Brasil, em que os espíritos voltam para conversar e ajudar.',
  gira: 'O encontro se chama gira. Toque para ver uma, do começo ao fim. É um exemplo: cada casa faz do seu jeito.',
  linhas: 'Os guias se agrupam em linhas, e fala-se muito em sete linhas. A lista muda de casa para casa, e nenhuma é a única certa.',
  orixas: 'Os orixás também estão na Umbanda, quase sempre mais distantes. Por isso muita gente a confunde com o Candomblé. São duas religiões, e em geral é assim:',
  visita: 'Bateu curiosidade? O melhor jeito de conhecer é indo, com respeito.',
  limite: 'O app conta, e quem ensina é o terreiro. Aqui não há como incorporar, riscar ponto ou fazer oferenda. Guia nenhum troca médico, remédio ou terapia.',
  deOnde: 'As perguntas e os gestos são do app, em rascunho. Falta a leitura de alguém da religião. Ler aqui não vale pontos.',
  fontes: [
    { nome: 'Umbanda, uma religião que não nasceu (PUC-SP)', url: 'https://www.pucsp.br/rever/rv1_2009/t_rohde.htm' },
    { nome: 'A gira por dentro (UFRN)', url: 'https://periodicos.ufrn.br/vivencia/article/download/4716/3868/11341' },
    { nome: 'Umbanda (UFPB, revista Religare)', url: 'https://periodicos.ufpb.br/index.php/religare/article/view/41774/27040' },
    { nome: 'Censo 2022 (Agência Brasil)', url: 'https://agenciabrasil.ebc.com.br/geral/noticia/2025-06/crescimento-de-umbanda-e-candomble-reflete-combate-intolerancia' },
    { nome: 'Umbanda (Wikipédia, em inglês)', url: 'https://en.wikipedia.org/wiki/Umbanda' },
    { nome: 'Preto-velho (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/Preto-velho' },
    { nome: 'Zé Pilintra (Wikipédia, em inglês)', url: 'https://en.wikipedia.org/wiki/Z%C3%A9_Pilintra' },
  ],
} as const;

// ---------- o respeito, nas três páginas ----------

export const RESPEITO = {
  texto: 'Terreiro ainda é atacado no Brasil, com pedra, fogo e ameaça. Isso tem nome: racismo religioso. É crime, e a Constituição protege o culto.',
  ajuda: 'Viu ou sofreu? O Disque 100 recebe denúncia de graça, a qualquer hora. Em perigo agora, ligue 190.',
  fonte: { nome: 'Cartilha contra o racismo religioso (governo federal)', url: 'https://www.gov.br/igualdaderacial/pt-br/assuntos/guia-denuncias-racismo-religioso/cartilha-enfrentamento-ao-racismo-religioso.pdf' },
} as const;

