/**
 * Islã (ADR-031, seção 62; Matheus, 26/12/2026: "desenvolver o islamismo, islamismo esotérico existe, né?"): o essencial da religião, o lado de
 * dentro (o sufismo e outros), o que dá para levar e o que machuca, sem pregação e sem preconceito. Os profetas, Maomé e os companheiros dele
 * não aparecem desenhados, nem se escreve verso do Alcorão como enfeite. As perguntas e os gestos são do app, em rascunho. Puro: nada se guarda.
 */
import type { CenaDeSala, SalaDeCenas } from './salas';
import type { Resposta } from './umbanda';

// ---------- o padrão ----------

export interface PassoDoPadrao { id: 'circulo' | 'pontos' | 'quadrados' | 'estrela' | 'sem-fim'; nome: string; texto: string; pergunta: string }
export const PASSOS_DO_PADRAO: readonly PassoDoPadrao[] = [
  { id: 'circulo', nome: 'O círculo', texto: 'Tudo começa com um compasso e um ponto. Para muita gente, o círculo lembra que a origem é uma só.', pergunta: 'Qual é o seu ponto fixo?' },
  { id: 'pontos', nome: 'Oito pontos', texto: 'O círculo se divide em partes iguais. Nenhum ponto manda no outro.', pergunta: 'O que hoje está ocupando espaço demais?' },
  { id: 'quadrados', nome: 'Dois quadrados', texto: 'Um reto e um girado. Sozinhos, são comuns.', pergunta: 'Com quem você faz algo que não faria só?' },
  { id: 'estrela', nome: 'A estrela', texto: 'No encontro dos dois nasce a estrela de oito pontas, que aparece em mesquitas há mais de mil anos.', pergunta: 'O que nasceu de um encontro na sua vida?' },
  { id: 'sem-fim', nome: 'Sem fim', texto: 'Ela se repete, e entre as estrelas surgem cruzes que ninguém desenhou. O padrão só para porque a parede acaba.', pergunta: 'De que coisa maior você faz parte?' },
];

// ---------- o essencial ----------

export const ESSENCIAL: readonly Resposta[] = [
  { id: 'um-so', nome: 'Um só Deus', texto: 'É o centro de tudo. A palavra "islã" fala em se entregar a Deus, e tem a mesma raiz da palavra "paz".' },
  { id: 'maome', nome: 'Maomé e o Alcorão', texto: 'Para os muçulmanos, Deus falou a Maomé no século VII, por meio do anjo Gabriel. O Alcorão é essa fala. Maomé é profeta, e não é adorado.' },
  { id: 'jesus', nome: 'Jesus também', texto: 'Jesus é um profeta muito respeitado, e Maria dá nome a um capítulo do Alcorão. Para o Islã, ele não é filho de Deus.' },
  { id: 'oracoes', nome: 'Cinco orações', texto: 'Antes do sol nascer, ao meio-dia, à tarde, no pôr do sol e à noite. A pessoa se lava, vira para Meca e reza também com o corpo.' },
  { id: 'dar', nome: 'Dar uma parte', texto: 'Quem tem o bastante separa todo ano uma parte para quem precisa. O costume é 2,5% do que ficou guardado. Chama-se zakat.' },
  { id: 'ramada', nome: 'O Ramadã', texto: 'Um mês de jejum, do amanhecer ao pôr do sol, e mesa cheia de gente à noite. Quem está doente, grávida ou viajando é dispensado.' },
  { id: 'meca', nome: 'Meca', texto: 'Quem pode vai uma vez na vida. Os homens usam dois panos brancos sem costura, e não dá para saber quem é rico.' },
];

// ---------- os sete vales ----------

