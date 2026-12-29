/**
 * Yanomami (ADR-031, seção 72; Matheus, 27/12/2026): a terceira das páginas dos povos indígenas do Brasil, depois de `ceu.ts` e `guarani.ts`.
 * Quem conta é quase sempre Davi Kopenawa, xamã e liderança, em falas publicadas com o nome dele. Cada parte diz de quem veio.
 * O estudo dos xamãs, os cantos e o que se usa neles ficam de fora de propósito, e a página diz isso. Nada daqui dá pontos nem fica guardado. Falta a leitura de alguém yanomami.
 */
const ISA = 'https://pib.socioambiental.org/files/file/PIB_verbetes/yanomami/', COSMO = 'https://periodicos.ufmg.br/index.php/revistadaufmg/article/download/2743/1608', CATALOGO = 'https://www.ufmg.br/espacodoconhecimento/wp-content/uploads/2025/07/ec-ufmg_2020_mundos-indigenas_catalogo_web_.pdf',
  POVO = 'https://pib.socioambiental.org/pt/Povo:Yanomami', FUNGO = 'https://portalamazonia.com/amazonia/no-amazonas-mulheres-yanomami-escrevem-livro-sobre-fungos-usados-em-cestaria/', TERRA = 'https://www.gov.br/casacivil/pt-br/casa-de-governo-yanomami/ti-yanomami', BOLETIM = 'https://www.gov.br/casacivil/pt-br/casa-de-governo-yanomami/FLDRelatrioYanomamiJAN26.pdf';

/** O céu que se segura: cada passo tem o seu desenho, `ceu-<id>`. */
export interface PassoDoCeu { id: string; nome: string; yanomami: string; texto: string; seguir: string }
export const CEU: readonly PassoDoCeu[] = [
  { id: 'ouro-quieto', nome: 'O ouro dorme', yanomami: 'Omama', texto: 'Omama, que criou os Yanomami, escondeu os minérios no frio do fundo da terra. Ali eles não fazem mal. Em cima, o céu está claro.', seguir: 'Cavar' },
  { id: 'buraco', nome: 'O buraco', yanomami: 'Garimpo', texto: 'Quem procura ouro abre a floresta, suja o rio e tira da terra o que estava guardado. Depois queima o ouro no fogo.', seguir: 'Ver a fumaça subir' },
  { id: 'fumaca', nome: 'A fumaça', yanomami: 'Xawara', texto: 'Da queima sai xawara, a fumaça que é também epidemia. Ela se espalha pela floresta e chega à terra dos brancos.', seguir: 'Olhar para o céu' },
  { id: 'rachadura', nome: 'O céu racha', yanomami: 'O peito do céu', texto: 'O céu tem costas, onde moram o trovão e os fantasmas, e tem peito, que é o que vemos. A fumaça chega ao peito, e ele adoece. O céu já caiu uma vez, no primeiro tempo. O chão de hoje é aquele céu.', seguir: 'Segurar o céu' },
  { id: 'seguram', nome: 'Quem segura', yanomami: 'Xapiri', texto: 'Os xapiri dos xamãs seguram o céu, consertam a rachadura, e ele fica quieto de novo. Davi diz que eles trabalham também para os brancos, que nem sabem disso.', seguir: 'Ver de novo, desde o começo' },
];
export const passoDoCeu = (id: string | null | undefined) => CEU.find(item => item.id === id);
export const USAR_O_CEU = { nome: 'Segurar o céu', observe: 'Que trabalho invisível segura a sua vida em pé? Quem faz?', gestos: ['Agradecer a quem cuida sem aparecer', 'Consertar uma rachadura pequena antes de crescer', 'Deixar de comprar uma coisa que eu não preciso'] } as const;

