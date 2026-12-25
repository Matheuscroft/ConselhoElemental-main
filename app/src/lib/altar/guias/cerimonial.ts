/**
 * A magia cerimonial por dentro (ADR-031, seção 31; Matheus, 25/12/2026): um templo visto de cima, em que cada objeto abre uma sala. O que é
 * de cada ordem ou livro sai das fontes citadas no fim; os exemplos, as perguntas e os gestos são do app, em rascunho. Os rituais animados
 * ficam em `cerimonial-rituais.ts`. A evocação entra como história, e não como receita. Puro.
 */
import type { Atalho } from './tipos';
import type { Lado, NomeId, Pose } from './cerimonial-rituais';

export type SalaDoTemploId = 'circulo' | 'estrela' | 'sino' | 'veste' | 'altar' | 'lampada' | 'colunas' | 'livro' | 'porta';
export interface SalaDoTemplo { id: SalaDoTemploId; /** O nome da sala. */ nome: string; /** O que se toca no desenho. */ lugar: string; curto: string; x: number; y: number; /** O que o objeto quer dizer. */ sentido: string }
export const SALAS_DO_TEMPLO: readonly SalaDoTemplo[] = [
  { id: 'circulo', nome: 'Os rituais', lugar: 'O círculo', curto: 'Rituais', x: 50, y: 76, sentido: 'O círculo no chão diz onde o trabalho começa e onde acaba. Dentro dele, a pessoa cuida de uma coisa só.' },
  { id: 'estrela', nome: 'As estrelas', lugar: 'A estrela do leste', curto: 'Estrelas', x: 50, y: 13, sentido: 'A estrela de cinco pontas reúne os quatro elementos e o espírito. O jeito de riscar diz o que se quer com ela.' },
  { id: 'sino', nome: 'Os nomes e os sons', lugar: 'O sino', curto: 'Sons', x: 74, y: 41, sentido: 'O sino chama a atenção de volta. Um toque, e o que era conversa vira silêncio.' },
  { id: 'veste', nome: 'Os gestos', lugar: 'A veste', curto: 'Gestos', x: 27, y: 65, sentido: 'A veste separa a hora do ritual da hora comum. Uma roupa limpa, guardada só para isso, já basta.' },
  { id: 'altar', nome: 'As quatro armas', lugar: 'O altar', curto: 'Armas', x: 50, y: 53, sentido: 'O altar fica no meio e costuma ser um cubo duplo, da altura do umbigo. É a mesa firme de onde o trabalho sai.' },
  { id: 'lampada', nome: 'Os quatro lados', lugar: 'A lâmpada', curto: 'Lados', x: 50, y: 38, sentido: 'A lâmpada fica acima de tudo e ilumina os quatro lados por igual. É a luz que não depende de quem segura.' },
  { id: 'colunas', nome: 'Os graus', lugar: 'As colunas', curto: 'Graus', x: 17, y: 17, sentido: 'Uma preta e uma branca, lembrança das colunas do templo de Salomão. Quem passa entre as duas escolhe o caminho do meio.' },
  { id: 'livro', nome: 'O diário do mago', lugar: 'O livro', curto: 'Diário', x: 73, y: 65, sentido: 'O livro guarda o que foi feito e o que aconteceu depois. É a ferramenta que os professores mais cobram.' },
  { id: 'porta', nome: 'As vertentes', lugar: 'A porta do oeste', curto: 'Vertentes', x: 50, y: 91, sentido: 'A porta fica no oeste, para quem entra dar de cara com o nascer do Sol. Por ela se chega de muitos caminhos.' },
];
export const salaDoTemplo = (id: string | null | undefined) => SALAS_DO_TEMPLO.find(sala => sala.id === id);

