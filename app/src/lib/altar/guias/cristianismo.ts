/**
 * Cristianismo (ADR-031, seção 58; Matheus, 26/12/2026: "não queria que fosse extremamente crente, com preconceitos"): o que a tradição tem de
 * bonito e de útil, sem pregação, e o que se fez em nome dela, sem esconder. A página não diz o que alguém deve crer, não chama ninguém de
 * pecador e não ataca outra religião. Ninguém tem rosto. As perguntas e os gestos são do app, em rascunho. Puro: nada se guarda.
 */
import type { CenaDeSala, SalaDeCenas } from './salas';
import type { Resposta } from './umbanda';

// ---------- o labirinto ----------

export interface ParadaDoLabirinto { id: 'entrar' | 'perto' | 'longe' | 'centro' | 'voltar'; nome: string; texto: string; pergunta: string }
export const PARADAS: readonly ParadaDoLabirinto[] = [
  { id: 'entrar', nome: 'A entrada', texto: 'É um caminho só. Não tem rua sem saída, e não dá para se perder.', pergunta: 'O que você traz hoje?' },
  { id: 'perto', nome: 'Perto', texto: 'Logo no começo, o centro parece ali do lado. Ainda falta quase tudo.', pergunta: 'O que parece perto e ainda pede tempo?' },
  { id: 'longe', nome: 'Longe', texto: 'Quase no fim, o caminho leva você para a beirada. Parece que piorou, e falta pouco.', pergunta: 'Onde você achou que tinha andado para trás?' },
  { id: 'centro', nome: 'O centro', texto: 'Uma flor de seis pétalas. Aqui se para, sem pressa.', pergunta: 'O que você quer deixar aqui?' },
  { id: 'voltar', nome: 'A volta', texto: 'A saída é o mesmo caminho. Quem anda é que mudou.', pergunta: 'O que você leva para fora?' },
];

// ---------- o que dá para levar ----------

/** Uma prática que serve também a quem não crê, com o lugar do app em que ela cabe. */
export interface ParaLevar extends Resposta { elo?: { rotulo: string; para: string } }
export const PARA_LEVAR: readonly ParaLevar[] = [
  { id: 'silencio', nome: 'Silêncio', texto: 'Os monges do Oriente sentam, respiram e deixam o barulho de dentro baixar. Comece com dois minutos.', elo: { rotulo: 'Abrir o Sopro', para: '/sopro' } },
  { id: 'devagar', nome: 'Ler devagar', texto: 'Um trecho curto, em quatro tempos: ler, pensar, responder e calar. Os mosteiros fazem assim há séculos. Serve também com um poema.', elo: { rotulo: 'Abrir a Biblioteca', para: '/biblioteca' } },
  { id: 'rever', nome: 'Rever o dia', texto: 'Inácio de Loyola começava pelo obrigado, e só depois olhava os erros. Cinco minutos antes de dormir, sem se castigar.', elo: { rotulo: 'Escrever no Diário', para: '/diario' } },
  { id: 'parar', nome: 'Um dia de parar', texto: 'O descanso da semana vem do sábado judaico, e os cristãos o levaram para o domingo. Você vale também quando não produz.', elo: { rotulo: 'Abrir a Arcádia', para: '/arcadia' } },
  { id: 'andar', nome: 'Andar até lá', texto: 'Na romaria, o caminho já é a reza. Escolha um lugar que importa e vá a pé, pensando em uma coisa só.', elo: { rotulo: 'Abrir os Treinos', para: '/treinos' } },
  { id: 'prato', nome: 'Mais um prato', texto: 'Jesus comia com quem ninguém convidava, e reclamavam disso. Chame alguém que anda só.', elo: { rotulo: 'Abrir os Laços', para: '/lacos' } },
  { id: 'cuidar', nome: 'Cuidar', texto: 'Existe uma lista antiga: dar de comer, dar de beber, vestir, abrigar, visitar quem está doente ou preso e enterrar os mortos. Escolha uma.', elo: { rotulo: 'Ver a Comunidade', para: '/lacos/comunidade' } },
  { id: 'perdoar', nome: 'Perdoar', texto: 'É soltar um peso, no seu tempo. Não é esquecer, nem voltar para quem machucou, nem deixar de denunciar.' },
];

// ---------- as histórias ----------

