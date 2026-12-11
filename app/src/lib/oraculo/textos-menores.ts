/**
 * Os 56 arcanos menores: o que se vê na carta de 1909 e o texto nos dois sentidos. Escritos para o app (ADR-014),
 * em tom de reflexão e sem previsão. EM REVISÃO. Os invertidos entraram na fase 2.
 */
export interface TextoDoMenor { simbolos: readonly string[]; normal: string; invertida: string }

export const TEXTOS_DOS_MENORES: Record<string, TextoDoMenor> = {
  // Paus, Fogo
  'paus-01': {
    simbolos: ['a mão que sai da nuvem', 'o bastão com brotos', 'o castelo ao longe'],
    normal: 'Pode falar de uma faísca: uma ideia ou vontade que aparece com energia própria. Ainda é broto e pede um gesto concreto. O que você faria nos próximos dias para ela não esfriar?',
    invertida: 'A faísca pode estar demorando a pegar, ou queimando rápido demais sem chegar a lugar nenhum. Às vezes falta lenha, às vezes falta direção. O que essa vontade precisa para durar mais que um dia?',
  },
  'paus-02': {
    simbolos: ['o globo na mão', 'a muralha', 'o mar no horizonte'],
    normal: 'Pode falar do momento entre ter um lugar seguro e querer mais mundo. Planejar é bom até virar desculpa para ficar. O que falta saber antes de dar o primeiro passo?',
    invertida: 'O plano pode ter virado muro: tanto mundo para escolher que nenhum caminho sai do papel. Ou o lugar seguro ficou pequeno e ninguém admitiu ainda. O que você espera saber que só se descobre indo?',
  },
  'paus-03': {
    simbolos: ['a figura de costas', 'os navios', 'os três bastões fincados'],
    normal: 'Pode falar de algo que já partiu e ainda não voltou: o esforço foi feito e agora se espera olhando longe. O que dá para preparar em terra enquanto os navios navegam?',
    invertida: 'A espera pode estar ficando longa, ou o olhar tão preso no horizonte que esquece o que pede cuidado em terra. Nem todo navio volta do jeito planejado. O que você faria se este demorasse mais?',
  },
  'paus-04': {
    simbolos: ['a guirlanda entre os bastões', 'os buquês erguidos', 'o castelo com gente'],
    normal: 'Pode falar de uma pausa para celebrar e de um lugar onde se é bem recebido. Marcar uma etapa dá fôlego para a seguinte. Com quem você quer dividir essa conquista?',
    invertida: 'A celebração pode estar sendo adiada até tudo ficar perfeito, ou o lar pode parecer menos acolhedor do que já foi. Também dá para festejar com pouca gente. O que faria você se sentir em casa de novo?',
  },
  'paus-05': {
    simbolos: ['os cinco bastões cruzados', 'as roupas diferentes', 'o chão irregular'],
    normal: 'Pode falar de muita energia sem combinação: opiniões que se chocam, gente disputando espaço. O atrito também afia ideias. Isso é briga, jogo ou só falta de escuta?',
    invertida: 'A disputa pode ter ido para dentro: vozes que discutem na sua cabeça, ou um atrito que todos fingem não ver. Evitar o choque nem sempre traz paz. Que conversa franca deixaria o ar mais leve?',
  },
  'paus-06': {
    simbolos: ['a coroa de louros', 'o cavalo', 'as pessoas ao lado'],
    normal: 'Pode falar de receber reconhecimento por algo feito, e de aceitar isso sem se diminuir. A vitória raramente é de um só. Quem caminhou ao seu lado até aqui?',
    invertida: 'O reconhecimento pode estar demorando, ou pesando demais no quanto você se dá valor. Aplauso de fora não substitui o próprio olhar. Do que você se orgulha, mesmo que ninguém tenha visto?',
  },
  'paus-07': {
    simbolos: ['a posição no alto', 'os seis bastões que vêm de baixo', 'os calçados trocados'],
    normal: 'Pode falar de defender uma posição quando vem pressão de vários lados. A firmeza cansa, então vale escolher a causa. Isso ainda merece a sua defesa, ou virou só teimosia?',
    invertida: 'A defesa pode estar cansando mais do que protegendo, ou a pressão pode ter vencido antes da hora. Ceder nem sempre é perder. Que parte da sua posição você manteria mesmo sem apoio?',
  },
  'paus-08': {
    simbolos: ['os oito bastões no ar', 'o céu limpo', 'o rio e a colina'],
    normal: 'Pode falar de coisas que andam depressa: mensagens, decisões, encontros que se encadeiam. Com velocidade, a mira importa mais. O que precisa estar definido antes de soltar?',
    invertida: 'O ritmo pode ter travado, com mensagens que não chegam e planos parados no ar, ou acelerado a ponto de atropelar. Nem toda demora é sinal contrário. O que você faz enquanto as coisas não andam?',
  },
  'paus-09': {
    simbolos: ['a faixa na cabeça', 'o bastão que apoia', 'a fileira atrás'],
    normal: 'Pode falar de quem já levou alguns golpes e continua de pé, em guarda. A cautela tem história. O perigo ainda está aí, ou o corpo só não soube que já passou?',
    invertida: 'A guarda pode estar alta demais para deixar alguém chegar perto, ou baixa demais por puro cansaço. Resistir tem limite. De quem você aceitaria ajuda para descansar um pouco?',
  },
  'paus-10': {
    simbolos: ['os dez bastões nos braços', 'as costas curvadas', 'a casa já perto'],
    normal: 'Pode falar de carregar mais do que cabe nos braços, muitas vezes por escolha própria. O peso tapa a vista do caminho. O que aí é mesmo seu, e o que pode ser dividido ou deixado?',
    invertida: 'O peso pode estar começando a sair dos braços, ou sendo carregado por hábito, sem que ninguém tenha pedido. Largar dá culpa e alívio ao mesmo tempo. O que você soltaria se ninguém fosse cobrar?',
  },
  'paus-11': {
    simbolos: ['o olhar na ponta do bastão', 'a túnica com salamandras', 'o deserto'],
    normal: 'Pode falar do entusiasmo de quem descobre algo e quer contar logo. Ainda não é domínio, é encanto, e isso tem valor. O que você exploraria sem a obrigação de fazer bem feito?',
    invertida: 'O entusiasmo pode estar escondido por vergonha de começar do zero, ou espalhado em tantas novidades que nenhuma fica. A curiosidade também pede constância. Que descoberta você deixou de lado cedo demais?',
  },
  'paus-12': {
    simbolos: ['o cavalo empinado', 'as plumas', 'a túnica com salamandras'],
    normal: 'Pode falar de partir com paixão, às vezes antes de ver o mapa. Essa energia abre portas e também deixa coisas pela metade. Para onde ela está correndo, e o que ficou para trás?',
    invertida: 'A paixão pode ter virado pressa, ou esfriado antes de chegar a algum lugar. Correr sem rumo e não sair do lugar cansam parecido. Para onde essa energia iria com um pouco de paciência?',
  },
  'paus-13': {
    simbolos: ['o girassol', 'o gato preto', 'os leões do trono'],
    normal: 'Pode falar de um calor que anima quem está em volta, com segurança e sem pedir licença. A presença também se alimenta de algo. O que mantém aceso o seu próprio fogo?',
    invertida: 'O calor pode estar baixo, aceso só para os outros, ou alto demais, ocupando o espaço de quem está em volta. A confiança também sabe dar a vez. O que reacende o seu fogo quando ninguém está olhando?',
  },
  'paus-14': {
    simbolos: ['o bastão com brotos', 'a salamandra ao lado do trono', 'os leões no encosto'],
    normal: 'Pode falar de conduzir com visão: enxergar longe, convidar os outros e assumir a frente. Liderar inclui deixar o outro fazer do jeito dele. Que ideia pede a sua mão firme agora?',
    invertida: 'A visão pode estar virando ordem, sem espaço para o jeito dos outros, ou ficando guardada por receio de liderar. Conduzir também é escutar. Onde você poderia dar a direção sem segurar todas as rédeas?',
  },

  // Copas, Água
  'copas-01': {
    simbolos: ['a taça que transborda', 'a pomba', 'as flores na água'],
    normal: 'Pode falar de um sentimento que se abre: carinho, perdão, vontade de se aproximar. Primeiro enche, depois alcança os outros. O que está pedindo para ser sentido sem explicação?',
    invertida: 'O sentimento pode estar represado: há afeto, mas ele não acha saída, ou transborda sem cuidar de quem sente. Primeiro a taça precisa ser sua. O que você sente e ainda não se permitiu dizer, nem a si?',
  },
  'copas-02': {
    simbolos: ['as duas taças oferecidas', 'o leão alado', 'a casa ao fundo'],
    normal: 'Pode falar de um encontro em que os dois lados dão e recebem: amor, amizade ou parceria. A troca precisa ser vista pelos dois. O que você tem oferecido, e o que tem conseguido receber?',
    invertida: 'A troca pode ter ficado torta: um lado dá mais, ou os dois esperam sem oferecer. Um desencontro não desfaz o vínculo, mas pede conversa. O que você gostaria de receber e ainda não pediu?',
  },
  'copas-03': {
    simbolos: ['o brinde', 'as três que dançam', 'os frutos no chão'],
    normal: 'Pode falar da alegria que existe porque é dividida: amizades, festas, gente que torce junto. Faz bem lembrar quem está por perto. Que encontro você vem adiando sem motivo?',
    invertida: 'A festa pode ter virado excesso, ou a roda de amigos parecer mais distante do que antes. Às vezes falta alguém, às vezes sobra barulho. Com quem você gostaria de estar de verdade, sem plateia?',
  },
  'copas-04': {
    simbolos: ['os braços cruzados', 'a taça oferecida pela nuvem', 'a sombra da árvore'],
    normal: 'Pode falar de um momento sem apetite, em que nada do que se oferece parece servir. Pode ser recolhimento ou pode ser hábito de recusar. O que está sendo oferecido que você ainda não olhou?',
    invertida: 'O recolhimento pode estar terminando: a cabeça se levanta e o que era oferecido volta a ser visto. Ou a recusa pode ter virado costume. Do que você ignorou, o que ainda faz sentido aceitar?',
  },
  'copas-05': {
    simbolos: ['as três taças caídas', 'as duas que ficaram de pé', 'a ponte'],
    normal: 'Pode falar de uma perda que ocupa toda a vista. A tristeza tem o seu tempo e não precisa de pressa. Quando der para se virar, o que ainda está de pé atrás de você?',
    invertida: 'A perda pode estar ficando um pouco para trás, e o olhar já alcança o que continua de pé. Ou a dor pode estar sendo apressada. O que ainda precisa ser chorado, e o que já pode ser recolhido?',
  },
  'copas-06': {
    simbolos: ['as taças com flores', 'as crianças', 'o pátio antigo'],
    normal: 'Pode falar da memória e do que ela guarda de doce: um lugar, um gesto, alguém de antes. O passado acolhe, mas não cabe inteiro no presente. O que dele você quer trazer para hoje?',
    invertida: 'A memória pode estar prendendo mais do que acolhendo, como se o antes fosse sempre melhor que o agora. Também pode ser hora de soltar uma lembrança. O que do passado você ainda cobra do presente?',
  },
  'copas-07': {
    simbolos: ['as taças nas nuvens', 'a figura velada', 'o castelo e as joias'],
    normal: 'Pode falar de muitas possibilidades bonitas ao mesmo tempo, algumas reais e outras só brilho. Sonhar ajuda, e escolher dá forma. Qual delas continua boa depois que o encanto passa?',
    invertida: 'As possibilidades podem estar se dissolvendo, e uma escolha real começa a aparecer. Ou o excesso de opções pode servir para não escolher nenhuma. Se só desse para ficar com uma, qual seria?',
  },
  'copas-08': {
    simbolos: ['a figura que se afasta', 'as taças empilhadas', 'a lua'],
    normal: 'Pode falar de deixar algo que não está errado, mas já não basta. Partir assim dá trabalho de explicar, até para si. O que você procura que não coube no que construiu?',
    invertida: 'Partir pode estar custando mais do que parece, e o caminho volta sempre ao mesmo ponto. Ou ficar pode ser uma escolha, e não falta de coragem. O que, de fato, você quer deixar, e o que quer manter?',
  },
  'copas-09': {
    simbolos: ['as nove taças em arco', 'os braços cruzados', 'o banco'],
    normal: 'Pode falar do gosto de estar satisfeito: conforto, desejo atendido, um prazer simples. Aproveitar também se aprende. Esse contentamento pede ser dividido, ou só vivido com calma?',
    invertida: 'O contentamento pode estar raso: tudo em ordem por fora e um vazio pequeno por dentro. Ou o prazer pode ter virado excesso. O que satisfaria você de um jeito que dure além de hoje?',
  },
  'copas-10': {
    simbolos: ['o arco-íris de taças', 'o casal de braços abertos', 'as crianças que dançam'],
    normal: 'Pode falar de uma paz feita de vínculos: sentir que se tem um lugar com outras pessoas. Não precisa ser perfeita para valer. Que gesto de hoje alimenta o lar que você quer ter?',
    invertida: 'O lar pode estar parecendo um retrato bonito que não combina com o dia a dia. Ou a harmonia pode estar custando silêncios. O que precisa ser dito em casa para a paz ser de verdade?',
  },
  'copas-11': {
    simbolos: ['o peixe que sai da taça', 'o mar', 'a túnica florida'],
    normal: 'Pode falar de um sentimento inesperado, que aparece quase como brincadeira. A sensibilidade conversa por imagens. O que surpreendeu você nos últimos dias e merecia mais atenção?',
    invertida: 'A sensibilidade pode estar à flor da pele, ou guardada por receio de parecer ingênua. A mensagem chega, mas nem sempre é entendida. Que emoção pequena você descartou antes de ouvir?',
  },
  'copas-12': {
    simbolos: ['o cavalo em passo calmo', 'a taça à frente', 'o elmo com asas'],
    normal: 'Pode falar de ir ao encontro de alguém ou de um ideal com o coração na mão. O gesto é bonito, e a vida comum vem depois dele. O convite é para a pessoa real ou para a imagem dela?',
    invertida: 'O ideal pode estar maior que a pessoa real, ou o convite pode ficar só na promessa. Romantizar também afasta. O que desse encanto continuaria de pé numa terça-feira comum?',
  },
  'copas-13': {
    simbolos: ['a taça fechada e trabalhada', 'o trono à beira-mar', 'as pedras na praia'],
    normal: 'Pode falar de uma escuta funda, que percebe o que não foi dito. Sentir com o outro não é sentir no lugar dele. Que emoção aí é sua, e qual você está guardando por alguém?',
    invertida: 'A escuta pode ir tão longe que você se perde no que é do outro. Ou a intuição pode estar sendo ignorada por falta de prova. Onde termina o que você sente e começa o que absorveu de alguém?',
  },
  'copas-14': {
    simbolos: ['o trono sobre o mar agitado', 'o colar com o peixe', 'o navio ao fundo'],
    normal: 'Pode falar de acolher emoções fortes sem se deixar levar nem fingir que não existem. A calma de fora precisa combinar com a de dentro. O que se move embaixo dessa superfície tranquila?',
    invertida: 'A calma pode estar escondendo o que se move embaixo, ou o mar pode ter subido além do que dá para conter. Maturidade inclui deixar aparecer. O que você sentiria se não precisasse manter a pose?',
  },

  // Espadas, Ar
  'espadas-01': {
    simbolos: ['a espada erguida', 'a coroa na ponta', 'as montanhas'],
    normal: 'Pode falar de uma clareza que corta a confusão: a palavra certa, a verdade simples. Uma lâmina serve para abrir e também para ferir. Como dizer isso com precisão e com cuidado?',
    invertida: 'A clareza pode estar embaçada, ou cortando com mais força do que a situação pede. Uma verdade dita na hora errada também confunde. O que você precisa entender melhor antes de falar?',
  },
  'espadas-02': {
    simbolos: ['a venda nos olhos', 'as espadas cruzadas', 'a lua sobre o mar'],
    normal: 'Pode falar de um impasse mantido com esforço: não olhar para não ter que escolher. A trégua protege por um tempo. Que informação você já tem e ainda não quis considerar?',
    invertida: 'O impasse pode estar se desfazendo, e a venda começa a escorregar. Ou a indecisão pode ter ficado pesada demais para sustentar. O que você vê quando aceita olhar as duas coisas de frente?',
  },
  'espadas-03': {
    simbolos: ['o coração atravessado', 'as nuvens', 'a chuva'],
    normal: 'Pode falar de uma dor que tem nome: uma palavra, uma ausência, uma decepção. Reconhecer que doeu não é fraqueza. Quem poderia ouvir isso sem tentar consertar depressa?',
    invertida: 'A dor pode estar se curando devagar, ou sendo guardada sem nome para não incomodar ninguém. Ferida escondida demora mais a fechar. Que parte dessa história ainda pede para ser contada?',
  },
  'espadas-04': {
    simbolos: ['a figura em repouso', 'as mãos unidas', 'o vitral'],
    normal: 'Pode falar de parar de lutar por um tempo. Descansar a cabeça também faz parte do trabalho. Que assunto pode esperar até amanhã sem que nada se perca?',
    invertida: 'O descanso pode estar chegando ao fim, e a vontade de voltar aparece aos poucos. Ou a pausa pode ter virado isolamento. Que sinal mostra que já dá para se levantar, e com quem retomar?',
  },
  'espadas-05': {
    simbolos: ['as espadas recolhidas', 'os dois que se afastam', 'o céu rasgado'],
    normal: 'Pode falar de ganhar a discussão e perder a conversa. Todo conflito deixa uma conta, até para quem fica com as espadas. O que importa mais aqui: ter razão ou continuar junto?',
    invertida: 'O conflito pode estar pedindo reparo: a vitória ficou amarga ou a derrota ainda dói. Voltar atrás também é um gesto de força. Que conversa poderia fechar essa conta sem humilhar ninguém?',
  },
  'espadas-06': {
    simbolos: ['o barco', 'as figuras cobertas', 'a água lisa adiante'],
    normal: 'Pode falar de uma travessia: sair de um lugar difícil sem ter chegado ainda ao outro. Algumas coisas vão junto no barco. O que você precisa carregar, e o que já pode ficar na margem?',
    invertida: 'A travessia pode estar emperrada: a margem antiga ainda puxa, ou a bagagem pesa mais do que o barco aguenta. Mudar de lugar não muda tudo. O que você levou junto que podia ter ficado?',
  },
  'espadas-07': {
    simbolos: ['as cinco espadas levadas', 'as duas que ficaram', 'as tendas'],
    normal: 'Pode falar de resolver pela lateral: estratégia, discrição ou alguma coisa não dita. Às vezes é esperteza, às vezes é fuga. Como você contaria isso a quem confia em você?',
    invertida: 'O que foi escondido pode estar vindo à tona, ou o atalho pode estar custando caro demais. Também pode ser hora de devolver alguma coisa. Que segredo, seu ou de outra pessoa, está pesando?',
  },
  'espadas-08': {
    simbolos: ['a venda e as amarras frouxas', 'as espadas em volta', 'o caminho aberto à frente'],
    normal: 'Pode falar de se sentir sem saída quando parte da cerca é feita de medo. Na imagem, há um vão entre as espadas. Que movimento, por menor que seja, ainda está ao seu alcance?',
    invertida: 'As amarras podem estar se soltando, e a saída aparece quando o medo afrouxa. Ou a prisão pode ter apertado por dentro. Que pensamento, se mudasse, abriria o caminho entre as espadas?',
  },
  'espadas-09': {
    simbolos: ['as mãos no rosto', 'as espadas na parede', 'a colcha com rosas'],
    normal: 'Pode falar da preocupação que cresce de madrugada, quando tudo parece maior. A angústia é real, mesmo quando exagera. O que muda se você contar isso a alguém ou puser no papel?',
    invertida: 'A angústia pode estar começando a passar, ou estar sendo vivida em silêncio há tempo demais. A madrugada também termina. Quem poderia saber o que anda tirando o seu sono?',
  },
  'espadas-10': {
    simbolos: ['a figura no chão', 'o céu escuro', 'a faixa de amanhecer'],
    normal: 'A imagem é dura e não anuncia tragédia. Pode falar de chegar ao limite: um esgotamento, uma história que não tem mais como seguir assim. No horizonte já clareia. O que você pode parar de sustentar?',
    invertida: 'Também invertida, a carta não anuncia tragédia. Pode falar de se levantar depois do pior, ou de um fim que segue sendo adiado. O que já acabou e precisa ser aceito para a recuperação começar?',
  },
  'espadas-11': {
    simbolos: ['a espada nas duas mãos', 'o vento', 'os pássaros'],
    normal: 'Pode falar de uma mente alerta, cheia de perguntas e pronta para responder. A curiosidade ajuda mais do que a suspeita. O que você quer entender de verdade, antes de rebater?',
    invertida: 'A curiosidade pode ter virado desconfiança, ou a pergunta pode estar sendo feita só para ganhar a discussão. Vigiar demais cansa. O que você quer saber de verdade, e o que só quer confirmar?',
  },
  'espadas-12': {
    simbolos: ['o galope', 'a espada em riste', 'as árvores ao vento'],
    normal: 'Pode falar de ir direto ao ponto, com pressa e convicção. A franqueza economiza tempo e às vezes passa por cima. O que se perde se essa resposta esperar uma hora?',
    invertida: 'A pressa pode estar passando por cima de gente e de detalhes, ou a franqueza pode ter perdido o rumo. Força sem direção se espalha. Antes de avançar, do que exatamente você está fugindo?',
  },
  'espadas-13': {
    simbolos: ['a espada reta', 'a mão estendida', 'as borboletas no trono'],
    normal: 'Pode falar de uma lucidez que veio da experiência: ver sem enfeite e dizer com respeito. O limite claro também é cuidado. O que precisa ser dito sem rodeio e sem dureza?',
    invertida: 'A lucidez pode estar virando frieza, ou o limite pode ter sido dito com mais corte do que o necessário. Também pode ser hora de baixar a guarda. Onde caberia um pouco de ternura junto com a verdade?',
  },
  'espadas-14': {
    simbolos: ['o olhar de frente', 'a espada levemente inclinada', 'as borboletas no encosto'],
    normal: 'Pode falar de decidir com critério: ouvir, pesar, dar razões. A distância ajuda a pensar e pode esfriar demais. Que princípio guia essa decisão, e quem é afetado por ela?',
    invertida: 'O critério pode ter endurecido numa regra que não escuta ninguém, ou faltar justo onde uma decisão é necessária. A razão também se engana. Que argumento contrário você ainda não pesou com honestidade?',
  },

  // Ouros, Terra
  'ouros-01': {
    simbolos: ['a moeda na mão', 'o jardim de lírios', 'o arco que abre para as montanhas'],
    normal: 'Pode falar de uma semente concreta: uma oportunidade, um recurso, um começo que dá para tocar. Ela só cresce se for plantada em algum lugar. Qual é o primeiro cuidado prático?',
    invertida: 'A oportunidade pode estar escapando por falta de cuidado prático, ou sendo segurada com tanta força que não cresce. Semente guardada não brota. O que você poderia plantar hoje, mesmo pequeno?',
  },
  'ouros-02': {
    simbolos: ['as duas moedas no laço', 'os navios nas ondas', 'o passo de dança'],
    normal: 'Pode falar de equilibrar várias demandas com jogo de cintura. Enquanto há ritmo, parece dança; sem pausa, vira malabarismo. O que pode sair do ar esta semana sem cair?',
    invertida: 'O malabarismo pode ter perdido o ritmo: coisas demais no ar e nenhuma pausa. Ou a flexibilidade pode estar virando adiamento. Qual dessas bolas você pode deixar cair de propósito?',
  },
  'ouros-03': {
    simbolos: ['quem esculpe no banco', 'a planta do projeto', 'o arco de pedra'],
    normal: 'Pode falar de um trabalho feito a várias mãos, em que cada saber faz falta. Mostrar o que ainda não está pronto ajuda a melhorar. De quem seria bom ouvir uma opinião agora?',
    invertida: 'O trabalho em conjunto pode estar desafinado, com cada um num plano, ou alguém fazendo tudo sem ajuda. Sem combinar, o ofício emperra. O que precisa ser acertado com quem trabalha com você?',
  },
  'ouros-04': {
    simbolos: ['a moeda abraçada', 'as moedas sob os pés', 'a cidade atrás'],
    normal: 'Pode falar de guardar para sentir segurança. Proteger o que se tem faz sentido, até a mão não conseguir abrir. O que você teme perder, e quanto custa segurar tão firme?',
    invertida: 'O aperto pode estar afrouxando, ou o receio de perder pode ter tomado conta. Também pode ser o contrário: soltar depressa demais o que dava segurança. Que equilíbrio entre guardar e usar faria sentido agora?',
  },
  'ouros-05': {
    simbolos: ['a neve', 'o vitral aceso', 'os dois que caminham juntos'],
    normal: 'Pode falar de se sentir do lado de fora, com falta de algo importante. Pedir ajuda é difícil quando se está com frio. Que porta iluminada está por perto e você ainda não tentou?',
    invertida: 'A falta pode estar passando, e a janela iluminada começa a ser vista. Ou o frio pode ter virado jeito de viver, sem pedir nada. Que ajuda você recusaria hoje por orgulho, e por quê?',
  },
  'ouros-06': {
    simbolos: ['a balança', 'as moedas oferecidas', 'as mãos que recebem'],
    normal: 'Pode falar de dar e receber, e do equilíbrio de poder que existe nisso. A generosidade deixa o outro de pé. Hoje você está de que lado da balança, e como se sente aí?',
    invertida: 'A troca pode estar desequilibrada: dar para manter o controle, ou receber com a sensação de ficar devendo. A generosidade pede dignidade dos dois lados. Que relação precisa de uma balança mais justa?',
  },
  'ouros-07': {
    simbolos: ['o apoio na enxada', 'as moedas na planta', 'a pausa no trabalho'],
    normal: 'Pode falar de parar para olhar o que cresceu até aqui. Nem tudo que demora está errado, e nem tudo que custou precisa continuar. Vale regar mais, podar ou mudar de canteiro?',
    invertida: 'A espera pode estar virando impaciência, ou o cansaço pode tirar o gosto do que cresceu. Nem toda colheita sai como o planejado. O que esse esforço ensinou, mesmo que o fruto tenha ficado pequeno?',
  },
  'ouros-08': {
    simbolos: ['o martelo e o cinzel', 'as moedas prontas', 'a cidade ao longe'],
    normal: 'Pode falar de melhorar repetindo: uma peça, depois outra, com atenção. O ofício se faz no dia comum. Que habilidade está pedindo prática, mais do que talento?',
    invertida: 'A prática pode ter virado repetição sem atenção, ou o detalhe perfeito pode estar travando a entrega. O ofício também cansa. O que faria esse trabalho voltar a ter sentido para você?',
  },
  'ouros-09': {
    simbolos: ['o falcão na mão', 'o vinhedo', 'o caracol'],
    normal: 'Pode falar de desfrutar o que se construiu, na própria companhia e sem pressa. A autonomia tem gosto bom. O que, na sua vida, já está maduro e você ainda não parou para saborear?',
    invertida: 'A autonomia pode estar ficando solitária, ou o conforto pode depender demais do que os outros pensam. Bastar-se também tem limite. O que do seu jardim você gostaria de mostrar a alguém?',
  },
  'ouros-10': {
    simbolos: ['o ancião com os cães', 'o casal sob o arco', 'a criança'],
    normal: 'Pode falar do que atravessa gerações: casa, costumes, aquilo que se recebe e se passa adiante. Nem toda herança é feita de coisas. O que você gostaria que continuasse depois de você?',
    invertida: 'A herança pode estar pesando: expectativas da família, uma tradição que já não serve, ou disputas pelo que fica. Nem tudo precisa ser passado adiante. O que você escolhe continuar, e o que encerra?',
  },
  'ouros-11': {
    simbolos: ['a moeda erguida', 'o campo florido', 'a terra arada'],
    normal: 'Pode falar do interesse sério de quem começa a aprender algo útil. O olhar está inteiro no que tem nas mãos. Que estudo ou projeto merece um horário fixo na sua semana?',
    invertida: 'O estudo pode estar parado por falta de foco, ou virando só planejamento, sem prática. Começar muitas coisas cansa. Que projeto merece ser retomado do ponto em que você parou?',
  },
  'ouros-12': {
    simbolos: ['o cavalo parado', 'o campo arado', 'a moeda à frente'],
    normal: 'Pode falar de constância: fazer o que foi combinado, no passo que dá para manter. Parece lento e costuma chegar. A sua rotina está sustentando você, ou só se repetindo?',
    invertida: 'A constância pode ter virado rotina pesada, ou estar faltando de vez. Ir devagar é diferente de ficar parado. O que na sua rotina pede mudança, e o que pede só mais paciência?',
  },
  'ouros-13': {
    simbolos: ['a moeda no colo', 'o coelho', 'o arco de rosas'],
    normal: 'Pode falar de cuidar pelo concreto: comida, casa, corpo, tempo bem usado. O conforto também é uma forma de afeto. Que cuidado simples tem faltado a você?',
    invertida: 'O cuidado prático pode estar todo voltado para os outros, ou virando controle da casa e do tempo de todo mundo. Quem cuida também precisa ser cuidado. O que você aceitaria receber, se alguém oferecesse?',
  },
  'ouros-14': {
    simbolos: ['o manto de videiras', 'os touros do trono', 'o castelo'],
    normal: 'Pode falar de solidez construída com paciência, e de poder oferecer segurança a outros. O que foi juntado ganha sentido no uso. Para que serve, hoje, tudo o que você já sustenta?',
    invertida: 'A solidez pode estar endurecendo em teimosia, ou a segurança pode ter virado medo de arriscar qualquer coisa. Ter muito não garante estar em paz. O que você sustenta por gosto, e o que só por obrigação?',
  },
};