export interface FichaDoTemplo { id: string; nome: string; tema: string; linhas: readonly (readonly [string, string])[]; observe: string; gestos: readonly string[]; atalho?: Atalho }
export const ARMAS: readonly FichaDoTemplo[] = [
  { id: 'bastao', nome: 'O bastão', tema: 'Fogo: a vontade', linhas: [['O que faz', 'Aponta e chama. É o querer com direção.'], ['Como é', 'Uma vara reta, às vezes vermelha, com sinais em amarelo ou verde. Há também o bastão do lótus, com as cores do zodíaco.'], ['Na vida real', 'Heitor quer emagrecer, estudar e mudar de casa. Escolhe o estudo e larga o resto por três meses.']], observe: 'O que você quer de verdade, numa frase só?', gestos: ['Escrever numa frase o que quero este mês', 'Dizer não a um convite que não quero', 'Começar pela tarefa mais importante'], atalho: { rotulo: 'Os outros bastões', para: '/altar?wicca=varinha' } },
  { id: 'taca', nome: 'A taça', tema: 'Água: o sentir', linhas: [['O que faz', 'Recebe. É o que você entende quando para de falar.'], ['Como é', 'Um cálice azul, com enfeites em laranja, em forma de flor.'], ['Na vida real', 'A filha de Rute chega calada. Rute não pergunta nada, põe a mesa e espera. A filha fala na sobremesa.']], observe: 'O que você já sente e ainda não admitiu?', gestos: ['Ouvir alguém sem dar conselho', 'Escrever o que senti hoje', 'Beber um copo de água sem pressa'], atalho: { rotulo: 'O cálice na Wicca', para: '/altar?wicca=calice' } },
  { id: 'espada', nome: 'A adaga e a espada', tema: 'Ar: o pensamento', linhas: [['O que faz', 'Separa o que é do que parece. Corta a confusão.'], ['Como é', 'A adaga do Ar é amarela, com sinais em roxo. A espada é maior, ligada a Marte, e fica para banir.'], ['Na vida real', 'Joana lê a mensagem três vezes, furiosa. Separa o que está escrito do que imaginou. Sobra pouca coisa.']], observe: 'O que nesse assunto é fato, e o que é suposição?', gestos: ['Separar fato e suposição numa lista', 'Terminar uma conversa que ficou no ar', 'Jogar fora dez papéis velhos'], atalho: { rotulo: 'O athame na Wicca', para: '/altar?wicca=athame' } },
  { id: 'pentaculo', nome: 'O pentáculo', tema: 'Terra: o corpo e o mundo', linhas: [['O que faz', 'Dá chão. É onde a ideia vira coisa.'], ['Como é', 'Um disco de madeira ou de cera, em quatro cores, com uma estrela de seis pontas.'], ['Na vida real', 'Davi fala há um ano em abrir uma horta. No sábado, compra um saco de terra e três mudas.']], observe: 'Qual é a menor parte disso que já dá para pegar na mão?', gestos: ['Fazer com as mãos algo que estou adiando', 'Andar 15 minutos sentindo os pés', 'Pagar ou anotar uma conta'], atalho: { rotulo: 'O pentáculo na Wicca', para: '/altar?wicca=pentaculo' } },
];