const CONTA = 'A história', VIRA = 'A virada', VIDA = 'Na vida real';
const cena = (id: string, nome: string, tema: string, linhas: CenaDeSala['linhas'], observe: string, gestos: CenaDeSala['gestos'], mais: Pick<CenaDeSala, 'cuidado' | 'atalho'> = {}): CenaDeSala => ({ id, nome, tema, linhas, observe, gestos, ...mais });

export const HISTORIAS: SalaDeCenas = {
  id: 'historias', nome: 'As histórias', curto: 'Histórias', lugar: 'A estrada', x: 50, y: 50, uma: 'história', tema: 'O que Jesus contava', abertura: 'Jesus ensinava por histórias curtas, com uma virada que incomodava quem ouvia. Elas funcionam até sem religião.',
  deOnde: 'As histórias são dos evangelhos, contadas com as nossas palavras. Os exemplos são do app.',
  cenas: [
    cena('samaritano', 'O estrangeiro bom', 'Lucas 10', [[CONTA, 'Um homem é roubado e fica caído na estrada. Dois religiosos veem e passam longe. Quem para, cuida e paga a hospedaria é um samaritano.'], [VIRA, 'Samaritanos e judeus se detestavam. O exemplo de bondade é justo quem a plateia desprezava.'], [VIDA, 'Lia torce o nariz para o vizinho. O carro dela quebra na chuva, e é ele que desce para empurrar.']], 'Quem você já julgou antes de conhecer?', ['Cumprimentar alguém que costumo evitar', 'Parar e perguntar se a pessoa precisa de ajuda']),
    cena('filho', 'O filho que volta', 'Lucas 15', [[CONTA, 'Um rapaz pega a herança, gasta tudo e volta com um pedido de desculpas ensaiado. O pai corre, abraça e faz festa antes de ouvir.'], [VIRA, 'O irmão que ficou se ofende. O pai também sai para buscar esse.'], [VIDA, 'Caio some por um ano. Quando liga, a irmã só diz: "Já jantou?"']], 'Você está mais para quem foi, quem ficou ou quem abre a porta?', ['Mandar mensagem para alguém que se afastou', 'Dizer "que bom que você veio" sem cobrar'], { cuidado: 'Receber de volta não é obrigação quando houve violência.' }),
    cena('ovelha', 'A que faltava', 'Lucas 15', [[CONTA, 'Um pastor tem cem ovelhas e uma some. Ele deixa as noventa e nove e procura até achar.'], [VIRA, 'A conta não fecha, e é essa a graça: ninguém é só um número.'], [VIDA, 'Na turma de vinte, a professora repara em quem parou de falar.']], 'Quem sumiu e ninguém comentou?', ['Procurar quem anda quieto demais', 'Voltar a uma parte minha que larguei']),
    cena('semeador', 'O semeador', 'Marcos 4', [[CONTA, 'Um homem joga semente em todo canto: no caminho, na pedra, no espinho e na terra boa. Só uma parte vinga.'], [VIRA, 'Ele não economiza semente, e a perda faz parte do plantio.'], [VIDA, 'Rui manda vinte currículos. Dezoito somem, um responde e um vira emprego.']], 'O que você parou de plantar porque não vingou uma vez?', ['Tentar de novo algo que não deu certo', 'Preparar o terreno antes de começar'], { atalho: { rotulo: 'Plantar no Jardim', para: '/jardim' } }),
    cena('vinha', 'A última hora', 'Mateus 20', [[CONTA, 'O dono da vinha chama gente de manhã, ao meio-dia e no fim da tarde. No pagamento, todos recebem o dia inteiro.'], [VIRA, 'Quem chegou cedo reclama. Quem chegou tarde passou o dia sem ninguém chamar, e também precisava comer.'], [VIDA, 'Dona Zefa aprende a ler aos 70. O diploma dela é igual ao dos outros.']], 'De quem você compara o ganho com o seu?', ['Comemorar a conquista de outra pessoa', 'Começar algo que achei tarde para começar']),
    cena('pedra', 'A primeira pedra', 'João 8', [[CONTA, 'Trazem uma mulher para ser morta a pedradas. Jesus escreve no chão e diz: quem nunca errou que jogue a primeira.'], [VIRA, 'Um por um, eles vão embora. E ele também não a condena.'], [VIDA, 'O grupo da família começa a falar mal de uma prima. Téo escreve: "Ela não está aqui para responder."']], 'Que pedra você está segurando agora?', ['Não comentar o erro de alguém hoje', 'Interromper uma fofoca com calma'], { cuidado: 'Os manuscritos mais antigos de João não trazem essa história. Muitos estudiosos acham que ela entrou depois.' }),
  ],
};

