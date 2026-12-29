/**
 * A energia do mundo (ADR-031, seção 61; Matheus, 26/12/2026): qi, ki, prana, pneuma, ruach, mana, axé, alma do mundo e luz astral.
 * A ideia da página: cada palavra nasceu de algo que se sente, e parecidas não quer dizer iguais. As respostas de `PERGUNTAS` só acendem o que uma fonte lida diz.
 * Nada daqui dá pontos, fica guardado ou promete cura. O Prana do app é outra coisa: é regra do jogo (ADR-040).
 */
export type NomeId = 'qi' | 'ki' | 'prana' | 'pneuma' | 'ruach' | 'mana' | 'axe' | 'alma-do-mundo' | 'luz-astral';
export interface NomeDaEnergia {
  id: NomeId; nome: string; lugar: string;
  /** O que a pessoa sentiu primeiro, e que deu nome à coisa. */ veio: string;
  diz: string; sinta: string; gestos: readonly string[];
  atalho: { rotulo: string; para: string };
  /** O centro do desenho dele na paisagem, em %. */ x: number; y: number;
  /** Onde o nome se escreve, para não tapar o desenho. */ rotulo: { x: number; y: number };
}

export const NOMES: readonly NomeDaEnergia[] = [
  { id: 'qi', nome: 'Qi', lugar: 'China', veio: 'O vapor', x: 21, y: 78, rotulo: { x: 21, y: 87 },
    diz: 'A palavra quer dizer ar, vapor e sopro. A letra tradicional junta o desenho do vapor com o do arroz. Para Zhuangzi, a vida é qi que se junta, e a morte é qi que se espalha. O mais grosso vira pedra, e o mais fino vira sopro.',
    sinta: 'Ponha a mão perto do vapor de uma xícara, sem encostar. Você não vê o calor, mas sente.',
    gestos: ['Tomar um chá olhando o vapor subir', 'Cozinhar um arroz sem pressa', 'Alongar o corpo por cinco minutos'], atalho: { rotulo: 'O Taoismo por dentro', para: '/altar?taoismo=' } },
  { id: 'ki', nome: 'Ki', lugar: 'Japão', veio: 'O tempo e o ânimo', x: 20, y: 44, rotulo: { x: 22, y: 55 },
    diz: 'É a mesma palavra da China, dita em japonês. Lá ela mora na conversa de todo dia: "genki" é estar bem e com ânimo, e "genki?" serve de "tudo bem?". O reiki, criado por Mikao Usui nos anos 1920, usa esse ki.',
    sinta: 'Entre num cômodo depois de uma briga, ou depois de uma risada. O ar parece outro. Também é disso que o ki fala.',
    gestos: ['Perguntar a alguém como a pessoa está', 'Abrir a janela e trocar o ar do quarto', 'Dizer em voz alta como está o meu ânimo'], atalho: { rotulo: 'A ficha do Reiki', para: '/altar?compendio=reiki' } },
  { id: 'prana', nome: 'Prana', lugar: 'Índia', veio: 'A respiração', x: 50, y: 63, rotulo: { x: 50, y: 76 },
    diz: 'Vem de um verbo que quer dizer respirar. Os hinos antigos já ligavam o prana ao sopro, à vida e ao vento. Depois ele virou cinco ventos do corpo: o que entra, o que sai, o que sobe, o que digere e o que espalha. Alguns textos dizem que ele nasce do Sol.',
    sinta: 'Solte o ar devagar e espere. O corpo puxa o próximo sozinho, sem você mandar.',
    gestos: ['Fazer cinco respirações lentas antes de sair', 'Pegar o sol da manhã na janela', 'Parar um minuto só para respirar'], atalho: { rotulo: 'O Yoga por dentro', para: '/altar?yoga=' } },
  { id: 'pneuma', nome: 'Pneuma', lugar: 'Grécia', veio: 'O ar que se move', x: 60, y: 44, rotulo: { x: 55, y: 52 },
    diz: 'É sopro e vento. Para Anaxímenes, o ar segura o mundo como a alma segura a gente. Os estoicos disseram que é uma mistura de ar e fogo que atravessa tudo e mantém cada coisa inteira. A palavra "pneu" vem daí.',
    sinta: 'Encha as bochechas de ar e aperte com os dedos. O que não se vê também empurra.',
    gestos: ['Caminhar sentindo o vento no rosto', 'Encher um balão com uma criança', 'Assoprar uma vela com calma'], atalho: { rotulo: 'O pneuma, nos textos de Hermes', para: '/altar?compendio=corpus-hermeticum&palavra=pneuma' } },
  { id: 'ruach', nome: 'Ruach', lugar: 'Povo judeu', veio: 'O vento', x: 86, y: 48, rotulo: { x: 85, y: 59 },
    diz: 'Em hebraico, a mesma palavra é vento e é espírito. A Bíblia começa com ela, sobre as águas. Quando os textos foram para o grego, virou "pneuma". Na mística judaica, é também uma das partes da alma.',
    sinta: 'Olhe uma árvore num dia de vento. Você nunca viu o vento, só o que ele mexe.',
    gestos: ['Olhar uma árvore por dois minutos', 'Estender a roupa num dia de vento', 'Sentar perto de uma janela aberta'], atalho: { rotulo: 'As partes da alma, na Cabala', para: '/altar?cabala=' } },
  { id: 'mana', nome: 'Mana', lugar: 'Ilhas do Pacífico', veio: 'O trovão', x: 82, y: 30, rotulo: { x: 83, y: 21 },
    diz: 'Estudiosos acham que a palavra, no começo, falava do trovão e do vento de tempestade. Hoje é força e também respeito: uma pessoa, uma ilha ou um objeto podem ter mana. No Havaí, ela cresce com o que se faz direito. Entre os maoris, vem dos antepassados e de repartir o que se tem.',
    sinta: 'Pense em alguém que, quando fala, todo mundo escuta. Ninguém deu uma ordem. O que faz isso?',
    gestos: ['Cumprir uma palavra que eu dei', 'Repartir algo que eu tenho de sobra', 'Contar a alguém uma história da minha família'], atalho: { rotulo: 'A ficha dos maoris', para: '/altar?compendio=maori-tohunga' } },
  { id: 'axe', nome: 'Axé', lugar: 'Iorubás e Candomblé', veio: 'A palavra que faz acontecer', x: 80, y: 80, rotulo: { x: 80, y: 88 },
    diz: 'É a força que faz as coisas mudarem. Vem de Olodumarê e está em tudo: nos orixás, nos bichos, nas folhas, nas pedras, nos rios e na palavra dita. O axé se junta, se perde e se passa. Quem cuida dele é a casa, com os seus mais velhos.',
    sinta: 'Diga em voz alta uma coisa boa para alguém e repare no rosto da pessoa. A palavra fez algo.',
    gestos: ['Dizer uma coisa boa a alguém hoje', 'Cantar uma música inteira', 'Regar uma planta e falar com ela'], atalho: { rotulo: 'O Candomblé por dentro', para: '/altar?candomble=' } },
  { id: 'alma-do-mundo', nome: 'Alma do mundo', lugar: 'Grécia e Renascimento', veio: 'O céu que gira em ordem', x: 47, y: 9, rotulo: { x: 38, y: 16 },
    diz: 'Em latim, anima mundi. Platão escreveu que o universo inteiro é um bicho vivo, com alma e razão, e que o caminho dos planetas mostra isso. Cada um de nós seria uma parte desse corpo. Giordano Bruno levou a ideia para um universo sem fim, cheio de mundos.',
    sinta: 'De noite, olhe a mesma estrela duas vezes, com uma hora no meio. Ela andou, e você andou junto com o chão.',
    gestos: ['Olhar o céu por cinco minutos à noite', 'Cuidar de um pedaço da minha rua', 'Juntar o lixo de uma praça'], atalho: { rotulo: 'O Hermetismo por dentro', para: '/altar?compendio=hermetismo' } },
  { id: 'luz-astral', nome: 'Luz astral', lugar: 'França, século XIX', veio: 'A eletricidade e o ímã', x: 17, y: 22, rotulo: { x: 21, y: 31 },
    diz: 'É o nome que Éliphas Lévi popularizou na magia. O mundo tinha acabado de conhecer a eletricidade, e ele imaginou uma luz invisível que enche tudo e guarda as imagens do que se pensa. A vontade e a imaginação mexeriam nela.',
    sinta: 'Feche os olhos e imagine um limão cortado na sua língua. A boca enche de água. A imagem mexeu no corpo.',
    gestos: ['Imaginar o dia dando certo antes de levantar', 'Desenhar uma coisa que eu quero fazer', 'Ficar uma hora sem notícia ruim'], atalho: { rotulo: 'O Bafomé, o desenho de Lévi', para: '/altar?opostos=bafome' } },
];
export const nomeDaEnergia = (id: string | null | undefined) => NOMES.find(item => item.id === id);