/** Um lugar da viagem: `x` e `y` em % do desenho em pé. */
export interface ValeDosPassaros extends Resposta { x: number; y: number }
export const VALES: readonly ValeDosPassaros[] = [
  { id: 'partida', nome: 'A partida', texto: 'Os pássaros do mundo querem um rei. A poupa, a mais sábia, conhece o caminho até o Simorgh. Muitos dão desculpas e ficam.', x: 24, y: 92 },
  { id: 'busca', nome: '1. A busca', texto: 'O vale de quem larga o que tinha como certo e começa a procurar.', x: 72, y: 84 },
  { id: 'amor', nome: '2. O amor', texto: 'Aqui queima. A cabeça faz contas, e o amor já pulou.', x: 28, y: 75 },
  { id: 'saber', nome: '3. O conhecimento', texto: 'Cada um enxerga do seu tamanho, e nenhum caminho é igual ao outro.', x: 72, y: 65 },
  { id: 'desapego', nome: '4. O desapego', texto: 'Um vento frio leva o que sobrava: a vontade de ter e a de aparecer.', x: 28, y: 55 },
  { id: 'unidade', nome: '5. A unidade', texto: 'O que parecia muito é uma coisa só, vista de vários lados.', x: 72, y: 45 },
  { id: 'espanto', nome: '6. O espanto', texto: 'Ninguém sabe mais nada, nem se sabe. Dói e maravilha ao mesmo tempo.', x: 28, y: 35 },
  { id: 'nada', nome: '7. A pobreza e o nada', texto: 'A gota cai no mar. Some a gota, e o mar continua.', x: 72, y: 26 },
  { id: 'espelho', nome: 'Os trinta', texto: 'De milhares, chegam trinta. Procuram o rei e veem o próprio reflexo. Em persa, "si morgh" quer dizer trinta pássaros.', x: 50, y: 11 },
];

// ---------- o lado de dentro ----------

export const LADO_DE_DENTRO: readonly Resposta[] = [
  { id: 'sufismo', nome: 'O que é o sufismo?', texto: 'É o caminho de dentro mais conhecido do Islã: limpar o coração e chegar perto de Deus nesta vida, pelo amor e pela lembrança. O nome deve vir de "suf", a lã das roupas simples. A maioria dos sufis é sunita e segue a religião por inteiro.' },
  { id: 'zahir-batin', nome: 'Por fora e por dentro', texto: 'Zahir é o que aparece: a letra, o gesto. Batin é o sentido escondido. Quase todos os mestres dizem que um precisa do outro, como a casca e a amêndoa.' },
  { id: 'mestre', nome: 'O mestre e a ordem', texto: 'Um sufi costuma ter um mestre e uma ordem, a tariqa, que passa o caminho de pessoa em pessoa. Mestre que isola, ameaça, explora ou pede segredo é abuso, em qualquer religião.' },
  { id: 'girar', nome: 'Por que eles giram?', texto: 'São os mevlevis, ligados a Rumi. O chapéu alto é a lápide do ego. Uma palma se abre para o céu e recebe, e a outra vira para a terra e entrega. É oração, com anos de treino.' },
  { id: 'centros', nome: 'Tem algo como chakras?', texto: 'Parecido. Algumas ordens falam em lataif, centros sutis no peito e na cabeça. O número, a cor e o lugar mudam de uma ordem para outra. Não são os chakras com outro nome.' },
  { id: 'letras', nome: 'Letras e talismãs', texto: 'Cada letra árabe tem um número, e houve quem procurasse sentidos escondidos nas palavras, como na Cabala. Dali vieram também quadrados e talismãs. Muitos muçulmanos rejeitam esse uso.' },
  { id: 'ismaelitas', nome: 'E fora do sufismo?', texto: 'Os ismaelitas, um ramo xiita, dão tanto peso ao sentido de dentro que já foram chamados de "os do batin". O imã deles é quem guia essa leitura.' },
  { id: 'aceitam', nome: 'Todo muçulmano aceita?', texto: 'Não. Para muitos, é o coração da religião. Para grupos mais duros, é desvio, e túmulos de santos sufis já foram destruídos por isso.' },
];

// ---------- o que dá para levar ----------

