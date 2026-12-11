/**
 * Os 22 arcanos maiores: o que se vê na carta de 1909 e o texto nos dois sentidos. Escritos para o app (ADR-014),
 * em tom de reflexão e sem previsão. EM REVISÃO, como o resto de `textos.ts`.
 */
export interface TextoDoMaior { simbolos: readonly string[]; normal: string; invertida: string }

export const TEXTOS_DOS_MAIORES: Record<string, TextoDoMaior> = {
  'maior-louco': {
    simbolos: ['a trouxa leve no ombro', 'o cachorro que acompanha', 'a beira do penhasco'],
    normal: 'Pode falar de um começo sem mapa: a vontade de ir antes de ter todas as respostas. A leveza abre caminho e também distrai. O que merece ir na trouxa, e o que já pode ficar?',
    invertida: 'A vontade de partir pode estar presa no receio, ou solta demais para notar a beira. Num caso falta confiança; no outro, atenção. Que passo pequeno cabe hoje, de olhos abertos?',
  },
  'maior-mago': {
    simbolos: ['os quatro naipes sobre a mesa', 'uma mão para o alto e outra para a terra', 'o infinito sobre a cabeça'],
    normal: 'Pode falar de juntar o que já está à mão e dar forma a uma intenção. As ferramentas estão na mesa; falta escolher uma e usar. O que muda quando a atenção fica num ponto só?',
    invertida: 'A habilidade pode estar dispersa, guardada ou servindo mais à aparência do que ao que importa. Vale conferir se a palavra e o gesto dizem a mesma coisa. O que você já sabe fazer e não tem usado?',
  },
  'maior-sacerdotisa': {
    simbolos: ['as colunas preta e branca', 'o véu com romãs', 'a lua aos pés'],
    normal: 'Pode falar do que se sabe sem conseguir explicar ainda. Nem tudo pede resposta agora; parte amadurece no silêncio. O que aparece quando você para de perguntar aos outros?',
    invertida: 'A voz de dentro pode estar abafada pelo barulho, ou o silêncio pode ter virado distância. Vale separar o que é segredo do que é só falta de conversa. O que você já percebeu e evita olhar?',
  },
  'maior-imperatriz': {
    simbolos: ['a coroa de doze estrelas', 'o campo de trigo', 'o escudo em forma de coração'],
    normal: 'Pode falar de nutrir: dar tempo, alimento e beleza para algo crescer. O prazer também faz parte do cuidado. O que está pedindo terra boa, em vez de pressa?',
    invertida: 'O cuidado pode estar indo todo para fora, ou virando controle de quem recebe. O que cresce também precisa de espaço. Quem cuida de você enquanto você cuida do resto?',
  },
  'maior-imperador': {
    simbolos: ['o trono com cabeças de carneiro', 'a armadura sob o manto', 'as montanhas ao fundo'],
    normal: 'Pode falar de dar estrutura: regra clara, limite dito, responsabilidade assumida. A ordem protege quando serve a alguém. Que combinado, uma vez firmado, deixaria o resto mais leve?',
    invertida: 'A firmeza pode ter endurecido, ou o limite pode estar faltando. Mandar em tudo cansa, e não decidir nada também. Onde a regra ainda ajuda, e onde só repete um costume?',
  },
  'maior-hierofante': {
    simbolos: ['as duas chaves cruzadas', 'a mão que abençoa', 'os dois que escutam'],
    normal: 'Pode falar de aprender com quem veio antes: um mestre, um grupo, um costume que dá sentido. Pertencer também ensina. Que tradição você quer continuar, e por qual motivo?',
    invertida: 'O costume pode estar apertado, ou a recusa dele pode ter virado outra regra. Vale perguntar o que é crença sua e o que foi só repetido. O que você guardaria, se pudesse escolher de novo?',
  },
  'maior-enamorados': {
    simbolos: ['o anjo entre as duas figuras', 'a árvore com a serpente', 'a montanha ao fundo'],
    normal: 'Pode falar de uma escolha que mostra o que tem valor, e de encontros em que cada um continua inteiro. Dizer sim a algo é deixar o resto. Essa escolha combina com quem você quer ser?',
    invertida: 'Pode haver um desacordo, com alguém ou por dentro: o desejo aponta para um lado e o valor para outro. Adiar também é escolher. O que você está tentando agradar ao mesmo tempo?',
  },
  'maior-carro': {
    simbolos: ['as duas esfinges', 'o dossel de estrelas', 'a cidade que ficou atrás'],
    normal: 'Pode falar de avançar conduzindo forças que puxam para lados diferentes. Não é preciso que elas concordem, só que tenham direção. Para onde você está indo, dito numa frase?',
    invertida: 'O movimento pode estar sem rumo, ou a força pode estar toda no freio. Empurrar mais nem sempre leva mais longe. O que aconteceria se você parasse para conferir o caminho?',
  },
  'maior-forca': {
    simbolos: ['as mãos na boca do leão', 'o infinito sobre a cabeça', 'a guirlanda de flores'],
    normal: 'Pode falar de uma coragem calma: lidar com o que é bravo, por dentro ou por fora, sem violência. A paciência também é força. O que se acalma quando é tratado com gentileza?',
    invertida: 'A coragem pode estar baixa, ou o instinto pode estar sendo calado em vez de ouvido. Dureza consigo raramente recompõe. Que cuidado devolveria um pouco de firmeza?',
  },
  'maior-eremita': {
    simbolos: ['a lanterna com a estrela', 'o cajado', 'o cume com neve'],
    normal: 'Pode falar de se recolher para enxergar melhor. A lanterna ilumina poucos passos, e isso costuma bastar. O que você só consegue ouvir quando está a sós?',
    invertida: 'O recolhimento pode ter virado isolamento, ou a solidão necessária pode estar sendo evitada. Há uma diferença entre descansar das pessoas e se esconder delas. De que lado você está agora?',
  },
  'maior-roda-da-fortuna': {
    simbolos: ['a roda com letras', 'a esfinge no alto', 'as quatro criaturas que leem nos cantos'],
    normal: 'Pode falar do que muda sem pedir licença: o que sobe, desce e volta. Nem tudo depende de você, e a forma de atravessar depende um pouco. O que continua no centro enquanto o resto gira?',
    invertida: 'Um padrão pode estar se repetindo, ou a mudança pode estar encontrando resistência. Reconhecer a volta já é sair um pouco dela. O que nessa história você já viveu antes?',
  },
  'maior-justica': {
    simbolos: ['a balança', 'a espada erguida', 'o véu entre os pilares'],
    normal: 'Pode falar de olhar os fatos dos dois lados e responder pelo que cabe a você. Equilíbrio aqui é medida, não frieza. O que seria justo, contando também o que é incômodo admitir?',
    invertida: 'A balança pode estar pendendo: culpa de mais, responsabilidade de menos, ou um julgamento feito com pressa. Que informação ainda falta antes de concluir?',
  },
  'maior-enforcado': {
    simbolos: ['o pé preso à árvore viva', 'o rosto sereno', 'a luz em volta da cabeça'],
    normal: 'Pode falar de uma pausa que muda o ângulo. Quando insistir não adianta, parar também é fazer algo. O que aparece se você olhar a mesma questão de cabeça para baixo?',
    invertida: 'A espera pode ter passado do ponto, ou um sacrifício pode estar sendo feito sem necessidade. Vale perguntar quem pediu por isso. O que você poderia soltar para voltar a se mexer?',
  },
  'maior-morte': {
    simbolos: ['o cavalo branco', 'o estandarte com a rosa', 'o sol entre as duas torres'],
    normal: 'No tarô, esta carta não anuncia a morte de ninguém. Pode falar de uma fase que termina de verdade, com a tristeza e o espaço que isso traz. O que já acabou e ainda espera uma despedida?',
    invertida: 'Um fim pode estar sendo adiado, ou acontecendo tão devagar que mal se nota. Segurar também gasta energia. Que parte dessa fase você quer levar, e que parte só está pesando?',
  },
  'maior-temperanca': {
    simbolos: ['a água entre as duas taças', 'um pé na água e outro na terra', 'o caminho que leva à luz'],
    normal: 'Pode falar de encontrar a medida aos poucos, misturando o que parecia não combinar. O ajuste é pequeno e constante. Que dois lados da sua vida podem conversar melhor?',
    invertida: 'A mistura pode ter desandado: muito de uma coisa, quase nada de outra. Também pode haver pressa num processo que pede tempo. O que você reduziria um pouco, sem precisar cortar?',
  },
  'maior-diabo': {
    simbolos: ['as correntes frouxas', 'a tocha para baixo', 'as duas figuras lado a lado'],
    normal: 'Pode falar de algo que prende porque também agrada: um hábito, um desejo, um acordo antigo. Na imagem, as correntes são largas o bastante para sair. O que essa prisão oferece em troca?',
    invertida: 'Um laço pode estar se afrouxando, ou sendo enfim reconhecido. Dar nome ao que prende já muda a relação com ele. Que ajuda tornaria mais fácil o próximo passo para fora?',
  },
  'maior-torre': {
    simbolos: ['o raio', 'a coroa que cai do topo', 'as duas figuras no ar'],
    normal: 'Pode falar de algo que parecia firme e mostra a rachadura: uma certeza, um plano, uma imagem. Assusta, e também revela o que não se sustentava. O que é chão de verdade nessa história?',
    invertida: 'A rachadura pode já ser conhecida, e o esforço estar todo em manter a fachada. Às vezes dá para desmontar com cuidado o que não serve. Que verdade pode ser dita antes que pese mais?',
  },
  'maior-estrela': {
    simbolos: ['a estrela grande entre sete menores', 'os dois jarros', 'o pássaro na árvore'],
    normal: 'Pode falar de uma esperança calma, que volta depois do cansaço. Não promete nada: só mostra um ponto de luz para se orientar. O que ainda inspira você, mesmo de longe?',
    invertida: 'A confiança pode estar apagada, ou a esperança pode estar longe demais do chão. Descanso e pequenas gentilezas costumam ajudar mais do que cobrança. Que sinal de melhora você tem ignorado?',
  },
  'maior-lua': {
    simbolos: ['o cão e o lobo', 'o lagostim que sai da água', 'o caminho entre as torres'],
    normal: 'Pode falar de um trecho em que não se enxerga bem: o medo e a imaginação aumentam as sombras. Dá para caminhar devagar. O que aqui é fato, e o que é só suspeita?',
    invertida: 'A névoa pode estar baixando, ou uma confusão pode estar sendo evitada. O que assustava ganha contorno quando é olhado com calma. Que pergunta simples tiraria boa parte da dúvida?',
  },
  'maior-sol': {
    simbolos: ['a criança no cavalo branco', 'os girassóis sobre o muro', 'o estandarte vermelho'],
    normal: 'Pode falar de clareza e alegria sem esforço: estar à vontade, aparecer, aproveitar o que é simples. A luz também mostra o que está bem. O que merece ser comemorado hoje?',
    invertida: 'A alegria pode estar encoberta, ou a obrigação de parecer bem pode estar cansando. Não é preciso brilhar o tempo todo. Que coisa pequena ainda aquece, mesmo num dia cinza?',
  },
  'maior-julgamento': {
    simbolos: ['o anjo com a trombeta', 'as figuras que se levantam', 'o estandarte com a cruz'],
    normal: 'Pode falar de um chamado para rever a própria história e responder de outro jeito. Fazer o balanço não é se condenar. O que o seu caminho até aqui está pedindo agora?',
    invertida: 'O chamado pode estar sendo adiado, ou a autocrítica pode estar falando mais alto do que ele. Perdoar um erro antigo também é uma resposta. Que culpa já cumpriu o seu papel?',
  },
  'maior-mundo': {
    simbolos: ['a grinalda em volta', 'a figura que dança', 'as quatro criaturas nos cantos'],
    normal: 'Pode falar de algo que se completa: as partes se encaixam e dá para ver o caminho inteiro. Concluir também pede celebração. O que você aprendeu nessa volta que leva para a próxima?',
    invertida: 'Pode faltar pouco para fechar um ciclo, ou a busca do acabamento perfeito pode estar segurando o fim. Incompleto também pode ser suficiente. O que daria a isso um encerramento honesto?',
  },
};