/** A terra como corpo. `x` e `y` em cem partes do desenho. */
export interface ParteDoCorpo { id: string; nome: string; o: string; texto: string; x: number; y: number }
export const CORPO: readonly ParteDoCorpo[] = [
  { id: 'cabelo', nome: 'O cabelo', o: 'Urihi, a terra-floresta', texto: 'A mata é o cabelo da terra. Para Davi, o homem careca representa quem destrói.', x: 15, y: 40 },
  { id: 'sopro', nome: 'O sopro', o: 'Wixia', texto: 'A floresta respira. Ela tem um sopro, uma imagem e uma força que faz nascer. Não é cenário: está viva.', x: 34, y: 34 },
  { id: 'coracao', nome: 'O coração', o: 'O lugar em que não se mexe', texto: 'Os xamãs sabem onde fica. Ali não se cava, não se derruba e não se suja a água.', x: 47, y: 56 },
  { id: 'barriga', nome: 'A barriga', o: 'Hutukara, o mundo inteiro', texto: 'É onde todos estamos sentados. Pedra, areia, rio, mar, sol, chuva e vento são um corpo só, e ele não pode ser separado.', x: 63, y: 60 },
  { id: 'agua', nome: 'A água', o: 'O que corre por dentro', texto: 'Omama deixou no corpo da terra algo como um motor, que faz a água subir e a manda para os igarapés, os rios e o mar.', x: 78, y: 82 },
];
export const parteDoCorpo = (id: string | null | undefined) => CORPO.find(item => item.id === id);
export const USAR_O_CORPO = { nome: 'A terra é um corpo', observe: 'De que rio vem a água que você bebe?', gestos: ['Descobrir de que rio vem a água da minha casa', 'Tocar uma árvore e respirar perto dela', 'Sentar no chão por cinco minutos'] } as const;

/** As plantas que Koyori, a saúva, chamou pelo nome. Cada uma é uma camada do desenho, `roca-<id>`. */
export interface PlantaDaRoca { id: string; nome: string; texto: string }
export const ROCA: readonly PlantaDaRoca[] = [
  { id: 'maniva', nome: 'Maniva', texto: 'O pé de mandioca. Koyori chamou primeiro a doce, depois a amarga.' },
  { id: 'banana', nome: 'Banana', texto: 'De vários tipos: a maçã, a da terra. É das primeiras a crescer.' },
  { id: 'cana', nome: 'Cana', texto: 'Cresce depressa quando në ropë está no chão.' },
  { id: 'cara', nome: 'Cará', texto: 'Sobe pela estaca, e o que se come fica embaixo da terra.' },
  { id: 'batata-doce', nome: 'Batata-doce', texto: 'Espalha as ramas pelo chão e guarda a comida nas raízes.' },
  { id: 'pupunha', nome: 'Pupunha', texto: 'É a imagem de um pássaro, a pipira-vermelha, que fecunda a pupunheira e enche os cachos.' },
  { id: 'mamao', nome: 'Mamão', texto: 'A sogra arregalou os olhos quando viu os mamoeiros.' },
  { id: 'flecha', nome: 'Flecheira', texto: 'Esta não se come. Dela saem as hastes das flechas.' },
];
export const plantaDaRoca = (id: string | null | undefined) => ROCA.find(item => item.id === id);
export const USAR_A_ROCA = { nome: 'Chamar pelo nome', observe: 'O que cresce porque você cuida todo dia?', gestos: ['Plantar algo de comer, nem que seja num vaso', 'Saber o nome de tudo o que está no meu prato', 'Cozinhar uma raiz e dividir com alguém'] } as const;

/** O que Davi conta dos xapiri. `x` e `y` em cem partes do desenho. */
export interface ParteDosXapiri { id: string; nome: string; o: string; texto: string; x: number; y: number }
export const XAPIRI: readonly ParteDosXapiri[] = [
  { id: 'espelhos', nome: 'Os espelhos', o: 'Onde eles dançam', texto: 'Descem do céu em espelhos grandes e dançam em cima deles. Há espelhos por toda a floresta. A epidemia pode queimar um: outro brota no lugar.', x: 50, y: 74 },
  { id: 'caminhos', nome: 'Os caminhos', o: 'Por onde chegam', texto: 'Parecem fios de aranha brilhando ao luar. Eles vêm de muito longe, cantando, e dizem de que lugar são.', x: 25, y: 28 },
  { id: 'imagens', nome: 'As imagens', o: 'Utupë', texto: 'Tudo o que vive na floresta tem uma imagem, que é o seu verdadeiro centro. Os xapiri são as imagens dos primeiros antepassados, que tinham nome de bicho. São pequenos como poeira de luz, e enfeitados com plumas.', x: 73, y: 52 },
];
export const parteDosXapiri = (id: string | null | undefined) => XAPIRI.find(item => item.id === id);

