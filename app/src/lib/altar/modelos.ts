/**
 * Os modelos de ritual (ADR-031): treze da fase 1, a bênção da casa, da fase 4, o da integração, da fase 5, e os da fase 8: o da transmutação o de levar uma ideia para o dia, o da Árvore da Vida, o das cinco fases, o dos quatro verbos, os dois da Wicca, o da Alquimia, o da Teosofia, os dois do Budismo, os dois do Hinduísmo, os dois do Taoismo, os dois do Egito, os dois da Grécia, os dois da tradição nórdica e os dois da celta. São só pontos de partida: a pessoa copia, muda e cria os seus. Textos em rascunho,
 * sem promessa de efeito e sem rito fechado de nenhuma tradição. Puro.
 */
import type { GrupoDeCaminho } from './caminhos';
import { RITUAIS_DA_RODA } from './rituais-da-roda';
import type { Passo, TipoDePasso } from './tipos';

export interface Modelo { id: string; nome: string; resumo: string; intencao?: string; /** Só os que pedem mais que uma vela ou um papel (`materiais.ts`). */ materiais?: readonly string[]; passos: readonly Omit<Passo, 'id'>[]; /** Não se sugere a quem só segue caminhos destes grupos. */ fora?: readonly GrupoDeCaminho[] }

const p = (tipo: TipoDePasso, texto: string, extra: Partial<Passo> = {}): Omit<Passo, 'id'> => ({ tipo, texto, ...extra });
const VELA = 'Acenda a vela num lugar firme, longe de tecido.';

