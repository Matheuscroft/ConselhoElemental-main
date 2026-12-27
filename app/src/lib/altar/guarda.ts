/**
 * Quem caminha comigo (ADR-031, seções 21 e 54): vinte jeitos de contar que ninguém anda sozinho, em seis grupos, pela relação com a pessoa.
 * São ideias parentes, não a mesma coisa, e a página diz de onde vem cada uma. Só história: nada de como chamar, falar ou afastar alguém, e o
 * app nunca diz quem acompanha a pessoa nem que ela tem um encosto. Os textos são resumo do app, à espera de Matheus. Puro.
 */
import { semAcento } from './caminhos';
import type { Ligacao } from './compendio';
import type { Resposta } from './guias/umbanda';

export type GrupoDaRoda = 'nasce' | 'gente' | 'casa' | 'caminho' | 'parte' | 'pesa';
export const GRUPOS_DA_RODA: readonly { id: GrupoDaRoda; nome: string; texto: string }[] = [
  { id: 'nasce', nome: 'Vem com você', texto: 'Chega no nascimento e fica a vida inteira.' },
  { id: 'gente', nome: 'Já foi gente', texto: 'Viveu, morreu e continua ajudando quem ficou.' },
  { id: 'casa', nome: 'Família e casa', texto: 'Cuida de quem mora junto e de quem veio antes.' },
  { id: 'caminho', nome: 'Abre o caminho', texto: 'Mora na estrada, na porta e na encruzilhada.' },
  { id: 'parte', nome: 'É parte de você', texto: 'Não é outra pessoa. É o seu lado mais alto.' },
  { id: 'pesa', nome: 'Quem pesa', texto: 'Também há histórias de quem gruda e atrapalha.' },
];

