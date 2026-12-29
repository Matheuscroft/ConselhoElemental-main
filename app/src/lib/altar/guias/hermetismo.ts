/**
 * O hermetismo por dentro (ADR-031; Matheus, 24/12/2026): as ideias centrais, as sete leis do Caibalion e as sete esferas do Corpus, cada
 * uma com um jeito de usar na vida real. As leis vêm dos capítulos II e VIII a XV do livro de 1908; as esferas, do tratado I do Corpus,
 * parágrafo 25, na tradução de Mead. O exemplo, a pergunta e os gestos são nossos, e a tela diz isso. Em rascunho. Puro.
 */
import type { Guia, Sequencia } from './tipos';

const LEIS: Sequencia = {
  tipo: 'leis', nome: 'As sete leis', uma: 'lei', convite: 'Sete regras de como as coisas funcionam: tudo é mente, tudo vibra, tudo tem ritmo. São do Caibalion, de 1908.', abertura: 'São do livro de 1908. Os textos antigos atribuídos a Hermes não trazem esta lista.',
  deOnde: 'O livro termina dizendo que o conhecimento é para usar. Os exemplos, as perguntas, os gestos e a lei de cada dia da semana são do app.',
  semana: ['genero', 'mentalismo', 'correspondencia', 'vibracao', 'polaridade', 'ritmo', 'causa-e-efeito'],
  cenas: [
    { id: 'mentalismo', nome: 'Mentalismo', tema: 'Tudo é mente', diz: 'O Todo é mente, e o universo existe dentro dela, como uma criação mental. Quem entende a mente entende melhor o mundo.',
      exemplo: 'Alguém demora a responder. "Está ocupado" e "está com raiva de mim" partem do mesmo fato e levam a dias bem diferentes.', observe: 'O que aconteceu de verdade, e o que você contou a si sobre isso?',
      gestos: ['Escrever um fato de hoje e, ao lado, o que pensei dele', 'Perguntar em vez de supor, numa conversa', 'Escolher onde pôr a atenção na próxima hora'],
      cuidado: 'Pensar diferente ajuda, mas não muda tudo. Doença, perda e injustiça não são culpa do seu pensamento.', atalho: { rotulo: 'Escrever no Meu diário', para: '/diario' } },
    { id: 'correspondencia', nome: 'Correspondência', tema: 'O que está em cima é como o que está embaixo', diz: 'Os planos da vida seguem os mesmos padrões. Pelo que se conhece, dá para entender o que ainda não se conhece.',
      exemplo: 'A mesa cheia de coisas por resolver às vezes se parece com a cabeça. Arrumar uma gaveta pode clarear as duas.', observe: 'O que do seu lado de fora se parece com o seu lado de dentro?',
      gestos: ['Arrumar um canto pequeno da casa', 'Achar um padrão que se repete no trabalho e em casa', 'Cuidar do corpo num dia de cabeça cheia'],
      cuidado: 'Semelhança é uma pista, e não uma prova.', atalho: { rotulo: 'Ver os seus Corpos', para: '/corpos' } },
    { id: 'vibracao', nome: 'Vibração', tema: 'Nada está parado', diz: 'Tudo se move, e as diferenças vêm do ritmo do movimento. Para o livro, os estados da mente também vibram, e a atenção muda essa vibração.',
      exemplo: 'Você chega tenso, põe uma música, toma um banho, e meia hora depois o corpo é outro.', observe: 'Como você está agora: acelerado, pesado ou leve?',
      gestos: ['Ouvir uma música que muda o meu ritmo', 'Andar dez minutos antes de responder', 'Ficar uma hora longe das notícias'],
      cuidado: 'É uma imagem para estados da mente. Não é a vibração da física, e nenhuma frequência tem prova de cura.', atalho: { rotulo: 'Respirar, nos Chakras', para: '/chakras' } },
    { id: 'polaridade', nome: 'Polaridade', tema: 'Os opostos são graus da mesma coisa', diz: 'Quente e frio são a mesma coisa em graus diferentes. Medo e coragem também. Por isso o livro propõe cultivar o polo oposto, em vez de brigar com o que se sente.',
      exemplo: 'Antes de falar em público, você não precisa acabar com o medo. Precisa de um grau a mais de coragem.', observe: 'O que você sente, e qual é o outro polo disso?',
      gestos: ['Dar um passo de coragem do tamanho de hoje', 'Dizer uma coisa boa sobre alguém que me irrita', 'Trocar "nunca" por "ainda não" numa frase minha'],
      cuidado: 'Primeiro se reconhece o que se sente. Transmutar não é negar.', modelo: 'transmutacao', atalho: { rotulo: 'Começar uma Magnum Opus', para: '/altar?aba=diario' } },
    { id: 'ritmo', nome: 'Ritmo', tema: 'Tudo vai e volta', diz: 'Há maré em tudo: avanço e recuo, subida e descida. Quanto o pêndulo vai para um lado, tanto volta para o outro. Não dá para pará-lo, mas dá para não ir junto até o fim.',
      exemplo: 'Depois de uma semana intensa vem o cansaço. Quem espera por ele descansa. Quem não espera acha que fracassou.', observe: 'Você está na subida, no alto ou na descida?',
      gestos: ['Deixar uma decisão grande para depois de dormir', 'Marcar um descanso logo depois de um dia cheio', 'Fazer a versão pequena do hábito, num dia ruim'],
      cuidado: 'Tristeza que não passa não é só uma maré. Vale procurar ajuda.', atalho: { rotulo: 'Ver a sua Maré', para: '/mare' } },
    { id: 'causa-e-efeito', nome: 'Causa e efeito', tema: 'Nada vem do nada', diz: 'Todo efeito tem uma causa, e acaso é o nome que se dá à causa que não se viu. O livro convida a ser causa mais vezes, em vez de só ser levado pelos outros e pelo humor do dia.',
      exemplo: 'O sono ruim de hoje pode ter começado no café do fim da tarde ou na tela da meia-noite.', observe: 'O que se repete na sua vida, e o que costuma vir logo antes?',
      gestos: ['Achar o que veio antes de um problema que se repete', 'Preparar hoje uma coisa que facilita amanhã', 'Mudar uma causa pequena e olhar por uma semana'],
      cuidado: 'Muita coisa tem causa fora de você. Isto não serve para culpar quem sofreu.', atalho: { rotulo: 'Ver os seus Ciclos', para: '/ciclos' } },
    { id: 'genero', nome: 'Gênero', tema: 'Criar pede dois movimentos', diz: 'O livro chama de masculino o que lança e começa, e de feminino o que acolhe e dá forma. Toda pessoa tem os dois, e nada se cria só com um.',
      exemplo: 'Um projeto pede ideias novas e também a paciência de terminar. Muitas vezes, um dos dois está faltando.', observe: 'Agora falta começar ou falta dar forma?',
      gestos: ['Começar em dez minutos algo que só ficou na ideia', 'Terminar uma coisa antes de abrir outra', 'Escutar até o fim antes de dar a minha ideia'],
      cuidado: 'São nomes de 1908 para dois movimentos. Não dizem como homens e mulheres são ou devem ser.', atalho: { rotulo: 'Ver as Grandes Obras', para: '/grandes-obras' } },
  ],
};

