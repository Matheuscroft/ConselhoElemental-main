/**
 * Grécia e Roma por dentro (Matheus, 25/12/2026; ADR-031, seção 30): dez lugares de uma paisagem, os doze do Olimpo com os nomes de lá e de cá,
 * o fio das Moiras, as máximas de Delfos, as quatro raízes, os rios do mundo de baixo, a data à romana com as festas, as contas e a história.
 * O que é da tradição sai das fontes do fim do arquivo. "Na vida real", perguntas e gestos são do app, em rascunho. Não muda pontos. Puro.
 */
import type { Atalho, Cena } from './tipos';

type ParaUsar = Pick<Cena, 'observe' | 'gestos' | 'cuidado'> & { atalho: Atalho };

export type LugarId = 'lar' | 'hecate' | 'mar' | 'dodona' | 'delfos' | 'musas' | 'sono' | 'trigo' | 'hades' | 'olimpo';
/** Um lugar do caminho. `x` e `y` em por cento do desenho `mapa`. */
export interface Lugar extends ParaUsar { id: LugarId; nome: string; tema: string; /** Cabe no desenho. */ rotulo: string; x: number; y: number; oQueE: string; naVida: string }
/** Começa em casa, porque a primeira oferenda era da lareira, e termina no alto. */
export const LUGARES: readonly Lugar[] = [
  { id: 'lar', rotulo: 'Lar', nome: 'A lareira', tema: 'Héstia, Vesta e os lares', x: 50, y: 60,
    oQueE: 'Héstia é o próprio fogo da casa, e recebia a primeira oferenda. Quem fundava uma cidade nova levava uma chama da antiga. Em Roma, ela é Vesta, e cada casa tinha também os seus lares, que guardavam a família.',
    naVida: 'Casa é onde alguém deixa uma luz acesa para você.', observe: 'O que mantém a sua casa acesa, mesmo nos dias ruins?',
    gestos: ['Arrumar o canto da casa onde todos passam', 'Comer sem tela, com quem mora comigo', 'Acender uma luz bonita no fim da tarde'], atalho: { rotulo: 'Morada', para: '/morada' } },
  { id: 'hecate', rotulo: 'Hécate', nome: 'A encruzilhada', tema: 'Hécate, das tochas e das chaves', x: 20, y: 74,
    oQueE: 'Hécate cuida das portas e dos lugares onde três caminhos se encontram. Em Atenas, na noite sem Lua, varria-se a casa e deixava-se uma refeição para ela do lado de fora.',
    naVida: 'Escolher um caminho é soltar os outros dois. Ficar parado na esquina também é uma escolha.', observe: 'Entre quais caminhos você está?',
    gestos: ['Varrer a entrada de casa', 'Escrever as opções e o preço de cada uma', 'Levar comida para quem precisa'], atalho: { rotulo: 'Lua', para: '/lua' } },
  { id: 'mar', rotulo: 'Mar', nome: 'O mar', tema: 'Posêidon, o que sacode a terra', x: 82, y: 72,
    oQueE: 'O mar, os terremotos e os cavalos são de Posêidon. Antes de sair do porto, derramava-se vinho na água. Odisseu o ofendeu e levou dez anos para chegar em casa.',
    naVida: 'Tem coisa que não se manda, só se navega.', observe: 'O que, hoje, não depende de você?',
    gestos: ['Separar o que depende de mim do que não depende', 'Olhar a previsão e mudar o plano', 'Deixar a água correr nas mãos por um minuto'], atalho: { rotulo: 'Maré', para: '/mare' } },
  { id: 'dodona', rotulo: 'Dodona', nome: 'O carvalho', tema: 'Dodona, onde as folhas respondem', x: 18, y: 27,
    oQueE: 'Era tido como o oráculo mais antigo da Grécia. Ouvia-se Zeus no barulho das folhas de um carvalho. A pergunta ia riscada numa lâmina de chumbo, e já acharam mais de 4.200 delas, de gente comum.',
    naVida: 'Escrever a pergunta com clareza já é meio caminho.', observe: 'Se só pudesse fazer uma pergunta, qual seria?',
    gestos: ['Escrever uma pergunta só, bem clara', 'Ficar dez minutos perto de uma árvore', 'Ouvir o vento sem fone de ouvido'], atalho: { rotulo: 'Oráculo', para: '/oraculo' } },
  { id: 'delfos', rotulo: 'Delfos', nome: 'Delfos', tema: 'A sacerdotisa de Apolo', x: 45, y: 38,
    oQueE: 'No dia 7 dos nove meses mais quentes, a Pítia sentava-se na trípode e respondia. O rei Creso ouviu que, se atacasse, destruiria um grande reino. Atacou, e o reino era o dele.',
    naVida: 'A gente costuma ouvir a resposta que já queria.', observe: 'Que conselho você só aceitaria se fosse o que quer ouvir?',
    gestos: ['Pedir a opinião de quem costuma discordar de mim', 'Reler uma mensagem importante antes de responder', 'Dormir antes de decidir'], atalho: { rotulo: 'Meu diário', para: '/diario' },
    cuidado: 'Falava-se de vapores saindo do chão. Hoje há geólogos que acharam gases ali e outros que duvidam. Não respire fumaça nem gás para ter visões.' },
  { id: 'musas', rotulo: 'Musas', nome: 'O monte das musas', tema: 'Nove filhas da Memória', x: 80, y: 28,
    oQueE: 'As musas moram no Hélicon. São filhas de Zeus e de Mnemósine, a Memória. Conta-se que o cavalo Pégaso bateu o casco na pedra, e ali nasceu uma fonte.',
    naVida: 'Inspiração é filha da memória: ela trabalha com o que você guardou.', observe: 'O que você fazia com gosto e largou?',
    gestos: ['Decorar quatro versos de que eu gosto', 'Desenhar por dez minutos, sem mostrar a ninguém', 'Ouvir uma música inteira, sem fazer mais nada'], atalho: { rotulo: 'Ateliê', para: '/atelie' } },
  { id: 'sono', rotulo: 'Sono', nome: 'O templo do sono', tema: 'Asclépio, o que cura', x: 78, y: 50,
    oQueE: 'Quem estava doente tomava banhos, comia leve por alguns dias e dormia no templo de Asclépio, à espera de um sonho. Cães e serpentes mansas andavam entre as camas. Em Epidauro, placas de mármore contavam as curas.',
    naVida: 'Banho, comida leve, silêncio e sono continuam sendo um bom começo.', observe: 'Do que o seu corpo está pedindo descanso?',
    gestos: ['Tomar um banho sem pressa antes de dormir', 'Jantar mais leve e mais cedo', 'Anotar o sonho assim que acordar'], atalho: { rotulo: 'Repouso', para: '/repouso' },
    cuidado: 'Sonho não troca consulta nem remédio. Se algo dói ou não passa, procure atendimento.' },
  { id: 'trigo', rotulo: 'Trigo', nome: 'Os mistérios de Elêusis', tema: 'Deméter e a filha que volta', x: 22, y: 50,
    oQueE: 'Hades levou Perséfone, e a mãe, Deméter, deixou a terra sem colheita até ela voltar por parte do ano. Homens, mulheres e escravizados podiam ser iniciados. Contar o segredo dava pena de morte. Um autor diz que, no fim, mostrava-se uma espiga, em silêncio.',
    naVida: 'Semente enterrada parece perda. Às vezes é só inverno.', observe: 'O que em você parece parado e talvez esteja só enterrado?',
    gestos: ['Plantar uma semente e marcar o dia', 'Ligar para alguém da família', 'Comer um pedaço de pão bem devagar'], atalho: { rotulo: 'Jardim', para: '/jardim' } },
  { id: 'hades', rotulo: 'Hades', nome: 'O mundo de baixo', tema: 'Caronte e os rios', x: 50, y: 91,
    oQueE: 'Hermes guiava os mortos até o rio, e Caronte os levava de barco, por uma moeda. Quase todos iam para os campos de asfódelos, nem prêmio nem castigo. Poucos chegavam ao Elísio.',
    naVida: 'Quem já perdeu alguém conhece essa margem. A gente acompanha até onde dá.', observe: 'De quem você ainda sente falta?',
    gestos: ['Olhar uma foto antiga com calma', 'Contar uma história de quem faz falta', 'Levar flores a um lugar que importa'], atalho: { rotulo: 'Meu diário', para: '/diario' },
    cuidado: 'Se a tristeza estiver grande demais, não fique só. O CVV atende no 188, dia e noite, de graça.' },
  { id: 'olimpo', rotulo: 'Olimpo', nome: 'O Olimpo', tema: 'Doze que discordam', x: 50, y: 13,
    oQueE: 'O monte mais alto da Grécia, morada dos deuses. Eles brigam, erram e se reconciliam. Em Atenas, o altar dos Doze era o ponto de onde se mediam as distâncias, e lá quem fugia pedia abrigo.',
    naVida: 'Uma pessoa também é uma assembleia. Há em você quem quer guerra e quem quer festa.', observe: 'Que parte sua fala mais alto, e qual nunca é ouvida?',
    gestos: ['Escutar duas opiniões antes de decidir', 'Perguntar a quem falou menos na reunião', 'Subir num lugar alto e olhar longe'], atalho: { rotulo: 'Astrolábio', para: '/astrolabio' } },
];