export interface QuemAcompanha {
  id: string; /** Também o nome do desenho. */ nome: string; grupo: GrupoDaRoda; /** O que a roda diz, numa frase. */ frase: string;
  /** Para o lado a lado: já foi gente, é só da pessoa, o que faz e se pode ser mau. */ ficha: readonly [gente: string, seu: string, faz: string, mau: string];
  /** Tradição e, quando ajuda, a época. */ de: string;
  quem: string; conta: string; naoE: string; naVida: string; observe: string; gestos: readonly [string, string, string]; atalho: Ligacao;
}
export const QUEM_ACOMPANHA: readonly QuemAcompanha[] = [
  { id: 'fravashi', nome: 'Fravashi', grupo: 'parte', frase: 'O seu lado que já existia antes de você nascer.', ficha: ['Não. É a essência da pessoa', 'Sim', 'Protege a pessoa e os descendentes', 'Não'], de: 'Zoroastrismo, Irã antigo',
    quem: 'A parte mais alta de cada pessoa. Existe antes do nascimento, acompanha a vida e continua depois da morte.',
    conta: 'Nos textos antigos, as fravashis são guerreiras que protegem os seus descendentes. Os últimos dias do ano são delas, e a casa recebe os que já se foram. O primeiro mês e o dia 19 de cada mês também levam o nome delas.',
    naoE: 'Não é alguém de fora que vem ajudar. É a essência da própria pessoa.',
    naVida: 'Quem veio antes ainda sustenta alguma coisa em você.', observe: 'O que você faz bem e aprendeu com alguém da família?',
    gestos: ['Perguntar uma história antiga a alguém da família', 'Arrumar a casa para o ano que vem', 'Olhar uma foto de quem veio antes de mim'], atalho: { rotulo: 'Laços', para: '/lacos' } },
  { id: 'daimon', nome: 'Daimon', grupo: 'nasce', frase: 'O aviso que diz "não faça".', ficha: ['Nas histórias mais antigas, sim', 'Em Platão, sim', 'Avisa e leva recados aos deuses', 'Pode'], de: 'Grécia antiga',
    quem: 'Um ser entre os deuses e as pessoas. Leva os pedidos para cima e traz as respostas para baixo.',
    conta: 'Hesíodo conta que as pessoas da Idade de Ouro viraram daimones que guardam os vivos. Sócrates dizia ouvir, desde criança, um sinal que só o impedia de errar e nunca mandava fazer nada. Em Platão há duas versões: numa, cada um recebe o seu daimon por sorteio; na outra, é a alma que escolhe o dela antes de nascer.',
    naoE: 'Não é demônio. Podia ser bom ou mau. O sentido só de mal veio depois, com autores cristãos.',
    naVida: 'Às vezes o melhor conselho é um "não faça".', observe: 'O que você quase fez e algo em você segurou?',
    gestos: ['Esperar um dia antes de responder aquela mensagem', 'Dizer não a uma coisa hoje', 'Escrever uma decisão e reler amanhã'], atalho: { rotulo: 'A Grécia e Roma por dentro', para: '/altar?grecia=' } },
  { id: 'bom-daimon', nome: 'O bom daimon', grupo: 'casa', frase: 'A serpente boa que guarda a casa.', ficha: ['Não', 'Não. É da casa', 'Guarda a casa e a cidade', 'Não'], de: 'Grécia e Alexandria',
    quem: 'O protetor da casa. Em grego, Agathos Daimon.',
    conta: 'No fim da refeição, bebiam-se ou derramavam-se umas gotas de vinho puro em honra dele. Em Alexandria ele aparece como serpente, guarda da cidade e das casas. A companheira dele é a Boa Sorte, Tyche.',
    naoE: 'A serpente aqui não é ameaça: é o bicho que cuida da casa.',
    naVida: 'Da mesma palavra vem "eudaimonia", a vida que vai bem.', observe: 'O que faz a sua casa ser um lugar bom?',
    gestos: ['Agradecer em voz alta no fim da refeição', 'Consertar uma coisa pequena em casa', 'Pôr a mesa com capricho hoje'], atalho: { rotulo: 'Morada', para: '/morada' } },
  { id: 'genio', nome: 'Gênio', grupo: 'nasce', frase: 'A força de vida que faz aniversário com você.', ficha: ['Não', 'Sim', 'Dá vida, gosto e sorte', 'Está na sorte boa e na má'], de: 'Roma antiga',
    quem: 'A força de vida que nasce com cada um e vai embora com ele. O das mulheres se chamava juno.',
    conta: 'O dia dele era o aniversário: bolo de mel, incenso e vinho no altar da casa. Um autor romano conta que, nesse dia, não se matava animal nenhum, para não tirar uma vida na data em que se ganhou a própria. Lugares também tinham o seu, o genius loci, muitas vezes pintado como serpente. Até a cidade de Roma tinha um.',
    naoE: 'Não é o gênio da lâmpada. Aquele é o jinn das histórias árabes, que os tradutores chamaram de gênio pela semelhança dos nomes.',
    naVida: 'Nas comédias romanas, o avarento que se nega tudo "rouba" o próprio gênio.', observe: 'Do que você gosta e tem deixado para depois?',
    gestos: ['Fazer uma coisa só porque gosto', 'Planejar o meu próximo aniversário', 'Visitar um lugar que me faz bem'], atalho: { rotulo: 'Arcádia', para: '/arcadia' } },
  { id: 'anjo-da-guarda', nome: 'Anjo da guarda', grupo: 'nasce', frase: 'Anda ao lado sem fazer alarde.', ficha: ['Não. É um anjo', 'Sim, para a Igreja Católica', 'Guarda e guia', 'Não'], de: 'Judaísmo e cristianismo',
    quem: 'Um anjo que Deus envia para guardar e guiar uma pessoa.',
    conta: 'O Salmo 91 diz que Deus manda os seus anjos guardarem você em todos os caminhos. No livro de Tobias, Rafael anda com o rapaz a viagem inteira sem dizer quem é. Para a Igreja Católica, cada fiel tem ao lado um anjo protetor, e o dia deles é 2 de outubro. Entre ortodoxos e protestantes a ideia também aparece, com diferenças.',
    naoE: 'Ele não é a alma de alguém que morreu, nem parte da pessoa. E a Igreja Católica orienta a não lhe dar nome.',
    naVida: 'Cuidar de alguém no caminho, sem fazer alarde, é uma forma de amor.', observe: 'Quem já andou ao seu lado sem você perceber?',
    gestos: ['Agradecer a quem cuidou de mim', 'Acompanhar alguém até em casa', 'Mandar mensagem para saber se a pessoa chegou bem'], atalho: { rotulo: 'Anjos', para: '/altar?compendio=anjos' } },
  { id: 'escribas', nome: 'Os que guardam e os que escrevem', grupo: 'nasce', frase: 'Uns guardam, outros anotam.', ficha: ['Não. São anjos', 'Sim', 'Guardam e anotam os atos', 'Não'], de: 'Islã',
    quem: 'Anjos que acompanham cada pessoa. Uns a guardam, pela frente e por trás. Outros dois anotam o que ela faz.',
    conta: 'O Alcorão fala dos "nobres escritores". Pela tradição, o da direita anota o bem e o da esquerda, o mal. Vários relatos contam essa história pelo lado da misericórdia: uma boa ação vale por dez, e o erro espera algumas horas pelo arrependimento antes de ser escrito.',
    naoE: 'Não se reza para eles: a oração é só para Deus. Por respeito, o desenho mostra os livros, e não os anjos.',
    naVida: 'O que se faz sem ninguém ver também conta.', observe: 'Que gesto bom de hoje ninguém viu?',
    gestos: ['Fazer um favor sem contar para ninguém', 'Pedir desculpa hoje, sem esperar', 'Escrever três coisas boas que fiz'], atalho: { rotulo: 'Meu diário', para: '/diario' } },
  { id: 'fylgja', nome: 'Fylgja', grupo: 'nasce', frase: 'Chega um pouco antes de você.', ficha: ['Não', 'Sim, e há a da família', 'Mostra o destino e o jeito', 'Assusta quando anuncia a morte'], de: 'Povos nórdicos',
    quem: 'Um ser ligado ao destino de alguém. O nome quer dizer "a que acompanha".',
    conta: 'Aparece em sonhos, como mulher ou como bicho, e o bicho combina com a pessoa: lobo, urso, águia, raposa, boi. Apesar do nome, costuma ir na frente e chegar antes dela. Há também a que segue uma família inteira.',
    naoE: 'Não é um animal que a pessoa escolhe: ele mostra como ela é. Perto da morte, conta-se que a fylgja passa a andar atrás.',
    naVida: 'A fama e o jeito da gente chegam antes de nós.', observe: 'O que as pessoas sentem quando você entra?',
    gestos: ['Chegar cinco minutos antes', 'Cumprimentar todo mundo pelo nome', 'Anotar o sonho desta noite'], atalho: { rotulo: 'Repouso', para: '/repouso' } },
  { id: 'sagrado-anjo', nome: 'Sagrado Anjo Guardião', grupo: 'parte', frase: 'O guia que o mago passa a vida procurando.', ficha: ['Não', 'Sim', 'Mostra o que a pessoa veio fazer', 'Não'], de: 'Magia cerimonial',
    quem: 'O guia que o mago busca conhecer. Vem do livro de Abramelin, atribuído a Abraão de Worms, do século XV.',
    conta: 'Mathers traduziu o livro para o inglês em 1897, e a ideia entrou na Golden Dawn. Aleister Crowley fez dela o centro da Thelema. Primeiro ele escreveu que era o "eu silencioso" de cada um. No fim da vida, disse que era um ser à parte.',
    naoE: 'Não é o anjo da guarda do catecismo, apesar do nome. O app conta a história e não ensina o rito.',
    naVida: 'Saber o que se quer de verdade pede tempo e silêncio.', observe: 'O que você faria se ninguém fosse julgar?',
    gestos: ['Ficar dez minutos sem telefone', 'Escrever o que eu quero deste ano', 'Riscar da lista o que não é meu'], atalho: { rotulo: 'A magia cerimonial por dentro', para: '/altar?cerimonial=' } },
  { id: 'qarin', nome: 'Qarin', grupo: 'nasce', frase: 'Sussurra o que não presta. Dá para não ouvir.', ficha: ['Não. Quase sempre é um jinn', 'Sim', 'Sussurra e testa', 'Costuma ser'], de: 'Islã',
    quem: 'O nome quer dizer "companheiro". Nos relatos sobre o Profeta, cada pessoa tem um ao lado, quase sempre um jinn que tenta.',
    conta: 'Uma tradição fala de dois sussurros: um puxa para o mal, e o outro, de um anjo, puxa para o bem. O qarin do próprio Profeta teria se rendido e só lhe dizia coisa boa. No folclore do Egito, ele vira quase um duplo da pessoa. No Alcorão, a palavra aparece apenas como companheiro.',
    naoE: 'Não é um anjo da guarda. E jinn não quer dizer demônio: no Islã há jinns bons e maus. O desenho mostra só a sombra.',
    naVida: 'Nem todo pensamento que passa pela cabeça precisa de resposta.', observe: 'Que desculpa volta sempre com a mesma voz?',
    gestos: ['Contar até dez antes de responder', 'Trocar uma desculpa por cinco minutos de ação', 'Escrever o pensamento que insiste e reler depois'], atalho: { rotulo: 'O Islã no Compêndio', para: '/altar?compendio=isla' } },
  { id: 'mentor', nome: 'Mentor espiritual', grupo: 'gente', frase: 'Aconselha como pai, e deixa você escolher.', ficha: ['Sim', 'Cuida de você, e pode cuidar de outros', 'Orienta, consola e dá coragem', 'Não'], de: 'Espiritismo',
    quem: 'Um espírito mais adiantado que cuida de alguém. Kardec o chama de espírito protetor ou bom gênio.',
    conta: 'Em O Livro dos Espíritos, ele cuida como um pai cuida dos filhos: mostra o bom caminho, consola e sustenta a coragem. Fica do nascimento até a morte, e muitas vezes depois dela. "Mentor" é o nome que mais se ouve hoje nos centros.',
    naoE: 'Não é o anjo da Igreja Católica, embora Kardec use também esse nome. Aqui ele já foi gente e aprendeu, como todo mundo.',
    naVida: 'Bom conselheiro ajuda a pensar. Não pensa no lugar de ninguém.', observe: 'Que conselho você já ouviu e ainda não usou?',
    gestos: ['Pedir conselho a alguém mais experiente', 'Ensinar a alguém uma coisa que sei', 'Reler um conselho que guardei'], atalho: { rotulo: 'O espiritismo no Compêndio', para: '/altar?compendio=espiritismo' } },
  { id: 'guias', nome: 'Guias', grupo: 'gente', frase: 'Chegam, conversam e vão embora.', ficha: ['Sim', 'Não. Atendem quem procura', 'Conversam, aconselham e dão passe', 'Na Umbanda, trabalham para o bem'], de: 'Umbanda',
    quem: 'Espíritos que voltam para ajudar: caboclos, pretos-velhos, crianças, malandros e outros.',
    conta: 'Eles chegam na gira, por meio de um médium. Sentam, escutam, aconselham e depois se despedem. Cada grupo tem um jeito de falar e o seu próprio canto.',
    naoE: 'Guia não é orixá. E teste nenhum diz quem é o guia de alguém: isso se descobre na casa, com o tempo.',
    naVida: 'Às vezes ajuda é uma cadeira, um café e alguém ouvindo.', observe: 'Com quem você conversa sem precisar se explicar?',
    gestos: ['Ouvir alguém sem dar conselho', 'Tomar um café com quem sabe escutar', 'Dizer obrigado a quem me aconselhou'], atalho: { rotulo: 'A Umbanda por dentro', para: '/altar?umbanda=' } },
  { id: 'santo', nome: 'Santo de devoção', grupo: 'gente', frase: 'Já viveu aqui, e por isso entende.', ficha: ['Sim', 'Não. É de todos os devotos', 'Pede a Deus por quem pede a ele', 'Não'], de: 'Catolicismo e fé do povo',
    quem: 'Alguém que viveu na Terra e, para a Igreja, está junto de Deus. Quem tem devoção pede que ele interceda.',
    conta: 'Há o santo do nome, o da cidade e o do trabalho. Santa Luzia cuida dos olhos, e Santo Antônio acha o que se perdeu. No Brasil, eles ganham festa, fita, vela e promessa.',
    naoE: 'Não é um deus. A Igreja separa honrar de adorar, e adorar é só a Deus. Muitas igrejas protestantes não pedem nada a santos.',
    naVida: 'Um exemplo de vida também acompanha.', observe: 'De quem você copiaria um jeito de viver?',
    gestos: ['Ler a história de alguém que admiro', 'Procurar com calma uma coisa que perdi', 'Cumprir uma promessa pequena que fiz'], atalho: { rotulo: 'A fé do povo no Compêndio', para: '/altar?compendio=catolica-popular' } },
  { id: 'ancestrais', nome: 'Ancestrais', grupo: 'casa', frase: 'Quem veio antes continua à mesa.', ficha: ['Sim', 'Não. São da família inteira', 'Cuidam da família e pedem lembrança', 'Podem se magoar com o esquecimento'], de: 'África, China, México e muitos povos',
    quem: 'Os mortos da família, que seguem fazendo parte dela.',
    conta: 'Em muitos povos africanos, eles levam pedidos e cuidam dos seus. Na China, as famílias limpam os túmulos na primavera. No México, o Dia dos Mortos põe na mesa a foto e a comida de que a pessoa gostava.',
    naoE: 'Honrar não é o mesmo que adorar. Em muita família, é só saudade com mesa posta.',
    naVida: 'Uma receita, um jeito de rir, um nome: muita coisa atravessa gerações.', observe: 'O que da sua família você quer levar adiante, e o que quer deixar?',
    gestos: ['Cozinhar uma receita da minha avó', 'Escrever o nome de quatro parentes antigos', 'Pôr uma foto antiga num lugar à vista'], atalho: { rotulo: 'Laços', para: '/lacos' } },
  { id: 'exu', nome: 'Exu', grupo: 'caminho', frase: 'Leva o recado e abre a porta.', ficha: ['Depende: orixá, não; guia, sim', 'Depende da casa', 'Leva recados, guarda e abre', 'Não é o diabo. Cobra o que se combina'], de: 'Candomblé, Umbanda e Quimbanda',
    quem: 'O do movimento, da palavra e da encruzilhada.',
    conta: 'No Candomblé, é um orixá, o primeiro a ser lembrado. Na Umbanda, os exus são guias que já viveram e guardam a porta. Na Quimbanda, eles estão no centro. O mesmo nome serve para figuras diferentes.',
    naoE: 'Exu não é o diabo. Essa mistura veio de missionários na África, e ainda machuca muita gente.',
    naVida: 'Recado mal dado muda tudo.', observe: 'Que conversa está parada na porta?',
    gestos: ['Dar hoje o recado que ficou parado', 'Conferir se entendi antes de responder', 'Mudar o caminho de volta para casa'], atalho: { rotulo: 'Os três Exus, na Quimbanda', para: '/altar?quimbanda=' } },
  { id: 'hermes', nome: 'Hermes', grupo: 'caminho', frase: 'Anda com quem viaja, e com quem parte.', ficha: ['Não. É um deus', 'Não. É de todos os viajantes', 'Leva recados e guia na estrada', 'Prega peças'], de: 'Grécia antiga',
    quem: 'O deus das estradas, das fronteiras e dos recados. Também leva as almas de quem morre.',
    conta: 'Na beira das estradas e nas portas ficava um pilar de pedra com a cabeça dele, a herma. Marcava o limite do lugar e protegia quem passava.',
    naoE: 'Lembra Exu, que também cuida do recado e da encruzilhada. São povos e histórias diferentes, e um não é o outro.',
    naVida: 'Toda travessia fica melhor com alguém que conhece a estrada.', observe: 'Que passagem você está atravessando agora?',
    gestos: ['Planejar a viagem que venho adiando', 'Ajudar alguém a achar um endereço', 'Arrumar a entrada da minha casa'], atalho: { rotulo: 'A Grécia e Roma por dentro', para: '/altar?grecia=' } },
  { id: 'eu-superior', nome: 'Eu Superior', grupo: 'parte', frase: 'Você, visto do alto.', ficha: ['Não é outro: é você', 'Sim', 'Vê longe e lembra o rumo', 'Não'], de: 'Teosofia e Nova Era',
    quem: 'A parte mais alta da própria pessoa.',
    conta: 'Na Teosofia, é o que continua de uma vida para a outra. A Nova Era espalhou a expressão no século XX. Muita gente chama de guia o que, nessa ideia, é ela mesma num momento de clareza.',
    naoE: 'Não é um ser de fora, e não é melhor do que o resto de você. A louça também precisa de alguém.',
    naVida: 'Com distância, muito problema muda de tamanho.', observe: 'O que você diria a um amigo na sua situação?',
    gestos: ['Escrever o conselho que eu daria a um amigo', 'Olhar o céu por dez minutos', 'Reler um texto meu de anos atrás'], atalho: { rotulo: 'A Teosofia por dentro', para: '/altar?teosofia=' } },
  { id: 'obsessor', nome: 'Espírito obsessor', grupo: 'pesa', frase: 'Insiste, porque ainda não soltou.', ficha: ['Sim', 'Não', 'Insiste e perturba', 'Age mal, e pode mudar'], de: 'Espiritismo',
    quem: 'Um espírito ainda imperfeito que insiste em influenciar alguém.',
    conta: 'Kardec fala em três graus, do incômodo simples ao domínio. Os centros cuidam com prece, estudo e conversa, também com o espírito, que precisa de ajuda. Uma dívida ou um rancor antigo costuma aparecer nessas histórias.',
    naoE: 'Não é demônio: é alguém que já viveu. E os próprios espíritas dizem que nem toda perturbação vem daí, e pedem que se procure um médico.',
    naVida: 'Rancor prende quem guarda e quem é lembrado.', observe: 'Que mágoa ainda decide coisas por você?',
    gestos: ['Escrever uma carta e não mandar', 'Deixar passar uma briga antiga', 'Marcar uma conversa com um psicólogo'], atalho: { rotulo: 'O espiritismo no Compêndio', para: '/altar?compendio=espiritismo' } },
  { id: 'encosto', nome: 'Encosto', grupo: 'pesa', frase: 'O nome que o povo dá a um peso sem nome.', ficha: ['Sim, na fala do povo', 'Não', 'Gruda e cansa', 'Às vezes só está perdido'], de: 'Fala do povo, no Brasil',
    quem: 'Um morto perdido que gruda em alguém e pesa.',
    conta: 'A palavra é comum na Umbanda e na conversa de todo dia. Em igrejas neopentecostais ela ganhou outro uso: virou nome para as próprias entidades das religiões de terreiro.',
    naoE: 'Orixá, guia e Exu não são encosto, e chamar assim ofende. E ninguém descobre isso por um aplicativo.',
    naVida: 'Muitas vezes o que pesa tem nome: luto, dívida, sono ruim, solidão.', observe: 'Se esse peso tivesse um nome comum, qual seria?',
    gestos: ['Contar a alguém o que está pesando', 'Marcar a consulta que venho adiando', 'Dormir uma hora mais cedo'], atalho: { rotulo: 'A Umbanda por dentro', para: '/altar?umbanda=' } },
  { id: 'dibuk', nome: 'Dibuk', grupo: 'pesa', frase: 'A alma que se agarra, e que virou teatro.', ficha: ['Sim', 'Não', 'Entra em alguém até resolver algo', 'Sim, nas histórias'], de: 'Judaísmo, Galileia e Leste Europeu',
    quem: 'A alma de um morto que se agarra a um vivo. O nome vem de "grudar", em hebraico.',
    conta: 'Os relatos aparecem no século XVI, em volta da cidade de Safed. A fama veio do palco: a peça O Dibuk, de An-Ski, é de 1920 e virou filme em 1937.',
    naoE: 'Não é demônio. E existe o contrário, o ibur: uma alma justa que se junta a alguém para ajudar. Conta-se que um rabino famoso mandou uma pessoa "possuída" procurar um psiquiatra.',
    naVida: 'Assunto sem fim costuma voltar por outra porta.', observe: 'Que assunto você diz que acabou, e não acabou?',
    gestos: ['Terminar uma conversa que ficou pela metade', 'Assistir a uma peça de teatro', 'Devolver uma coisa que não é minha'], atalho: { rotulo: 'O judaísmo no Compêndio', para: '/altar?compendio=judaismo' } },
  { id: 'famintos', nome: 'Espíritos famintos', grupo: 'pesa', frase: 'Uma fome que comida nenhuma mata.', ficha: ['Quase sempre, sim', 'Não', 'Vagam com fome', 'Sofrem mais do que fazem mal'], de: 'Budismo e religião chinesa',
    quem: 'Seres com uma fome que nunca passa.',
    conta: 'Vêm do desejo sem fim, ou do abandono: gente que morreu sem ter quem lembrasse dela. Em festas do sétimo mês lunar, famílias deixam comida para eles e soltam lanternas na água.',
    naoE: 'Não são inimigos. A resposta não é expulsar: é dar de comer, com pena.',
    naVida: 'Tem fome que não é de comida.', observe: 'O que você busca de novo e de novo, e não te enche?',
    gestos: ['Doar um alimento', 'Comer uma refeição sem tela', 'Lembrar em voz alta de alguém que se foi'], atalho: { rotulo: 'O Budismo por dentro', para: '/altar?budismo=' } },
];

