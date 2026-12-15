/**
 * Textos próprios de Mercúrio a Plutão em cada signo, de Áries a Peixes (ADR-013). Escritos para o app, no
 * mesmo tom dos de Sol, Lua e Ascendente: reflexão, sem previsão. Sem "você", porque também aparecem no mapa de
 * outra pessoa. Em revisão.
 */
export const MERCURIO_NO_SIGNO: readonly string[] = [
  'A ideia pode chegar pronta para ser dita: pensa-se falando, decide-se rápido e o rodeio cansa. Há força em abrir o assunto que ninguém abre. Vale ouvir até o fim antes de responder.',
  'O pensamento pode andar com calma e pé no chão: prefere o exemplo à teoria e guarda bem o que aprende. A clareza vem de mastigar o assunto. Vale deixar uma fresta para rever a opinião já formada.',
  'A mente pode correr ligando um assunto a outro: perguntar, comparar, explicar com graça. Conversar ajuda a pensar. Vale terminar uma linha de raciocínio antes de puxar a próxima.',
  'O pensamento pode vir junto com o sentimento e a lembrança: entende-se o tom antes da frase. A escuta é um talento. Vale separar o que foi dito do que se imaginou que quiseram dizer.',
  'A fala pode ter palco e calor: contar histórias, convencer, dar vida a uma ideia. A convicção contagia. Vale abrir espaço para a ideia do outro brilhar também.',
  'A mente pode reparar no que escapa aos outros: ordenar, conferir, melhorar. A precisão ajuda de verdade. Vale dizer o que está bom antes de apontar o que falta.',
  'O pensamento pode pesar os dois lados e procurar a palavra justa. Dialogar esclarece. Vale dizer o que se pensa mesmo antes de haver acordo.',
  'A mente pode ir fundo, desconfiar da primeira resposta e notar o que não foi dito. O faro é a força. Vale perguntar direto em vez de montar a história em silêncio.',
  'O pensamento pode buscar o quadro grande: sentido, princípios, o que há de longe para aprender. A franqueza abre caminho. Vale conferir os detalhes antes de afirmar.',
  'A mente pode trabalhar por etapas: planejar, resumir, falar o necessário. A seriedade dá peso à palavra. Vale permitir a ideia solta, que ainda não tem utilidade.',
  'O pensamento pode saltar na frente e olhar de outro ângulo. Trocar com um grupo aguça as ideias. Vale explicar o caminho, e não só a conclusão.',
  'A mente pode pensar por imagens e pressentimentos, captando o que as palavras não alcançam. A imaginação é uma fonte. Vale anotar o combinado, para não depender só da impressão.',
];

export const VENUS_NO_SIGNO: readonly string[] = [
  'O afeto pode se mostrar direto e aceso: tomar a iniciativa, gostar do que tem desafio. A conquista anima. Vale cultivar também o que continua depois da novidade.',
  'O gosto pode passar pelos sentidos: presença, toque, comida boa, coisas que duram. Afeto se prova com constância. Vale distinguir cuidado de posse.',
  'O encanto pode estar na conversa: humor, curiosidade, novidade partilhada. Gostar é querer saber mais. Vale ficar quando o assunto fica sério.',
  'O afeto pode pedir ninho: cuidar, lembrar das datas, fazer o outro se sentir em casa. A ternura é generosa. Vale receber cuidado, e não só oferecer.',
  'O gosto pode ser generoso e festivo: elogios, gestos grandes, orgulho de quem se ama. O calor é a marca. Vale reconhecer o carinho que chega sem alarde.',
  'O afeto pode aparecer no gesto útil: resolver, reparar no detalhe, estar presente no dia comum. Cuidar é um jeito de dizer. Vale dizer também com palavras, e tolerar o imperfeito.',
  'O gosto pode procurar harmonia, beleza e troca justa. Companhia faz bem. Vale mostrar o próprio desejo, mesmo que desarrume um pouco o clima.',
  'O afeto pode ser intenso e inteiro: ou se entrega, ou se guarda. A lealdade é funda. Vale deixar o outro ter os próprios segredos sem ler neles uma ameaça.',
  'O encanto pode estar na aventura partilhada: viajar, rir, aprender junto. A liberdade alimenta o vínculo. Vale contar os próprios planos e voltar ao combinado.',
  'O afeto pode ser reservado e sério: constrói devagar e honra o que promete. O tempo mostra o valor. Vale demonstrar antes que o outro precise perguntar.',
  'O gosto pode fugir do molde: amizade como base, espaço para cada um ser quem é. A originalidade atrai. Vale chegar perto também quando o sentimento pede presença.',
  'O afeto pode ser compassivo e sonhador, percebendo o outro por dentro. A entrega é bonita. Vale ver a pessoa como ela é, e não só como poderia ser.',
];