// ---------- quem viveu assim ----------

const QUEM = 'Quem foi', FICA = 'O que fica';
export const GENTE: SalaDeCenas = {
  id: 'gente', nome: 'Gente assim', curto: 'Gente', lugar: 'A capela', x: 50, y: 50, uma: 'pessoa', tema: 'Dezessete séculos de gente teimosa', abertura: 'Místicas, poetas e gente do povo. Várias tiveram problema com a própria Igreja.',
  deOnde: 'As vidas vêm das fontes no fim da página. A parte de lenda aparece como lenda.',
  cenas: [
    cena('deserto', 'As mães do deserto', 'Egito, século IV', [[QUEM, 'Homens e mulheres largaram a cidade para viver no silêncio. As mais velhas eram chamadas de amma, mãe. Uma delas, Sinclética, deixou ditos que se leem até hoje.'], [FICA, 'Ela falava da vida de dentro com coisas de casa: acender o fogo, lavar a roupa, varrer. No começo a fumaça arde os olhos. O fogo vem depois.']], 'Que barulho você poderia desligar por uma hora?', ['Passar uma hora sem tela', 'Arrumar um cômodo em silêncio']),
    cena('hildegarda', 'Hildegarda de Bingen', 'Alemanha, 1098 a 1179', [[QUEM, 'Monja que compôs música, escreveu sobre plantas e corpo, pintou suas visões e deu bronca em gente poderosa.'], [FICA, 'A palavra dela é viriditas, o verdor: a força que faz brotar, na planta e na pessoa. Secar por dentro também é um sinal.']], 'O que em você está verde, e o que está seco?', ['Regar uma planta com calma', 'Voltar a cantar uma música antiga'], { cuidado: 'Os remédios dela são história. Não troque tratamento por eles.', atalho: { rotulo: 'O mesmo verde na magia natural', para: '/altar?natural=' } }),
    cena('francisco', 'Francisco de Assis', 'Itália, morreu em 1226', [[QUEM, 'Filho de comerciante rico, largou tudo e foi cuidar de leprosos. Em 1219, no meio de uma cruzada, atravessou a guerra para conversar com o sultão do Egito.'], [FICA, 'Quase cego, fez um canto que chama o Sol de irmão, a água de irmã e a terra de mãe.'], ['A lenda', 'Dizem que fez um acordo com um lobo: a cidade dava comida, e ele parava de atacar.']], 'Se o Sol e a água fossem da família, o que mudaria no seu dia?', ['Agradecer à água antes de beber', 'Conversar com alguém que pensa diferente'], { cuidado: 'A viagem ao Egito também queria converter o sultão. Os dois saíram vivos, e isso já era raro.' }),
    cena('beguinas', 'As beguinas', 'Bélgica, França e Alemanha, a partir do século XII', [[QUEM, 'Mulheres que viviam juntas, trabalhavam e cuidavam de doentes sem marido e sem votos de freira. Podiam ir embora quando quisessem.'], [FICA, 'Marguerite Porete, ligada a elas, escreveu sobre um amor tão livre que não pede nada em troca. Mandaram recolher o livro, e ela não quis. Foi queimada em Paris, em 1310.'], ['Depois', 'O livro seguiu sem nome de autora por mais de 600 anos.']], 'Que grupo ajudaria você a ser mais livre?', ['Convidar amigas para um projeto junto', 'Dar o crédito a quem teve a ideia']),
    cena('juliana', 'Juliana de Norwich', 'Inglaterra, século XIV', [[QUEM, 'Viveu num quarto colado a uma igreja, em tempo de peste e fome. O livro dela é o mais antigo em inglês que se conhece de uma mulher.'], [FICA, 'Ela chama Deus de mãe. E repete uma frase: "Tudo vai ficar bem."'], ['Sem açúcar', 'Quem escreveu isso quase morreu aos 30 anos. É esperança, e não um jeito de calar quem sofre.']], 'O que você diria com carinho para si, se fosse sua mãe?', ['Escrever um bilhete gentil para mim', 'Fazer companhia a quem está doente']),
    cena('teresa', 'Teresa de Ávila', 'Espanha, 1515 a 1582', [[QUEM, 'Monja, escritora e fundadora de conventos. O avô era judeu convertido, castigado pela Inquisição, e ela também teve um livro recolhido.'], [FICA, 'No Castelo Interior, a alma é um castelo de cristal com sete moradas. A gente passa anos no pátio e esquece que tem quartos.']], 'Em que quarto seu você não entra faz tempo?', ['Ficar dez minutos só comigo', 'Retomar uma coisa que eu amava fazer']),
    cena('joao', 'João da Cruz', 'Espanha, 1542 a 1591', [[QUEM, 'Amigo de Teresa e poeta. Colegas contrários à reforma dos dois o prenderam por meses numa cela em Toledo, e ele fugiu.'], [FICA, 'Vem dele a noite escura: um tempo em que nada tem gosto e a pessoa segue sem ver. Para ele, a noite também trabalha.']], 'O que está crescendo em você enquanto tudo parece parado?', ['Dar um passo pequeno sem esperar vontade', 'Contar a alguém que o dia está difícil'], { cuidado: 'Noite escura é poesia, e não diagnóstico. Tristeza que dura semanas pede médico ou psicólogo.' }),
    cena('nhachica', 'Nhá Chica', 'Minas Gerais, morreu em 1895', [[QUEM, 'Francisca de Paula de Jesus, mulher negra, filha de uma mulher escravizada. Não sabia ler, e gente de toda parte ia a Baependi pedir conselho.'], [FICA, 'Era chamada de mãe dos pobres. Não foi freira nem teve cargo. Virou beata em 2013.']], 'Quem é sábio na sua vida sem ter diploma?', ['Pedir conselho a alguém mais velho', 'Agradecer a quem me ensinou de graça']),
    cena('dulce', 'Irmã Dulce', 'Salvador, 1914 a 1992', [[QUEM, 'Freira baiana. Em 1949, sem lugar para os doentes que recolhia, levou 70 deles para o galinheiro do convento.'], [FICA, 'Dali nasceu um dos maiores hospitais gratuitos do país. Ela virou santa em 2019.']], 'O que dá para começar hoje com o espaço que você já tem?', ['Doar uma hora a uma casa que cuida', 'Usar um canto parado para ajudar alguém'], { atalho: { rotulo: 'Ver a Comunidade', para: '/lacos/comunidade' } }),
  ],
};

