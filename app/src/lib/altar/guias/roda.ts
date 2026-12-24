/**
 * A Roda do Ano por dentro (Matheus, 24/12/2026): o que cada sabá marca, de onde vem, o que se faz e como fica nas estações daqui; e os
 * esbás, as noites de Lua. As datas são de `../roda`. História e costumes saem das fontes do fim do arquivo; o uso no dia a dia, as
 * perguntas e os gestos são do app, em rascunho. É tradição, e não promessa de efeito. Puro.
 */
import type { Cena } from './tipos';

export type FestaId = 'samhain' | 'yule' | 'imbolc' | 'ostara' | 'beltane' | 'litha' | 'lughnasadh' | 'mabon';
/** O que a folha "Usar na minha vida" pede. */
type NaVida = Pick<Cena, 'id' | 'nome' | 'observe' | 'gestos' | 'atalho'> & { modelo: string };
export interface FestaDaRoda extends NaVida {
  id: FestaId; /** Uma linha, abaixo do nome. */ tema: string; marca: string; origem: string; fazer: readonly string[];
  /** Como a data cai no Brasil, e como é no Norte. */ sul: string; norte: string; cuidado?: string;
}
export interface Esba extends NaVida { id: 'cheia' | 'nova'; tema: string; marca: string; fazer: readonly string[] }

const FOGO = 'Fogo só em lugar firme, longe de tecido e de criança, e nunca sozinho.';