/** Uma prática que serve também a quem não crê, com o lugar do app em que ela cabe. */
export interface ParaLevarDoIsla extends Resposta { elo?: { rotulo: string; para: string } }
export const PARA_LEVAR_DO_ISLA: readonly ParaLevarDoIsla[] = [
  { id: 'pausas', nome: 'Cinco pausas', texto: 'O dia de um muçulmano para cinco vezes. Escolha uma pausa só, sempre na mesma hora, e largue tudo por dois minutos.', elo: { rotulo: 'Abrir o Sopro', para: '/sopro' } },
  { id: 'lavar', nome: 'Lavar com atenção', texto: 'Antes da oração, lavam-se as mãos, o rosto, os braços e os pés, em ordem e sem pressa. Faça isso ao chegar em casa, para deixar o dia na água.', elo: { rotulo: 'Abrir o Espelho', para: '/espelho' } },
  { id: 'camelo', nome: 'Amarrar o camelo', texto: 'Um homem perguntou se amarrava o camelo ou confiava em Deus. A resposta do Profeta: amarre, e confie. Faça a sua parte e solte o resto.' },
  { id: 'separar', nome: 'Separar uma parte', texto: 'Decidir antes quanto vai para os outros, em vez de esperar sobrar. Vale um valor pequeno, e só se o básico estiver em dia.', elo: { rotulo: 'Abrir o Cofre', para: '/cofre' } },
  { id: 'visita', nome: 'Receber bem', texto: 'Quem chega ganha o melhor lugar e o chá antes das perguntas. A tradição fala em três dias de cuidado com o hóspede.', elo: { rotulo: 'Abrir os Laços', para: '/lacos' } },
  { id: 'contas', nome: 'As contas do dia', texto: 'Muitos sufis fecham a noite conferindo o dia, como um comerciante confere o caixa: o que entrou, o que saiu, o que devo.', elo: { rotulo: 'Escrever no Diário', para: '/diario' } },
  { id: 'lembrar', nome: 'Lembrar', texto: 'Dhikr é lembrar de Deus repetindo um nome, até a cabeça parar de correr. Quem não crê pode repetir uma palavra boa, com respeito por quem reza assim.', elo: { rotulo: 'Ouvir no vale do som', para: '/altar?som=dhikr' } },
  { id: 'luta', nome: 'A luta de dentro', texto: 'Jihad quer dizer esforço. Para muitos mestres, a maior luta é com a própria raiva, a preguiça e o orgulho.' },
];

// ---------- as histórias ----------

const CONTA = 'A história', FUNDO = 'O que tem dentro', VIDA = 'Na vida real';
const cena = (id: string, nome: string, tema: string, linhas: CenaDeSala['linhas'], observe: string, gestos: CenaDeSala['gestos'], mais: Pick<CenaDeSala, 'cuidado' | 'atalho'> = {}): CenaDeSala => ({ id, nome, tema, linhas, observe, gestos, ...mais });