/** Onde fica cada luz da roda, em cem partes do desenho. Quem é parte da pessoa fica perto dela; quem pesa, embaixo. */
export const LUZES: Readonly<Record<string, readonly [x: number, y: number]>> = {
  famintos: [50, 93.3], dibuk: [32.7, 89.3], encosto: [19.9, 79.6], obsessor: [12.1, 67.2], 'bom-daimon': [8.9, 53.7], ancestrais: [10, 40], daimon: [15.4, 27], genio: [25.6, 15.6], fylgja: [41, 8.3], 'anjo-da-guarda': [59, 8.3], escribas: [74.4, 15.6], qarin: [84.6, 27], mentor: [90, 40], guias: [91.1, 53.7], santo: [87.9, 67.2], exu: [80.1, 79.6], hermes: [67.3, 89.3], fravashi: [28, 41], 'eu-superior': [50, 24.5], 'sagrado-anjo': [72, 41],
};
export const companhia = (id: string | null | undefined) => QUEM_ACOMPANHA.find(item => item.id === id);
export const doGrupo = (grupo: GrupoDaRoda) => QUEM_ACOMPANHA.filter(item => item.grupo === grupo);

/** As perguntas que separam um do outro, na ordem da `ficha`. */
export const PERGUNTAS_DO_LADO = ['Já foi gente?', 'É só seu?', 'O que faz', 'Pode ser mau?'] as const;
/** Pares que muita gente confunde. */
export const PARES: readonly { nome: string; par: readonly [string, string] }[] = [
  { nome: 'Anjo e mentor', par: ['anjo-da-guarda', 'mentor'] }, { nome: 'Mentor e guias', par: ['mentor', 'guias'] }, { nome: 'Exu e Hermes', par: ['exu', 'hermes'] }, { nome: 'Daimon e qarin', par: ['daimon', 'qarin'] }, { nome: 'Obsessor e encosto', par: ['obsessor', 'encosto'] },
];