const ESFERAS: Sequencia = {
  tipo: 'esferas', nome: 'As sete esferas', uma: 'esfera', convite: 'Sete céus, um por planeta. A alma sobe e deixa em cada um um peso, como a cobiça ou a mentira. São do Corpus Hermeticum, dos séculos II e III.', abertura: 'No primeiro tratado, a alma sobe por sete céus e deixa em cada um o que não é dela. Depois, leve, chega ao oitavo.',
  deOnde: 'No texto, a subida vem depois da morte. Usar cada céu como pergunta para a vida de agora é uma leitura do app, e o dia da semana segue o planeta.',
  semana: ['sol', 'lua', 'marte', 'mercurio', 'jupiter', 'venus', 'saturno'],
  cenas: [
    { id: 'lua', nome: 'Lua', tema: 'Crescer e minguar', diz: 'No primeiro céu, a alma devolve a força de aumentar e diminuir, o vaivém de tudo o que tem corpo.',
      exemplo: 'O corpo muda, a energia muda, a fase muda. Lutar contra isso às vezes cansa mais do que a mudança.', observe: 'Que mudança você ainda não aceitou?',
      gestos: ['Fazer hoje só o que cabe na energia de hoje', 'Olhar com calma uma mudança em mim', 'Guardar ou doar algo de uma fase que passou'], atalho: { rotulo: 'Ver a Lua', para: '/lua' } },
    { id: 'mercurio', nome: 'Mercúrio', tema: 'A esperteza que prejudica', diz: 'No segundo céu fica a trama do mal: a inteligência usada para enganar.',
      exemplo: 'Uma indireta no grupo, um detalhe que você "esqueceu" de contar, uma fofoca que rende.', observe: 'Onde você tem dado voltas em vez de falar claro?',
      gestos: ['Contar o detalhe que deixei de fora', 'Dizer direto o que eu diria por indireta', 'Não passar adiante uma fofoca'], atalho: { rotulo: 'Abrir os Laços', para: '/lacos' } },
    { id: 'venus', nome: 'Vênus', tema: 'O desejo que ilude', diz: 'No terceiro céu fica a ilusão dos desejos: querer tanto que já não se vê a coisa como ela é.',
      exemplo: 'A compra que parecia resolver a semana e, no dia seguinte, está esquecida na sacola.', observe: 'O que você quer de verdade, por baixo desse desejo?',
      gestos: ['Esperar um dia antes de comprar', 'Escrever o que espero sentir quando tiver isso', 'Aproveitar algo de que gosto e que já tenho'],
      cuidado: 'Desejar não é defeito. O peso é a ilusão.', atalho: { rotulo: 'Pôr na lista de desejos', para: '/listas' } },
    { id: 'sol', nome: 'Sol', tema: 'A vontade de mandar', diz: 'No quarto céu fica a arrogância de quem quer dominar.',
      exemplo: 'A discussão em que você já entendeu o outro lado, mas continua só para vencer.', observe: 'Onde ter razão ficou mais importante do que a pessoa?',
      gestos: ['Reconhecer um erro meu sem me justificar', 'Dar o crédito a quem ajudou', 'Deixar outra pessoa escolher hoje'],
      cuidado: 'Pôr limite e saber o próprio valor não é arrogância.' },
    { id: 'marte', nome: 'Marte', tema: 'A ousadia sem cuidado', diz: 'No quinto céu ficam a audácia que desrespeita e a pressa de quem se arrisca sem pensar.',
      exemplo: 'A mensagem escrita com raiva e enviada em dez segundos.', observe: 'O que você faz no impulso e depois precisa consertar?',
      gestos: ['Guardar a mensagem e reler daqui a uma hora', 'Respirar três vezes antes de responder', 'Consertar algo que fiz na pressa'], atalho: { rotulo: 'Respirar, nos Chakras', para: '/chakras' } },
    { id: 'jupiter', nome: 'Júpiter', tema: 'A riqueza a qualquer custo', diz: 'No sexto céu fica a busca de riqueza por meios ruins.',
      exemplo: 'Aceitar mais um trabalho por medo de faltar, e pagar com o sono e com quem está em casa.', observe: 'Quanto é suficiente para você?',
      gestos: ['Olhar as contas do mês com calma', 'Repartir algo que tenho de sobra', 'Dizer não a um ganho que custa caro demais'],
      cuidado: 'Querer estabilidade não é ganância.', atalho: { rotulo: 'Abrir o Cofre', para: '/cofre' } },
    { id: 'saturno', nome: 'Saturno', tema: 'A mentira que prende', diz: 'No sétimo céu fica a falsidade que arma ciladas, a última coisa a ser deixada.',
      exemplo: '"Está tudo bem", dito tantas vezes que você mesmo quase acredita.', observe: 'Que mentira, contada aos outros ou a si, dá mais trabalho para manter?',
      gestos: ['Dizer uma verdade pequena, com cuidado', 'Escrever o que tenho fingido que não vejo', 'Desmarcar um combinado que não vou cumprir'],
      cuidado: 'Se dizer a verdade puser você em risco, cuide primeiro da sua segurança.', atalho: { rotulo: 'Escrever no Meu diário', para: '/diario' } },
  ],
};