export const HISTORIAS_DO_ISLA: SalaDeCenas = {
  id: 'contos', nome: 'As histórias', curto: 'Histórias', lugar: 'A roda', x: 50, y: 50, uma: 'história', tema: 'Contadas por sufis e pelo povo', abertura: 'Os sufis ensinam rindo, com bicho e com bobo. A história entra antes de a gente se defender.',
  deOnde: 'As histórias são antigas, contadas com as nossas palavras. Os exemplos são do app.',
  cenas: [
    cena('chave', 'A chave perdida', 'De Nasrudin, o sábio bobo', [[CONTA, 'Nasrudin procura a chave debaixo do poste. O vizinho ajuda, cansa e pergunta: "Foi aqui que você perdeu?" "Não, foi em casa. Mas aqui tem mais luz."'], [FUNDO, 'A gente procura onde é fácil, e não onde a coisa está.'], [VIDA, 'Bia troca de agenda três vezes. O que falta é uma conversa com o chefe.']], 'O que você procura só onde tem luz?', ['Ter a conversa que venho adiando', 'Olhar a conta que evito abrir']),
    cena('elefante', 'O elefante no escuro', 'De Rumi, século XIII', [[CONTA, 'Põem um elefante numa casa escura. Quem toca a tromba diz que é um cano. Quem toca a orelha, um leque. A perna, uma coluna. As costas, um trono.'], [FUNDO, 'Ninguém mente, e ninguém viu inteiro. Com uma vela na mão, a briga acabava.'], [VIDA, 'Os irmãos discutem sobre o pai. Cada um conviveu com ele numa idade.']], 'Que parte você tocou, e que parte falta?', ['Perguntar como o outro viu a mesma cena', 'Dizer "eu só conheço um pedaço"'], { cuidado: 'A história é mais velha que Rumi. Uma versão budista tem uns 2.500 anos.' }),
    cena('borboletas', 'As mariposas e a vela', 'De Attar, século XII', [[CONTA, 'As mariposas mandam uma ver a vela. Ela olha de longe e volta com explicações. Outra chega perto e queima a asa. A terceira entra na chama e não volta.'], [FUNDO, 'Para Attar, só a terceira conheceu o fogo. É um jeito de falar do amor que apaga o "eu".'], [VIDA, 'Davi lê dez livros sobre nadar. Um dia, entra na água.']], 'O que você só conhece de ouvir falar?', ['Experimentar o que só li a respeito', 'Pedir uma aula a quem já faz'], { cuidado: 'É imagem de poema. Amor que machuca ou apaga você não é prova de nada.' }),
    cena('formiga', 'A formiga e o exército', 'Do Alcorão', [[CONTA, 'O exército de Salomão vem chegando. Uma formiga grita para as outras entrarem em casa, porque eles podem pisar sem perceber. Salomão entende, sorri e agradece.'], [FUNDO, 'O rei mais poderoso para e escuta a menor voz do vale.'], [VIDA, 'Na reunião, a estagiária avisa do erro. Alguém pede silêncio e ouve.']], 'Que voz pequena você não está ouvindo?', ['Perguntar a opinião de quem fala pouco', 'Desviar de um bicho no caminho']),
    cena('majnun', 'Os olhos de Majnun', 'Uma lenda árabe de amor', [[CONTA, 'Um poeta enlouquece de amor por Laila. Um rei manda vê-la, estranha e acha que ela é comum. A resposta é que faltam ao rei os olhos de Majnun.'], [FUNDO, 'O amor vê o que os outros não veem. Os sufis leram a história como a busca por Deus.'], [VIDA, 'O neto acha o rádio velho um lixo. Para a avó, ele ainda toca o casamento.']], 'O que só você enxerga em alguém?', ['Dizer a alguém o que admiro nessa pessoa', 'Perguntar a história de um objeto antigo'], { cuidado: 'Na vida real, insistir com quem disse não é perseguição, e é crime.' }),
    cena('pastor', 'O pastor e o profeta', 'De Rumi, século XIII', [[CONTA, 'Um pastor fala com Deus do seu jeito: quer pentear o cabelo Dele e costurar os sapatos. Moisés acha um absurdo e dá bronca. O pastor vai embora chorando.'], [FUNDO, 'Deus repreende Moisés: "Eu olho o coração, e não as palavras." E ele corre atrás do pastor para pedir desculpa.'], [VIDA, 'Seu Nico escreve tudo errado no cartão. É o cartão que a filha guarda.']], 'Quem você corrigiu na hora em que devia agradecer?', ['Aceitar um carinho sem corrigir nada', 'Pedir desculpa por uma bronca à toa']),
  ],
};

// ---------- quem viveu ----------