// ---------- muitos braços ----------

/** Um lugar do rio: `x` e `y` em % do desenho em pé. */
export interface BracoDoRio extends Resposta { x: number; y: number }
export const BRACOS_DO_RIO: readonly BracoDoRio[] = [
  { id: 'nascente', nome: 'A nascente', texto: 'Judeia, século I. Jesus era judeu, e os primeiros que o seguiram também. A Bíblia deles era a judaica.', x: 50, y: 10 },
  { id: 'etiopia', nome: 'Etiópia', texto: 'O reino de Aksum se tornou cristão por volta do ano 330, mais de mil anos antes de os portugueses chegarem ao Brasil. É uma igreja africana, com canto e tambor.', x: 18, y: 33 },
  { id: 'oriente', nome: 'Oriente', texto: 'Os ortodoxos, com ícones, velas e a oração curta que segue a respiração. A separação de Roma costuma ser contada a partir de 1054.', x: 80, y: 31 },
  { id: 'roma', nome: 'Roma', texto: 'Os católicos, com santos, missa e mosteiros. No Censo de 2022, eram 56,7% dos brasileiros.', x: 50, y: 40 },
  { id: 'reforma', nome: 'A Reforma', texto: 'Em 1517, Lutero protesta contra a venda de perdão. A Bíblia passa para a língua do povo, e nascem muitas igrejas.', x: 80, y: 56 },
  { id: 'quakers', nome: 'Quakers', texto: 'Sentam em roda e em silêncio, sem padre nem pastor. Quem sente que deve falar, fala. Estiveram entre os primeiros a lutar contra a escravidão.', x: 17, y: 59 },
  { id: 'rosario', nome: 'Rosário dos Pretos', texto: 'No Brasil, pessoas escravizadas e libertas fizeram irmandades e as próprias igrejas. Ali havia reza, festa, enterro digno e apoio.', x: 33, y: 82 },
  { id: 'pentecostais', nome: 'Pentecostais', texto: 'Ganham o mundo a partir de 1906, em Los Angeles, com William Seymour, pastor negro. Louvor forte e corpo inteiro. No Brasil, crescem na periferia.', x: 72, y: 82 },
];

// ---------- as feridas ----------