export interface LadoDoTemplo extends FichaDoTemplo { id: Lado; arcanjo: NomeId }
export const LADOS_DO_TEMPLO: readonly LadoDoTemplo[] = [
  { id: 'leste', nome: 'O leste', tema: 'Ar, amarelo, o amanhecer', arcanjo: 'rafael', linhas: [['Quem guarda', 'Rafael, de veste amarela e lilás, com o vento em volta.'], ['Por que começa aqui', 'É de onde vem o Sol. Quase todo ritual começa e termina de frente para o leste.'], ['Na vida real', 'Lia abre a janela antes de olhar o celular. O dia começa por ela, e não pelas notícias.']], observe: 'Com que pensamento você acordou hoje?', gestos: ['Abrir a janela antes de olhar o celular', 'Escrever três ideias ao acordar'] },
  { id: 'sul', nome: 'O sul', tema: 'Fogo, vermelho, o meio-dia', arcanjo: 'miguel', linhas: [['Quem guarda', 'Miguel, de vermelho e verde, com uma espada.'], ['Aqui no Brasil', 'A ordem nasceu na Inglaterra, onde o calor vem do sul. No hemisfério sul ele vem do norte, e há quem troque os dois lados. Escolha um jeito e fique com ele.'], ['Na vida real', 'Breno tem raiva da injustiça no trabalho. Em vez de gritar, organiza os colegas.']], observe: 'Onde a sua força está indo?', gestos: ['Mexer o corpo por 20 minutos', 'Defender alguém numa conversa'] },
  { id: 'oeste', nome: 'O oeste', tema: 'Água, azul, o entardecer', arcanjo: 'gabriel', linhas: [['Quem guarda', 'Gabriel, de azul e laranja, com uma taça, de pé sobre a água.'], ['A hora', 'É a do Sol que se põe: soltar, sentir, encerrar.'], ['Na vida real', 'Sônia não consegue dormir brigada. Manda uma mensagem curta: amanhã a gente conversa, eu te amo.']], observe: 'O que você precisa soltar antes de dormir?', gestos: ['Fechar o dia escrevendo uma linha', 'Tomar um banho demorado'] },
  { id: 'norte', nome: 'O norte', tema: 'Terra, verde e marrom, a meia-noite', arcanjo: 'auriel', linhas: [['Quem guarda', 'Uriel, dito Auriel nestes rituais, das cores da terra, com espigas.'], ['A hora', 'É a do escuro, em que a semente trabalha sem ninguém ver.'], ['Na vida real', 'Há dois anos Paulo guarda cinquenta reais por mês. Ninguém sabe. Este ano ele troca a geladeira.']], observe: 'O que está crescendo devagar na sua vida?', gestos: ['Guardar um valor pequeno hoje', 'Cozinhar algo que dure a semana'] },
];

export interface GestoDoRitual { id: string; nome: string; grupo: string; pose: Pose; seguido?: Pose; texto: string; onde: string }
export const GESTOS_DO_RITUAL: readonly GestoDoRitual[] = [
  { id: 'entrar', nome: 'Entrar', grupo: 'Para abrir e fechar', pose: 'entrar', texto: 'Um passo com o pé esquerdo, as mãos lançadas à frente e o olhar entre os polegares. Joga a atenção para fora.', onde: 'É o sinal do Neófito. Também se chama sinal de Hórus.' },
  { id: 'silencio', nome: 'Silêncio', grupo: 'Para abrir e fechar', pose: 'silencio', texto: 'O pé volta, e o dedo esquerdo toca os lábios. Recolhe o que foi lançado.', onde: 'Vem sempre depois do gesto de entrar. É o de Harpócrates, o deus menino.' },
  { id: 'terra', nome: 'Terra', grupo: 'Os elementos', pose: 'terra', texto: 'Pé direito à frente, mão direita para o alto e a esquerda para baixo e para trás.', onde: 'Grau Zelator. O deus é Set, lutando.' },
  { id: 'ar', nome: 'Ar', grupo: 'Os elementos', pose: 'ar', texto: 'Braços abertos e dobrados, com as palmas para cima, como quem segura o céu.', onde: 'Grau Theoricus. O deus é Shu.' },
  { id: 'agua', nome: 'Água', grupo: 'Os elementos', pose: 'agua', texto: 'As mãos no peito fazem um triângulo de ponta para baixo.', onde: 'Grau Practicus.' },
  { id: 'fogo', nome: 'Fogo', grupo: 'Os elementos', pose: 'fogo', texto: 'As mãos sobre a cabeça fazem um triângulo de ponta para cima.', onde: 'Grau Philosophus.' },
  { id: 'veu', nome: 'O véu', grupo: 'Os elementos', pose: 'veu-fechar', seguido: 'veu-abrir', texto: 'As mãos se juntam à frente e se afastam, como quem abre uma cortina. Para fechar, o contrário.', onde: 'É o sinal do Espírito, usado no portal entre as duas ordens.' },
  { id: 'cruz', nome: 'Osíris morto', grupo: 'Os sinais da luz', pose: 'cruz', texto: 'Braços abertos em cruz.', onde: 'Abre a sequência do hexagrama.' },
  { id: 'isis', nome: 'O luto de Ísis', grupo: 'Os sinais da luz', pose: 'isis', texto: 'Braço direito para o alto e esquerdo para baixo, em ângulo reto. A cabeça desce para a esquerda.', onde: 'Faz a letra L.' },
  { id: 'tifao', nome: 'Apófis e Tífon', grupo: 'Os sinais da luz', pose: 'tifao', texto: 'Os dois braços para o alto, abertos, e a cabeça para trás.', onde: 'Faz a letra V.' },
  { id: 'osiris-vivo', nome: 'Osíris renascido', grupo: 'Os sinais da luz', pose: 'osiris-vivo', texto: 'Braços cruzados no peito, cabeça baixa.', onde: 'Faz a letra X. As três juntas são LVX, luz.' },
];