const QUEM = 'Quem foi', FICA = 'O que fica';
export const QUEM_VIVEU: SalaDeCenas = {
  id: 'vidas', nome: 'Quem viveu', curto: 'Vidas', lugar: 'O pátio', x: 50, y: 50, uma: 'vida', tema: 'De Meca a Salvador', abertura: 'Uma comerciante, um homem que foi escravizado, místicos, e muçulmanos que se levantaram na Bahia.',
  deOnde: 'As vidas vêm das fontes no fim da página. O que é lenda aparece como lenda. Por respeito, as pessoas próximas do Profeta aparecem só pelas coisas.',
  cenas: [
    cena('khadija', 'Khadija', 'Meca, morreu em 619', [[QUEM, 'Comerciante rica, dona das próprias caravanas. Contratou Maomé, gostou do trabalho dele e foi ela quem propôs o casamento.'], [FICA, 'Quando ele voltou assustado da primeira revelação, foi ela quem o acalmou. É lembrada como a primeira pessoa a crer nele.']], 'Quem acreditou em você primeiro?', ['Agradecer a quem me apoiou no começo', 'Dizer a alguém "eu acredito em você"']),
    cena('bilal', 'Bilal', 'Meca e Medina, século VII', [[QUEM, 'Homem negro, foi escravizado em Meca. O dono o torturava ao sol, com uma pedra no peito, para que largasse a fé. Ele só repetia: "Um. Um."'], [FICA, 'Livre, foi escolhido pela voz para fazer o primeiro chamado à oração. Até hoje, o chamado lembra Bilal.']], 'Que palavra sua ninguém consegue tirar de você?', ['Falar em voz alta algo em que acredito', 'Defender alguém que está sendo humilhado']),
    cena('rabia', 'Rabia de Basra', 'Iraque, século VIII', [[QUEM, 'Uma das primeiras místicas do Islã. Contam que foi vendida como escrava quando criança e depois libertada. Quase tudo sobre ela foi escrito séculos depois.'], [FICA, 'Ela queria amar a Deus sem medo e sem troca.'], ['A lenda', 'Andava com fogo numa mão e água na outra: para queimar o paraíso e apagar o inferno, e ninguém mais amar por prêmio nem por medo.']], 'O que você faria mesmo sem prêmio nem castigo?', ['Fazer um favor sem contar a ninguém', 'Largar um elogio que eu estava esperando']),
    cena('fatima', 'Fátima al-Fihri', 'Marrocos, século IX', [[QUEM, 'Conta-se que gastou a herança para erguer em Fez a mesquita que virou al-Qarawiyyin, uma das casas de ensino mais antigas do mundo ainda em funcionamento.'], [FICA, 'O nome dela aparece num livro escrito séculos depois, e alguns historiadores duvidam que tenha existido. A escola está lá.']], 'O que você pode construir para quem ainda nem chegou?', ['Doar um livro a uma escola ou biblioteca', 'Ensinar uma coisa que sei a alguém']),
    cena('hallaj', 'Al-Hallaj', 'Bagdá, 858 a 922', [[QUEM, 'Poeta e pregador que viajou até a Índia. É dele a frase "Eu sou a Verdade", e a Verdade é um dos nomes de Deus.'], [FICA, 'Para muitos sufis, já não era ele falando. Para os juízes, era heresia. Ele estava também no meio de brigas políticas, e foi executado em Bagdá.']], 'Quando foi que você deixou de ser o centro, e foi bom?', ['Passar uma hora sem falar de mim', 'Escrever um poema curto e não mostrar']),
    cena('ibn-arabi', 'Ibn Arabi', 'Múrcia, 1165, a Damasco, 1240', [[QUEM, 'Nasceu na Espanha muçulmana e escreveu centenas de obras. Entre os mestres que teve em Sevilha estavam duas mulheres já idosas.'], [FICA, 'Num poema, ele diz que o coração dele aceita todas as formas: é pasto de gazelas, convento de monges e livro da Torá. E que a religião dele é o amor.']], 'Que forma de fé, ou de não ter fé, você ainda não escutou?', ['Perguntar a alguém no que ele acredita', 'Visitar um lugar de fé que não é o meu'], { cuidado: 'Até hoje há muçulmanos que o chamam de maior mestre e outros que o rejeitam.' }),
    cena('rumi', 'Rumi', 'Konya, 1207 a 1273', [[QUEM, 'Era professor respeitado quando conheceu Shams, um dervixe andarilho. A amizade virou a vida dele do avesso. Shams sumiu, e a saudade virou poesia.'], [FICA, 'O livro grande dele começa com uma flauta de bambu que chora, porque foi cortada do bambuzal.']], 'De que lugar a sua saudade foi cortada?', ['Ouvir uma música que me lembra alguém', 'Escrever para um amigo que faz falta'], { cuidado: 'Muita frase de Rumi na internet não é dele, e versões famosas apagam o Islã dos poemas.', atalho: { rotulo: 'A roda de quem caminha comigo', para: '/altar?compendio=guarda' } }),
    cena('males', 'Os malês', 'Salvador, 1835', [[QUEM, 'Africanos muçulmanos, escravizados e libertos. Muitos sabiam ler e escrever em árabe, e se ensinavam em tábuas de madeira.'], ['A revolta', 'Numa madrugada do Ramadã, centenas tomaram as ruas por liberdade. Foi a maior revolta de escravizados numa cidade das Américas. Um dos mestres, Pacífico Licutan, estava preso, e eles queriam soltá-lo.'], [FICA, 'Vieram mortes, açoites e expulsões. Os papéis em árabe que levavam no corpo, dobrados em bolsinhas de couro, estão guardados até hoje.']], 'O que ler e escrever já libertou em você?', ['Ajudar alguém a ler ou a estudar', 'Ler sobre a história negra da minha cidade']),
  ],
};