/** Uma palavra grega dos textos: como se lê, o que quer dizer ali e onde aparece. A pergunta é do app. */
export interface PalavraGrega { id: string; nome: string; grego: string; curto: string; texto: string; onde: string; observe: string }
export const PALAVRAS_DO_CORPUS: readonly PalavraGrega[] = [
  { id: 'nous', nome: 'Nous', grego: 'νοῦς', curto: 'A mente que vê', texto: 'Não é o pensamento que fala sem parar. É a mente que vê de uma vez, por dentro. É um dos nomes de Deus e também o que, na pessoa, consegue conhecê-lo.', onde: 'No tratado I, quem fala é o próprio Nous, com o nome de Poimandres. No IV, Deus enche de nous uma grande taça e convida os corações a mergulhar.', observe: 'Quando foi a última vez que você entendeu algo de repente?' },
  { id: 'gnosis', nome: 'Gnose', grego: 'γνῶσις', curto: 'Conhecer de perto', texto: 'É conhecer como se conhece uma pessoa, e não como se sabe um fato. No Corpus, é conhecer Deus, e é isso que salva.', onde: 'O tratado X diz que a gnose é a meta do saber. Diz também que ela é silêncio, com os sentidos em descanso.', observe: 'O que você sabe de cor e ainda não viveu?' },
  { id: 'episteme', nome: 'Episteme', grego: 'ἐπιστήμη', curto: 'O saber que se explica', texto: 'É o conhecimento que cabe em palavras, com estudo e razão. Não é menor: é presente de Deus e leva até a gnose.', onde: 'Tratado X, lado a lado com a gnose.', observe: 'O que você precisa estudar um pouco mais?' },
  { id: 'logos', nome: 'Logos', grego: 'λόγος', curto: 'Palavra e razão', texto: 'É a palavra que põe ordem. Toda pessoa tem logos, a razão. O nous, diz Hermes, fica como um prêmio a buscar.', onde: 'No tratado I, um Logos santo desce da luz sobre a natureza escura. No IV, ele é repartido entre todos.', observe: 'Que palavra sua pôs ordem em algo esta semana?' },
  { id: 'psique', nome: 'Psique', grego: 'ψυχή', curto: 'Alma', texto: 'É o que dá vida e sente. O vício dela, para Hermes, é a ignorância, e a virtude é a gnose.', onde: 'O tratado X descreve camadas: a mente na razão, a razão na alma, a alma no sopro e o sopro no corpo.', observe: 'Como está a sua alma hoje, em uma palavra?' },
  { id: 'pneuma', nome: 'Pneuma', grego: 'πνεῦμα', curto: 'Sopro', texto: 'É sopro, vento e espírito, tudo na mesma palavra. No tratado X, corre com o sangue pelo corpo e faz viver.', onde: 'Tratado X. É a mesma raiz de "pneu", que se enche de ar.', observe: 'Como está a sua respiração agora?' },
  { id: 'anthropos', nome: 'Anthropos', grego: 'ἄνθρωπος', curto: 'O ser humano', texto: 'É o primeiro ser humano, filho da Mente e belo como ela. Ele se apaixona pela natureza e desce. Por isso somos duplos: mortais no corpo, imortais no essencial.', onde: 'Tratado I. A descida é por amor, e não por castigo.', observe: 'O que em você continua igual quando tudo muda?' },
  { id: 'demiurgo', nome: 'Demiurgo', grego: 'δημιουργός', curto: 'O artesão do mundo', texto: 'Queria dizer artesão, quem faz com as mãos. Aqui é uma segunda mente, que dá forma às coisas, e não é má.', onde: 'No tratado I, ele faz os sete governadores do céu. Em muitos textos gnósticos, vira o criador que se acha o único.', observe: 'O que você está fazendo com as próprias mãos?' },
  { id: 'heimarmene', nome: 'Heimarmene', grego: 'εἱμαρμένη', curto: 'Destino', texto: 'É o destino, o governo dos sete planetas. No essencial, a pessoa está acima dele. Enquanto tem corpo, vive sujeita a ele.', onde: 'Tratado I.', observe: 'O que você não escolheu, e o que ainda pode escolher?' },
  { id: 'agathon', nome: 'Agathon', grego: 'ἀγαθόν', curto: 'O Bem', texto: 'O Bem não é uma qualidade de Deus: é outro nome dele. No mundo, o que chamamos de bem vem misturado.', onde: 'O tratado VI diz que o Bem só existe em Deus. No I, quem conhece a si mesmo chega ao Bem.', observe: 'Que pedaço de bem apareceu no seu dia?' },
  { id: 'metanoia', nome: 'Metanoia', grego: 'μετάνοια', curto: 'Mudar a mente', texto: 'Costuma ser traduzida como arrependimento. Ao pé da letra, é mudar a mente e tomar outro caminho.', onde: 'No fim do tratado I, um chamado às pessoas: mudem, e larguem a ignorância.', observe: 'Sobre o que você já mudou de ideia sem contar a ninguém?' },
  { id: 'palingenesia', nome: 'Palingenesia', grego: 'παλιγγενεσία', curto: 'Nascer de novo', texto: 'É renascer em vida. Doze tormentos saem quando chegam dez forças: conhecer afasta a ignorância, a alegria afasta a tristeza, a partilha afasta a ganância.', onde: 'Tratado XIII. Ele diz que esse nascimento vem de uma sabedoria que entende em silêncio.', observe: 'Que força, se chegasse hoje, levaria embora o que pesa?' },
];