/** Quando algo pesa: o que o app responde. Nunca diz que alguém tem um encosto. */
export const SE_PESA: readonly Resposta[] = [
  { id: 'sera', nome: 'Será que estou com encosto?', texto: 'O app não diz, e ninguém deveria dizer por mensagem. Cansaço, tristeza, azar e sono ruim têm muitas causas. Comece por um médico, um psicólogo ou o posto de saúde. A sua fé pode ir junto, sem ficar no lugar do cuidado.' },
  { id: 'voz', nome: 'Ouço uma voz, ou vejo vultos', texto: 'Conte a alguém de confiança e procure um serviço de saúde, sem vergonha. Se a voz manda você se machucar ou machucar alguém, é urgente: ligue 192. O 188 conversa de graça, a qualquer hora.' },
  { id: 'cobraram', nome: 'Cobraram para tirar', marca: 'Cuidado: golpe', texto: 'Medo, pressa e preço alto juntos são sinal de golpe. Não pague mais, guarde as conversas e procure a polícia. Casa séria não ameaça.' },
  { id: 'ofensa', nome: 'Disseram que a minha religião é encosto', texto: 'Isso é ofensa, e ataque à fé de alguém é crime no Brasil. O Disque 100 recebe a denúncia de graça.' },
];

/** Como uma palavra virou outra. */
export const DE_DAIMON_A_DEMONIO: readonly { quando: string; texto: string }[] = [
  { quando: 'Homero', texto: 'Daimon é um deus, ou uma força divina que a pessoa sente e não sabe de quem vem.' },
  { quando: 'Hesíodo', texto: 'São os mortos da Idade de Ouro, que guardam os vivos sem ser vistos.' },
  { quando: 'Platão', texto: 'É quem fica no meio do caminho. O próprio Amor é um grande daimon.' },
  { quando: 'Depois de Platão', texto: 'Os gregos passam a separar os bons dos maus.' },
  { quando: 'Autores cristãos', texto: 'A palavra fica só com os maus. Daí vem "demônio". O lado bom passa a ser do anjo da guarda.' },
];