// ---------- os invisíveis ----------

export const INVISIVEIS: readonly Resposta[] = [
  { id: 'jinns', nome: 'O que é um jinn?', texto: 'Um ser que não se vê, feito de fogo sem fumaça, segundo o Alcorão. O nome vem de esconder. Como as pessoas, ele escolhe, tem família e responde pelo que faz.' },
  { id: 'jinn-mau', nome: 'Todo jinn é mau?', texto: 'Não. Há jinns bons, maus e muçulmanos. Chamar todos de demônio é erro de tradução ou de filme.' },
  { id: 'lampada', nome: 'E o gênio da lâmpada?', texto: 'É um jinn de conto. Os tradutores franceses das Mil e Uma Noites escreveram "génie", pela semelhança do som.' },
  { id: 'chamar-jinn', nome: 'Dá para chamar um?', texto: 'Houve magos que tentaram. O Alcorão condena pedir proteção a eles, e quase todo muçulmano evita o assunto. O app conta e não ensina.' },
  { id: 'mau-olhado', nome: 'O mau-olhado existe para eles?', texto: 'É uma crença antiga em toda a região, e aparece nos ditos do Profeta. Ao elogiar algo, muitos dizem "mashallah", foi Deus quem quis. O olho azul é costume do povo, e nem todos aceitam.' },
  { id: 'jinn-ou-doenca', nome: 'Pode ser jinn ou doença?', texto: 'Ouvir vozes, ter crises ou um medo que não passa pede médico. Muitos religiosos muçulmanos dizem o mesmo. Reza nenhuma deve bater, prender ou deixar alguém sem remédio. Em emergência, 192.' },
];

// ---------- as feridas ----------

export const FERIDAS_DO_ISLA: readonly Resposta[] = [
  { id: 'escravos', nome: 'Escravidão', texto: 'Impérios muçulmanos também compraram e venderam gente, africanos e europeus, por muitos séculos. E havia muçulmanos entre os escravizados que vieram para o Brasil.' },
  { id: 'armas', nome: 'Grupos armados', texto: 'Matam em nome do Islã, e a maior parte das vítimas costuma ser muçulmana. Em 2017, no Egito, um ataque a uma mesquita ligada aos sufis matou mais de 300 pessoas.' },
  { id: 'leis', nome: 'Leis que castigam', texto: 'Em alguns países, trocar de religião, criticar a fé ou amar alguém do mesmo sexo dá prisão, e em alguns até morte. Muitos muçulmanos lutam contra isso, e pagam caro.' },
  { id: 'mulheres-do-isla', nome: 'As mulheres', texto: 'Há governos que obrigam a usar o véu e governos que proíbem. No Irã, mulheres foram às ruas em 2022 depois da morte de Mahsa Amini, presa por causa dele. Escolher é o centro da questão.' },
  { id: 'islamofobia', nome: 'Islamofobia', texto: 'Numa pesquisa ligada à USP, oito em cada dez mulheres muçulmanas ouvidas no Brasil contaram ter sofrido ataques. Arrancar véu e xingar de terrorista é crime. Para denunciar, Disque 100.' },
];