/** Pelo id da ficha do Compêndio. */
export const SEQUENCIAS_DO_HERMETISMO: Readonly<Record<string, Sequencia>> = { caibalion: LEIS, 'corpus-hermeticum': ESFERAS };

const HERMETISMO: Guia = {
  abertura: 'Não é um livro só. É uma família de textos atribuídos a Hermes Trismegisto: uns falam de Deus e da alma, outros de astros, metais e plantas.',
  ideias: [
    { nome: 'O Todo', texto: 'Deus é o Todo e também quem o criou. Está além do mundo e dentro dele.' },
    { nome: 'A mente', texto: 'Mente, ou nous, em grego, é um dos nomes de Deus nos textos antigos. É também o que permite à pessoa conhecê-lo.' },
    { nome: 'A gnose', texto: 'É conhecer Deus de perto, como se conhece uma pessoa. O Corpus diz que é a meta de todo saber.' },
    { nome: 'Conhecer a si', texto: 'Quem aprende a conhecer a si mesmo chega ao Bem, diz o primeiro tratado do Corpus.' },
    { nome: 'Em cima e embaixo', texto: 'O que está em cima é como o que está embaixo. A frase vem da Tábua de Esmeralda.' },
    { nome: 'Renascer', texto: 'O tratado XIII conta doze tormentos, como a ignorância, a tristeza e a inveja, que saem quando chegam dez forças, como a alegria, a partilha e a verdade.' },
    { nome: 'As três artes', texto: 'A Tábua fala em três partes da sabedoria do universo. A tradição as leu como alquimia, astrologia e teurgia.' },
  ],
  situacoes: [
    { frase: 'Estou com medo de algo', ficha: 'caibalion', cena: 'polaridade' },
    { frase: 'O mesmo problema volta sempre', ficha: 'caibalion', cena: 'causa-e-efeito' },
    { frase: 'Eu estava bem e desanimei', ficha: 'caibalion', cena: 'ritmo' },
    { frase: 'Minha cabeça não para', ficha: 'caibalion', cena: 'mentalismo' },
    { frase: 'Está tudo bagunçado, dentro e fora', ficha: 'caibalion', cena: 'correspondencia' },
    { frase: 'Tenho ideias e não termino', ficha: 'caibalion', cena: 'genero' },
    { frase: 'Quero mudar o clima do meu dia', ficha: 'caibalion', cena: 'vibracao' },
    { frase: 'Respondi no impulso', ficha: 'corpus-hermeticum', cena: 'marte' },
    { frase: 'Quero muito comprar algo', ficha: 'corpus-hermeticum', cena: 'venus' },
    { frase: 'Quero ter razão numa briga', ficha: 'corpus-hermeticum', cena: 'sol' },
    { frase: 'Trabalho demais por medo de faltar', ficha: 'corpus-hermeticum', cena: 'jupiter' },
    { frase: 'Estou escondendo uma verdade', ficha: 'corpus-hermeticum', cena: 'saturno' },
  ],
  legado: [
    { id: 'alquimia-ocidental', texto: 'Era chamada de arte hermética' }, { id: 'cabala-hermetica', texto: 'Soma a Árvore da Vida, os planetas e o tarô' },
    { id: 'rosacruz', texto: 'Junta cristianismo esotérico e hermetismo' }, { id: 'golden-dawn', texto: 'Ordem inglesa do fim do século XIX' },
  ],
  fontes: [
    { nome: 'Hermetica', url: 'https://en.wikipedia.org/wiki/Hermetica' }, { nome: 'Corpus, tratado I', url: 'https://web.archive.org/web/2024/http://gnosis.org/library/hermes1.html' },
    { nome: 'Corpus, tratado IV, a taça', url: 'https://web.archive.org/web/2024/http://gnosis.org/library/hermes4.html' }, { nome: 'Corpus, tratado VI', url: 'https://web.archive.org/web/2024/http://gnosis.org/library/hermes6.html' },
    { nome: 'Corpus, tratado X, a chave', url: 'https://web.archive.org/web/2024/http://gnosis.org/library/hermes10.html' }, { nome: 'Corpus, tratado XIII', url: 'https://web.archive.org/web/2024/http://gnosis.org/library/hermes13.html' },
  ],
};
export const GUIAS_DO_HERMETISMO: Readonly<Record<string, Guia>> = { hermetismo: HERMETISMO };