export interface HistoriaYanomami { id: string; nome: string; quem: string; texto: string; fim: string; pense: string; gestos: readonly string[] }
export const HISTORIAS: readonly HistoriaYanomami[] = [
  { id: 'dois-irmaos', nome: 'Os dois irmãos e a árvore', quem: 'Davi Kopenawa, em Belo Horizonte, 2019',
    texto: 'Omama e Yoasi eram irmãos. Quando cresceram, começaram a se desentender. Diante de uma árvore, Omama pensou: ela tem vida, é preciso proteger. Yoasi pensou: fui eu que plantei, então posso derrubar.',
    fim: 'Omama respondeu que cada um tinha o seu pensamento, mas que ele não podia estragar a terra. Foi Yoasi quem trouxe a morte e as doenças. Por causa dele a vida é curta. A lua morre e volta, e nós não.', pense: 'O que você acha que pode estragar só porque é seu?', gestos: ['Cuidar de uma coisa minha como se fosse de todos', 'Consertar em vez de jogar fora', 'Discordar de alguém sem brigar'] },
  { id: 'fundo-do-rio', nome: 'O sogro do fundo do rio', quem: 'Davi Kopenawa e Joseca Yanomami, no catálogo Mundos Indígenas, 2020',
    texto: 'Omama casou com a filha de Tëpërësiki, que mora no fundo do rio. A casa dele é seca, com a água por cima, como um teto. Um dia o sogro chegou como uma tempestade, com um cesto enorme nas costas.',
    fim: 'Dentro vinham mudas de banana, cana, cará e batata. "Plantem isso, para que vocês não passem fome." Omama plantou, e as plantas se espalharam de roça em roça. Os brancos plantam até hoje.', pense: 'Que presente recebido você ainda pode passar adiante?', gestos: ['Dar uma muda ou uma semente a alguém', 'Perguntar de onde veio uma receita da família', 'Agradecer a quem me ensinou a cozinhar'] },
  { id: 'pes-do-sol', nome: 'Os pés do Sol', quem: 'Davi Kopenawa, na casa de Watoriki, setembro de 1998',
    texto: 'Omamari, o espírito do Sol, pôs os pés em cima da floresta. Pisou nas águas, nas praias e nas montanhas, e tudo secou. Em volta, muita gente acendia fogo, e a mata começou a queimar. A fumaça desceu tanto que ninguém enxergava.',
    fim: 'Na roça, apagaram as chamas batendo nelas. Os xamãs chamaram a chuva. Aos poucos, a fumaça foi embora. No primeiro tempo a floresta já tinha queimado assim, e os campos sem árvores do alto da serra são o rastro daquele fogo.', pense: 'O que já está seco, e só falta uma faísca?', gestos: ['Não queimar lixo nem folhas', 'Regar uma planta num dia de muito calor', 'Resolver uma briga antes que pegue fogo'] },
  { id: 'menino-do-cesto', nome: 'O menino debaixo do cesto', quem: 'Davi Kopenawa, que viveu isto, setembro de 1998',
    texto: 'Davi era pequeno quando viu brancos pela primeira vez, entrando em casa. Achou que eram fantasmas. Chorou de medo dos sapatos, dos relógios e das lâmpadas. A mãe o escondeu debaixo de um cesto grande de cipó e disse: "Não tenha medo".',
    fim: 'Os visitantes davam facas e panos, e diziam que eram amigos. Pouco depois, uma epidemia matou quase todos os parentes dele. O menino cresceu, aprendeu a língua dos brancos e foi pelo mundo falar por seu povo.', pense: 'Quem já escondeu você do medo?', gestos: ['Acalmar uma criança que está com medo', 'Escutar alguém que veio de longe', 'Desconfiar de um presente bom demais'] },
];
export const historiaYanomami = (id: string | null | undefined) => HISTORIAS.find(item => item.id === id);