export interface Olimpico { id: string; grego: string; romano: string; objeto: string; quem: string; historia: string; /** O que muda quando ele atravessa o mar. */ emRoma: string; naVida: string }
/** As listas variam: umas trazem Héstia no lugar de Dioniso. Ela tem a lareira só para ela, no caminho. */
export const OLIMPICOS: readonly Olimpico[] = [
  { id: 'zeus', grego: 'Zeus', romano: 'Júpiter', objeto: 'O raio e a águia', quem: 'O céu, a tempestade, os juramentos e quem chega de fora.', historia: 'Venceu os Titãs e dividiu o mundo com os irmãos por sorteio: ficou com o céu, Posêidon com o mar e Hades com o mundo de baixo.', emRoma: 'Era o deus do Estado, com templo no Capitólio. Os idos de cada mês eram dele.', naVida: 'Autoridade boa protege o hóspede, e não só a própria casa.' },
  { id: 'hera', grego: 'Hera', romano: 'Juno', objeto: 'O pavão e a coroa', quem: 'O casamento e as mulheres.', historia: 'Pôs Argos, o guarda de muitos olhos, para vigiar. Quando ele morreu, ela pôs os olhos na cauda do pavão.', emRoma: 'As calendas, o primeiro dia do mês, eram dela. Junho costuma ser ligado ao seu nome.', naVida: 'Compromisso pede que os dois cuidem.' },
  { id: 'poseidon', grego: 'Posêidon', romano: 'Netuno', objeto: 'O tridente e o cavalo', quem: 'O mar, os terremotos e os cavalos.', historia: 'Disputou Atenas com a sobrinha. Bateu o tridente e fez brotar água salgada. A cidade escolheu a oliveira dela.', emRoma: 'A festa dele era em julho, no calor, quando a água falta.', naVida: 'Força sem utilidade perde para uma árvore que dá fruto.' },
  { id: 'demeter', grego: 'Deméter', romano: 'Ceres', objeto: 'As espigas e a tocha', quem: 'O grão, a colheita e a lei do campo.', historia: 'Procurou a filha por toda a terra, de tocha na mão, e nada cresceu enquanto ela procurava.', emRoma: 'Tinha jogos em abril. "Cereal" vem do nome dela.', naVida: 'Tristeza também mexe na colheita. Dê prazo a quem está de luto.' },
  { id: 'atena', grego: 'Atena', romano: 'Minerva', objeto: 'A coruja e a oliveira', quem: 'A inteligência, os ofícios e a guerra com plano.', historia: 'Nasceu adulta e armada, da cabeça de Zeus. Deu a oliveira a Atenas.', emRoma: 'Cuidava mais dos ofícios. A festa dela, em março, era de artesãos e professores.', naVida: 'Um bom plano evita metade das brigas.' },
  { id: 'apolo', grego: 'Apolo', romano: 'Apolo', objeto: 'A lira e o louro', quem: 'A música, a luz, o oráculo e a cura.', historia: 'Matou a serpente Píton para ficar com Delfos, e teve de se purificar por isso.', emRoma: 'Entrou com o nome grego mesmo, chamado para acudir numa peste.', naVida: 'Até quem tem razão precisa limpar as mãos depois.' },
  { id: 'artemis', grego: 'Ártemis', romano: 'Diana', objeto: 'O arco e a Lua', quem: 'O mato, os bichos, as meninas e os partos.', historia: 'Irmã gêmea de Apolo. Caça, e é ela quem protege os filhotes.', emRoma: 'Na festa de Diana, em 13 de agosto, os escravizados tinham o dia livre.', naVida: 'Ter um lugar só seu, sem ninguém, é saudável.' },
  { id: 'ares', grego: 'Ares', romano: 'Marte', objeto: 'O elmo e a lança', quem: 'A guerra, a coragem e a fúria.', historia: 'Na Ilíada, sai ferido, gritando, e Zeus diz que não o suporta. Os gregos o temiam mais do que o amavam.', emRoma: 'Lá era querido: pai de Rômulo, guardião dos campos, dono do mês de março.', naVida: 'A mesma força que estraga uma casa pode guardar outra.' },
  { id: 'afrodite', grego: 'Afrodite', romano: 'Vênus', objeto: 'A concha e as pombas', quem: 'O amor, a beleza e o desejo.', historia: 'Nasceu da espuma do mar. Prometeu Helena a Páris em troca de uma maçã, e disso veio a guerra de Troia.', emRoma: 'Era mãe de Eneias, e a família de Júlio César dizia descender dela.', naVida: 'O que é bonito também tem consequência.' },
  { id: 'hefesto', grego: 'Hefesto', romano: 'Vulcano', objeto: 'A bigorna e o martelo', quem: 'O fogo que trabalha e os artesãos.', historia: 'Foi jogado do Olimpo e manca. É ele quem faz as casas, as armas e as joias dos outros deuses.', emRoma: 'A festa era em agosto, com fogueiras, para que o fogo não comesse a cidade.', naVida: 'Quem conserta as coisas sustenta quem brilha.' },
  { id: 'hermes', grego: 'Hermes', romano: 'Mercúrio', objeto: 'O caduceu e as asas', quem: 'Os caminhos, os recados, o comércio e a passagem dos mortos.', historia: 'No dia em que nasceu, fez uma lira com um casco de tartaruga e roubou o gado de Apolo. Pagou com a lira.', emRoma: 'Era o deus dos comerciantes, festejado em maio.', naVida: 'Uma boa conversa resolve mais do que uma boa desculpa.' },
  { id: 'dioniso', grego: 'Dioniso', romano: 'Baco', objeto: 'A uva e a máscara', quem: 'O vinho, o teatro e o que sai do controle.', historia: 'É o que chega de longe. O teatro grego nasceu nas festas dele, em Atenas.', emRoma: 'Misturou-se a Líber. Em 186 a.C., o Senado proibiu quase todas as suas festas.', naVida: 'Soltar-se faz bem com hora, lugar e gente de confiança.' },
];