export interface PerguntaDaEnergia { id: string; pergunta: string; sim: readonly NomeId[]; conclui: string }
/** Só acende o nome quando uma fonte lida diz isso. Apagado é "não achei", e não "não". */
export const PERGUNTAS: readonly PerguntaDaEnergia[] = [
  { id: 'sopro', pergunta: 'O nome vem de ar ou de sopro?', sim: ['qi', 'ki', 'prana', 'pneuma', 'ruach', 'alma-do-mundo'], conclui: 'Seis dos nove. "Anima", alma em latim, também vem de respirar. Faz sentido: quem respira está vivo, e quem parou não está. Mana, axé e luz astral vêm de outro lugar.' },
  { id: 'tudo', pergunta: 'Está em tudo, até na pedra?', sim: ['qi', 'ki', 'prana', 'pneuma', 'mana', 'axe', 'alma-do-mundo', 'luz-astral'], conclui: 'Quase todos dizem que sim, e é por isso que parecem um só. No mana, uma pedra pode ter, mas não é toda pedra que tem.' },
  { id: 'muda', pergunta: 'Dá para ganhar e perder?', sim: ['qi', 'mana', 'axe'], conclui: 'No qi, a pessoa cultiva o seu e também pode gastar. No mana, conta o que você faz. No axé, contam a casa e as obrigações.' },
  { id: 'passa', pergunta: 'Passa de um para o outro?', sim: ['ki', 'mana', 'axe', 'luz-astral'], conclui: 'No reiki, passaria pelas mãos. No axé, pela casa, pela comida e pela palavra. No século XIX, falavam de um fluido que iria de uma pessoa para outra.' },
  { id: 'respeito', pergunta: 'É também respeito e autoridade?', sim: ['mana', 'axe'], conclui: 'Aqui aparece a diferença. Mana e axé falam de poder entre as pessoas: quem tem palavra, quem merece ser ouvido. Traduzir só por "energia" joga isso fora.' },
];