/** Os círculos em volta da casa, por Bruce Albert. `raio` em cem partes do desenho. */
export interface Circulo { id: string; nome: string; longe: string; raio: number; texto: string }
export const CIRCULOS: readonly Circulo[] = [
  { id: 'casa', nome: 'A casa', longe: 'No meio', raio: 9, texto: 'Yano ou xapono: uma casa grande e redonda, com muitas famílias. No norte há também casas de quatro lados. Cada casa decide a própria vida. À noite, os mais velhos falam para todos.' },
  { id: 'perto', nome: 'Perto', longe: 'Até 5 km', raio: 21, texto: 'Aqui ficam as roças. As mulheres colhem frutas, e se pesca nos igarapés. A caça é curta, ao amanhecer ou no fim da tarde.' },
  { id: 'meio', nome: 'Um dia', longe: 'De 5 a 10 km', raio: 33, texto: 'Dá para ir e voltar no mesmo dia. É onde se caça sozinho e onde a família sai para colher.' },
  { id: 'longe', nome: 'Muitos dias', longe: 'De 10 a 20 km', raio: 45, texto: 'Caçadas em grupo, de uma ou duas semanas, antes das grandes festas. E acampamentos de várias semanas, enquanto a roça nova cresce.' },
];
export const circulo = (id: string | null | undefined) => CIRCULOS.find(item => item.id === id);
export const USAR_OS_CIRCULOS = { nome: 'Os meus círculos', observe: 'O que você conhece a pé em volta da sua casa?', gestos: ['Andar meia hora a pé em volta de casa, sem celular', 'Aprender o nome de três árvores da minha rua', 'Comprar comida de quem planta perto'] } as const;

export const CESTO = [
  { nome: 'O fio', texto: 'É um fungo que cresce entre as folhas caídas. Ele faz fios pretos e brilhantes, e as mulheres os tiram do chão da mata.' },
  { nome: 'O cipó', texto: 'O corpo do cesto é de cipó-titica, trançado em tiras. Um dos modelos se chama wɨɨ.' },
  { nome: 'O desenho', texto: 'O fio preto entra no meio das tiras claras e faz o desenho.' },
  { nome: 'O nome', texto: 'A equipe do Inpa viu que a ciência não conhecia aquele fungo. Ele ganhou o nome de quem já sabia: Marasmius yanomami.' },
] as const;
export const USAR_O_CESTO = { nome: 'Quem já sabia', observe: 'Que saber da sua família não está em livro nenhum?', gestos: ['Escrever uma coisa que só a minha família sabe', 'Fazer algo à mão, sem pressa', 'Dar o crédito a quem me ensinou'] } as const;