export interface Grau { id: string; nome: string; numero: string; esfera: string; x: number; y: number; ordem: 1 | 2 | 3; texto: string }
/** De baixo para cima, como quem sobe a Árvore da Vida. `x` e `y` são os lugares na árvore, em cem partes. */
export const GRAUS: readonly Grau[] = [
  { id: 'neophyte', nome: 'Neófito', numero: '0=0', esfera: 'Antes da árvore', x: 50, y: 97, ordem: 1, texto: 'A porta de entrada. A pessoa chega de olhos vendados e recebe a primeira luz. Ainda não tem esfera.' },
  { id: 'zelator', nome: 'Zelator', numero: '1=10', esfera: 'Malkuth, a Terra', x: 50, y: 84, ordem: 1, texto: 'O começo de verdade: o corpo, a casa, o trabalho. Estudam-se os elementos e o alfabeto hebraico.' },
  { id: 'theoricus', nome: 'Theoricus', numero: '2=9', esfera: 'Yesod, a Lua', x: 50, y: 69, ordem: 1, texto: 'Grau do Ar. O olhar vai para o sonho, a memória e a imaginação.' },
  { id: 'practicus', nome: 'Practicus', numero: '3=8', esfera: 'Hod, Mercúrio', x: 21, y: 59, ordem: 1, texto: 'Grau da Água. É o do estudo e da palavra.' },
  { id: 'philosophus', nome: 'Philosophus', numero: '4=7', esfera: 'Netzach, Vênus', x: 79, y: 59, ordem: 1, texto: 'Grau do Fogo. É o do desejo e do amor. Fecha a primeira ordem.' },
  { id: 'minor', nome: 'Adeptus Minor', numero: '5=6', esfera: 'Tiphareth, o Sol', x: 50, y: 45, ordem: 2, texto: 'Depois de um portal, a segunda ordem. Só aqui se ensinava a magia prática, e cada um fazia as próprias armas.' },
  { id: 'major', nome: 'Adeptus Major', numero: '6=5', esfera: 'Geburah, Marte', x: 21, y: 34, ordem: 2, texto: 'O grau da força e do corte.' },
  { id: 'exemptus', nome: 'Adeptus Exemptus', numero: '7=4', esfera: 'Chesed, Júpiter', x: 79, y: 34, ordem: 2, texto: 'O grau da generosidade e do governo.' },
  { id: 'templi', nome: 'Magister Templi', numero: '8=3', esfera: 'Binah, Saturno', x: 21, y: 16, ordem: 3, texto: 'Primeiro dos três de cima. Na Golden Dawn, ninguém vivo dizia ter chegado a eles.' },
  { id: 'magus', nome: 'Magus', numero: '9=2', esfera: 'Chokmah, as estrelas', x: 79, y: 16, ordem: 3, texto: 'O grau da palavra que muda uma época. Aleister Crowley disse tê-lo alcançado, na ordem que ele criou.' },
  { id: 'ipsissimus', nome: 'Ipsissimus', numero: '10=1', esfera: 'Kether, a Coroa', x: 50, y: 6, ordem: 3, texto: 'O topo. O nome quer dizer algo como "ele mesmo, por inteiro".' },
];