export interface PassoDoFio { id: string; ano: string; nome: string; disse: string; deu: string }
/** Quem tentou achar a energia com experiência e aparelho, do ímã ao orgônio. */
export const FIO: readonly PassoDoFio[] = [
  { id: 'magnetismo', ano: '1779', nome: 'O fluido de Mesmer', disse: 'O médico Franz Mesmer dizia que um fluido enche o universo e corre no corpo da gente. Com as mãos, ele moveria o fluido e curaria.', deu: 'Em 1784, o rei da França pediu um teste a um grupo com Benjamin Franklin e Lavoisier. Havia gente que melhorava, mas não havia sinal do fluido. O que agia era a imaginação. O estudo disso levou à hipnose.' },
  { id: 'od', ano: '1845', nome: 'O od de Reichenbach', disse: 'O barão Carl von Reichenbach achou que pessoas, ímãs e cristais soltavam uma força, o od. Quem era sensível veria cores em volta deles, no escuro.', deu: 'Só os "sensíveis" viam. Nenhum aparelho achou nada. A ideia de ver cores em volta do corpo continuou, com o nome de aura.' },
  { id: 'luz-de-levi', ano: '1854', nome: 'A luz astral de Lévi', disse: 'Lévi juntou o fluido de Mesmer, a força de Reichenbach e a magia antiga numa ideia só.', deu: 'Ele não fez teste. Usava a ideia para explicar por que a vontade e a imaginação importam. É daí que vem boa parte do que se fala hoje de "energia" na magia.' },
  { id: 'eter', ano: '1887', nome: 'O éter da física', disse: 'Os cientistas também procuravam algo invisível que enchesse o espaço. A luz é onda, e pensavam que toda onda precisa de um meio.', deu: 'Michelson e Morley fizeram um teste muito fino e não acharam nada. Einstein mostrou depois que a luz não precisa do éter. A física largou a ideia.' },
  { id: 'reiki', ano: 'Anos 1920', nome: 'O reiki de Usui', disse: 'No Japão, Mikao Usui criou um método de pousar as mãos, para passar uma energia universal.', deu: 'Os estudos não mostram que trate doença. Muita gente sai mais calma. Deitar, ficar quieto e ser cuidado por alguém já faz diferença.' },
  { id: 'orgonio', ano: 'Anos 1930', nome: 'O orgônio de Reich', disse: 'Wilhelm Reich, que tinha sido discípulo de Freud, disse que achou a energia da vida e fez caixas para juntá-la.', deu: 'A justiça dos Estados Unidos proibiu a venda, porque ele prometia saúde sem prova. Reich foi preso, e os materiais foram destruídos.' },
];
export const passoDoFio = (id: string | null | undefined) => FIO.find(item => item.id === id);