/** O que Davi vê quando olha para nós. */
export interface OlharDeDavi { id: string; nome: string; texto: string; pense: string; gestos: readonly string[] }
export const OLHAR: readonly OlharDeDavi[] = [
  { id: 'mercadoria', nome: 'A mercadoria', texto: 'Os brancos fixaram o pensamento nas coisas que fabricam, como se fossem namoradas. Com tanta coisa na cabeça, o pensamento escureceu.', pense: 'Que coisa ocupa o seu pensamento como se fosse uma pessoa?', gestos: ['Passar um dia sem comprar nada', 'Dar uma coisa que está parada em casa', 'Ficar uma hora com alguém, sem celular'] },
  { id: 'agua-embrulhada', nome: 'A água embrulhada', texto: 'Na cidade, a água vem embrulhada e é preciso comprar. A água de verdade, a que corre no rio, já não serve para beber.', pense: 'Que rio passa perto de você, e como ele está?', gestos: ['Levar a minha garrafa em vez de comprar água', 'Ir ver de perto o rio da minha cidade', 'Não jogar óleo nem remédio na pia'] },
  { id: 'papel', nome: 'O papel', texto: 'Os brancos desenham as palavras porque o pensamento deles é cheio de esquecimento. Os Yanomami guardam as palavras dentro e passam aos filhos, e elas voltam sempre novas.', pense: 'Que palavras você sabe de cor, e de quem vieram?', gestos: ['Aprender de cor uma história de alguém mais velho', 'Contar a história sem ler', 'Dormir hoje pensando em quem veio antes'] },
  { id: 'descobrimento', nome: 'O descobrimento', texto: 'Dizem que descobriram esta terra, como se estivesse vazia. Davi responde que nunca disse ter descoberto o céu. O céu sempre esteve lá, e a terra também.', pense: 'Quem vivia no lugar onde você mora, antes da cidade?', gestos: ['Descobrir que povo vivia onde eu moro', 'Ler um texto de um autor indígena', 'Contar isso a uma criança'] },
];
export const olharDeDavi = (id: string | null | undefined) => OLHAR.find(item => item.id === id);

export const LUTA = [
  { quando: '1973', texto: 'O governo começa uma estrada dentro da floresta. Com ela vêm as doenças. A obra é abandonada em 1976.' },
  { quando: '1987', texto: 'Começa a corrida do ouro. Em três anos entram de 30 a 40 mil garimpeiros, cerca de cinco vezes o número de Yanomami dali.' },
  { quando: '1992', texto: 'Depois de anos de campanha, a Terra Indígena Yanomami é reconhecida, com 9,6 milhões de hectares.' },
  { quando: '1993', texto: 'Garimpeiros matam dezesseis pessoas em Haximu, a maior parte crianças, mulheres e velhos. A Justiça chamou o crime de genocídio.' },
  { quando: '2023', texto: 'Com o garimpo de volta, a fome e a malária, o governo declara emergência de saúde.' },
  { quando: '2026', texto: 'O governo diz que a área de garimpo ativo caiu quase 99%. A malária diminuiu, mas não acabou.' },
] as const;

export type LugarYanomami = 'ceu' | 'corpo' | 'roca' | 'xapiri' | 'historias' | 'circulos' | 'cesto' | 'olhar' | 'luta';
/** Em que parte da página mora cada endereço. */
export const lugarYanomami = (id: string | null | undefined): LugarYanomami | undefined => passoDoCeu(id) ? 'ceu' : parteDoCorpo(id) ? 'corpo' : parteDosXapiri(id) ? 'xapiri' : historiaYanomami(id) ? 'historias' : circulo(id) ? 'circulos' : olharDeDavi(id) ? 'olhar' : id === 'roca' || id === 'cesto' || id === 'luta' ? id : undefined;