export const FERIDAS: readonly Resposta[] = [
  { id: 'fogueiras', nome: 'Cruzadas e fogueiras', texto: 'Mataram em nome de Deus. A Inquisição chegou à Bahia em 1591 e perseguiu descendentes de judeus, mulheres acusadas de feitiço e quem amava alguém do mesmo sexo.' },
  { id: 'escravidao', nome: 'Escravidão e colônia', texto: 'Documentos de papas do século XV serviram para justificar a conquista e a escravidão. Só em 2023 o Vaticano repudiou a doutrina que tomava a terra dos povos indígenas. Houve também cristãos que lutaram contra.' },
  { id: 'judeus', nome: 'Ódio aos judeus', texto: 'Por séculos, igrejas culparam os judeus pela morte de Jesus, que era judeu. A Igreja Católica só rejeitou essa acusação em 1965.' },
  { id: 'terreiros', nome: 'Ataque a terreiros', texto: 'Ainda há quem chame orixá de demônio e quebre terreiro. É crime, e muitos cristãos são contra. Para denunciar, Disque 100.' },
  { id: 'mulheres', nome: 'As mulheres', texto: 'Paulo elogia Febe, diaconisa, e Júnia, que muitos estudiosos leem como apóstola. Depois elas perderam espaço. Hoje várias igrejas têm pastoras e bispas. A católica não ordena mulheres.' },
  { id: 'culpa', nome: 'Culpa e medo', texto: 'Muita gente saiu machucada de uma igreja. Se um líder ameaça, isola, controla seu dinheiro ou pede segredo, isso é abuso. Sair é um direito, e terapia ajuda.' },
];

// ---------- dúvidas ----------

export const DUVIDAS: readonly Resposta[] = [
  { id: 'preciso-crer', nome: 'Preciso crer para aproveitar?', texto: 'Não. As histórias, o silêncio e o cuidado servem a qualquer pessoa. E quem crê acha aqui de onde vem o que já faz.' },
  { id: 'lgbt', nome: 'E se eu for gay, lésbica ou trans?', texto: 'Você não é um erro a consertar. Há igrejas que condenam e há igrejas que acolhem. A Episcopal Anglicana do Brasil mudou a regra em 2018 e aceita casar pessoas do mesmo sexo. "Cura gay" não funciona, faz mal, e psicólogo é proibido de oferecer.' },
  { id: 'misturar', nome: 'Posso misturar com o Altar?', texto: 'Muita gente mistura: quem benze, quem faz festa de santo, quem vai à missa e ao terreiro. Muitas igrejas não aceitam. A escolha é sua, e vale saber de onde veio cada coisa.' },
  { id: 'pecado', nome: 'Tudo é pecado?', texto: 'A palavra grega da Bíblia lembra errar o alvo. Para muitos místicos, é algo a curar, e não um motivo para se odiar.' },
  { id: 'inferno', nome: 'E o inferno?', texto: 'Cada igreja ensina de um jeito. Já no século IV, Gregório de Nissa esperava que, no fim, todos fossem salvos.' },
  { id: 'natal', nome: 'O Natal é pagão?', texto: 'A Bíblia não dá a data. A Igreja fixou 25 de dezembro no século IV, dia do solstício no calendário romano. Se foi para cobrir outra festa, os estudiosos ainda discutem.' },
  { id: 'existiu', nome: 'Jesus existiu?', texto: 'Quase todos os historiadores dizem que sim: um judeu da Galileia, morto na cruz pelos romanos. Milagre e ressurreição são assunto de fé.' },
];

/** O que o endereço pode pedir fora das cenas e do labirinto, e a seção em que cai. */
export const LUGARES_DO_CRISTIANISMO: readonly (readonly [secao: string, itens: readonly Resposta[]])[] = [['labirinto', []], ['levar', PARA_LEVAR], ['bracos', BRACOS_DO_RIO], ['feridas', FERIDAS], ['duvidas', DUVIDAS]];
export const cenaCrista = (sala: SalaDeCenas, id: string | null | undefined) => sala.cenas.find(item => item.id === id);

/** O que o Altar já tem desta tradição, ou perto dela. */
export const JA_NO_ALTAR: readonly { rotulo: string; para: string }[] = [
  { rotulo: 'O terço e as contas', para: '/altar?som=contas' }, { rotulo: 'Os anjos', para: '/altar?compendio=anjos' }, { rotulo: 'Quem benze', para: '/altar?popular=benzimento' }, { rotulo: 'Os gnósticos', para: '/altar?gnosticismo=' },
  { rotulo: 'A cabala cristã', para: '/altar?cabala=crista' }, { rotulo: 'O Espiritismo', para: '/altar?espiritismo=' }, { rotulo: 'A oração do silêncio', para: '/altar?compendio=mistica-e-oracao-contemplativa' }, { rotulo: 'A ficha no Compêndio', para: '/altar?compendio=cristianismo' },
];