export const MARTE_NO_SIGNO: readonly string[] = [
  'A ação pode sair na hora, sem muito ensaio. Coragem e iniciativa vêm fácil. Vale gastar o primeiro impulso em movimento antes de gastá-lo numa briga.',
  'A força pode ser lenta para ligar e difícil de parar. A persistência entrega o que começa. Vale notar quando a paciência virou teimosia ou irritação guardada.',
  'A energia pode se espalhar em várias frentes e sair em palavras. A agilidade resolve. Vale escolher uma disputa de cada vez e cuidar do tom.',
  'A ação pode seguir o sentimento: defende com garra os seus e recua quando se fere. A proteção é a força. Vale dizer o que incomodou antes que vire indireta.',
  'O desejo pode agir com brilho e brio, querendo fazer bonito. A liderança anima os outros. Vale separar a ofensa real do orgulho arranhado.',
  'A energia pode render no trabalho bem feito: método, técnica, um problema por vez. A eficiência é a força. Vale descansar antes de estar perfeito.',
  'A ação pode procurar o acordo e medir antes de avançar. Há coragem em defender o que é justo. Vale decidir mesmo que alguém fique contrariado.',
  'A força pode ser concentrada e resistente: persiste até o fim e não esquece. A determinação atravessa crises. Vale deixar uma saída para o outro, e para si.',
  'A energia pode mirar longe e se mover por uma causa. O entusiasmo empurra. Vale dosar o fôlego, para chegar ao fim do caminho.',
  'A ação pode ser estratégica e disciplinada: mira um alvo e sobe sem pressa. A resistência impressiona. Vale incluir prazer no caminho, e não só na chegada.',
  'O impulso pode agir por uma ideia e pelo grupo, do próprio jeito. A independência inventa saídas. Vale ouvir antes de ser do contra.',
  'A energia pode vir em ondas e agir por intuição ou por compaixão. Criar é um bom caminho para ela. Vale dar um prazo pequeno ao que se quer, para não se dispersar.',
];

/* Júpiter e Saturno ficam um a três anos em cada signo; Urano, Netuno e Plutão, muitos anos: por isso falam de geração. */
export const JUPITER_NO_SIGNO: readonly string[] = [
  'A confiança pode crescer quando se começa algo novo sem esperar licença. O entusiasmo abre portas. Vale escolher uma aposta e levá-la além do começo.',
  'A expansão pode vir de construir com paciência e aproveitar o que os sentidos oferecem. A generosidade é concreta. Vale notar quando o bastante já chegou.',
  'O crescimento pode passar por aprender de tudo um pouco, escrever, trocar. As pontes aparecem na conversa. Vale aprofundar um assunto em vez de colecionar começos.',
  'A confiança pode nascer do acolhimento: família, memória, um lugar para onde voltar. Cuidar amplia. Vale abrir a porta também para quem é de fora.',
  'O entusiasmo pode florescer ao criar, ensinar, celebrar. A largueza do coração contagia. Vale dividir o palco e reconhecer quem ajudou.',
  'O crescimento pode vir do ofício bem cuidado e da vontade de ser útil. Passos pequenos somam muito. Vale reconhecer o progresso antes de procurar o defeito.',
  'A expansão pode chegar pelas parcerias, pela justiça e pela beleza partilhada. Um bom par multiplica. Vale sustentar a própria posição quando ela incomoda.',
  'A confiança pode se fortalecer ao atravessar o que é difícil e ir até a raiz. A coragem de olhar fundo ensina. Vale deixar leveza para o que não pede tanta profundidade.',
  'O horizonte pode chamar: viagens, filosofia, outras culturas, um sentido maior. O otimismo é natural. Vale conferir se a promessa cabe na semana que vem.',
  'O crescimento pode vir de metas claras, degraus e responsabilidade assumida. A ambição é paciente. Vale comemorar no caminho, e não só no topo.',
  'A expansão pode passar por causas, redes e ideias que melhoram a vida de muitos. O coletivo anima. Vale cuidar também de quem está ao lado.',
  'A confiança pode vir da compaixão, da fé e da imaginação. A generosidade não faz conta. Vale pôr um contorno no que se oferece, para não se esvaziar.',
];