export type FioId = 'cloto' | 'laquesis' | 'atropos';
/** O fio da vida. Cada mão faz uma pergunta. */
export const MOIRAS: readonly (ParaUsar & { id: FioId; nome: string; verbo: string; texto: string; naVida: string })[] = [
  { id: 'cloto', nome: 'Cloto', verbo: 'Fiar', texto: 'A que fia. Põe a lã no fuso e puxa o começo do fio.', naVida: 'Começo é sempre um fio fino. Não dá para cobrar dele a força de uma corda.', observe: 'O que você está começando?', gestos: ['Fazer dez minutos do que quero começar', 'Escrever o primeiro passo, e só ele', 'Separar o material de amanhã'], atalho: { rotulo: 'Grandes Obras', para: '/grandes-obras' } },
  { id: 'laquesis', nome: 'Láquesis', verbo: 'Medir', texto: 'A que reparte. Mede quanto de fio cabe a cada um.', naVida: 'A medida do seu dia é a mesma dos outros. O que muda é o que entra nela.', observe: 'O que está ocupando fio demais?', gestos: ['Contar as horas de tela de hoje', 'Tirar um compromisso da semana', 'Dar vinte minutos ao que importa'], atalho: { rotulo: 'Ciclos', para: '/ciclos' } },
  { id: 'atropos', nome: 'Átropos', verbo: 'Cortar', texto: 'A que não volta atrás. Corta o fio na hora certa.', naVida: 'Terminar bem é um trabalho, como começar.', observe: 'O que já acabou e você continua segurando?', gestos: ['Encerrar uma tarefa que não faz mais sentido', 'Cancelar uma assinatura que não uso', 'Agradecer e me despedir de um hábito'], atalho: { rotulo: 'Meu diário', para: '/diario' },
    cuidado: 'Aqui se cortam tarefas e hábitos. Se o que você pensa em acabar é a sua vida, ligue 188 agora. O CVV atende dia e noite, de graça.' },
];