export const TEXTOS_DA_GUARDA = {
  abertura: 'Muitos povos contam que ninguém anda sozinho. Cada um deu um nome a essa companhia.',
  roda: 'Você está no meio. Toque numa luz, ou acenda um grupo inteiro.',
  convite: 'Vinte luzes, de muitos povos.',
  lado: 'Escolha dois e veja no que combinam e no que não.',
  pesa: 'O app conta as histórias, e não diz que alguém tem um encosto.',
  poema: 'Um poema muito conhecido em inglês, atribuído a Rumi, poeta persa do século XIII, convida a entrar numa comunidade do espírito. E a fechar os dois olhos para enxergar com o outro olho.',
  poemaDeOnde: 'É uma versão livre de Coleman Barks, e não achamos o original para comparar. O poema não fala em chamar espíritos: dá para ler como a roda de quem busca junto.',
  deOnde: 'As perguntas e os gestos são do app, em rascunho. Falta a leitura de gente de cada tradição. Ler aqui não vale pontos.',
  parentes: 'São ideias parentes, não a mesma coisa. A magia moderna juntou várias numa só, e por isso é comum ver os nomes misturados.',
  aviso: 'Esta página conta histórias e não ensina a chamar ninguém. Se uma voz manda em você, assusta ou não passa, procure um profissional de saúde.',
} as const;

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const FONTES_DA_GUARDA = [
  wiki('Daimon', 'Daimon'), { nome: 'Platão, Apologia de Sócrates', url: 'https://www.gutenberg.org/ebooks/1656' }, { nome: 'Platão, O Banquete', url: 'https://www.gutenberg.org/ebooks/1600' }, { nome: 'Platão, Fédon', url: 'https://www.gutenberg.org/ebooks/1658' }, { nome: 'Platão, A República, livro X', url: 'https://www.gutenberg.org/ebooks/1497' },
  wiki('Agathos Daimon', 'Agathodaemon'), wiki('Gênio romano', 'Genius_(mythology)'), wiki('Juno', 'Juno_(mythology)'), wiki('Genius loci', 'Genius_loci'), wiki('Fravashi', 'Fravashi'), wiki('Anjo da guarda', 'Guardian_angel'),
  { nome: 'Catecismo da Igreja Católica, 336', url: 'https://www.vatican.va/archive/cathechism_po/index_new/p1s2c1_198-421_po.html' }, wiki('Os nobres escritores', 'Kiraman_Katibin'), wiki('Fylgja', 'Fylgja'),
  wiki('Qarin', 'Qareen'), { nome: 'O Livro dos Espíritos, perguntas 489 a 492', url: 'https://projetos.uel.br/bibliotecacomum/bc-texto/obras/ph000028.pdf' }, wiki('Obsessão, no espiritismo', 'Obsession_(Spiritism)'), { nome: 'Obsessão e cuidado médico (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/Obsess%C3%A3o_(espiritismo)' },
  { nome: 'O uso de "encosto" em igrejas neopentecostais (UFES)', url: 'https://sappg.ufes.br/tese_drupal//tese_9404_Texto%20de%20disserta%E7ao%20Hevellyn%20Cruz%20em%2005.02.16.pdf' }, { nome: '"Encosto" na Umbanda, em Fortaleza (tese, em inglês)', url: 'https://voljournals.utk.edu/utk_graddiss/4072' },
  wiki('Dibuk', 'Dybbuk'), wiki('Espíritos famintos', 'Hungry_ghost'), wiki('Culto aos ancestrais', 'Veneration_of_the_dead'), wiki('Hermes', 'Hermes'), wiki('Eu Superior', 'Higher_self'), wiki('Exu', 'Eshu'), wiki('Umbanda', 'Umbanda'), wiki('Santo padroeiro', 'Patron_saint'),
  { nome: '"A Community of the Spirit", na versão de Coleman Barks', url: 'https://www.ayearofbeinghere.com/2015/09/jalal-ad-din-muhammad-rumi-community-of.html' },
] as const;

/** Exu e os guias usam o desenho da página de cada um. */
const DE_OUTRA: Readonly<Record<string, string>> = { exu: 'candomble/cenas/exu', guias: 'umbanda/cenas/gira-chegada' };
export const desenhoDaGuarda = (id: string) => `/compendio/${DE_OUTRA[id] ?? `guarda/cenas/${id}`}.webp`;
/** Para a busca do Compêndio: pelo nome, a partir de três letras. */
export function buscarQuemAcompanha(busca: string): readonly QuemAcompanha[] {
  const alvo = semAcento(busca.trim());
  return alvo.length < 3 ? [] : QUEM_ACOMPANHA.filter(item => semAcento(item.nome).includes(alvo));
}