export const SATURNO_NO_SIGNO: readonly string[] = [
  'A maturação pode pedir paciência com o próprio impulso: agir sem pressa e sem paralisar. A autonomia se conquista. Vale começar pequeno em vez de esperar a certeza.',
  'A responsabilidade pode girar em torno de segurança: construir base, guardar, sustentar. A constância é a força. Vale soltar o que se segura só por medo de faltar.',
  'A disciplina pode tocar a palavra e o estudo: pensar antes, explicar bem, terminar o que se lê. A clareza amadurece. Vale falar mesmo sem ter a frase perfeita.',
  'O limite pode aparecer no afeto e na família: assumir o cuidado, às vezes cedo demais. A firmeza protege. Vale permitir-se também ser cuidado.',
  'A exigência pode cair sobre aparecer e criar: medo de errar em público, vontade de fazer direito. A presença se constrói. Vale brincar sem plateia.',
  'A cobrança pode morar no detalhe, na rotina, no dever de ser útil. O método é um dom. Vale decidir o que já está bom o bastante.',
  'A maturação pode passar pelos acordos: compromisso, justiça, o que cada um deve. A palavra dada pesa. Vale dizer o não que mantém o vínculo honesto.',
  'A disciplina pode lidar com intensidade, segredo e confiança. A resistência é grande. Vale dividir o peso com alguém em vez de controlar tudo.',
  'A responsabilidade pode recair sobre as crenças: testar a fé, estudar a sério, viver o que se prega. O sentido se constrói. Vale aceitar perguntas sem resposta.',
  'O dever e a ambição podem falar alto: planejar, liderar, responder pelo resultado. O tempo é aliado. Vale medir o próprio valor por mais que o cargo.',
  'A exigência pode envolver o grupo e as ideias: dar estrutura ao que é novo. A coerência inspira. Vale não usar a razão como distância.',
  'A maturação pode pedir contorno para a sensibilidade: dar forma ao sonho e dizer onde ele termina. A fé paciente sustenta. Vale pedir ajuda antes do cansaço.',
];

export const URANO_NO_SIGNO: readonly string[] = [
  'Uma geração que pode mudar as coisas na base da iniciativa, abrindo caminho sozinha. A coragem de romper é a marca. Vale perguntar o que se quer pôr no lugar.',
  'Uma geração que pode remexer o que parecia fixo: terra, trabalho, corpo, o que tem valor. A invenção é prática. Vale conservar o que ainda serve.',
  'Uma geração que pode reinventar a conversa e o aprendizado. As ideias circulam depressa. Vale parar para verificar antes de repassar.',
  'Uma geração que pode redesenhar a família e o sentido de casa. O pertencimento se escolhe. Vale manter laços mesmo quando mudam de forma.',
  'Uma geração que pode renovar a expressão, a arte e o jeito de se mostrar. A originalidade é orgulho. Vale criar também o que não rende aplauso.',
  'Uma geração que pode transformar o trabalho, a técnica e o cuidado diário. O improviso melhora o método. Vale lembrar que gente não é máquina.',
  'Uma geração que pode rever os acordos entre as pessoas: união, igualdade, justiça. Novos pactos aparecem. Vale sustentar o compromisso que se escolheu.',
  'Uma geração que pode mexer no que era tabu e ir ao fundo das estruturas. A mudança é radical. Vale cuidar do que se desmonta.',
  'Uma geração que pode questionar crenças e fronteiras, atrás de horizontes largos. A liberdade de pensar é central. Vale escutar quem acredita diferente.',
  'Uma geração que pode renovar instituições e jeitos de governar e trabalhar. A reforma é pragmática. Vale incluir quem ficou de fora do plano.',
  'Uma geração que pode pensar em rede: tecnologia, causas comuns, futuro. A independência anda em grupo. Vale não perder o olho no olho.',
  'Uma geração que pode misturar intuição e invenção: imagem, espiritualidade, compaixão. O novo chega por sensibilidade. Vale dar chão ao que se sonha.',
];