export interface Maxima { /** O lugar dela na lista de 147. */ n: number; grego: string; texto: string; gesto: string }
/** Vinte e quatro das 147 que Estobeu guardou, vertidas do grego para um português de hoje. */
export const MAXIMAS: readonly Maxima[] = [
  { n: 7, grego: 'Ἀκούσας νόει', texto: 'Ouviu? Agora entenda.', gesto: 'Repetir com as minhas palavras o que ouvi' },
  { n: 10, grego: 'Καιρὸν γνῶθι', texto: 'Reconheça a hora certa.', gesto: 'Guardar uma conversa difícil para uma hora melhor' },
  { n: 13, grego: 'Ἑστίαν τίμα', texto: 'Honre a sua lareira.', gesto: 'Cuidar de um canto da casa' },
  { n: 15, grego: 'Φίλοις βοήθει', texto: 'Ajude os amigos.', gesto: 'Perguntar a um amigo do que ele precisa' },
  { n: 16, grego: 'Θυμοῦ κράτει', texto: 'Governe a raiva.', gesto: 'Esperar dez minutos antes de responder' },
  { n: 25, grego: 'Ψέγε μηδένα', texto: 'Não viva de culpar os outros.', gesto: 'Passar uma tarde sem criticar ninguém' },
  { n: 35, grego: 'Ἄκουε πάντα', texto: 'Escute tudo.', gesto: 'Escutar alguém até o fim, sem interromper' },
  { n: 39, grego: 'Χρόνου φείδου', texto: 'Poupe o tempo.', gesto: 'Dizer não a uma coisa que não importa' },
  { n: 50, grego: 'Γνοὺς πρᾶττε', texto: 'Saiba antes de agir.', gesto: 'Ler até o fim antes de decidir' },
  { n: 52, grego: 'Εὔχου δυνατά', texto: 'Peça o que é possível.', gesto: 'Trocar um desejo enorme por um pedido claro' },
  { n: 55, grego: 'Λαβὼν ἀπόδος', texto: 'Recebeu? Devolva.', gesto: 'Devolver uma coisa emprestada' },
  { n: 56, grego: 'Ὑφορῶ μηδένα', texto: 'Não olhe ninguém de cima.', gesto: 'Aprender o nome de quem me atende' },
  { n: 57, grego: 'Τέχνῃ χρῶ', texto: 'Use o que você sabe fazer.', gesto: 'Usar um talento meu para ajudar alguém' },
  { n: 62, grego: 'Ἐλπίδα αἴνει', texto: 'Fale bem da esperança.', gesto: 'Contar uma boa notícia a alguém' },
  { n: 70, grego: 'Ἁπλῶς διαλέγου', texto: 'Fale com simplicidade.', gesto: 'Explicar uma coisa difícil em uma frase' },
  { n: 72, grego: 'Δαπανῶν ἄρχου', texto: 'Mande nos seus gastos.', gesto: 'Anotar tudo o que gastei hoje' },
  { n: 73, grego: 'Κτώμενος ἥδου', texto: 'Alegre-se com o que tem.', gesto: 'Usar uma coisa boa que estou guardando' },
  { n: 82, grego: 'Γλῶτταν ἴσχε', texto: 'Segure a língua.', gesto: 'Guardar um comentário para mim' },
  { n: 96, grego: 'Σεαυτὸν εὖ ποίει', texto: 'Faça bem a si mesmo.', gesto: 'Fazer uma coisa boa por mim, sem culpa' },
  { n: 101, grego: 'Ἁμαρτάνων μετανόει', texto: 'Errou? Mude de ideia.', gesto: 'Reconhecer um erro em voz alta' },
  { n: 106, grego: 'Εὐγνώμων γίνου', texto: 'Seja uma pessoa grata.', gesto: 'Agradecer por escrito a alguém' },
  { n: 112, grego: 'Ἔχθρας διάλυε', texto: 'Desfaça inimizades.', gesto: 'Cumprimentar alguém com quem me desentendi' },
  { n: 121, grego: 'Μανθάνων μὴ κάμνε', texto: 'Não se canse de aprender.', gesto: 'Estudar vinte minutos de um assunto novo' },
  { n: 135, grego: 'Ἀτυχοῦντι συνάχθου', texto: 'Ajude a carregar o peso de quem está mal.', gesto: 'Procurar alguém que está passando por um aperto' },
];
/** As três da entrada do templo. */
export const DA_PORTA: readonly { grego: string; texto: string; explica: string }[] = [
  { grego: 'Γνῶθι σεαυτόν', texto: 'Conhece-te a ti mesmo', explica: 'No começo, queria dizer: saiba o seu tamanho e os seus limites. Sócrates fez dela uma busca por dentro.' },
  { grego: 'Μηδὲν ἄγαν', texto: 'Nada em excesso', explica: 'Era lembrada sobretudo nas emoções fortes e no orgulho. Só depois passou a falar de comida e bebida.' },
  { grego: 'Ἐγγύα πάρα δ’ ἄτα', texto: 'Dê uma garantia, e o problema vem', explica: 'Pode ser sobre ser fiador, sobre jurar ou sobre ter certeza demais. Já se discutia isso na Antiguidade.' },
];
const DIA = 86_400_000;
const diaCorrido = (data: Date) => Math.round(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) / DIA);
/** A mesma o dia todo; a de amanhã é a próxima da lista. */
export const maximaDoDia = (data: Date) => diaCorrido(data) % MAXIMAS.length;

