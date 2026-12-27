/** Fichas longas de Indígena e xamânica (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha e, no Toré, de `fontes`. Tradições vivas: em rascunho até Matheus e quem é de cada povo revisarem. */
import type { TextoLongo } from './tipos';

export const INDIGENA: Readonly<Record<string, TextoLongo>> = {
  xamanismo: {
    historia: 'A palavra e a ideia vêm da Mongólia, da Sibéria e do extremo norte da Europa. Estudiosos passaram a usá-la para práticas parecidas de outros povos. Cada povo, porém, tem o seu nome e o seu modo, e nem todos aceitam ser chamados assim.',
    crencas: 'A pessoa xamã entra em outro estado de consciência para falar com os espíritos. Faz isso pelo seu povo: para curar, adivinhar e acompanhar os mortos.',
  },
  pajelanca: {
    historia: 'É um sistema de cura da Amazônia, de raiz indígena. No Maranhão e no Pará, ritos africanos e indígenas se encontraram e influenciaram o Tambor de Mina, o Terecô e o Babaçuê. No Maranhão, o nome Cura é usado desde o século XIX.',
    crencas: 'O pajé recebe os encantados em transe, descobre o que faz mal e prepara remédios da natureza. O maracá, o canto e o sopro da fumaça fazem parte. É um papel de quem foi formado para isso.',
  },
  andina: {
    historia: 'É a espiritualidade viva dos povos quéchua e aimará, nos Andes. Em agosto, famílias se reúnem para oferecer à Terra.',
    crencas: 'Pachamama, a Mãe Terra, sustenta toda a vida e também precisa comer e beber. Por isso se divide com ela o que se come e se bebe. O princípio é o ayni, a reciprocidade: dar e receber mantém o equilíbrio. As montanhas também são sagradas.',
  },
  'povos-da-america-do-norte': {
    historia: 'São centenas de povos, cada um com a sua língua e os seus ritos. A tenda do suor vem sobretudo dos povos das planícies. "Busca da visão" é um nome em inglês para ritos de passagem que cada povo chama do seu jeito.',
    crencas: 'A tenda do suor é rito de oração e cura, conduzido por anciãos que conhecem a língua, os cantos e os cuidados. Na busca da visão, a pessoa jovem fica só, em lugar sagrado, à espera do sentido da sua vida. Anciãos avisam: imitar é perigoso e desrespeitoso.',
  },
  'igreja-nativa-americana': {
    historia: 'Nasceu em Oklahoma, no fim do século XIX, e hoje é a religião indígena mais difundida nos Estados Unidos. Junta crenças tradicionais e elementos do cristianismo.',
    crencas: 'Crê num Deus supremo, o Grande Espírito. A cerimônia costuma durar a noite toda, com oração, canto, tambor e fogo, conduzida pelo Roadman. O peiote é sacramento desses povos. No Brasil, a mescalina é proibida.',
  },
  neoxamanismo: {
    historia: 'Reúne formas novas de xamanismo, praticadas sobretudo por pessoas do Ocidente, sem ligação direta com os povos de origem. Cresceu na segunda metade do século XX, com autores como Mircea Eliade, Carlos Castaneda e Michael Harner.',
    crencas: 'Tambor, dança e canto levariam a pessoa a uma jornada ao mundo dos espíritos, onde pode encontrar um animal de poder. Povos indígenas criticam o uso dos seus ritos sem vínculo, e vale escutar.',
  },
  'santo-daime': {
    historia: 'Foi fundado no Acre, nos anos 1930, por Raimundo Irineu Serra, o Mestre Irineu. Junta catolicismo popular, espiritismo, raízes africanas e xamanismo indígena. Nos anos 1990 espalhou-se pelo mundo.',
    crencas: 'O lema é harmonia, amor, verdade e justiça. Nos trabalhos, as pessoas cantam hinos, bailam em passos simples ou ficam em concentração. O Daime, a ayahuasca, é sacramento, só no rito e com quem conduz. Tem riscos sérios com alguns remédios.',
  },
  'uniao-do-vegetal': {
    historia: 'Foi criada em Porto Velho, em 1961, por José Gabriel da Costa, o Mestre Gabriel. O nome completo é Centro Espírita Beneficente União do Vegetal.',
    crencas: 'O vegetal, ou hoasca, é bebido em sessão, dentro da comunidade. O nome fala da união de duas plantas da Amazônia, o mariri e a chacrona. Tem riscos sérios com alguns remédios.',
  },
  barquinha: {
    historia: 'Foi fundada no Acre por Daniel Pereira de Matos, o Frei Daniel, companheiro do Mestre Irineu. É uma das linhas brasileiras tradicionais da ayahuasca.',
    crencas: 'É um caminho que mistura heranças espíritas e cristãs. A ayahuasca não é bebida em todos os rituais, e o fundador não é visto como ser sobrenatural, ao contrário de outras linhas.',
  },
  tore: {
    historia: 'É dança e rito de povos indígenas do Nordeste. No século XX, o Estado passou a tomá-lo como sinal para reconhecer esses povos, e ele se tornou marca de identidade e de luta.',
    crencas: 'Entre os Pankararu, liga-se ao culto dos Encantados. Entre os Kariri-Xocó, há um toré de festa, dançado com roupa comum, e outro ligado ao que é segredo do povo.',
    fontes: [{ nome: 'Pankararu, Povos Indígenas no Brasil', url: 'https://pib.socioambiental.org/pt/Povo:Pankararu' }, { nome: 'Kariri-Xocó, Povos Indígenas no Brasil', url: 'https://pib.socioambiental.org/pt/Povo:Kariri-Xok%C3%B3' }],
  },
  'mapuche-machi': {
    historia: 'É a tradição do povo mapuche, do Chile e da Argentina. A machi cuida da saúde e conduz a vida religiosa. Hoje a maioria é de mulheres, mas também há homens.',
    crencas: 'A machi é a ponte entre a comunidade e o mundo dos espíritos. Ela cura, orienta e conduz os ritos do seu povo. Diz-se também que ela sabe ler os sonhos.',
  },
  'asteca-e-maia': {
    historia: 'Os astecas tinham religião de Estado, com templos, sacerdotes e um calendário que marcava festas e governo. A religião maia tem mais de 2.500 anos e segue viva na Guatemala, no México, em Belize e em Honduras, misturada ao catolicismo.',
    crencas: 'Os astecas honravam muitos deuses, como Tlaloc e Huitzilopochtli. Havia festa, comida, dança e também sacrifício humano. Entre os maias, montanhas, poços e grutas pertencem a antepassados e divindades, e o ciclo do milho está no centro.',
  },
  'havaiana-ho-oponopono': {
    historia: 'O hoʻoponopono é uma prática havaiana de reconciliação, feita em família com alguém respeitado para conduzir. Em 1976, Morrnah Simeona criou uma versão nova, para uso individual, com influência cristã e oriental. As versões que circulam hoje vêm dela.',
    crencas: 'A mágoa e a culpa adoecem as relações. A família reza, conta o que houve, faz silêncio, pede perdão, repara e solta. O sentido da palavra é acertar, pôr em ordem.',
  },
  'maori-tohunga': {
    historia: 'Tohunga é a pessoa mestra num saber entre os maoris da Nova Zelândia: sacerdote, curador, navegador, entalhador ou professor. Uma lei de 1907 proibiu a prática, só foi derrubada em 1962, e muito conhecimento se perdeu.',
    crencas: 'O mundo espiritual e o do dia a dia se tocam. O tohunga faz essa ponte com o karakia, a oração, e com cantos recebidos dos mais velhos. O saber passa pela palavra falada.',
  },
  'filipina-babaylan-e-indonesia-dukun': {
    historia: 'As babaylan eram as líderes espirituais de povos das Filipinas antes da colonização espanhola. Quase todas eram mulheres, e havia também homens que viviam em papel feminino. O dukun é o curador tradicional da Indonésia, ainda respeitado e, às vezes, temido.',
    crencas: 'Os espíritos dos mortos e da natureza convivem com as pessoas. Quem tem o dom conversa com eles, cura e guarda os costumes. Na Indonésia, há muita gente que se diz dukun só para enganar.',
  },
  'javanesa-kejawen-e-hinduismo-de-bali': {
    historia: 'O Kejawèn é a tradição de Java, que mistura animismo, hinduísmo, budismo e islã. O hinduísmo de Bali nasceu do encontro do hinduísmo com as crenças da ilha, e é seguido por quase nove em cada dez pessoas dali.',
    crencas: 'Em Java, busca-se unir sabedoria, alma e perfeição. Em Bali, o princípio do Tri Hita Karana fala de harmonia em três relações: com o divino, com as pessoas e com a natureza. As oferendas mantêm o equilíbrio entre o mundo visível e o invisível.',
  },
  'aborigene-australiana': {
    historia: 'São muitos povos e línguas, com algumas das memórias orais mais antigas do mundo. Cada grupo guarda as suas histórias e cerimônias.',
    crencas: 'O Sonhar, ou Dreaming, conta como os antepassados formaram a terra. Trilhas de canto ligam lugares sagrados por centenas de quilômetros. Cada povo tem o dever de cuidar da sua terra, e parte do saber é reservada.',
  },
  guarani: {
    historia: 'Os Guarani vivem no Brasil, no Paraguai, na Argentina e na Bolívia. Mantêm língua, canto e reza apesar de séculos de violência e de perda de terra.',
    crencas: 'O primeiro pai, Nhanderu, cria a si mesmo no escuro e depois cria a palavra, o amor e a humildade. Cada criança recebe um espírito que é também nome, vindo de uma das quatro moradas do céu. O milho, o canto e a casa de reza marcam o ano.',
  },
  'inuite-e-sami': {
    historia: 'São povos do extremo norte. Os inuítes vivem no Alasca, no Canadá, na Groenlândia e na Rússia. Os sámi, no norte da Escandinávia e da Rússia. As tradições mudam bastante de lugar para lugar.',
    crencas: 'Animais, plantas e pedras têm alma. Entre os inuítes, a pessoa tem duas almas, e o angakoq faz a ponte com os espíritos. Entre os sámi, há respeito aos mortos, aos espíritos dos animais e à rena.',
  },
  tengrismo: {
    historia: 'Nasceu nas estepes da Ásia e foi a religião de hunos, turcos antigos, búlgaros e mongóis. Desde os anos 1990, com o fim da União Soviética, há um movimento de retomada em povos turcos e na Sibéria.',
    crencas: 'Tengri, o Céu, está acima de tudo. Viver bem é viver em harmonia com o universo. Junta xamanismo, animismo e respeito aos antepassados.',
  },
  animismo: {
    historia: 'É um termo da antropologia, e não o nome de uma religião. Ele descreve um modo de ver o mundo comum a muitos povos indígenas, que muitas vezes nem têm palavra para isso.',
    crencas: 'Bichos, plantas, rios, pedras e até palavras podem ter alma, vontade e jeito de pessoa. O ser humano vive em relação com todos eles, e não acima.',
  },
  'coreana-musok': {
    historia: 'É a religião popular da Coreia, sem comando central. As mudang aparecem em registros do século XII. Foram perseguidas por elites confucionistas e, depois, tratadas como superstição. Hoje também são vistas como patrimônio da cultura coreana.',
    crencas: 'Há muitos deuses e espíritos de antepassados. A mudang, quase sempre mulher, faz a ponte com eles. No gut, o rito, oferece comida e bebida, conta histórias, canta e dança.',
  },
};