export const NETUNO_NO_SIGNO: readonly string[] = [
  'Uma geração que pode idealizar a coragem e o heroísmo, sonhando em começar o mundo de novo. Vale separar a causa do desejo de vencer.',
  'Uma geração que pode idealizar a natureza, o conforto e a beleza que se toca. Vale notar quando o desejo de ter ocupa o lugar do de viver.',
  'Uma geração que pode encantar-se com palavras, notícias e histórias. Vale distinguir o bonito de dizer do verdadeiro.',
  'Uma geração que pode idealizar o lar, a pátria e o passado. Vale cuidar do presente como ele é, e não só da lembrança.',
  'Uma geração que pode sonhar com brilho, arte e grandeza. Vale procurar o encanto também no que é simples.',
  'Uma geração que pode buscar o sagrado no serviço, no trabalho e no cuidado. Vale não confundir devoção com perfeição.',
  'Uma geração que pode idealizar a paz, o amor e a harmonia entre todos. Vale encarar o conflito que o ideal prefere não ver.',
  'Uma geração que pode mergulhar no mistério, no desejo e no que é escondido. Vale voltar à superfície e respirar.',
  'Uma geração que pode sonhar longe: fé, viagem, um mundo sem fronteiras. Vale conferir o caminho além da bandeira.',
  'Uma geração que pode desencantar-se das velhas autoridades e sonhar outras estruturas. Vale construir, e não só duvidar.',
  'Uma geração que pode idealizar o coletivo, a ciência e a ligação entre todos. Vale lembrar que conexão não é o mesmo que presença.',
  'Uma geração que pode diluir limites por compaixão, arte e espiritualidade. Vale guardar um ponto firme para onde voltar.',
];

export const PLUTAO_NO_SIGNO: readonly string[] = [
  'Uma geração que pode transformar o mundo pela afirmação e pelo confronto direto. Vale perceber quando a força já não precisa provar nada.',
  'Uma geração que pode revirar o que se entende por posse, terra e segurança. Vale rever o apego que já não protege.',
  'Uma geração que pode descobrir o poder da informação e das ideias. Vale cuidar do uso que se dá à palavra.',
  'Uma geração que pode viver transformações na família, na nação e no sentido de abrigo. Vale acolher sem trancar as portas.',
  'Uma geração que pode buscar poder na expressão e na liderança, querendo deixar marca. Vale liderar sem precisar ser o centro.',
  'Uma geração que pode refazer o trabalho, a técnica e os hábitos. Vale não exigir de si o funcionamento sem falhas.',
  'Uma geração que pode transformar os relacionamentos e as ideias de justiça. Vale equilibrar sem esconder o que incomoda.',
  'Uma geração que pode encarar tabus, crises e o que estava enterrado. Vale confiar que nem tudo precisa ser guerra.',
  'Uma geração que pode revirar crenças, fronteiras e verdades herdadas. Vale buscar sentido sem impor o próprio.',
  'Uma geração que pode expor e reconstruir as estruturas de autoridade. Vale exercer poder com responsabilidade.',
  'Uma geração que pode transformar o coletivo, as redes e a ideia de futuro. Vale proteger a diferença dentro do grupo.',
  'Uma geração que pode dissolver velhas certezas por caminhos sensíveis e espirituais. Vale manter o pé no que é concreto.',
];