export interface ParadaDaLuz { id: string; nome: string; texto: string; x: number; y: number }
/** O caminho da luz que dá para medir, do Sol até o passo da pessoa. */
export const CAMINHO: readonly ParadaDaLuz[] = [
  { id: 'sol', nome: 'O Sol', texto: 'Ele junta hidrogênio e solta luz. É energia do cosmos no sentido mais direto: sai de uma estrela e chega na sua pele.', x: 14, y: 20 },
  { id: 'folha', nome: 'A folha', texto: 'Pega a luz, a água e o ar e faz açúcar. É assim que a luz fica guardada. No caminho, solta o oxigênio que você respira.', x: 35, y: 50 },
  { id: 'pao', nome: 'A comida', texto: 'O trigo guardou a luz do verão. Num pão, você come um pouco de sol.', x: 51, y: 80 },
  { id: 'corpo', nome: 'O corpo', texto: 'Com o oxigênio, ele abre o açúcar e pega a energia de volta. Parado, um corpo solta uns 80 watts de calor, como uma lâmpada antiga.', x: 79, y: 62 },
  { id: 'passo', nome: 'O que você faz', texto: 'Andar, pensar e abraçar gastam essa luz. Ela sai de você como calor e segue pelo mundo.', x: 90, y: 90 },
];

export type LugarDaEnergia = 'nomes' | 'perguntas' | 'fio' | 'caminho';
export const lugarDaEnergia = (id: string | null | undefined): LugarDaEnergia | undefined => nomeDaEnergia(id) ? 'nomes' : PERGUNTAS.some(item => item.id === id) ? 'perguntas' : passoDoFio(id) ? 'fio' : CAMINHO.some(item => item.id === id) ? 'caminho' : undefined;