// ---------- dúvidas ----------

export const DUVIDAS_DO_ISLA: readonly Resposta[] = [
  { id: 'esoterico', nome: 'Existe Islã esotérico?', texto: 'Existe, e é antigo. O mais conhecido é o sufismo. Há também os ismaelitas, a ciência das letras e os talismãs. Quem vive isso quase sempre se vê como muçulmano, e não como parte de outra coisa.' },
  { id: 'sem-ser', nome: 'Posso aproveitar sem ser muçulmano?', texto: 'As histórias, as pausas e o cuidado com o outro, sim. Já a oração e as cerimônias das ordens têm regras próprias. Assistir com respeito é um bom começo.' },
  { id: 'ala', nome: 'Alá é outro deus?', texto: 'Alá é "Deus" em árabe. Cristãos árabes usam a mesma palavra na missa.' },
  { id: 'arabe', nome: 'Todo muçulmano é árabe?', texto: 'Não. A maioria não é. O país com mais muçulmanos costuma ser contado como a Indonésia, e nem todo árabe é muçulmano.' },
  { id: 'sunita', nome: 'Sunita e xiita?', texto: 'A divisão começou com quem devia guiar a comunidade depois de Maomé. Os sunitas são a grande maioria. Os xiitas são cerca de um em cada dez, com maioria no Irã e no Iraque.' },
  { id: 'jihad', nome: 'Jihad é guerra santa?', texto: 'A palavra quer dizer esforço. Pode ser a luta consigo, a defesa da comunidade e também guerra, e esse último sentido já serviu a impérios e a terroristas. Reduzir tudo a ele é injusto.' },
  { id: 'gay-e-muculmano', nome: 'E se a pessoa for gay?', texto: 'A leitura mais comum condena o ato. Há também muçulmanos LGBT, grupos de apoio e estudiosos que leem de outro jeito. Ninguém é um erro a consertar.' },
  { id: 'imagem', nome: 'Por que não desenhar Maomé?', texto: 'Para não virar objeto de adoração. A regra variou: existem pinturas antigas dele na Pérsia e na Turquia. Hoje a maioria prefere que não se desenhe, e o app respeita.' },
];

/** O que o endereço pode pedir fora das cenas e do padrão, e a seção em que cai. */
export const LUGARES_DO_ISLA: readonly (readonly [secao: string, itens: readonly Resposta[]])[] = [['padrao', []], ['essencial', ESSENCIAL], ['vales', VALES], ['dentro', LADO_DE_DENTRO], ['levar', PARA_LEVAR_DO_ISLA], ['invisiveis', INVISIVEIS], ['feridas', FERIDAS_DO_ISLA], ['duvidas', DUVIDAS_DO_ISLA]];

/** O que o Altar já tem desta tradição, ou perto dela. */
export const ISLA_NO_ALTAR: readonly { rotulo: string; para: string }[] = [
  { rotulo: 'O dhikr no vale do som', para: '/altar?som=dhikr' }, { rotulo: 'O qarin, que sussurra', para: '/altar?compendio=guarda&item=qarin' }, { rotulo: 'Os anjos', para: '/altar?compendio=anjos' }, { rotulo: 'Os três tipos de sonho', para: '/altar?sonhos=tres-do-isla' },
  { rotulo: 'A gnose dos sufis', para: '/altar?gnosticismo=gnose-marifa' }, { rotulo: 'O selo de Salomão', para: '/altar?goecia=pescador' }, { rotulo: 'O Cristianismo', para: '/altar?cristianismo=' }, { rotulo: 'A ficha no Compêndio', para: '/altar?compendio=isla' },
];