export interface OutroRitual { id: string; nome: string; curto: string; linhas: readonly (readonly [string, string])[]; atalho?: Atalho }
export const OUTROS_RITUAIS: readonly OutroRitual[] = [
  { id: 'torres', nome: 'A abertura pelas Torres de Vigia', curto: 'Os quatro elementos chamados com as quatro armas', linhas: [['O que é', 'Uma abertura longa, que junta o pentagrama, os nomes enoquianos e as quatro armas.'], ['Como é', 'Quem faz dá a volta pelos quatro lados. Em cada um, usa a arma do elemento e chama os nomes da tábua dele.'], ['De onde vem', 'Israel Regardie montou esta forma nos anos 1930, com partes dos rituais da Golden Dawn.']] },
  { id: 'anjo', nome: 'O Santo Anjo Guardião', curto: 'Meses de oração para uma conversa', linhas: [['O que é', 'O centro do livro de Abramelin: chegar a conhecer o próprio anjo e conversar com ele.'], ['Como é', 'Meses de recolhimento, com oração ao nascer e ao pôr do sol. São seis meses na versão francesa e dezoito na alemã.'], ['Como se entende hoje', 'Para uns é um ser. Para outros, a parte mais funda de si. O próprio Crowley mudou de ideia sobre isso.'], ['Cuidado', 'É longo e solitário. Não se isole nem pare remédio por causa dele.']], atalho: { rotulo: 'A ficha de Abramelin', para: '/altar?compendio=abramelin' } },
  { id: 'sem-cabeca', nome: 'O ritual do Sem Cabeça', curto: 'Um papiro grego do Egito', linhas: [['O que é', 'Um exorcismo antigo, escrito em grego no Egito, há uns 1.700 anos. Chama um deus "sem cabeça", ou "sem começo".'], ['O que virou', 'Passou a ser usado como abertura da Goécia. Crowley o reescreveu para falar com o anjo, com o nome de Liber Samekh.'], ['Como é', 'Uma lista de nomes estranhos, dita com força, até quem fala dizer que ele mesmo é o deus.']] },
  { id: 'chamados', nome: 'Os chamados enoquianos', curto: 'Poemas numa língua de anjos', linhas: [['O que é', 'Dezenove textos na língua que John Dee e Edward Kelley anotaram em 1584, ditada, segundo eles, por anjos.'], ['Como é', 'Lê-se em voz alta. Os dois primeiros abrem, os do meio falam dos elementos e o último vale para trinta "ares", ou céus.'], ['É língua mesmo?', 'Tem alfabeto e palavras próprias. A ordem da frase lembra muito o inglês de Dee.']], atalho: { rotulo: 'A magia enoquiana', para: '/altar?compendio=magia-enoquiana' } },
  { id: 'evocacao', nome: 'A evocação dos grimórios', curto: 'O círculo e o triângulo de Salomão', linhas: [['O que é', 'Chamar um espírito para que apareça fora do círculo, dentro de um triângulo.'], ['Como é nos livros', 'Jejum, nomes divinos, incenso, o selo do espírito e uma longa série de ordens.'], ['Aqui', 'Entra como história. Os selos e os textos estão na página dos espíritos, sem roteiro.']], atalho: { rotulo: 'Os 72 espíritos', para: '/altar?compendio=espiritos' } },
  { id: 'talisma', nome: 'Consagrar um talismã', curto: 'Dar um propósito a um objeto', linhas: [['O que é', 'Escolher um objeto, limpar o que ele carrega e ligá-lo a uma intenção.'], ['Como é', 'Na Golden Dawn, ele era enrolado em pano escuro, "nascia" no ritual e só depois recebia a força do planeta.'], ['No app', 'O Altar tem uma cerimônia de consagração, mais simples, para os seus objetos.']], atalho: { rotulo: 'Os seus objetos', para: '/altar?aba=objetos' } },
  { id: 'ceia', nome: 'A ceia dos quatro elementos', curto: 'Uma flor, uma luz, pão com sal e vinho', linhas: [['O que é', 'Uma refeição simples que recebe os quatro elementos no corpo.'], ['Como é', 'Sente-se o cheiro da rosa, que é o Ar. Aquece-se a mão na chama, que é o Fogo. Come-se pão com sal, que é a Terra. Bebe-se o vinho, que é a Água. Suco ou água também servem.'], ['De onde vem', 'Fechava as cerimônias da Golden Dawn.']] },
  { id: 'forma', nome: 'Vestir a forma de um deus', curto: 'Imaginar-se com o corpo dele', linhas: [['O que é', 'Escolher um deus, quase sempre egípcio, e imaginar a figura dele em volta do próprio corpo.'], ['Como é', 'Sentado como ele, com a cabeça e as cores dele, até sentir que se olha por aqueles olhos. Depois se desfaz tudo, com calma.'], ['Cuidado', 'Sempre volte: diga o seu nome, coma algo, mexa os pés.']], atalho: { rotulo: 'Os deuses do Egito', para: '/altar?egito=deuses' } },
  { id: 'visao', nome: 'Subir pelos planos', curto: 'Uma viagem de olhos fechados', linhas: [['O que é', 'Imaginar um corpo de luz, passar para ele e subir, olhando o que aparece. No fim, volta-se pelo mesmo caminho.'], ['Como é', 'Muita gente começa por um símbolo colorido, que vira porta. O que se vê vai para o diário.'], ['Cuidado', 'Não é para quem anda ouvindo vozes ou se sentindo fora da realidade.']], atalho: { rotulo: 'A Árvore da Vida', para: '/altar?compendio=cabala-hermetica' } },
  { id: 'heptameron', nome: 'O Heptameron', curto: 'Um anjo para cada dia', linhas: [['O que é', 'Um livro impresso no século XVI, atribuído a Pietro d\'Abano. O nome quer dizer sete dias.'], ['Como é', 'Traz os anjos, as horas e o incenso de cada dia da semana, dentro de três círculos.'], ['O que deixou', 'Os círculos dele aparecem em muitos grimórios que vieram depois.']], atalho: { rotulo: 'Os anjos', para: '/altar?compendio=anjos' } },
  { id: 'missa', nome: 'A Missa Gnóstica', curto: 'A missa da Thelema', linhas: [['O que é', 'Uma celebração em grupo, escrita por Crowley em 1913, com sacerdotisa, sacerdote e diácono.'], ['Como é', 'Há procissão, credo e a comunhão com um bolo e uma taça.'], ['Hoje', 'É celebrada pela O.T.O. em vários países. Cada grupo diz se recebe visitas.']], atalho: { rotulo: 'A ficha da Thelema', para: '/altar?compendio=thelema' } },
];