export const MODELOS: readonly Modelo[] = [
  { id: 'quatro-elementos', nome: 'Quatro elementos', resumo: 'Corpo, água, ar e chama, um de cada vez.', materiais: ['agua', 'vela'], passos: [
    p('gesto', 'Sinta os pés no chão e o peso do corpo.', { elemento: 'terra', minutos: 1 }),
    p('gesto', 'Toque a água. Note a emoção que está aí, sem mudar nada.', { elemento: 'agua', minutos: 1 }),
    p('respiracao', 'Acompanhe o ar entrando e saindo, sem forçar.', { elemento: 'ar', minutos: 2 }),
    p('visualizacao', `${VELA} Sinta o calor e pense no que você quer mover.`, { elemento: 'fogo', minutos: 1 }),
    p('silencio', 'Fique um instante com os quatro juntos.'),
  ] },
  { id: 'trataka', nome: 'Trataka', resumo: 'Olhar a chama e descansar os olhos.', materiais: ['vela'], passos: [
    p('gesto', `${VELA} Sente-se com a chama na altura dos olhos, a um braço ou mais de distância.`),
    p('meditacao', 'Pouse o olhar na chama. Pisque à vontade e pare se arder.', { elemento: 'fogo', minutos: 2 }),
    p('visualizacao', 'Feche os olhos e note o que ficou da luz.', { minutos: 1 }),
    p('silencio', 'Apague a vela e descanse os olhos.'),
  ] },
  { id: 'lua-nova', nome: 'Lua nova', resumo: 'Uma intenção para o ciclo que começa.', intencao: 'Abertura', fora: ['crista'], materiais: ['vela', 'papel'], passos: [
    p('silencio', 'Respire e deixe o dia assentar.', { minutos: 1 }),
    p('escrita', 'Escreva uma intenção, em uma frase.'),
    p('gesto', `${VELA} Leia a frase em voz baixa.`),
    p('gesto', 'Guarde o papel. Volte a ele na Lua cheia.'),
  ] },
  { id: 'lua-cheia', nome: 'Lua cheia', resumo: 'Olhar o que amadureceu e agradecer.', intencao: 'Gratidão', passos: [
    p('gesto', 'Procure a Lua, da janela ou de fora. Se não der para ver, imagine onde ela está.'),
    p('silencio', 'Fique um instante com ela.', { minutos: 2 }),
    p('palavra', 'Diga em voz baixa o que amadureceu neste mês.'),
    p('escrita', 'Escreva um agradecimento, em uma frase.'),
  ] },
  { id: 'festa-da-estacao', nome: 'Festa da estação', resumo: 'Marcar a virada do ano à sua volta.', passos: [
    p('gesto', 'Junte algo da estação: uma flor, uma folha, uma fruta, uma luz.'),
    p('silencio', 'Note o que mudou lá fora e em você desde a última festa.', { minutos: 2 }),
    p('palavra', 'Diga o que você deixa e o que recebe nesta estação.'),
    p('oferenda', 'Divida um alimento ou deixe uma flor, em agradecimento.'),
  ] },
  { id: 'novena', nome: 'Novena', resumo: 'Nove dias da mesma oração.', passos: [
    p('gesto', 'Faça o gesto de abertura da sua tradição.'),
    p('palavra', 'Diga o seu pedido ou agradecimento.'),
    p('palavra', 'Reze a oração da novena.'),
    p('silencio', 'Encerre em silêncio.', { minutos: 1 }),
  ] },
  { id: 'sigilo', nome: 'Sigilo', resumo: 'Uma intenção que vira símbolo.', fora: ['crista'], materiais: ['papel'], passos: [
    p('escrita', 'Escreva a intenção em uma frase curta.'),
    p('escrita', 'Tire as letras repetidas e junte as que sobraram num desenho só.'),
    p('meditacao', 'Olhe o símbolo até ele ficar conhecido.', { minutos: 2 }),
    p('gesto', 'Guarde ou desfaça o papel, e deixe ir.'),
  ] },
  { id: 'limpeza-casa', nome: 'Limpeza da casa', resumo: 'Ar novo e agradecimento, cômodo a cômodo.', intencao: 'Limpeza', passos: [
    p('gesto', 'Abra as janelas.'),
    p('movimento', 'Passe por cada cômodo com um incenso, um borrifo ou só as mãos.'),
    p('palavra', 'Diga o que pode sair e o que é bem-vindo.'),
    p('palavra', 'Agradeça à casa.'),
  ] },
  { id: 'bencao-casa', nome: 'Bênção da casa', resumo: 'Pedir ou desejar o bem para quem mora e quem chega.', intencao: 'Proteção', passos: [
    p('gesto', 'Comece pela porta de entrada. Ponha a mão nela.'),
    p('palavra', 'Diga o que você deseja para quem entra e para quem sai, com as suas palavras ou uma oração.'),
    p('movimento', 'Passe por cada cômodo e deixe uma palavra em cada um.'),
    p('silencio', 'Pare no lugar de que mais gosta e fique um instante.', { minutos: 1 }),
    p('palavra', 'Agradeça.'),
  ] },
  { id: 'transmutacao', nome: 'Do que sinto ao que quero sentir', resumo: 'Reconhecer um estado e dar um passo rumo ao oposto.', passos: [
    p('silencio', 'Sinta os pés no chão. Note o que está aí, sem mudar nada.', { minutos: 1 }),
    p('escrita', 'Dê um nome ao que você sente. Reconhecer vem primeiro.'),
    p('escrita', 'Escreva o oposto dele: medo e coragem, por exemplo, são dois polos da mesma coisa.'),
    p('visualizacao', 'Lembre de um momento em que você sentiu esse oposto. Vale imagem, som, sensação ou palavra.', { minutos: 2 }),
    p('gesto', 'Faça agora um gesto pequeno na direção dele.'),
    p('escrita', 'Anote o que mudou. Se nada mudou, também serve.'),
  ] },
  { id: 'uma-ideia-no-dia', nome: 'Uma ideia no dia', resumo: 'Escolher uma lei, uma esfera ou um ensinamento e viver com ele hoje.', passos: [
    p('palavra', 'Diga a ideia de hoje com as suas palavras.'),
    p('silencio', 'Lembre de um momento recente em que ela apareceu.', { minutos: 1 }),
    p('visualizacao', 'Pense numa hora de hoje em que ela pode ajudar.', { minutos: 1 }),
    p('gesto', 'Escolha um gesto pequeno para essa hora.'),
    p('escrita', 'À noite, escreva o que você notou. Se nada mudou, também serve.'),
  ] },
  { id: 'descer-a-arvore', nome: 'Levar uma ideia até o chão', resumo: 'Dez perguntas, da intenção ao primeiro ato, pela Árvore da Vida.', fora: ['crista'], passos: [
    p('silencio', 'Kether: para que você quer isso, no fundo?', { minutos: 1 }),
    p('escrita', 'Chokmah: escreva a ideia inteira, sem corrigir.'),
    p('escrita', 'Binah: que tamanho e que prazo ela tem?'),
    p('escrita', 'Chesed: o que você já tem, e quem pode ajudar?'),
    p('escrita', 'Geburah: o que precisa sair para ela caber?'),
    p('silencio', 'Tiphareth: ela ainda combina com você?', { minutos: 1 }),
    p('palavra', 'Netzach: diga o que nela dá vontade.'),
    p('escrita', 'Hod: escreva o plano em três linhas.'),
    p('visualizacao', 'Yesod: imagine a hora e o lugar em que ela entra na sua rotina.', { minutos: 1 }),
    p('gesto', 'Malkuth: faça agora o primeiro passo, mesmo pequeno.'),
  ] },
  { id: 'ciclo-das-fases', nome: 'O ciclo de um projeto', resumo: 'Cinco perguntas, pelos cinco elementos chineses.', fora: ['crista'], passos: [
    p('escrita', 'Madeira: o que quer nascer, e qual é a direção?'),
    p('palavra', 'Fogo: o que nele anima você, e a quem vai mostrar?'),
    p('escrita', 'Terra: o que sustenta isso todo dia?'),
    p('escrita', 'Metal: o que precisa sair ou terminar?'),
    p('silencio', 'Água: onde você descansa antes de recomeçar?', { minutos: 2 }),
  ] },
  { id: 'quatro-verbos', nome: 'Saber, querer, ousar, calar', resumo: 'Quatro perguntas para uma intenção virar gesto.', fora: ['crista'], passos: [
    p('escrita', 'Saber: o que eu sei sobre isso, e o que falta aprender?'),
    p('escrita', 'Querer: eu quero mesmo, ou acho que deveria querer?'),
    p('palavra', 'Ousar: diga em voz alta o passo que dá um pouco de medo, e quando vai dar.'),
    p('silencio', 'Calar: o que guardo comigo até ficar firme?', { minutos: 2 }),
  ] },
  { id: 'circulo-da-wicca', nome: 'Abrir e fechar o círculo', resumo: 'O círculo da Wicca, do começo ao fim, para praticar só.', fora: ['crista'], passos: [
    p('gesto', 'Limpe o lugar, lave as mãos e silencie o celular.'),
    p('movimento', 'Dê uma volta devagar, marcando com a mão o limite do círculo.'),
    p('palavra', 'Vire-se para cada lado e saúde o Ar, o Fogo, a Água e a Terra.'),
    p('palavra', 'Convide a Deusa e o Deus com palavras suas, ou só agradeça por estar aqui.'),
    p('silencio', 'Faça o que veio fazer. Uma coisa só, por inteiro.', { minutos: 5 }),
    p('oferenda', 'Agradeça pela comida e pela bebida, e prove um pouco.'),
    p('movimento', 'Despeça-se de cada um e desfaça a volta, girando ao contrário.'),
  ] },
  { id: 'dissolver-e-juntar', nome: 'Dissolver e juntar', resumo: 'Desfazer o que endureceu e dar forma ao que ficou.', materiais: ['agua'], passos: [
    p('escrita', 'Escreva em uma frase o que está duro ou parado na sua vida.'),
    p('respiracao', 'Respire devagar. A cada saída do ar, afrouxe um pouco.', { minutos: 2 }),
    p('gesto', 'Molhe as mãos e deixe a água correr entre os dedos.', { elemento: 'agua', minutos: 1 }),
    p('escrita', 'Separe em dois: o que ainda serve, e o que já pode ir.'),
    p('silencio', 'Fique com o que serve. Que forma nova isso pede?', { minutos: 3 }),
    p('palavra', 'Diga em voz alta um passo pequeno, com dia e hora.', { elemento: 'terra' }),
  ] },
  { id: 'sentar-e-voltar', nome: 'Sentar e voltar', resumo: 'Sentir o ar, notar que a mente fugiu, e voltar.', passos: [
    p('gesto', 'Sente-se firme, no chão ou na cadeira. Solte os ombros.'),
    p('respiracao', 'Sinta o ar entrar e sair, sem mudar o ritmo.', { minutos: 2 }),
    p('silencio', 'A mente vai fugir. Note para onde foi, sem briga, e volte ao ar.', { minutos: 5 }),
    p('silencio', 'Abra a atenção: os sons, o corpo, a luz.', { minutos: 1 }),
    p('movimento', 'Mexa as mãos e os pés. Levante devagar.'),
  ] },
  { id: 'desejar-o-bem', nome: 'Desejar o bem', resumo: 'Uma frase boa que começa em você e chega a todos.', passos: [
    p('respiracao', 'Sente-se e respire devagar. Ponha a mão no peito, se quiser.', { minutos: 1 }),
    p('palavra', 'Diga por dentro: que eu esteja bem, que eu esteja em paz.', { minutos: 1 }),
    p('palavra', 'Pense em alguém que você ama e deseje o mesmo.', { minutos: 1 }),
    p('palavra', 'Pense em alguém que você mal conhece e deseje o mesmo.', { minutos: 1 }),
    p('palavra', 'Se der, pense em alguém difícil. Se travar, volte a você.', { minutos: 1 }),
    p('silencio', 'Deixe o desejo ir a todos os seres, perto e longe.', { minutos: 1 }),
  ] },
  { id: 'fazer-e-soltar', nome: 'Fazer e soltar', resumo: 'Uma tarefa feita com cuidado, sem se prender ao resultado.', passos: [
    p('escrita', 'Escolha uma tarefa pequena. Escreva para quem ela serve.'),
    p('palavra', 'Diga: o que é meu é fazer bem. O resto não está na minha mão.'),
    p('respiracao', 'Respire devagar, três vezes.'),
    p('gesto', 'Faça a tarefa, uma coisa só, até o fim.', { minutos: 10 }),
    p('silencio', 'Pare. Não procure elogio nem erro. Sinta as mãos.', { minutos: 1 }),
    p('escrita', 'Risque a tarefa do papel e siga o dia.'),
  ] },
  { id: 'uma-luz-e-um-obrigado', nome: 'Uma luz e um obrigado', resumo: 'Limpar um canto, acender uma luz e agradecer.', passos: [
    p('gesto', 'Lave as mãos e limpe um canto pequeno da casa.'),
    p('oferenda', 'Ponha ali uma flor, uma fruta ou um copo de água.'),
    p('gesto', 'Acenda uma luz. Se for chama, fique por perto e longe de pano. Serve luz de pilha.'),
    p('palavra', 'Agradeça por três coisas, com as suas palavras.', { minutos: 1 }),
    p('silencio', 'Olhe para a luz, quieto.', { minutos: 2 }),
    p('gesto', 'Apague a chama. Coma a fruta ou dê a alguém.'),
  ] },
  { id: 'tres-brindes', nome: 'Três brindes', resumo: 'Um copo, três goles: agradecer, lembrar e prometer uma coisa só.', passos: [
    p('gesto', 'Encha um copo com água, suco ou chá. Sente-se, só ou com quem você gosta.'),
    p('palavra', 'Primeiro gole: agradeça ao que sustenta você. Pode ser um deus, a terra, um amigo.', { minutos: 1 }),
    p('palavra', 'Segundo gole: diga o nome de alguém que já se foi, ou que abriu caminho para você.', { minutos: 1 }),
    p('silencio', 'Fique um instante com essa pessoa na lembrança.', { minutos: 1 }),
    p('palavra', 'Terceiro gole: prometa uma coisa pequena, que dependa de você, com dia marcado.'),
    p('escrita', 'Escreva a promessa. Se não der para cumprir, avise em vez de sumir.'),
    p('gesto', 'Deixe o último gole para uma planta, se for água.'),
  ] },
  { id: 'a-raiz-e-a-copa', nome: 'A raiz e a copa', resumo: 'Firmar os pés, regar o que sustenta e olhar de cima.', passos: [
    p('gesto', 'Fique de pé, ou sente-se com os pés no chão. Sinta o peso do corpo.', { minutos: 1 }),
    p('respiracao', 'Respire devagar. A cada saída do ar, imagine os pés virando raiz.', { minutos: 2 }),
    p('escrita', 'Escreva três coisas que alimentam você. Marque a que está seca.'),
    p('escrita', 'Escreva uma coisa que rói você por baixo. Só dar nome já ajuda.'),
    p('silencio', 'Erga a cabeça. Olhe o seu mês como se estivesse no alto de uma árvore.', { minutos: 1 }),
    p('gesto', 'Regue hoje o que está seco: beba água, ligue para alguém ou vá dormir mais cedo.'),
  ] },
  { id: 'tres-velas', nome: 'Três velas', resumo: 'A verdade, a natureza e o saber, para quando está tudo escuro.', passos: [
    p('gesto', 'Escolha uma dúvida. Ponha três velas num lugar firme, longe de pano. Sem vela, use três pedras.'),
    p('palavra', 'Acenda a primeira, a da verdade. Diga em voz alta o que você já sabe e evita dizer.', { minutos: 2 }),
    p('silencio', 'Acenda a segunda, a da natureza. Olhe pela janela, ou para uma planta, sem procurar resposta.', { minutos: 3 }),
    p('escrita', 'Acenda a terceira, a do saber. Escreva o que falta descobrir, e a quem perguntar.'),
    p('escrita', 'Escreva o primeiro passo, com dia marcado.'),
    p('gesto', 'Apague as três, uma por uma. Não saia de perto com fogo aceso.'),
  ] },
  { id: 'cinco-riachos', nome: 'Os cinco riachos', resumo: 'Um sentido de cada vez, para voltar ao agora.', passos: [
    p('gesto', 'Pegue um copo de água e algo pequeno de comer. Sente-se onde haja ar.'),
    p('silencio', 'Olhe em volta. Ache uma coisa que você nunca tinha notado.', { minutos: 1 }),
    p('silencio', 'Feche os olhos. Conte os sons, do mais longe ao mais perto.', { minutos: 1 }),
    p('respiracao', 'Respire e procure um cheiro. Se não houver, sinta só o ar.', { minutos: 1 }),
    p('gesto', 'Coma e beba devagar. Note o gosto antes de engolir.', { minutos: 2 }),
    p('gesto', 'Passe a mão em algo com textura. Sinta também os pés no chão.', { minutos: 1 }),
    p('escrita', 'Anote qual sentido estava dormindo.'),
  ] },
  { id: 'sentar-e-esquecer', nome: 'Sentar e esquecer', resumo: 'Soltar uma coisa de cada vez, até sobrar o silêncio.', passos: [
    p('gesto', 'Sente-se com as costas soltas e as mãos na barriga.', { minutos: 1 }),
    p('respiracao', 'Deixe o ar entrar e sair no ritmo dele. Sinta a barriga mexer.', { minutos: 2 }),
    p('silencio', 'Solte os barulhos de fora. Eles continuam, e você não vai atrás.', { minutos: 1 }),
    p('silencio', 'Solte a lista do dia. Ela espera.', { minutos: 1 }),
    p('silencio', 'Solte quem você precisa ser. Fique.', { minutos: 3 }),
    p('gesto', 'Volte devagar: mexa os dedos e olhe em volta.'),
  ] },
  { id: 'yin-e-yang-do-dia', nome: 'O yin e o yang do dia', resumo: 'O que hoje pede ação, e o que pede descanso.', materiais: ['papel'], passos: [
    p('gesto', 'De pé, balance o peso de um lado para o outro, até achar o meio.', { minutos: 1 }),
    p('escrita', 'Escreva de um lado do papel o que pede ação hoje.'),
    p('escrita', 'Escreva do outro lado o que pede descanso, escuta ou espera.'),
    p('silencio', 'Olhe os dois lados. Qual está vazio?', { minutos: 1 }),
    p('palavra', 'Diga uma coisa que você vai fazer e uma que vai deixar quieta.'),
  ] },
  { id: 'sete-corpos', nome: 'Subir pelos sete corpos', resumo: 'Do corpo que se toca ao silêncio, uma pergunta em cada degrau.', passos: [
    p('gesto', 'Físico: sente-se bem. Sinta os pés, as costas e o peso do corpo.', { elemento: 'terra', minutos: 1 }),
    p('respiracao', 'Etérico: respire sem pressa e note onde há ânimo e onde há cansaço.', { minutos: 2 }),
    p('silencio', 'Astral: que sentimento está aqui agora? Dê um nome a ele, sem mudar nada.', { elemento: 'agua', minutos: 1 }),
    p('meditacao', 'Mental: escolha uma palavra boa e fique só com ela. Se a mente fugir, volte.', { elemento: 'ar', minutos: 3 }),
    p('escrita', 'Causal: o que o dia de hoje ensinou? Escreva uma frase.'),
    p('visualizacao', 'Búdico: imagine alguém com clareza e deseje o bem a essa pessoa.', { minutos: 1 }),
    p('silencio', 'Átmico: fique em silêncio. Depois, escolha um gesto para amanhã.', { elemento: 'fogo', minutos: 2 }),
  ] },
  { id: 'antes-de-decidir', nome: 'Antes de decidir', resumo: 'Três perguntas para agir sem ferir ninguém.', passos: [
    p('escrita', 'Escreva em uma frase o que você quer fazer.'),
    p('escrita', 'Quem isso pode ferir, contando comigo?'),
    p('escrita', 'Estou respeitando a escolha dos outros, ou tentando mandar nela?'),
    p('silencio', 'Eu quero isso mesmo, ou é só a raiva ou a pressa de hoje?', { minutos: 2 }),
    p('palavra', 'Diga em voz alta o que decidiu, ou que vai esperar até amanhã.'),
  ] },
  { id: 'integrar-sombra', nome: 'Integrar uma sombra', resumo: 'Acolher uma parte sua que ficou de fora.', passos: [
    p('gesto', 'Sente-se com os pés no chão. Você pode parar quando quiser.', { minutos: 1 }),
    p('visualizacao', 'Imagine essa parte na sua frente, na forma que vier. Mantenha a distância que for boa para você.'),
    p('palavra', 'Diga a ela: "eu te vejo". Agradeça pelo que ela tentou proteger.'),
    p('palavra', 'Diga em voz alta o dom que estava preso ali.'),
    p('gesto', 'Ponha a mão no peito. Se fizer sentido, imagine que ela volta a fazer parte de você.'),
    p('escrita', 'Escreva um gesto pequeno que você vai fazer com esse dom.'),
    p('silencio', 'Olhe três coisas ao seu redor e solte o ar devagar.', { minutos: 1 }),
  ] },
  { id: 'banho-ervas', nome: 'Banho de ervas', resumo: 'A erva na água, com uma intenção.', intencao: 'Limpeza', passos: [
    p('gesto', 'Escolha uma erva que você já conhece e que não irrita a sua pele.'),
    p('gesto', 'Prepare a água e espere ficar morna.'),
    p('palavra', 'Diga a intenção do banho.'),
    p('gesto', 'Deixe a água levar o que não precisa ficar.'),
  ] },
  { id: 'mantra', nome: 'Mantra', resumo: 'Um som repetido, por contas ou por tempo.', passos: [
    p('gesto', 'Sente-se e solte os ombros.'),
    p('canto', 'Repita o mantra, em voz alta ou por dentro.', { minutos: 5 }),
    p('silencio', 'Fique no silêncio que veio depois.', { minutos: 1 }),
  ] },
  { id: 'antepassados', nome: 'Memória de quem veio antes', resumo: 'Uma foto, uma luz, uma lembrança.', intencao: 'Gratidão', passos: [
    p('gesto', 'Ponha à sua frente uma foto ou um objeto de quem você quer lembrar.'),
    p('oferenda', 'Ofereça uma luz, uma flor ou um copo de água.'),
    p('palavra', 'Conte uma lembrança.'),
    p('palavra', 'Agradeça e se despeça.'),
  ] },
  { id: 'dia-do-planeta', nome: 'Dia do planeta', resumo: 'Lua na segunda, Marte na terça, Mercúrio na quarta…', fora: ['crista'], passos: [
    p('gesto', 'Escolha uma cor ou um objeto do planeta do dia: domingo, Sol; segunda, Lua; terça, Marte; quarta, Mercúrio; quinta, Júpiter; sexta, Vênus; sábado, Saturno.'),
    p('palavra', 'Diga o que você quer cultivar com ele hoje.'),
    p('visualizacao', 'Imagine esse gesto acontecendo no seu dia.', { minutos: 1 }),
  ] },
  { id: 'pesar-o-coracao', nome: 'Pesar o coração', resumo: 'Olhar o dia sem se castigar.', intencao: 'Limpeza', passos: [
    p('gesto', 'Sente-se e ponha a mão no peito.'),
    p('respiracao', 'Respire devagar, sem forçar.', { minutos: 1 }),
    p('palavra', 'Diga uma coisa do dia que pesou, e uma que deixou o coração leve.'),
    p('escrita', 'Escreva um gesto pequeno para reparar amanhã.'),
    p('visualizacao', 'Imagine o coração e uma pena, um em cada prato, até a balança parar.', { minutos: 1 }),
  ] },
  { id: 'pao-e-agua', nome: 'Pão e água', resumo: 'Oferecer, agradecer e depois comer.', intencao: 'Gratidão', passos: [
    p('gesto', 'Lave as mãos e ponha pão e água num lugar limpo e bonito.'),
    p('oferenda', 'Ofereça a quem você quer honrar.'),
    p('palavra', 'Diga em voz alta o nome dessa pessoa ou desse deus, e agradeça.'),
    p('silencio', 'Fique um instante em silêncio.', { minutos: 1 }),
    p('gesto', 'Coma o pão e beba a água, ou reparta com alguém.'),
  ] },
  { id: 'libacao', nome: 'Libação', resumo: 'Derramar um pouco, agradecer e beber o resto.', intencao: 'Gratidão', passos: [
    p('gesto', 'Lave as mãos e encha um copo de água, leite ou suco.'),
    p('gesto', 'Fique de pé, com o copo numa mão e a outra palma para cima.'),
    p('palavra', 'Diga a quem você oferece e agradeça por uma coisa do dia.'),
    p('oferenda', 'Derrame um pouco na terra, num vaso de planta ou numa tigela.'),
    p('silencio', 'Fique um instante em silêncio.', { minutos: 1 }),
    p('gesto', 'Beba o resto, ou reparta com alguém.'),
  ] },
  { id: 'luz-da-lareira', nome: 'Luz da lareira', resumo: 'Acender uma luz por quem mora com você.', intencao: 'Proteção', passos: [
    p('gesto', 'Arrume um canto da casa, o que todos veem.'),
    p('gesto', VELA),
    p('palavra', 'Cumprimente a casa e diga o nome de quem mora nela, os bichos também.'),
    p('visualizacao', 'Imagine essa luz chegando a cada cômodo.', { minutos: 2 }),
    p('oferenda', 'Ofereça à casa a primeira porção do que você vai comer.'),
    p('gesto', 'Apague a vela antes de sair de perto.'),
  ] },
  { id: 'despedida', nome: 'Despedida', resumo: 'Escrever, ler e deixar ir.', intencao: 'Despedida', passos: [
    p('escrita', 'Escreva o que ficou por dizer.'),
    p('palavra', 'Leia em voz alta ou em silêncio.'),
    p('gesto', 'Rasgue o papel, se quiser.'),
    p('silencio', 'Fique um instante com o que sobrou.', { minutos: 1 }),
  ] },
];

/** Também acha os dos sabás, que não aparecem na lista geral. */
export const modeloPorId = (id: string | null | undefined) => [...MODELOS, ...RITUAIS_DA_RODA].find(modelo => modelo.id === id);

/** Sem caminho escolhido, todos. Com caminhos, some só o que nenhum deles sugere. */
export const modelosPara = (grupos: readonly (GrupoDeCaminho | undefined)[]) =>
  MODELOS.filter(modelo => !grupos.length || grupos.some(grupo => !grupo || !modelo.fora?.includes(grupo)));