const wiki = (nome: string, pagina: string) => ({ nome: `${nome} (Wikipédia, em inglês)`, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DO_ISLA = {
  abertura: 'A fé de cerca de um quarto do mundo, e o caminho de dentro que nasceu nela: o dos sufis.',
  padrao: 'A arte das mesquitas quase não usa figuras. Ela usa régua, compasso e paciência. Toque para desenhar.',
  essencial: 'O que quase todo muçulmano tem em comum. Toque num.',
  vales: 'Um poema persa de 1177, de Attar, conta a viagem da alma como um voo de pássaros. Toque nos pontos, de baixo para cima.',
  dentro: 'Sim, existe um Islã esotérico. Ele não é outra religião: é o lado de dentro da mesma.',
  levar: 'Oito costumes que cabem no dia de qualquer pessoa.',
  invisiveis: 'No Alcorão, anjos, pessoas e jinns dividem o mundo. Os jinns são os mais mal contados.',
  feridas: 'Sem esconder o que se fez em nome da fé, nem o que se faz contra quem a tem.',
  limite: 'O app conta, e não prega. Ele não diz no que você deve crer, não ensina a chamar jinn, e nada aqui troca médico, remédio ou terapia.',
  ajuda: 'Se o jejum faz mal, se a fé virou medo ou se a tristeza não passa, fale com alguém. O CVV atende no 188, de graça, a qualquer hora.',
  deOnde: 'As perguntas e os gestos são do app, em rascunho. Falta a leitura de alguém muçulmano. Ler aqui não vale pontos.',
  fontes: [
    wiki('Os cinco pilares', 'Five_Pillars_of_Islam'), wiki('Padrões geométricos', 'Islamic_geometric_patterns'), wiki('A Conferência dos Pássaros', 'The_Conference_of_the_Birds'), wiki('Sufismo', 'Sufism'), wiki('Os mevlevis e o giro', 'Mevlevi_Order'), wiki('Batin, o sentido de dentro', 'Batin_(Islam)'),
    wiki('Lataif, os centros sutis', 'Lataif-e-Sitta'), wiki('A ciência das letras', 'Science_of_letters'), wiki('Ismaelitas', 'Ismailism'), { nome: 'O camelo amarrado, Tirmidhi 2517 (Sunnah.com, em inglês)', url: 'https://sunnah.com/tirmidhi:2517' },
    wiki('Nasrudin', 'Nasreddin'), { nome: 'O elefante no escuro (Dar al-Masnavi, em inglês)', url: 'https://dar-al-masnavi.org/n.a-III-1259.html' }, wiki('Laila e Majnun', 'Layla_and_Majnun'), wiki('Khadija', 'Khadija_bint_Khuwaylid'), wiki('Bilal', 'Bilal_ibn_Rabah'), wiki('Rabia de Basra', 'Rabia_of_Basra'),
    wiki('Fátima al-Fihri', 'Fatima_al-Fihriya'), wiki('Al-Hallaj', 'Al-Hallaj'), wiki('Ibn Arabi', 'Ibn_Arabi'), wiki('Rumi', 'Rumi'), wiki('A Revolta dos Malês', 'Mal%C3%AA_revolt'), wiki('Jinn', 'Jinn'), wiki('Jihad', 'Jihad'), wiki('Imagens de Maomé', 'Depictions_of_Muhammad'),
    wiki('Pessoas LGBT e o Islã', 'LGBTQ_people_and_Islam'), { nome: 'Sunitas e xiitas no mundo (Pew, em inglês)', url: 'https://www.pewresearch.org/religion/2009/10/07/mapping-the-global-muslim-population/' }, { nome: 'Islamofobia contra mulheres no Brasil (Jornal do Brasil)', url: 'https://www.jb.com.br/brasil/direitos-humanos/2026/06/1060062-muculmanas-sao-vitimas-de-islamofobia-na-internet-e-nas-ruas-no-brasil.html' },
  ],
} as const;