export type RaizId = 'fogo' | 'ar' | 'agua' | 'terra';
/** `junto` é onde a raiz fica quando o Amor vence; `longe`, quando vence a Discórdia. Num desenho de -120 a 120. */
export const RAIZES: readonly { id: RaizId; nome: string; junto: readonly [number, number]; longe: readonly [number, number]; texto: string }[] = [
  { id: 'fogo', nome: 'Fogo', junto: [0, -24], longe: [0, -78], texto: 'O que sobe, aquece e transforma.' },
  { id: 'ar', nome: 'Ar', junto: [24, 0], longe: [78, 0], texto: 'O que se espalha e liga uma coisa à outra.' },
  { id: 'agua', nome: 'Água', junto: [-24, 0], longe: [-78, 0], texto: 'Néstis, que "com lágrimas umedece as fontes dos mortais".' },
  { id: 'terra', nome: 'Terra', junto: [0, 24], longe: [0, 78], texto: 'O que pesa, dá forma e sustenta.' },
];
export const FORCAS: readonly { id: 'amor' | 'discordia'; nome: string; grego: string; texto: string; naVida: string }[] = [
  { id: 'amor', nome: 'Amor', grego: 'Philotes', texto: 'Junta as raízes. Quando ele vence de todo, elas viram uma esfera só, sem partes.', naVida: 'Tudo o que você ama é uma mistura: um pão, uma amizade, uma cidade.' },
  { id: 'discordia', nome: 'Discórdia', grego: 'Neikos', texto: 'Separa. Sem ela, nada teria contorno. As coisas vivas existem no meio, enquanto as duas puxam.', naVida: 'Separar também é cuidado: a roupa suja, o joio, o que é seu e o que é do outro.' },
];