export interface Vertente { id: string; nome: string; quando: string; texto: string; hoje: string; ficha: string }
export const VERTENTES: readonly Vertente[] = [
  { id: 'salomao', nome: 'Os livros de Salomão', quando: 'Do século XV ao XVII', texto: 'Manuais escritos em nome do rei Salomão, que não os escreveu. Ensinam círculos, selos, dias, tintas e nomes divinos. A Chave de Salomão e a Goécia são os mais famosos.', hoje: 'Há quem siga o livro à risca, com todos os materiais.', ficha: 'magia-salomonica' },
  { id: 'abramelin', nome: 'Abramelin', quando: 'Manuscritos do século XVII em diante', texto: 'Um judeu chamado Abraão conta ao filho o que aprendeu com um sábio do Egito. É quase só oração e recolhimento. No fim vêm os quadrados de letras.', hoje: 'Pouca gente faz inteiro. A ideia do anjo se espalhou por quase todas as outras.', ficha: 'abramelin' },
  { id: 'enoquiana', nome: 'A enoquiana', quando: 'Inglaterra, de 1582 a 1589', texto: 'John Dee, matemático da rainha Elizabeth I, fazia perguntas. Edward Kelley olhava numa pedra e contava o que via. Ficaram tábuas de letras e uma língua.', hoje: 'Alguns usam só os diários de Dee. Outros usam a versão da Golden Dawn.', ficha: 'magia-enoquiana' },
  { id: 'golden-dawn', nome: 'A Golden Dawn', quando: 'Londres, 1888', texto: 'Uma ordem de homens e mulheres que juntou cabala, tarô, astrologia, alquimia e Egito num curso com provas. Durou unida pouco mais de dez anos.', hoje: 'Quase tudo que se chama de magia cerimonial passa por ela. Há vários grupos com o nome.', ficha: 'golden-dawn' },
  { id: 'thelema', nome: 'A Thelema', quando: 'Cairo, 1904', texto: 'Aleister Crowley saiu da Golden Dawn e escreveu O Livro da Lei. A frase central é "Faze o que tu queres há de ser tudo da Lei". Querer, ali, é achar a própria vontade, e não fazer qualquer coisa.', hoje: 'Vive em ordens e em muita gente que pratica sozinha.', ficha: 'thelema' },
];

