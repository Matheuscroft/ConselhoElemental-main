/**
 * Os 56 arcanos menores: o que se vê na carta de 1909 e o texto no sentido normal. Escritos para o app (ADR-014),
 * em tom de reflexão e sem previsão. EM REVISÃO. Os textos invertidos próprios são da fase 2: até lá vale a
 * explicação geral de `textos.ts`.
 */
export interface TextoDoMenor { simbolos: readonly string[]; normal: string }

export const TEXTOS_DOS_MENORES: Record<string, TextoDoMenor> = {
  // Paus, Fogo
  'paus-01': {
    simbolos: ['a mão que sai da nuvem', 'o bastão com brotos', 'o castelo ao longe'],
    normal: 'Pode falar de uma faísca: uma ideia ou vontade que aparece com energia própria. Ainda é broto e pede um gesto concreto. O que você faria nos próximos dias para ela não esfriar?',
  },
  'paus-02': {
    simbolos: ['o globo na mão', 'a muralha', 'o mar no horizonte'],
    normal: 'Pode falar do momento entre ter um lugar seguro e querer mais mundo. Planejar é bom até virar desculpa para ficar. O que falta saber antes de dar o primeiro passo?',
  },
  'paus-03': {
    simbolos: ['a figura de costas', 'os navios', 'os três bastões fincados'],
    normal: 'Pode falar de algo que já partiu e ainda não voltou: o esforço foi feito e agora se espera olhando longe. O que dá para preparar em terra enquanto os navios navegam?',
  },
  'paus-04': {
    simbolos: ['a guirlanda entre os bastões', 'os buquês erguidos', 'o castelo com gente'],
    normal: 'Pode falar de uma pausa para celebrar e de um lugar onde se é bem recebido. Marcar uma etapa dá fôlego para a seguinte. Com quem você quer dividir essa conquista?',
  },
  'paus-05': {
    simbolos: ['os cinco bastões cruzados', 'as roupas diferentes', 'o chão irregular'],
    normal: 'Pode falar de muita energia sem combinação: opiniões que se chocam, gente disputando espaço. O atrito também afia ideias. Isso é briga, jogo ou só falta de escuta?',
  },
  'paus-06': {
    simbolos: ['a coroa de louros', 'o cavalo', 'as pessoas ao lado'],
    normal: 'Pode falar de receber reconhecimento por algo feito, e de aceitar isso sem se diminuir. A vitória raramente é de um só. Quem caminhou ao seu lado até aqui?',
  },
  'paus-07': {
    simbolos: ['a posição no alto', 'os seis bastões que vêm de baixo', 'os calçados trocados'],
    normal: 'Pode falar de defender uma posição quando vem pressão de vários lados. A firmeza cansa, então vale escolher a causa. Isso ainda merece a sua defesa, ou virou só teimosia?',
  },
  'paus-08': {
    simbolos: ['os oito bastões no ar', 'o céu limpo', 'o rio e a colina'],
    normal: 'Pode falar de coisas que andam depressa: mensagens, decisões, encontros que se encadeiam. Com velocidade, a mira importa mais. O que precisa estar definido antes de soltar?',
  },
  'paus-09': {
    simbolos: ['a faixa na cabeça', 'o bastão que apoia', 'a fileira atrás'],
    normal: 'Pode falar de quem já levou alguns golpes e continua de pé, em guarda. A cautela tem história. O perigo ainda está aí, ou o corpo só não soube que já passou?',
  },
  'paus-10': {
    simbolos: ['os dez bastões nos braços', 'as costas curvadas', 'a casa já perto'],
    normal: 'Pode falar de carregar mais do que cabe nos braços, muitas vezes por escolha própria. O peso tapa a vista do caminho. O que aí é mesmo seu, e o que pode ser dividido ou deixado?',
  },
  'paus-11': {
    simbolos: ['o olhar na ponta do bastão', 'a túnica com salamandras', 'o deserto'],
    normal: 'Pode falar do entusiasmo de quem descobre algo e quer contar logo. Ainda não é domínio, é encanto, e isso tem valor. O que você exploraria sem a obrigação de fazer bem feito?',
  },
  'paus-12': {
    simbolos: ['o cavalo empinado', 'as plumas', 'a túnica com salamandras'],
    normal: 'Pode falar de partir com paixão, às vezes antes de ver o mapa. Essa energia abre portas e também deixa coisas pela metade. Para onde ela está correndo, e o que ficou para trás?',
  },
  'paus-13': {
    simbolos: ['o girassol', 'o gato preto', 'os leões do trono'],
    normal: 'Pode falar de um calor que anima quem está em volta, com segurança e sem pedir licença. A presença também se alimenta de algo. O que mantém aceso o seu próprio fogo?',
  },
  'paus-14': {
    simbolos: ['o bastão com brotos', 'a salamandra ao lado do trono', 'os leões no encosto'],
    normal: 'Pode falar de conduzir com visão: enxergar longe, convidar os outros e assumir a frente. Liderar inclui deixar o outro fazer do jeito dele. Que ideia pede a sua mão firme agora?',
  },

  // Copas, Água
  'copas-01': {
    simbolos: ['a taça que transborda', 'a pomba', 'as flores na água'],
    normal: 'Pode falar de um sentimento que se abre: carinho, perdão, vontade de se aproximar. Primeiro enche, depois alcança os outros. O que está pedindo para ser sentido sem explicação?',
  },
  'copas-02': {
    simbolos: ['as duas taças oferecidas', 'o leão alado', 'a casa ao fundo'],
    normal: 'Pode falar de um encontro em que os dois lados dão e recebem: amor, amizade ou parceria. A troca precisa ser vista pelos dois. O que você tem oferecido, e o que tem conseguido receber?',
  },
  'copas-03': {
    simbolos: ['o brinde', 'as três que dançam', 'os frutos no chão'],
    normal: 'Pode falar da alegria que existe porque é dividida: amizades, festas, gente que torce junto. Faz bem lembrar quem está por perto. Que encontro você vem adiando sem motivo?',
  },
  'copas-04': {
    simbolos: ['os braços cruzados', 'a taça oferecida pela nuvem', 'a sombra da árvore'],
    normal: 'Pode falar de um momento sem apetite, em que nada do que se oferece parece servir. Pode ser recolhimento ou pode ser hábito de recusar. O que está sendo oferecido que você ainda não olhou?',
  },
  'copas-05': {
    simbolos: ['as três taças caídas', 'as duas que ficaram de pé', 'a ponte'],
    normal: 'Pode falar de uma perda que ocupa toda a vista. A tristeza tem o seu tempo e não precisa de pressa. Quando der para se virar, o que ainda está de pé atrás de você?',
  },
  'copas-06': {
    simbolos: ['as taças com flores', 'as crianças', 'o pátio antigo'],
    normal: 'Pode falar da memória e do que ela guarda de doce: um lugar, um gesto, alguém de antes. O passado acolhe, mas não cabe inteiro no presente. O que dele você quer trazer para hoje?',
  },
  'copas-07': {
    simbolos: ['as taças nas nuvens', 'a figura velada', 'o castelo e as joias'],
    normal: 'Pode falar de muitas possibilidades bonitas ao mesmo tempo, algumas reais e outras só brilho. Sonhar ajuda, e escolher dá forma. Qual delas continua boa depois que o encanto passa?',
  },
  'copas-08': {
    simbolos: ['a figura que se afasta', 'as taças empilhadas', 'a lua'],
    normal: 'Pode falar de deixar algo que não está errado, mas já não basta. Partir assim dá trabalho de explicar, até para si. O que você procura que não coube no que construiu?',
  },
  'copas-09': {
    simbolos: ['as nove taças em arco', 'os braços cruzados', 'o banco'],
    normal: 'Pode falar do gosto de estar satisfeito: conforto, desejo atendido, um prazer simples. Aproveitar também se aprende. Esse contentamento pede ser dividido, ou só vivido com calma?',
  },
  'copas-10': {
    simbolos: ['o arco-íris de taças', 'o casal de braços abertos', 'as crianças que dançam'],
    normal: 'Pode falar de uma paz feita de vínculos: sentir que se tem um lugar com outras pessoas. Não precisa ser perfeita para valer. Que gesto de hoje alimenta o lar que você quer ter?',
  },
  'copas-11': {
    simbolos: ['o peixe que sai da taça', 'o mar', 'a túnica florida'],
    normal: 'Pode falar de um sentimento inesperado, que aparece quase como brincadeira. A sensibilidade conversa por imagens. O que surpreendeu você nos últimos dias e merecia mais atenção?',
  },
  'copas-12': {
    simbolos: ['o cavalo em passo calmo', 'a taça à frente', 'o elmo com asas'],
    normal: 'Pode falar de ir ao encontro de alguém ou de um ideal com o coração na mão. O gesto é bonito, e a vida comum vem depois dele. O convite é para a pessoa real ou para a imagem dela?',
  },
  'copas-13': {
    simbolos: ['a taça fechada e trabalhada', 'o trono à beira-mar', 'as pedras na praia'],
    normal: 'Pode falar de uma escuta funda, que percebe o que não foi dito. Sentir com o outro não é sentir no lugar dele. Que emoção aí é sua, e qual você está guardando por alguém?',
  },
  'copas-14': {
    simbolos: ['o trono sobre o mar agitado', 'o colar com o peixe', 'o navio ao fundo'],
    normal: 'Pode falar de acolher emoções fortes sem se deixar levar nem fingir que não existem. A calma de fora precisa combinar com a de dentro. O que se move embaixo dessa superfície tranquila?',
  },

  // Espadas, Ar
  'espadas-01': {
    simbolos: ['a espada erguida', 'a coroa na ponta', 'as montanhas'],
    normal: 'Pode falar de uma clareza que corta a confusão: a palavra certa, a verdade simples. Uma lâmina serve para abrir e também para ferir. Como dizer isso com precisão e com cuidado?',
  },
  'espadas-02': {
    simbolos: ['a venda nos olhos', 'as espadas cruzadas', 'a lua sobre o mar'],
    normal: 'Pode falar de um impasse mantido com esforço: não olhar para não ter que escolher. A trégua protege por um tempo. Que informação você já tem e ainda não quis considerar?',
  },
  'espadas-03': {
    simbolos: ['o coração atravessado', 'as nuvens', 'a chuva'],
    normal: 'Pode falar de uma dor que tem nome: uma palavra, uma ausência, uma decepção. Reconhecer que doeu não é fraqueza. Quem poderia ouvir isso sem tentar consertar depressa?',
  },
  'espadas-04': {
    simbolos: ['a figura em repouso', 'as mãos unidas', 'o vitral'],
    normal: 'Pode falar de parar de lutar por um tempo. Descansar a cabeça também faz parte do trabalho. Que assunto pode esperar até amanhã sem que nada se perca?',
  },
  'espadas-05': {
    simbolos: ['as espadas recolhidas', 'os dois que se afastam', 'o céu rasgado'],
    normal: 'Pode falar de ganhar a discussão e perder a conversa. Todo conflito deixa uma conta, até para quem fica com as espadas. O que importa mais aqui: ter razão ou continuar junto?',
  },
  'espadas-06': {
    simbolos: ['o barco', 'as figuras cobertas', 'a água lisa adiante'],
    normal: 'Pode falar de uma travessia: sair de um lugar difícil sem ter chegado ainda ao outro. Algumas coisas vão junto no barco. O que você precisa carregar, e o que já pode ficar na margem?',
  },
  'espadas-07': {
    simbolos: ['as cinco espadas levadas', 'as duas que ficaram', 'as tendas'],
    normal: 'Pode falar de resolver pela lateral: estratégia, discrição ou alguma coisa não dita. Às vezes é esperteza, às vezes é fuga. Como você contaria isso a quem confia em você?',
  },
  'espadas-08': {
    simbolos: ['a venda e as amarras frouxas', 'as espadas em volta', 'o caminho aberto à frente'],
    normal: 'Pode falar de se sentir sem saída quando parte da cerca é feita de medo. Na imagem, há um vão entre as espadas. Que movimento, por menor que seja, ainda está ao seu alcance?',
  },
  'espadas-09': {
    simbolos: ['as mãos no rosto', 'as espadas na parede', 'a colcha com rosas'],
    normal: 'Pode falar da preocupação que cresce de madrugada, quando tudo parece maior. A angústia é real, mesmo quando exagera. O que muda se você contar isso a alguém ou puser no papel?',
  },
  'espadas-10': {
    simbolos: ['a figura no chão', 'o céu escuro', 'a faixa de amanhecer'],
    normal: 'A imagem é dura e não anuncia tragédia. Pode falar de chegar ao limite: um esgotamento, uma história que não tem mais como seguir assim. No horizonte já clareia. O que você pode parar de sustentar?',
  },
  'espadas-11': {
    simbolos: ['a espada nas duas mãos', 'o vento', 'os pássaros'],
    normal: 'Pode falar de uma mente alerta, cheia de perguntas e pronta para responder. A curiosidade ajuda mais do que a suspeita. O que você quer entender de verdade, antes de rebater?',
  },
  'espadas-12': {
    simbolos: ['o galope', 'a espada em riste', 'as árvores ao vento'],
    normal: 'Pode falar de ir direto ao ponto, com pressa e convicção. A franqueza economiza tempo e às vezes passa por cima. O que se perde se essa resposta esperar uma hora?',
  },
  'espadas-13': {
    simbolos: ['a espada reta', 'a mão estendida', 'as borboletas no trono'],
    normal: 'Pode falar de uma lucidez que veio da experiência: ver sem enfeite e dizer com respeito. O limite claro também é cuidado. O que precisa ser dito sem rodeio e sem dureza?',
  },
  'espadas-14': {
    simbolos: ['o olhar de frente', 'a espada levemente inclinada', 'as borboletas no encosto'],
    normal: 'Pode falar de decidir com critério: ouvir, pesar, dar razões. A distância ajuda a pensar e pode esfriar demais. Que princípio guia essa decisão, e quem é afetado por ela?',
  },

  // Ouros, Terra
  'ouros-01': {
    simbolos: ['a moeda na mão', 'o jardim de lírios', 'o arco que abre para as montanhas'],
    normal: 'Pode falar de uma semente concreta: uma oportunidade, um recurso, um começo que dá para tocar. Ela só cresce se for plantada em algum lugar. Qual é o primeiro cuidado prático?',
  },
  'ouros-02': {
    simbolos: ['as duas moedas no laço', 'os navios nas ondas', 'o passo de dança'],
    normal: 'Pode falar de equilibrar várias demandas com jogo de cintura. Enquanto há ritmo, parece dança; sem pausa, vira malabarismo. O que pode sair do ar esta semana sem cair?',
  },
  'ouros-03': {
    simbolos: ['quem esculpe no banco', 'a planta do projeto', 'o arco de pedra'],
    normal: 'Pode falar de um trabalho feito a várias mãos, em que cada saber faz falta. Mostrar o que ainda não está pronto ajuda a melhorar. De quem seria bom ouvir uma opinião agora?',
  },
  'ouros-04': {
    simbolos: ['a moeda abraçada', 'as moedas sob os pés', 'a cidade atrás'],
    normal: 'Pode falar de guardar para sentir segurança. Proteger o que se tem faz sentido, até a mão não conseguir abrir. O que você teme perder, e quanto custa segurar tão firme?',
  },
  'ouros-05': {
    simbolos: ['a neve', 'o vitral aceso', 'os dois que caminham juntos'],
    normal: 'Pode falar de se sentir do lado de fora, com falta de algo importante. Pedir ajuda é difícil quando se está com frio. Que porta iluminada está por perto e você ainda não tentou?',
  },
  'ouros-06': {
    simbolos: ['a balança', 'as moedas oferecidas', 'as mãos que recebem'],
    normal: 'Pode falar de dar e receber, e do equilíbrio de poder que existe nisso. A generosidade deixa o outro de pé. Hoje você está de que lado da balança, e como se sente aí?',
  },
  'ouros-07': {
    simbolos: ['o apoio na enxada', 'as moedas na planta', 'a pausa no trabalho'],
    normal: 'Pode falar de parar para olhar o que cresceu até aqui. Nem tudo que demora está errado, e nem tudo que custou precisa continuar. Vale regar mais, podar ou mudar de canteiro?',
  },
  'ouros-08': {
    simbolos: ['o martelo e o cinzel', 'as moedas prontas', 'a cidade ao longe'],
    normal: 'Pode falar de melhorar repetindo: uma peça, depois outra, com atenção. O ofício se faz no dia comum. Que habilidade está pedindo prática, mais do que talento?',
  },
  'ouros-09': {
    simbolos: ['o falcão na mão', 'o vinhedo', 'o caracol'],
    normal: 'Pode falar de desfrutar o que se construiu, na própria companhia e sem pressa. A autonomia tem gosto bom. O que, na sua vida, já está maduro e você ainda não parou para saborear?',
  },
  'ouros-10': {
    simbolos: ['o ancião com os cães', 'o casal sob o arco', 'a criança'],
    normal: 'Pode falar do que atravessa gerações: casa, costumes, aquilo que se recebe e se passa adiante. Nem toda herança é feita de coisas. O que você gostaria que continuasse depois de você?',
  },
  'ouros-11': {
    simbolos: ['a moeda erguida', 'o campo florido', 'a terra arada'],
    normal: 'Pode falar do interesse sério de quem começa a aprender algo útil. O olhar está inteiro no que tem nas mãos. Que estudo ou projeto merece um horário fixo na sua semana?',
  },
  'ouros-12': {
    simbolos: ['o cavalo parado', 'o campo arado', 'a moeda à frente'],
    normal: 'Pode falar de constância: fazer o que foi combinado, no passo que dá para manter. Parece lento e costuma chegar. A sua rotina está sustentando você, ou só se repetindo?',
  },
  'ouros-13': {
    simbolos: ['a moeda no colo', 'o coelho', 'o arco de rosas'],
    normal: 'Pode falar de cuidar pelo concreto: comida, casa, corpo, tempo bem usado. O conforto também é uma forma de afeto. Que cuidado simples tem faltado a você?',
  },
  'ouros-14': {
    simbolos: ['o manto de videiras', 'os touros do trono', 'o castelo'],
    normal: 'Pode falar de solidez construída com paciência, e de poder oferecer segurança a outros. O que foi juntado ganha sentido no uso. Para que serve, hoje, tudo o que você já sustenta?',
  },
};