/** `cor` é a do traço no desenho. */
export const RIOS: readonly { id: string; nome: string; diz: string; texto: string; naVida: string }[] = [
  { id: 'estige', nome: 'Estige', diz: 'O juramento', texto: 'Os próprios deuses juram por ele, e não podem voltar atrás.', naVida: 'Prometa pouco, e cumpra.' },
  { id: 'aqueronte', nome: 'Aqueronte', diz: 'A dor', texto: 'O rio da aflição. Em muitas versões, é nele que Caronte rema.', naVida: 'Há uma parte da dor que só se atravessa.' },
  { id: 'cocito', nome: 'Cócito', diz: 'O lamento', texto: 'O nome vem de chorar alto.', naVida: 'Chorar com som também é um caminho da água.' },
  { id: 'flegetonte', nome: 'Flegetonte', diz: 'O fogo', texto: 'Um rio em chamas, que desce até o Tártaro.', naVida: 'Raiva guardada continua quente por muito tempo.' },
  { id: 'lete', nome: 'Lete', diz: 'O esquecimento', texto: 'Quem bebe esquece. Em Platão, as almas bebem dele antes de nascer de novo.', naVida: 'Esquecer uma parte é o que deixa a gente recomeçar.' },
];

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const;
const EM_LATIM = ['Ian.', 'Feb.', 'Mart.', 'Apr.', 'Mai.', 'Iun.', 'Iul.', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'] as const;
const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX'] as const;
/** Os três dias com nome de cada mês. Em março, maio, julho e outubro, as nonas e os idos caem dois dias depois. */
export const marcosDoMes = (mes: number) => ({ nonas: [2, 4, 6, 9].includes(mes) ? 7 : 5, idos: [2, 4, 6, 9].includes(mes) ? 15 : 13 });
export interface DataRomana { latim: string; portugues: string; marco: 'calendas' | 'nonas' | 'idos'; /** Contando as duas pontas, como em Roma: 1 é o próprio dia, 2 é a véspera. */ faltam: number }
/** A data como se escrevia em Roma, no calendário de César: contava-se para a frente, até o próximo dia com nome. */
export function dataRomana(data: Date): DataRomana {
  const ano = data.getFullYear(), mes = data.getMonth(), dia = data.getDate(), { nonas, idos } = marcosDoMes(mes), ultimo = new Date(ano, mes + 1, 0).getDate();
  // No ano bissexto, Roma repetia o sexto dia antes das calendas de março; por isso o 25 é o "bis", e é daí que vem a palavra.
  const bissexto = mes === 1 && ultimo === 29, bis = bissexto && dia === 25;
  const [marco, faltam, alvo] = dia === 1 ? ['calendas', 1, mes] as const : dia <= nonas ? ['nonas', nonas - dia + 1, mes] as const : dia <= idos ? ['idos', idos - dia + 1, mes] as const
    : ['calendas', bis ? 6 : (bissexto && dia < 25 ? 28 : ultimo) - dia + 2, (mes + 1) % 12] as const;
  const nome = { calendas: ['Kalendis', 'Kal.'], nonas: ['Nonis', 'Non.'], idos: ['Idibus', 'Id.'] }[marco], latino = EM_LATIM[alvo], mesAlvo = MESES[alvo], artigo = marco === 'idos' ? 'os' : 'as';
  return { marco, faltam,
    latim: faltam === 1 ? `${nome[0]} ${latino}` : faltam === 2 ? `pridie ${nome[1]} ${latino}` : `a.d. ${bis ? 'bis ' : ''}${ROMANOS[faltam]} ${nome[1]} ${latino}`,
    portugues: faltam === 1 ? `${artigo} ${marco} de ${mesAlvo}` : faltam === 2 ? `a véspera d${artigo} ${marco} de ${mesAlvo}` : `${bis ? 'de novo ' : ''}o ${faltam}º dia antes d${artigo} ${marco} de ${mesAlvo}` };
}

export interface Festa { id: string; nome: string; mes: number; dia: number; /** O último dia, no mesmo mês. */ ate?: number; texto: string; naVida: string }
/** Uma por mês, ou quase. `mes` vai de 0 a 11. */
export const FESTAS: readonly Festa[] = [
  { id: 'jano', nome: 'Agonália de Jano', mes: 0, dia: 9, texto: 'Para o deus das portas, de dois rostos: um olha o que passou, o outro, o que vem.', naVida: 'Escreva uma coisa que fica e uma que vai.' },
  { id: 'parentalia', nome: 'Parentália', mes: 1, dia: 13, ate: 21, texto: 'Nove dias para os mortos da família, com flores, grãos, sal e pão molhado no vinho.', naVida: 'Leve uma flor ou conte uma história de quem veio antes.' },
  { id: 'caristia', nome: 'Carístia', mes: 1, dia: 22, texto: 'Depois dos mortos, os vivos: a família comia junta, cada um levava um prato, e as brigas ficavam de fora.', naVida: 'Chame para comer alguém com quem vale fazer as pazes.' },
  { id: 'fogo-novo', nome: 'O fogo novo', mes: 2, dia: 1, texto: 'O ano romano já começou em março. Nesse dia, renovava-se o fogo de Vesta.', naVida: 'Recomeçar no meio do ano também vale.' },
  { id: 'parilia', nome: 'Parília', mes: 3, dia: 21, texto: 'Festa dos pastores, que virou o aniversário de Roma.', naVida: 'Descubra uma história da sua cidade.' },
  { id: 'lemuria', nome: 'Lemúria', mes: 4, dia: 9, ate: 13, texto: 'Nos dias 9, 11 e 13, à meia-noite, o dono da casa andava descalço e jogava favas pretas para trás, para os espíritos sem descanso.', naVida: 'Dê um fim a um assunto que ainda anda pela casa.' },
  { id: 'vestalia', nome: 'Vestália', mes: 5, dia: 7, ate: 15, texto: 'Só nesses dias se abria a sala fechada do templo de Vesta.', naVida: 'Limpe o fogão e cozinhe algo simples.' },
  { id: 'netunalia', nome: 'Netunália', mes: 6, dia: 23, texto: 'Para Netuno, no auge do verão de lá.', naVida: 'Beba água, e conserte o que pinga.' },
  { id: 'nemoralia', nome: 'Nemorália', mes: 7, dia: 13, texto: 'A festa de Diana. Os escravizados tinham o dia livre.', naVida: 'Dê folga a alguém. Pode ser você.' },
  { id: 'vulcanalia', nome: 'Vulcanália', mes: 7, dia: 23, texto: 'Para Vulcano, senhor do fogo que trabalha e do que destrói.', naVida: 'Veja o gás, a tomada e a panela.' },
  { id: 'banquete', nome: 'O banquete de Júpiter', mes: 8, dia: 13, texto: 'Aniversário do templo no Capitólio, com uma mesa posta para os deuses.', naVida: 'Ponha a mesa com capricho num dia comum.' },
  { id: 'fontinalia', nome: 'Fontinália', mes: 9, dia: 13, texto: 'Para Fons, o deus das nascentes.', naVida: 'Repare de onde vem a água da sua casa.' },
  { id: 'mundus', nome: 'O mundus aberto', mes: 10, dia: 8, texto: 'Três vezes por ano abria-se uma cova ritual, o mundus. Esta era a última.', naVida: 'Dia bom para não começar nada grande.' },
  { id: 'saturnalia', nome: 'Saturnália', mes: 11, dia: 17, ate: 23, texto: 'Presentes, velas e tudo de cabeça para baixo: os senhores serviam a mesa aos escravizados, e escolhia-se um rei da festa.', naVida: 'Sirva quem costuma servir você.' },
  { id: 'sol', nome: 'O Sol Invicto', mes: 11, dia: 25, texto: 'O nascimento do Sol que ninguém vence, perto do dia mais curto do ano em Roma.', naVida: 'Veja o Sol nascer, nem que seja da janela.' },
];
/** A festa de hoje ou a próxima, e quantos dias faltam. Zero é hoje. */
export function proximaFesta(data: Date): { festa: Festa; faltam: number } {
  const hoje = diaCorrido(data), ano = data.getFullYear();
  return [ano, ano + 1].flatMap(a => FESTAS.map(festa => ({ festa, comeca: Date.UTC(a, festa.mes, festa.dia) / DIA, acaba: Date.UTC(a, festa.mes, festa.ate ?? festa.dia) / DIA })))
    .filter(item => item.acaba >= hoje).sort((a, b) => a.comeca - b.comeca).map(({ festa, comeca }) => ({ festa, faltam: Math.max(0, comeca - hoje) }))[0];
}

export const VALORES: readonly { nome: string; lingua: 'grc-Latn' | 'la'; diz: string; texto: string }[] = [
  { nome: 'Eusebeia', lingua: 'grc-Latn', diz: 'Reverência', texto: 'O respeito pelos deuses, pelos pais e pelo que é maior que a gente.' },
  { nome: 'Arete', lingua: 'grc-Latn', diz: 'Excelência', texto: 'Ser bem aquilo que se é. Vale para um cavalo, uma faca e uma pessoa.' },
  { nome: 'Xenia', lingua: 'grc-Latn', diz: 'Hospitalidade', texto: 'Primeiro se dá banho e comida, e só depois se pergunta o nome. O hóspede podia ser um deus disfarçado.' },
  { nome: 'Sophrosyne', lingua: 'grc-Latn', diz: 'Medida', texto: 'Saber até onde ir. É o "nada em excesso" vivido.' },
  { nome: 'Pietas', lingua: 'la', diz: 'Dever com afeto', texto: 'Cuidar da família, da cidade e dos deuses. Eneias sai de Troia com o pai nas costas.' },
  { nome: 'Do ut des', lingua: 'la', diz: 'Dou para que dês', texto: 'Em Roma, a oferenda era um trato: os dois lados cumprem.' },
];

export const CONTAS_DA_GRECIA: readonly { numero: string; nome: string; texto: string; atalho?: Atalho }[] = [
  { numero: '3', nome: 'Taças do banquete', texto: 'A primeira libação ia para Zeus e os olímpicos, a segunda para os heróis, a terceira para Zeus que completa. A terceira devia ser a última.' },
  { numero: '6', nome: 'Vestais', texto: 'As sacerdotisas que não deixavam apagar o fogo de Roma. Serviam por trinta anos.' },
  { numero: '7', nome: 'Sábios', texto: 'Tales, Pítaco, Bias, Sólon, Cleóbulo, Míson e Quílon, na lista de Platão. Outras trocam nomes.' },
  { numero: '8', nome: 'Dias da semana', texto: 'Em Roma, a feira vinha a cada oito dias. A semana de sete, com os nomes dos planetas, chegou depois.', atalho: { rotulo: 'Astrolábio', para: '/astrolabio' } },
  { numero: '9', nome: 'Musas', texto: 'Calíope, a epopeia; Clio, a história; Euterpe, a flauta; Érato, o verso de amor; Melpômene, a tragédia; Polímnia, o hino; Terpsícore, a dança; Talia, a comédia; Urânia, os astros.', atalho: { rotulo: 'As musas no Ateliê', para: '/atelie' } },
  { numero: '10', nome: 'Meses de Rômulo', texto: 'Conta-se que o primeiro ano de Roma ia de março a dezembro. Por isso setembro, que vem de sete, é o mês nove.' },
  { numero: '147', nome: 'Máximas', texto: 'As que Estobeu copiou no século V. Uma parte já aparece em pedras do século III a.C.' },
];

/** O que ficou na língua. */
export const PALAVRAS: readonly { palavra: string; texto: string }[] = [
  { palavra: 'Lar', texto: 'Dos lares, que guardavam a casa.' }, { palavra: 'Museu', texto: 'O lugar das musas.' }, { palavra: 'Cereal', texto: 'De Ceres.' }, { palavra: 'Janeiro', texto: 'De Jano.' },
  { palavra: 'Calendário', texto: 'Das calendas, dia de pagar as dívidas.' }, { palavra: 'Vulcão', texto: 'De Vulcano.' }, { palavra: 'Higiene', texto: 'De Higieia, filha de Asclépio.' }, { palavra: 'Mistério', texto: 'Do iniciado, que fecha a boca.' },
];

export const PRATICAS_DA_GRECIA: { abertura: string; itens: readonly { nome: string; texto: string; atalho?: Atalho }[]; modelos: readonly { id: string; nome: string }[] } = {
  abertura: 'Quem segue essa fé hoje faz quase tudo em casa: um altar pequeno, uma oração, uma oferenda. O que importa é fazer com cuidado.',
  itens: [
    { nome: 'Libação', texto: 'O gesto mais simples de todos: derramar um pouco do que se vai beber e tomar o resto. Fazia-se de manhã, à noite e antes de comer. Água serve, e álcool não é preciso.' },
    { nome: 'A primeira porção', texto: 'Separe um pedacinho da comida antes de começar, para a casa. Depois, vai para a terra ou para as plantas.', atalho: { rotulo: 'Caldeirão', para: '/caldeirao' } },
    { nome: 'Orar de pé', texto: 'Os gregos oravam de pé, com as mãos para cima e voz clara. Chama-se pelo nome, lembra-se o que já foi dado e então se pede.' },
    { nome: 'Receber bem', texto: 'Convide alguém e cuide: água, comida, um lugar confortável. As perguntas ficam para depois.', atalho: { rotulo: 'Laços', para: '/lacos' } },
  ],
  modelos: [{ id: 'libacao', nome: 'Libação' }, { id: 'luz-da-lareira', nome: 'Luz da lareira' }],
};

export const TEXTOS_DA_GRECIA = {
  abertura: 'Dois povos, muitos deuses em comum e nenhum livro sagrado. O que valia era o gesto: acender, derramar, repartir. Há quem viva essa fé hoje.',
  mapa: 'Toque um lugar. O caminho começa em casa e termina no alto.',
  mapaDeOnde: 'Os lugares existem, mas o mapa é inventado: aproxima o que é longe e junta terra, mito e mundo de baixo.',
  olimpicos: 'Troque o lado para ver o nome romano e o que muda. São parentes, e não cópias: Roma já tinha os seus deuses quando os aproximou dos gregos.',
  olimpicosDeOnde: 'As listas dos doze variam. Algumas trazem Héstia no lugar de Dioniso. "Na vida real" é leitura do app.',
  fio: 'Três irmãs cuidam do fio de cada vida. Em Roma, são as Parcas. Nem Zeus manda nelas sem pensar duas vezes.',
  maximas: 'Frases curtas gravadas na pedra. Há uma para hoje.',
  maximasDeOnde: 'A tradução é do app. Nem tudo ali envelheceu bem: a lista também manda "governar a esposa" e "morrer pela pátria", e isso fica só como história.',
  raizes: 'Empédocles, na Sicília do século V a.C., disse que tudo é feito de quatro raízes, e que duas forças as juntam e separam. É daí que vêm os quatro elementos deste app.',
  raizesDeOnde: 'Ele deu às raízes nomes de deuses: Zeus, Hera, Hades e Néstis. Néstis é a água; sobre os outros, já se discordava na Antiguidade. O quinto elemento, o éter do céu, é de Aristóteles.',
  rios: 'Cinco águas do mundo de baixo, cada uma com um nome que diz o que ela é.',
  hoje: 'Em Roma, o mês tinha só três dias com nome: as calendas, as nonas e os idos. Os outros se contavam para trás, e o próprio dia entrava na conta.',
  hojeDeOnde: 'As datas são do calendário de Júlio César. O nosso corrigiu os bissextos em 1582, e por isso hoje os dois andam treze dias separados. Quem celebra costuma usar a data de agora.',
  historia: [
    { nome: 'Sem credo e sem livro', texto: 'Os gregos não tinham uma palavra para "religião". Ela estava na comida, no teatro, na guerra e no voto. Dava para duvidar dos mitos, mas desrespeitar os deuses era crime: foi uma das acusações que mataram Sócrates.' },
    { nome: 'O altar tinha sangue', texto: 'O centro do culto público era o sacrifício de animais, que depois eram cozidos e repartidos. Hoje os praticantes se dividem, e muitos oferecem fruta, pão e bolo.' },
    { nome: 'Quem ficava de fora', texto: 'As duas sociedades viviam do trabalho de gente escravizada, e as mulheres não votavam. O culto era uma das poucas portas: havia sacerdotisas, e Elêusis aceitava escravizados.' },
    { nome: 'As placas de maldição', texto: 'Muita gente enterrava chumbo riscado para prender um rival ou forçar um amor. É parte da história, e aqui não se ensina.' },
    { nome: 'Tolerância com limite', texto: 'Roma adotava deuses de toda parte, mas reprimiu as festas de Baco e perseguiu os cristãos. Depois que os imperadores se converteram, a perseguição mudou de lado.' },
    { nome: 'O fim dos templos', texto: 'Entre 391 e 392, o imperador Teodósio proibiu os cultos antigos. Elêusis foi fechada, e o carvalho de Dodona, derrubado. Em casa e no campo, os costumes duraram séculos.' },
    { nome: 'A volta', texto: 'O conselho grego YSEE nasceu em 1997, e em 2017 a Grécia reconheceu a religião. Muitos falam em continuidade. A maioria dos historiadores vê uma reconstrução moderna.' },
    { nome: 'Cuidado com as bandeiras', texto: 'O fascismo italiano usou Roma como propaganda, e grupos de ódio ainda tentam. Desconfie de quem usa os deuses para excluir alguém.' },
  ],
  fontes: [
    { nome: 'Helenismo, a religião de hoje', url: 'https://en.wikipedia.org/wiki/Hellenism_(modern_religion)' }, { nome: 'O conselho YSEE', url: 'https://en.wikipedia.org/wiki/Supreme_Council_of_Ethnic_Hellenes' },
    { nome: 'Religião romana reconstruída', url: 'https://en.wikipedia.org/wiki/Reconstructionist_Roman_religion' }, { nome: 'Religião grega antiga', url: 'https://en.wikipedia.org/wiki/Ancient_Greek_religion' },
    { nome: 'Religião na Roma antiga', url: 'https://en.wikipedia.org/wiki/Religion_in_ancient_Rome' }, { nome: 'Os doze olímpicos', url: 'https://en.wikipedia.org/wiki/Twelve_Olympians' },
    { nome: 'Interpretatio graeca', url: 'https://en.wikipedia.org/wiki/Interpretatio_graeca' }, { nome: 'As máximas de Delfos', url: 'https://en.wikipedia.org/wiki/Delphic_maxims' },
    { nome: 'A Pítia', url: 'https://en.wikipedia.org/wiki/Pythia' }, { nome: 'Dodona', url: 'https://en.wikipedia.org/wiki/Dodona' },
    { nome: 'Os mistérios de Elêusis', url: 'https://en.wikipedia.org/wiki/Eleusinian_Mysteries' }, { nome: 'Os templos de Asclépio', url: 'https://en.wikipedia.org/wiki/Asclepieion' },
    { nome: 'As musas', url: 'https://en.wikipedia.org/wiki/Muses' }, { nome: 'As Moiras', url: 'https://en.wikipedia.org/wiki/Moirai' },
    { nome: 'Héstia', url: 'https://en.wikipedia.org/wiki/Hestia' }, { nome: 'Vesta', url: 'https://en.wikipedia.org/wiki/Vesta_(mythology)' }, { nome: 'Os lares', url: 'https://en.wikipedia.org/wiki/Lares' },
    { nome: 'Hécate', url: 'https://en.wikipedia.org/wiki/Hecate' }, { nome: 'O mundo de baixo', url: 'https://en.wikipedia.org/wiki/Greek_underworld' },
    { nome: 'Empédocles', url: 'https://en.wikipedia.org/wiki/Empedocles' }, { nome: 'Os elementos clássicos', url: 'https://en.wikipedia.org/wiki/Classical_element' },
    { nome: 'Libação', url: 'https://en.wikipedia.org/wiki/Libation' }, { nome: 'Xenia', url: 'https://en.wikipedia.org/wiki/Xenia_(Greek)' },
    { nome: 'O calendário romano', url: 'https://en.wikipedia.org/wiki/Roman_calendar' }, { nome: 'As festas romanas', url: 'https://en.wikipedia.org/wiki/Roman_festivals' },
    { nome: 'Saturnália', url: 'https://en.wikipedia.org/wiki/Saturnalia' },
  ],
  deOnde: 'O que é da tradição vem das fontes acima. "Na vida real", as perguntas e os gestos são do app.',
} as const;