export const FESTAS: Readonly<Record<FestaId, FestaDaRoda>> = {
  samhain: {
    id: 'samhain', nome: 'Samhain', tema: 'A memória de quem partiu',
    marca: 'O fim da colheita e a entrada na metade escura do ano. É a festa dos mortos e dos antepassados. Na crença, é quando o véu entre os mundos fica mais fino.',
    origem: 'Festa gaélica antiga, da Irlanda, da Escócia e da Ilha de Man. O gado voltava do pasto de verão, e se acendiam fogueiras de proteção. O Halloween tem parte da sua história ligada a ela.',
    fazer: ['Arrumar um canto com fotos de quem partiu, com uma luz.', 'Fazer a comida preferida de alguém e contar uma história dessa pessoa.', 'Encerrar o que já acabou: uma conta, uma gaveta, uma conversa.'],
    sul: 'Cai no outono. No Sul e no Sudeste, as noites já estão mais longas, e é tempo de pinhão. O Dia de Finados, em novembro, fica do outro lado da roda: há quem lembre os seus nas duas datas.',
    norte: 'Cai no outono do Norte, na véspera do Halloween e perto do Dia de Finados.',
    observe: 'Quem você quer lembrar? E o que já acabou, e você ainda carrega?',
    gestos: ['Olhar fotos antigas com alguém da família', 'Ligar para o parente mais velho e pedir uma história', 'Fechar uma pendência antiga'],
    cuidado: 'Se o luto é recente, vá no seu tempo. Pular a festa também vale.', modelo: 'saba-samhain',
  },
  yule: {
    id: 'yule', nome: 'Yule', tema: 'A luz começa a voltar',
    marca: 'O solstício de inverno: a noite mais longa do ano. A partir daqui, os dias crescem.',
    origem: 'Jól era a festa de inverno dos povos germânicos e nórdicos, e parte dos seus costumes ficou no Natal. A data antiga seguia a Lua; no solstício exato, é o calendário moderno.',
    fazer: ['Apagar as luzes por um instante e acender uma só.', 'Enfeitar a casa com ramos verdes.', 'Comer junto e trocar presentes simples.'],
    sul: 'Cai no inverno, na semana de São João. As nossas fogueiras juninas vêm das festas europeias do meio do verão; aqui, esquentam a noite mais longa.',
    norte: 'Cai no inverno do Norte, dias antes do Natal.',
    observe: 'O que manteve você de pé na parte mais escura do ano?',
    gestos: ['Jantar à luz de velas', 'Dormir mais cedo na noite mais longa', 'Doar um agasalho'],
    cuidado: FOGO, modelo: 'saba-yule',
  },
  imbolc: {
    id: 'imbolc', nome: 'Imbolc', tema: 'Os primeiros sinais',
    marca: 'A metade do inverno já passou. É tempo de limpar, abrir espaço e cuidar do que ainda é pequeno.',
    origem: 'Festa gaélica antiga, ligada a Brígida, a santa e, segundo estudiosos, uma deusa antes dela. Fazia-se faxina, visitavam-se poços sagrados e trançava-se a cruz de Brígida, de junco. No dia seguinte vem a Candelária cristã, a festa das velas.',
    fazer: ['Fazer a faxina da estação.', 'Acender uma luz em cada cômodo.', 'Trançar uma cruz de palha e pôr perto da porta.'],
    sul: 'Cai no inverno, quando os ipês florescem em boa parte do Brasil: flor antes da folha, o primeiro sinal.',
    norte: 'Cai no inverno do Norte, com as primeiras flores saindo da neve.',
    observe: 'O que está começando em você e ainda precisa de proteção?',
    gestos: ['Limpar um cômodo com as janelas abertas', 'Separar o que não serve mais para doar', 'Dar 15 minutos a um projeto que está no começo'],
    atalho: { rotulo: 'Cuidados da casa, na Morada', para: '/morada' }, cuidado: FOGO, modelo: 'saba-imbolc',
  },
  ostara: {
    id: 'ostara', nome: 'Ostara', tema: 'Luz e escuro do mesmo tamanho',
    marca: 'O equinócio de primavera: dia e noite quase iguais, com a luz ganhando. É a festa do que brota.',
    origem: 'Os povos germânicos tinham a deusa Ēostre, citada por Beda no século VIII. O nome Ostara foi reconstruído por Jacob Grimm no século XIX, e a festa com esse nome é de 1974.',
    fazer: ['Plantar uma semente com uma intenção.', 'Pintar ovos ou pôr flores na mesa.', 'Caminhar e procurar o que brotou.'],
    sul: 'Cai no começo da primavera. É boa época para semear em grande parte do país, quando as chuvas voltam.',
    norte: 'Cai no começo da primavera do Norte, perto da Páscoa, que usa os mesmos ovos.',
    observe: 'O que você quer ver crescer até o verão?',
    gestos: ['Plantar uma semente num vaso', 'Caminhar e fotografar algo que brotou', 'Pôr na semana algo que falta: descanso ou movimento'],
    atalho: { rotulo: 'Jardim', para: '/jardim' }, modelo: 'saba-ostara',
  },
  beltane: {
    id: 'beltane', nome: 'Beltane', tema: 'A vida em flor',
    marca: 'A entrada na metade clara do ano. É a festa do encontro, do corpo, do prazer e da criação.',
    origem: 'Festa gaélica antiga. O gado saía para o pasto de verão e passava entre fogueiras, para proteção; portas e janelas ganhavam flores amarelas. O mastro de fitas vem das festas de maio.',
    fazer: ['Enfeitar a porta ou a mesa com flores.', 'Dançar, sozinho ou em roda.', 'Celebrar um vínculo: amor, amizade ou criação.'],
    sul: 'Cai no fim da primavera, na véspera de Finados. Muita gente junta as duas: flores para os vivos e para os mortos.',
    norte: 'Cai na primavera do Norte, no Primeiro de Maio.',
    observe: 'O que faz você se sentir vivo? Quando foi a última vez?',
    gestos: ['Pôr flores na mesa', 'Dançar uma música inteira', 'Marcar um encontro com quem você gosta'],
    atalho: { rotulo: 'Laços', para: '/lacos' }, cuidado: `${FOGO} Pular fogueira fica na história.`, modelo: 'saba-beltane',
  },
  litha: {
    id: 'litha', nome: 'Litha', tema: 'O dia mais longo',
    marca: 'O solstício de verão: o Sol no ponto mais alto. A partir daqui, os dias encurtam.',
    origem: 'As fogueiras do meio do verão são costume europeu antigo, e viraram as de São João. Litha era o nome anglo-saxão da época, registrado por Beda; para a festa, é de 1974.',
    fazer: ['Ver o Sol nascer ou se pôr.', 'Comer ao ar livre, com frutas da estação.', 'Agradecer pelo que está no auge.'],
    sul: 'Cai no começo do verão, dias antes do Natal, com calor e manga madura.',
    norte: 'Cai no verão do Norte, na época do São João europeu.',
    observe: 'O que está no auge na sua vida agora? Você está aproveitando?',
    gestos: ['Ver o Sol nascer', 'Fazer uma refeição ao ar livre', 'Terminar o trabalho cedo e aproveitar a luz'],
    cuidado: 'Não olhe direto para o Sol. Use protetor e beba água.', modelo: 'saba-litha',
  },
  lughnasadh: {
    id: 'lughnasadh', nome: 'Lughnasadh', tema: 'A primeira colheita',
    marca: 'O primeiro fruto do trabalho do ano. É a festa do pão, do ofício e de repartir.',
    origem: 'Festa gaélica antiga, do deus Lugh, com jogos, feiras e subida aos montes. Na Inglaterra cristã, a mesma data é Lammas, a missa do pão, com o pão do trigo novo.',
    fazer: ['Assar um pão e repartir.', 'Mostrar algo que você fez.', 'Subir a um lugar alto.'],
    sul: 'Cai no verão, na época da colheita da uva no Sul e do milho-verde.',
    norte: 'Cai no verão do Norte, no começo da colheita do trigo.',
    observe: 'O que você já colheu neste ano e ainda não reconheceu?',
    gestos: ['Fazer um pão ou um bolo e dividir', 'Listar três coisas que deram certo', 'Agradecer a quem ajudou no trabalho'],
    atalho: { rotulo: 'Caldeirão', para: '/caldeirao' }, modelo: 'saba-lughnasadh',
  },
  mabon: {
    id: 'mabon', nome: 'Mabon', tema: 'Agradecer e repartir',
    marca: 'O equinócio de outono: dia e noite quase iguais, com a noite ganhando. É a segunda colheita, tempo de agradecer e guardar.',
    origem: 'Festas de colheita existem em muitos povos. O nome vem de um personagem galês, Mabon ap Modron, e foi dado à festa por Aidan Kelly nos anos 1970.',
    fazer: ['Fazer uma refeição de agradecimento.', 'Dividir comida com quem precisa.', 'Guardar para o inverno: conserva, lenha, dinheiro.'],
    sul: 'Cai no fim do verão, com as últimas chuvas fortes. É tempo de goiaba, caqui e figo.',
    norte: 'Cai no começo do outono do Norte, com maçãs, uvas e folhas vermelhas.',
    observe: 'O que você tem de sobra e pode dividir? O que precisa guardar?',
    gestos: ['Doar alimentos', 'Escrever três agradecimentos', 'Separar uma quantia para depois'],
    atalho: { rotulo: 'Cofre', para: '/cofre' }, modelo: 'saba-mabon',
  },
};