export const TEXTOS_YANOMAMIS = {
  abertura: 'Um povo da floresta que diz segurar o céu para todos nós. Quem conta aqui é, quase sempre, Davi Kopenawa, xamã e liderança yanomami.',
  ceu: 'Toque e veja o que acontece quando se mexe no que estava guardado.',
  ceuQuem: 'Davi Kopenawa contou isto a Bruce Albert em 1990, no meio da corrida do ouro. É também o nome do livro dos dois, A queda do céu.',
  corpo: 'Para Davi, a terra é uma pessoa grande e viva, e nós moramos no corpo dela.',
  roca: 'Koyori, o espírito da saúva, fez a primeira roça. Batia o pé no chão e chamava cada planta pelo nome. Chame você também.',
  rocaCheia: 'A roça ficou enorme. A sogra de Koyori, que o chamava de magrinho, foi até o meio para ver e se perdeu. Virou pássaro. Até hoje ela responde de lá: "Poo, poo, poo".',
  neRope: 'Në ropë', neRopeTexto: 'É a força que faz a comida nascer, na roça e na mata. Dela vêm a água limpa, o ar bom e a alegria das festas. Só os xamãs veem o seu rastro.',
  ohinari: 'Ohinari', ohinariTexto: 'É o ser da fome. Quando estragam a floresta, në ropë não morre: ele foge para outra terra. Ohinari fica no lugar, e o que se planta não cresce.',
  xapiri: 'São eles que os xamãs chamam para curar, trazer a chuva e segurar o céu. Davi prefere que não se diga "espíritos": o nome é xapiri.',
  xapiriReserva: 'Só os xamãs os veem, depois de um estudo longo e duro, com professor. Davi avisa aos de fora que ninguém vira xapiri por ouvir falar. Por isso esta parte não tem prática nenhuma: é só para conhecer.',
  historias: 'Quatro histórias, encurtadas. Leia e depois conte em voz alta.',
  circulos: 'A casa fica no meio, e a floresta em volta é usada em círculos. Toque em cada um.',
  cesto: 'As mulheres de Maturacá, no Amazonas, decoram os cestos com um fio preto que nasce no chão da mata.',
  cestoQuem: 'O livro Përɨsɨ, de 2019, é da associação de mulheres Kumirãyõma, com 31 autores, em yanomami e em português. Floriza Yanomami era a presidente.',
  olhar: 'Davi viajou, viu as cidades e contou o que achou. Olhe para nós pelos olhos dele.',
  frase: 'Se destruirmos a terra, será que seremos capazes de recriar uma outra?', fraseQuem: 'A pergunta que, segundo Davi Kopenawa, os brancos nunca se fazem.',
  luta: 'No Brasil são cerca de 31 mil pessoas em 384 aldeias, contando os vizinhos Ye’kwana (2023), e há mais 11 mil Yanomami na Venezuela. Falam seis línguas, sem parentesco com nenhuma outra.',
  reserva: 'Os cantos dos xamãs, o que eles usam e como se formam não estão aqui. Isso é deles, e não é nosso para ensinar. Também não há "seu xapiri" para descobrir.',
  vivos: 'Se quiser chegar perto, leia Davi Kopenawa, veja os desenhos de Joseca Yanomami e desconfie de ouro sem origem.',
  deOnde: 'Escrevemos a partir das fontes acima. São seis línguas, e cada região conta e escreve do seu jeito. Os desenhos são nossos, não yanomami. Falta a leitura de alguém yanomami. Se você é, conte o que está errado.',
  fontes: [
    { nome: 'O cosmo segundo os Yanomami, de Davi Kopenawa e Ana Gomes', url: COSMO }, { nome: 'A caminho de në ropë, de Davi Kopenawa, com desenhos de Joseca Yanomami', url: CATALOGO },
    { nome: 'O ouro canibal e a queda do céu, entrevista de Davi Kopenawa', url: `${ISA}xawara.pdf` }, { nome: 'Sonhos das origens, de Davi Kopenawa', url: `${ISA}sonhos_das_origens.pdf` },
    { nome: 'Os pés do sol pisaram a floresta, de Davi Kopenawa', url: `${ISA}os_pes_do_sol_pisaram_a_floresta.pdf` }, { nome: 'Descobrindo os brancos, de Davi Kopenawa', url: `${ISA}descobrindo_os_brancos.pdf` },
    { nome: 'Yanomami, no Instituto Socioambiental, de Bruce Albert', url: POVO }, { nome: 'O livro das mulheres sobre o fungo, no Portal Amazônia', url: FUNGO },
    { nome: 'O massacre de Haximu, de Bruce Albert', url: `${ISA}massacre_haximu.pdf` }, { nome: 'Foi genocídio, de Luciano Mariz Maia', url: `${ISA}foi_genocidio.pdf` },
    { nome: 'A Terra Indígena Yanomami, na Casa Civil', url: TERRA }, { nome: 'Boletim da Casa de Governo, janeiro de 2026', url: BOLETIM },
  ],
} as const;