export const PERGUNTAS_DO_DIARIO = [
  ['Antes', 'Dia, hora, a Lua e como você está. Dormiu? Comeu? Brigou com alguém?'], ['O que fez', 'Qual ritual, quanto tempo e o que esqueceu ou errou.'], ['O que percebeu', 'O corpo, as imagens, os pensamentos que atrapalharam. Sem enfeitar.'], ['O que aconteceu depois', 'Volte uma semana mais tarde e escreva o que mudou, mesmo que seja nada.'],
] as const;

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DO_CERIMONIAL = {
  abertura: 'Rituais com estrelas riscadas no ar, nomes entoados e gestos exatos. Aqui dá para ver, ouvir e fazer junto, um passo por vez.',
  templo: 'Toque num objeto. O quarto de casa também serve: o templo pode ser imaginado.',
  rituais: 'Escolha um. Ele abre em tela cheia: a câmera vira para cada lado, a estrela se risca, o nome soa e a figura faz o gesto. Dá para seguir no seu tempo ou deixar andar sozinho.',
  comece: 'Quem começa costuma ficar um mês só com a cruz e o ritual menor do pentagrama, todo dia. Os outros esperam.',
  estrelas: 'Cada ponta é um elemento. O primeiro risco diz qual elemento se chama ou se despede. Banir é o mesmo risco ao contrário.',
  paraQue: 'Invocar é chamar para perto. Banir é despedir e limpar. Na dúvida, bane-se.',
  curiosidade: 'Repare: invocar a Água e banir o Ar são o mesmo desenho. O que muda é o nome e a intenção.',
  seis: 'A estrela de seis pontas é a dos planetas. Começa na ponta do planeta; o Sol, que é o centro, pede as seis.',
  sons: 'Vibrar é entoar um nome longo e grave, sentindo o peito tremer. Toque num nome para ouvir uma voz feita pelo app. É um exemplo de ritmo, e não uma gravação de ritual.',
  comoVibrar: ['Inspire sem forçar.', 'Solte o ar na vogal, longa, numa nota só e grave.', 'Procure onde treme: peito, garganta ou testa.', 'Sílaba por sílaba, até o ar acabar. Descanse antes do próximo.'],
  respeito: 'Muitos destes nomes são sagrados no judaísmo, onde se evita dizer o nome de quatro letras. Diga com respeito, ou troque por uma palavra sua.',
  anjos: 'Na internet há muitos "sons de anjos" e "frequências", como 528 Hz e 963 Hz. A lista é moderna, de umas décadas para cá, e não há prova de que cure ou atraia algo. Se um som ajuda você a sossegar, ele já serve.',
  gestos: 'A figura é o seu espelho: a mão direita dela aparece do seu lado direito.',
  graus: 'A Golden Dawn contava os graus subindo a Árvore da Vida. O primeiro número é o do grau, e o segundo, o da esfera. Grau é estudo cumprido, e não prova de que alguém é melhor.',
  diario: 'Crowley pedia aos alunos um registro de tudo, como num laboratório. Sem ele, a memória guarda só os acertos.',
  outros: 'Os que aparecem muito nas conversas. Aqui você conhece cada um; não são roteiro para fazer.',
  historia: [
    { nome: 'É tão antiga assim?', texto: 'As peças são antigas: papiros do Egito, cabala, grimórios. A forma que quase todo mundo usa hoje foi montada em Londres, no fim do século XIX.' },
    { nome: 'Quem inventou o pentagrama', texto: 'O francês Éliphas Lévi publicou, nos anos 1850, a cruz e a estrela dos quatro elementos. A Golden Dawn fez delas o ritual menor.' },
    { nome: 'Os papéis que fundaram a ordem', texto: 'Westcott dizia ter a permissão de uma adepta alemã, Anna Sprengel. Pesquisadores acham que ela nunca existiu.' },
    { nome: 'Mulheres e artistas', texto: 'A ordem aceitava mulheres com os mesmos graus, coisa rara na época. Passaram por ela a atriz Florence Farr, Moina Mathers e o poeta W. B. Yeats.' },
    { nome: 'Por que se conhece tudo hoje', texto: 'Crowley imprimiu rituais em segredo de ordem a partir de 1909. Israel Regardie publicou quase todo o resto entre 1937 e 1940.' },
    { nome: 'A cabala daqui e a judaica', texto: 'A daqui é uma leitura feita por ocultistas europeus. A cabala judaica é parte de uma religião viva, com estudo e regras próprias.' },
    { nome: 'O lado difícil', texto: 'Crowley tem textos racistas e machucou gente à volta dele. Dá para estudar o que escreveu sem fazer dele um modelo.' },
    { nome: 'No Brasil', texto: 'Nos anos 1970, Raul Seixas e Paulo Coelho levaram frases da Thelema para a canção "Sociedade Alternativa".' },
  ],
  cuidados: [
    'Pare se ficar tonto, com falta de ar ou com medo. Coma algo, acenda a luz, ligue para alguém.',
    'Quem ouve vozes, sente-se perseguido ou passa noites sem dormir precisa de cuidado de saúde, e não de ritual. O CVV atende no 188, a qualquer hora.',
    'Vela e incenso, só com janela aberta e longe de pano. Lâmina, só sem fio.',
    'Desconfie de quem cobra por grau, pede segredo da família ou promete poder sobre os outros.',
  ],
  deOnde: 'As ordens e os nomes vêm das fontes abaixo. As explicações, os exemplos, os desenhos e a voz são do app, em rascunho, à espera de Matheus e de quem pratica. Fazer o ritual e anotar vale o mesmo que qualquer ritual seu. Ler, treinar a estrela e ouvir não valem pontos.',
  fontes: [
    { nome: 'Liber O, de Aleister Crowley (1909)', url: 'https://hermetic.com/crowley/libers/lib6' }, { nome: 'Liber Resh, de Aleister Crowley', url: 'https://hermetic.com/crowley/libers/lib200' }, { nome: 'A Estrela Rubi', url: 'https://hermetic.com/crowley/libers/lib25' },
    wiki('O ritual menor do pentagrama', 'Lesser_ritual_of_the_pentagram'), wiki('A magia cerimonial', 'Ceremonial_magic'), wiki('A Golden Dawn', 'Hermetic_Order_of_the_Golden_Dawn'), wiki('As armas do mago', 'Magical_weapon'), wiki('Israel Regardie', 'Israel_Regardie'), wiki('Éliphas Lévi', '%C3%89liphas_L%C3%A9vi'),
    wiki('O livro de Abramelin', 'The_Book_of_Abramelin'), wiki('A magia enoquiana', 'Enochian_magic'), wiki('A Chave de Salomão', 'Key_of_Solomon'), wiki('A Goécia', 'The_Lesser_Key_of_Solomon'), wiki('Pietro d\'Abano e o Heptameron', 'Pietro_d%27Abano'), wiki('Os papiros mágicos gregos', 'Greek_Magical_Papyri'), wiki('A Thelema', 'Thelema'), wiki('A Missa Gnóstica', 'Gnostic_Mass'),
  ],
} as const;