const wiki = (nome: string, pagina: string) => ({ nome: `${nome} (Wikipédia, em inglês)`, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DO_CRISTIANISMO = {
  abertura: 'O que essa tradição tem de bonito e de útil, sem pregação. E sem esconder o que fizeram em nome dela.',
  labirinto: 'Está no chão da catedral de Chartres, na França, desde o começo do século XIII. Toque para andar.',
  labirintoNota: 'Ninguém sabe ao certo como se usava na época. Andar nele para pensar na vida é costume recente.',
  levar: 'Oito práticas que não pedem crença. Toque numa.',
  bracos: 'Não existe um cristianismo só. É um rio com muitos braços, e eles discordam bastante. Toque nos pontos.',
  feridas: 'Também aconteceu, e ainda acontece. Contar é parte do respeito com quem sofreu.',
  limite: 'O app conta, e não prega. Ele não diz no que você deve crer, e nada aqui troca médico, remédio ou terapia.',
  ajuda: 'Se a fé virou medo, ou se a tristeza não passa, fale com alguém. O CVV atende no 188, de graça, a qualquer hora.',
  deOnde: 'As perguntas e os gestos são do app, em rascunho. Falta a leitura de pessoas de igrejas diferentes. Ler aqui não vale pontos.',
  fontes: [
    wiki('A catedral de Chartres e o labirinto', 'Chartres_Cathedral'), wiki('As mães do deserto', 'Desert_Mothers'), wiki('Sinclética', 'Syncletica_of_Alexandria'), wiki('Hildegarda de Bingen', 'Hildegard_of_Bingen'), wiki('Francisco de Assis', 'Francis_of_Assisi'),
    wiki('O Cântico das Criaturas', 'Canticle_of_the_Sun'), wiki('Marguerite Porete', 'Marguerite_Porete'), wiki('Beguinas', 'Beguines_and_Beghards'), wiki('Juliana de Norwich', 'Julian_of_Norwich'), wiki('João da Cruz', 'John_of_the_Cross'),
    { nome: 'Teresa de Ávila (Encyclopedia.com, em inglês)', url: 'https://www.encyclopedia.com/people/history/spanish-and-portuguese-history-biographies/teresa-avila' },
    { nome: 'Nhá Chica (Vatican News)', url: 'https://www.vaticannews.va/pt/igreja/news/2023-06/beata-nha-chica.html' },
    { nome: 'Irmã Dulce e o galinheiro (Jornal Grande Bahia)', url: 'https://jornalgrandebahia.com.br/2019/10/irma-dulce-de-anjo-bom-da-bahia-a-santa-dulce-dos-pobres-proclamada-pelo-papa-francisco/' },
    wiki('O bom samaritano', 'Parable_of_the_Good_Samaritan'), wiki('Ler em quatro tempos, a lectio divina', 'Lectio_Divina'), wiki('Obras de misericórdia', 'Works_of_mercy'), wiki('A Igreja da Etiópia', 'Ethiopian_Orthodox_Tewahedo_Church'), wiki('Cristãos contra a escravidão', 'Christian_abolitionism'),
    { nome: 'O Rosário dos Homens Pretos em São Paulo (PUC-SP)', url: 'https://repositorio.pucsp.br/jspui/bitstream/handle/34911/1/HELOISA%20CONSTANTINO.pdf' },
    { nome: 'A Inquisição na Bahia (Luiz Mott, SciELO Livros)', url: 'https://static.scielo.org/scielobooks/yn/pdf/mott-9788523208905.pdf' },
    { nome: 'O Vaticano e a doutrina do descobrimento (IHU)', url: 'https://ihu.unisinos.br/627642' },
    { nome: 'Casamento na Igreja Anglicana do Brasil (Anglican Journal, em inglês)', url: 'https://anglicanjournal.com/brazils-anglican-church-changes-its-canons-to-allow-same-sex-marriage/' },
    wiki('O Natal e a data', 'Christmas'),
    { nome: 'Censo 2022 (Agência Gov)', url: 'https://agenciagov.ebc.com.br/noticias/202506/censo-2022-catolicos-seguem-em-queda-evangelicos-e-sem-religiao-crescem-no-pais' },
  ],
} as const;