export const TEXTOS_DA_ENERGIA = {
  abertura: 'Qi, prana, axé, mana. Muita gente sentiu que algo invisível move o mundo, e cada povo deu um nome.',
  nomes: 'Quase todas essas palavras nasceram de uma coisa que se sente. Toque na paisagem para achar qual.',
  perguntas: 'Parecem a mesma coisa. Escolha uma pergunta e veja quem acende.',
  apagado: 'Apagado quer dizer que não achamos isso nas fontes. Não quer dizer "não".',
  parecidas: 'Quem começou a dizer que era tudo igual foram estudiosos europeus, no século XIX, que pegaram "mana" para explicar todas as religiões. Povos do Pacífico e pesquisadores de hoje discordam. Com o povo iroquês foi parecido: a palavra "orenda" foi inventada por um estudioso, em 1902.',
  fio: 'Por mais de 150 anos, no Ocidente, houve quem tentasse provar que essa energia existe.',
  fioConclui: 'Até hoje nenhum aparelho mediu qi, prana ou luz astral. Isso não apaga o que a pessoa sente ao respirar, rezar ou receber cuidado. Diz só que é outra conversa, diferente da energia da física.',
  caminho: 'E a energia cósmica? Uma parte dela dá para seguir com o dedo. Toque nas cinco paradas.',
  caminhoConclui: 'Tem mais: o ferro do seu sangue e o cálcio dos seus ossos foram feitos dentro de estrelas, antes de o Sol existir.',
  aviso: 'Cansaço que não passa pede médico, não limpeza de energia. Reiki, passe e reza podem acompanhar um tratamento, nunca ficar no lugar dele. E desconfie de quem acha um problema na sua energia e cobra para tirar.',
  prana: 'No app, Prana é o nome de uma barra do jogo: sobe quando você bebe água, come, dorme e respira. A ideia veio da Índia, mas os números são nossos.',
  deOnde: 'A história de cada palavra vem das fontes acima. As frases de "Sinta agora" e os gestos são do app. O axé e o mana são de povos e casas de hoje: aqui vai só o começo, e quem ensina são eles.',
  fontes: [
    { nome: 'Qi', url: 'https://en.wikipedia.org/wiki/Qi' },
    { nome: 'Genki, no Wiktionary', url: 'https://en.wiktionary.org/wiki/%E5%85%83%E6%B0%97' },
    { nome: 'Reiki', url: 'https://en.wikipedia.org/wiki/Reiki' },
    { nome: 'Prana', url: 'https://en.wikipedia.org/wiki/Prana' },
    { nome: 'Pneuma', url: 'https://en.wikipedia.org/wiki/Pneuma' },
    { nome: 'Spirit (animating force)', url: 'https://en.wikipedia.org/wiki/Spirit_(animating_force)' },
    { nome: 'Mana (Oceanic cultures)', url: 'https://en.wikipedia.org/wiki/Mana_(Oceanian_cultures)' },
    { nome: 'Orenda', url: 'https://en.wikipedia.org/wiki/Orenda' },
    { nome: 'Aṣẹ', url: 'https://en.wikipedia.org/wiki/%C3%80%E1%B9%A3%E1%BA%B9' },
    { nome: 'Candomblé', url: 'https://en.wikipedia.org/wiki/Candombl%C3%A9' },
    { nome: 'Anima mundi', url: 'https://en.wikipedia.org/wiki/Anima_mundi' },
    { nome: 'Éliphas Lévi', url: 'https://en.wikipedia.org/wiki/%C3%89liphas_L%C3%A9vi' },
    { nome: 'Animal magnetism', url: 'https://en.wikipedia.org/wiki/Animal_magnetism' },
    { nome: 'Odic force', url: 'https://en.wikipedia.org/wiki/Odic_force' },
    { nome: 'Luminiferous aether', url: 'https://en.wikipedia.org/wiki/Luminiferous_aether' },
    { nome: 'Orgone', url: 'https://en.wikipedia.org/wiki/Orgone' },
    { nome: 'Energy (esotericism)', url: 'https://en.wikipedia.org/wiki/Energy_(esotericism)' },
    { nome: 'Photosynthesis', url: 'https://en.wikipedia.org/wiki/Photosynthesis' },
    { nome: 'Human power', url: 'https://en.wikipedia.org/wiki/Human_power' },
    { nome: 'Stellar nucleosynthesis', url: 'https://en.wikipedia.org/wiki/Stellar_nucleosynthesis' },
  ],
} as const;