export const ESBAS: readonly Esba[] = [
  { id: 'nova', nome: 'Lua nova', tema: 'O começo do ciclo', marca: 'A Lua não aparece no céu. É a noite de recolher: soltar o que acabou e plantar uma intenção para o mês.',
    fazer: ['Ficar um pouco no escuro, em silêncio.', 'Escrever o que você deixa para trás.', 'Escolher uma intenção só, para este ciclo.'],
    observe: 'O que você quer que este mês deixe para trás? E o que quer começar?', gestos: ['Escrever uma intenção para o mês', 'Desligar as telas uma hora antes de dormir', 'Largar um hábito por um dia'], modelo: 'lua-nova' },
  { id: 'cheia', nome: 'Lua cheia', tema: 'O ponto mais claro', marca: 'A Lua nasce quando o Sol se põe e fica no céu a noite toda. É a noite de reunir, agradecer e ver o que amadureceu.',
    fazer: ['Sair para ver a Lua, só ou com amigos.', 'Reler a intenção da Lua nova.', 'Agradecer em voz alta.'],
    observe: 'O que mudou em você desde a última Lua cheia?', gestos: ['Sair para ver a Lua', 'Reler o que escreveu na Lua nova', 'Chamar alguém para conversar ao ar livre'], modelo: 'lua-cheia' },
];

export const TEXTOS_DA_RODA = {
  abertura: 'Oito festas do Sol e das estações, os sabás, e as noites de Lua, os esbás. Vêm da bruxaria moderna, e quem quiser pode celebrar, com qualquer caminho.',
  esbas: 'Esbá é o encontro fora das oito festas, em geral uma vez por mês, na Lua cheia ou na nova. Dá para fazer só.',
  /** Como ler a roda, em perguntas curtas. */
  comoLer: [
    { nome: 'É antiga?', texto: 'Em parte. Samhain, Imbolc, Beltane e Lughnasadh são festas gaélicas antigas, e solstícios e equinócios se celebram há milênios em muitos povos. Juntar as oito numa roda é do século XX, na Inglaterra, com um grupo wiccano e um grupo druida.' },
    { nome: 'Por que Sul e Norte?', texto: 'As festas seguem as estações, e elas são trocadas entre os hemisférios. No Sul, a roda gira seis meses: Yule é em junho, no nosso inverno. Há quem siga a data do Norte, para celebrar junto com o resto do mundo.' },
    { nome: 'E onde não há quatro estações?', texto: 'Em boa parte do Norte e do Nordeste do Brasil, o ano se divide mais em chuva e seca. Use os sinais do seu lugar: a primeira chuva, a fruta da época, a cheia do rio.' },
    { nome: 'Tem que ser no dia?', texto: 'Não. Muita gente celebra na véspera, no fim de semana ou na Lua mais próxima. Aqui, dá para anotar até três dias antes ou depois.' },
  ],
  deOnde: 'História e costumes, das fontes abaixo. As perguntas, os gestos e os exemplos daqui são do app.',
  fontes: [
    ['Roda do Ano', 'Wheel_of_the_Year'], ['Samhain', 'Samhain'], ['Yule', 'Yule'], ['Imbolc', 'Imbolc'], ['Ēostre', '%C4%92ostre'], ['Beltane', 'Beltane'], ['Meio do verão', 'Midsummer'], ['Lughnasadh', 'Lughnasadh'], ['Lammas', 'Lammas'], ['Esbá', 'Esbat'],
  ].map(([nome, pagina]) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` })).concat({ nome: 'Festa junina', url: 'https://pt.wikipedia.org/wiki/Festa_junina' }),
} as const;
