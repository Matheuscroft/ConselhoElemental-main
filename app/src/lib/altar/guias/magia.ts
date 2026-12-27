/**
 * O que é magia (ADR-031, seção 34; Matheus, 25/12/2026): a porta de entrada do Altar. Não dá uma definição: põe cinco respostas lado a lado,
 * sem dizer qual é a certa, mostra as peças de quase todo ritual, onde elas já aparecem no dia, o que esperar e por onde começar. O que é de
 * autores, povos e estudos sai das fontes do fim; os exemplos, as perguntas e os gestos são do app, em rascunho. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';

export type OlharId = 'pratica' | 'povos' | 'mente' | 'ciencia' | 'fe';
export interface Olhar { id: OlharId; /** Quem olha. */ nome: string; curto: string; /** A resposta que a pessoa toca. */ frase: string; tema: string; cor: string; linhas: readonly (readonly [nome: string, texto: string])[]; observe: string }
/** Na ordem em que os raios saem do prisma, de cima para baixo. */
export const OLHARES: readonly Olhar[] = [
  { id: 'pratica', nome: 'Quem pratica', curto: 'Quem pratica', frase: 'Mudar algo com a minha vontade', tema: 'Vontade que vira ato', cor: '#ff8a5c',
    linhas: [['Como responde', 'Magia é usar vontade, símbolo e gesto para mudar algo no mundo ou em si.'], ['Quem disse', 'Aleister Crowley a chamou de ciência e arte de causar mudança de acordo com a vontade. É a definição mais repetida, e não a única.'], ['No dia a dia', 'Você acende uma vela, diz o que quer e, no dia seguinte, dá o primeiro passo.']],
    observe: 'O que você quer mudar que depende também de você?' },
  { id: 'povos', nome: 'Quem estuda os povos', curto: 'Os povos', frase: 'Lidar com o que não controlo', tema: 'Resposta ao incerto', cor: '#ffd166',
    linhas: [['Como responde', 'Magia aparece onde o saber e a técnica não alcançam: o mar, a colheita, a doença, o amor.'], ['Quem disse', 'Bronisław Malinowski viu isso nas ilhas Trobriand: pescar na lagoa calma não pedia rito; pescar em mar aberto, com perigo, pedia.'], ['No dia a dia', 'Antes da prova ou da viagem, você repete um gesto que sempre fez.']],
    observe: 'Em que hora incerta você repete um gesto seu?' },
  { id: 'mente', nome: 'Quem estuda a mente', curto: 'A mente', frase: 'Um momento que me organiza', tema: 'Atenção e calma', cor: '#7ee0a8',
    linhas: [['Como responde', 'O ritual junta a atenção num ponto só e devolve a sensação de ter algo nas mãos.'], ['O que já se viu', 'Em estudos de 2014 e 2016, fazer um pequeno ritual diminuiu a ansiedade antes de uma tarefa e aliviou o peso de uma perda. São estudos, e não promessa.'], ['No dia a dia', 'O mesmo chá, na mesma caneca, avisa o corpo de que o trabalho acabou.']],
    observe: 'Que gesto avisa o seu corpo de que é hora de parar?' },
  { id: 'ciencia', nome: 'Quem mede', curto: 'A ciência', frase: 'Só fico com o que dá para provar', tema: 'O que se consegue testar', cor: '#6cc6ff',
    linhas: [['Como responde', 'Não há prova de que um ritual mude o que está fora da pessoa: a chuva, o sorteio, a vontade de outro.'], ['O que pesa', 'A gente lembra das vezes em que deu certo e esquece as outras. Isso acontece com todo mundo.'], ['No dia a dia', 'Anotar o que fez e o que aconteceu depois ajuda a ver com honestidade.']],
    observe: 'Quando algo deu certo, o que mais ajudou além do ritual?' },
  { id: 'fe', nome: 'Quem tem fé', curto: 'A fé', frase: 'Uma conversa com o sagrado', tema: 'Pedir, agradecer, servir', cor: '#c79bff',
    linhas: [['Como responde', 'Para muita gente, o que age é Deus, um santo, um orixá, um ancestral. A pessoa pede, e não manda.'], ['O que muda', 'Há religiões que separam oração e magia, e há povos que nunca fizeram essa divisão.'], ['No dia a dia', 'Uma oração antes de dormir, um copo de água, uma flor no lugar certo.']],
    observe: 'A quem ou a que você agradece quando algo dá certo?' },
];
export const olharDe = (id: string | null | undefined) => OLHARES.find(item => item.id === id);

export type PecaId = 'intencao' | 'simbolo' | 'gesto' | 'palavra' | 'momento';
export const PECAS: SalaDeCenas = {
  id: 'pecas', nome: 'As cinco peças', curto: 'Peças', lugar: 'As peças', x: 50, y: 50, tema: '', uma: 'peça',
  abertura: 'Mude o povo, o século ou o nome: quase todo ritual é feito das mesmas cinco peças.',
  deOnde: 'Dividir em cinco é um jeito nosso de explicar. Cada tradição tem as suas palavras para isso.',
  cenas: [
    { id: 'intencao', nome: 'A intenção', tema: 'O que você quer', linhas: [['O que é', 'Uma frase curta e clara. Sem ela, o resto é enfeite.'], ['Um exemplo', '“Quero dormir melhor” diz mais do que “quero que tudo melhore”.']], observe: 'O que você quer, em uma frase?', gestos: ['Escrever em uma frase o que eu quero este mês', 'Escolher uma coisa só para cuidar hoje'] },
    { id: 'simbolo', nome: 'O símbolo', tema: 'A coisa que fala por outra', linhas: [['O que é', 'Um objeto, uma cor ou um desenho que guarda a ideia para você.'], ['Um exemplo', 'A aliança é só um anel até alguém dizer o que ela quer dizer.']], observe: 'Que objeto seu vale mais do que custou?', gestos: ['Pôr na mesa um objeto que me lembre do que eu quero', 'Guardar com cuidado um objeto que tem história'], atalho: { rotulo: 'Pedras e o que dizem delas', para: '/altar?compendio=pedras' } },
    { id: 'gesto', nome: 'O gesto', tema: 'O corpo entra', linhas: [['O que é', 'Acender, lavar, amarrar, enterrar. O corpo entende antes da cabeça.'], ['Um exemplo', 'Rasgar a carta velha pesa mais do que só pensar em esquecer.']], observe: 'Que gesto o seu corpo está pedindo?', gestos: ['Lavar as mãos devagar antes de começar o trabalho', 'Rasgar um papel que não preciso mais guardar'] },
    { id: 'palavra', nome: 'A palavra', tema: 'Dizer em voz alta', linhas: [['O que é', 'Uma oração, um nome, uma promessa. Dita, a ideia sai de dentro e passa a existir para os outros.'], ['Um exemplo', '“Eu prometo” muda uma vida, e são só duas palavras.']], observe: 'O que você ainda não disse em voz alta?', gestos: ['Dizer em voz alta o que eu decidi hoje', 'Agradecer a alguém com todas as letras'], atalho: { rotulo: 'O som, a voz e a palavra', para: '/altar?som=' } },
    { id: 'momento', nome: 'A hora e o lugar', tema: 'Um tempo separado', linhas: [['O que é', 'Uma noite de Lua, o nascer do Sol, um canto da casa. O comum fica do lado de fora.'], ['Um exemplo', 'A meia-noite do Ano-Novo é um minuto como outro, e todo mundo para.']], observe: 'Que canto e que hora do dia são só seus?', gestos: ['Separar dez minutos meus antes de dormir', 'Arrumar um canto da casa só para mim'], atalho: { rotulo: 'A Roda do Ano', para: '/altar?roda=' } },
  ],
};

export type CostumeId = 'vela' | 'branco' | 'madeira' | 'moeda' | 'camisa' | 'mala';
export interface Costume { id: CostumeId; nome: string; pecas: Readonly<Record<PecaId, string>>; nota: string }
export const COSTUMES: readonly Costume[] = [
  { id: 'vela', nome: 'Soprar a vela do bolo', pecas: { intencao: 'Um desejo', simbolo: 'Uma chama para cada ano', gesto: 'Fechar os olhos e soprar', palavra: 'Nenhuma: contar o desejo estraga', momento: 'Uma vez por ano, com todos em volta' }, nota: 'Tem até segredo, como nos ritos antigos. Ninguém sabe ao certo como começou.' },
  { id: 'branco', nome: 'Vestir branco na virada', pecas: { intencao: 'Um ano de paz', simbolo: 'A cor branca', gesto: 'Trocar de roupa, pular sete ondas', palavra: '“Feliz Ano-Novo”', momento: 'Meia-noite, na beira do mar' }, nota: 'No Brasil, o costume cresceu com a Umbanda e o Candomblé e as festas para Iemanjá. Vale lembrar de quem veio.' },
  { id: 'madeira', nome: 'Bater na madeira', pecas: { intencao: 'Que o mal não venha', simbolo: 'A madeira', gesto: 'Três batidas', palavra: '“Isola!”', momento: 'Logo depois de falar do perigo' }, nota: 'Uns falam de espíritos das árvores; outros, de uma brincadeira de criança do século 19. A origem é incerta.' },
  { id: 'moeda', nome: 'Jogar moeda na fonte', pecas: { intencao: 'Um pedido', simbolo: 'A moeda, algo de valor', gesto: 'Jogar de costas', palavra: 'O pedido, em silêncio', momento: 'Na viagem, diante da água' }, nota: 'No tempo de Roma já se deixavam moedas em fontes e poços, como oferenda.' },
  { id: 'camisa', nome: 'Usar a camisa da sorte', pecas: { intencao: 'Que o time ganhe', simbolo: 'A camisa daquele título', gesto: 'Vestir e não lavar', palavra: 'O hino', momento: 'Dia de jogo, no mesmo sofá' }, nota: 'O placar não sabe da camisa. A torcida sabe, e é ela que se junta.' },
  { id: 'mala', nome: 'Abençoar quem viaja', pecas: { intencao: 'Que chegue bem', simbolo: 'A porta de casa', gesto: 'O abraço, a mão na testa', palavra: '“Vai com Deus”', momento: 'Na hora da saída' }, nota: 'Quem não tem fé diz “se cuida”. O gesto é o mesmo.' },
];
export const costumeDe = (id: string | null | undefined) => COSTUMES.find(item => item.id === id);

/** A mesma vela, em quatro usos. `x` é o lugar dela no desenho, em cem partes. */
export const QUATRO_VELAS = [
  { id: 'magia', nome: 'Magia', x: 14, uso: 'Acendo a vela para juntar a minha vontade num ponto.', texto: 'A pessoa age: escolhe o símbolo, a hora e o que quer mudar.' },
  { id: 'religiao', nome: 'Religião', x: 38, uso: 'Acendo a vela para agradecer a quem me ouve.', texto: 'Há uma comunidade, uma fé e um jeito de viver. Não é um tipo de magia.' },
  { id: 'supersticao', nome: 'Superstição', x: 62, uso: 'Se a vela apagar, vai dar azar.', texto: 'O medo manda, e a pessoa obedece sem ter escolhido. A palavra também já serviu para diminuir a fé dos outros.' },
  { id: 'magica', nome: 'Mágica de palco', x: 86, uso: 'A vela some, e ninguém viu como.', texto: 'É arte de iludir, com treino e truque. Todo mundo sabe que é truque, e essa é a graça.' },
] as const;
export type VelaId = typeof QUATRO_VELAS[number]['id'];

export const ESPERAR = {
  da: ['Um tempo só seu, sem tela.', 'Clareza sobre o que você quer.', 'Um marco: antes disso, depois disso.', 'Beleza, silêncio e história.', 'Companhia, quando é feito em grupo.'],
  naoSubstitui: ['Médico, remédio e terapia.', 'A conversa que você está adiando.', 'Estudo, trabalho e conta paga.', 'O sim da outra pessoa.', 'Ajuda, quando a tristeza não passa.'],
} as const;

// ---------- por onde começar ----------

export interface Destino { id: string; nome: string; texto: string; para: string }
export const DESTINOS: readonly Destino[] = [
  { id: 'bruxaria', nome: 'Bruxaria', texto: 'Ervas, velas e a casa cuidada', para: '/altar?bruxaria=' },
  { id: 'roda', nome: 'Roda do Ano', texto: 'Festas simples, uma a cada estação', para: '/altar?roda=' },
  { id: 'wicca', nome: 'Wicca', texto: 'Um altar, a Lua e um círculo', para: '/altar?wicca=' },
  { id: 'elementos', nome: 'Magia elemental', texto: 'Fogo, água, ar e terra, e qual é o seu', para: '/altar?elemental=' },
  { id: 'natural', nome: 'Magia natural', texto: 'As forças da natureza, olhadas e testadas', para: '/altar?natural=' },
  { id: 'som', nome: 'O som, a voz e a palavra', texto: 'Dizer, cantar, repetir e calar', para: '/altar?som=' },
  { id: 'popular', nome: 'Magia popular brasileira', texto: 'Benzimento, ervas e a fitinha de três nós', para: '/altar?popular=' },
  { id: 'budismo', nome: 'Budismo', texto: 'Sentar, respirar e olhar a mente', para: '/altar?budismo=' },
  { id: 'taoismo', nome: 'Taoismo', texto: 'Seguir o ritmo das coisas', para: '/altar?taoismo=' },
  { id: 'fengshui', nome: 'Feng shui', texto: 'Arrumar a casa para viver melhor nela', para: '/altar?fengshui=' },
  { id: 'hinduismo', nome: 'Hinduísmo', texto: 'Caminhos do fazer, do saber e do amar', para: '/altar?hinduismo=' },
  { id: 'yoga', nome: 'Yoga', texto: 'Oito passos, do corpo ao silêncio', para: '/altar?yoga=' },
  { id: 'kundalini', nome: 'Kundalini', texto: 'A serpente, os canais e o néctar', para: '/altar?kundalini=' },
  { id: 'iching', nome: 'I Ching', texto: 'Uma pergunta, seis linhas, um conselho', para: '/altar?iching=' },
  { id: 'nordica', nome: 'Tradição nórdica', texto: 'Nove mundos e conselhos diretos', para: '/altar?nordica=' },
  { id: 'celta', nome: 'Tradição celta', texto: 'Árvores, bosque e estações', para: '/altar?celta=' },
  { id: 'grecia', nome: 'Grécia e Roma', texto: 'Os deuses do Olimpo e as máximas', para: '/altar?grecia=' },
  { id: 'egito', nome: 'Egito', texto: 'A noite, a balança e o coração', para: '/altar?egito=' },
  { id: 'hermetismo', nome: 'Hermetismo', texto: 'Sete leis para pensar a vida', para: '/altar?compendio=hermetismo' },
  { id: 'arvore', nome: 'Árvore da Vida', texto: 'Um mapa para estudar com calma', para: '/altar?compendio=cabala-hermetica' },
  { id: 'gnosticismo', nome: 'Gnosticismo', texto: 'Uma história de queda, luz e volta', para: '/altar?gnosticismo=' },
  { id: 'geomancia', nome: 'Geomancia', texto: 'Pontos na areia que respondem a uma pergunta', para: '/altar?geomancia=' },
  { id: 'sonhos', nome: 'Sonhos e viagem astral', texto: 'Um campo à noite para lembrar, perceber e entender o sonho', para: '/altar?sonhos=' },
  { id: 'talismas', nome: 'Velas, nós e talismãs', texto: 'Uma oficina para fazer o seu talismã', para: '/altar?talismas=' },
  { id: 'videncia', nome: 'Adivinhação e vidência', texto: 'Uma sala com água, espelho, xícara, mão, fio e cartas', para: '/altar?videncia=' },
  { id: 'protecao', nome: 'Proteção e limpeza', texto: 'Um castelo para limpar, guardar e saber o que pesa', para: '/altar?protecao=' },
  { id: 'pocoes', nome: 'Poções', texto: 'Uma estante de frascos, cada um com a sua história', para: '/altar?pocoes=' },
  { id: 'jung', nome: 'Jung e o inconsciente', texto: 'Uma ilha para olhar a máscara, a sombra e o que mora embaixo', para: '/altar?jung=' },
  { id: 'cabala', nome: 'Cabala', texto: 'Um pomar para ler, reparar e tratar bem os outros', para: '/altar?cabala=' },
  { id: 'mesopotamia', nome: 'Mesopotâmia', texto: 'Sete portões, quatro ventos e um rei que perde o amigo', para: '/altar?mesopotamia=' },
  { id: 'alquimia', nome: 'Alquimia', texto: 'Mudar por fases, como no laboratório', para: '/altar?alquimia=' },
  { id: 'teosofia', nome: 'Teosofia', texto: 'Os sete corpos e a forma do que se sente', para: '/altar?teosofia=' },
  { id: 'cerimonial', nome: 'Magia cerimonial', texto: 'Rituais passo a passo, com gesto e voz', para: '/altar?cerimonial=' },
  { id: 'angelica', nome: 'Magia angelical', texto: 'De onde vem pedir coisas a anjos', para: '/altar?angelica=' },
  { id: 'teurgia', nome: 'Teurgia', texto: 'Chegar perto do divino, sem mandar nele', para: '/altar?teurgia=' },
  { id: 'caos', nome: 'Magia do caos', texto: 'Testar, anotar e criar os seus sinais', para: '/altar?caos=' },
];
export const destinoDe = (id: string) => DESTINOS.find(item => item.id === id)!;

export interface OpcaoDeComeco { id: string; nome: string; /** O quanto a resposta aponta para cada caminho. */ para: Readonly<Record<string, number>> }
export interface PerguntaDeComeco { id: string; pergunta: string; opcoes: readonly OpcaoDeComeco[] }
/** A primeira pesa mais: é ela que diz do que a pessoa gosta. */
export const PERGUNTAS: readonly PerguntaDeComeco[] = [
  { id: 'gosto', pergunta: 'O que mais te chama?', opcoes: [
    { id: 'natureza', nome: 'A natureza e a casa', para: { bruxaria: 5, roda: 5, elementos: 5, celta: 5, popular: 5, fengshui: 5, natural: 5, protecao: 5, talismas: 5, pocoes: 5, wicca: 4 } },
    { id: 'deuses', nome: 'Deuses e histórias', para: { grecia: 5, egito: 5, mesopotamia: 5, nordica: 5, hinduismo: 5, celta: 4, wicca: 4 } },
    { id: 'simbolos', nome: 'Símbolos e mistérios', para: { arvore: 5, cabala: 5, sonhos: 5, jung: 5, videncia: 5, alquimia: 5, hermetismo: 5, cerimonial: 5, teosofia: 5, gnosticismo: 5, geomancia: 5, teurgia: 5, angelica: 5, kundalini: 4, caos: 4 } },
    { id: 'silencio', nome: 'Silêncio e sabedoria', para: { budismo: 5, taoismo: 5, iching: 5, yoga: 5, hinduismo: 4, hermetismo: 4, som: 5 } },
  ] },
  { id: 'jeito', pergunta: 'De que jeito você aprende?', opcoes: [
    { id: 'fazendo', nome: 'Fazendo com as mãos', para: { bruxaria: 3, wicca: 2, cerimonial: 3, grecia: 1, budismo: 1, elementos: 2, popular: 3, natural: 3, protecao: 3, talismas: 3, pocoes: 2, videncia: 3, geomancia: 3, fengshui: 2, yoga: 2 } },
    { id: 'lendo', nome: 'Lendo e estudando', para: { arvore: 3, cabala: 3, teosofia: 2, egito: 3, mesopotamia: 3, nordica: 2, iching: 2, hermetismo: 2, gnosticismo: 3, angelica: 3, pocoes: 3, natural: 2, celta: 1 } },
    { id: 'sentindo', nome: 'Parando para sentir', para: { budismo: 3, taoismo: 3, yoga: 3, kundalini: 3, sonhos: 3, teurgia: 2, roda: 2, hinduismo: 2, alquimia: 1, teosofia: 2, som: 3 } },
    { id: 'inventando', nome: 'Inventando o meu jeito', para: { caos: 5, elementos: 3, jung: 3, alquimia: 2, celta: 2, iching: 1, nordica: 1 } },
  ] },
  { id: 'busca', pergunta: 'O que você quer agora?', opcoes: [
    { id: 'calma', nome: 'Um pouco de calma', para: { budismo: 2, taoismo: 2, fengshui: 3, protecao: 3, yoga: 2, bruxaria: 1, roda: 1, hinduismo: 1, som: 1, teosofia: 2 } },
    { id: 'conhecer', nome: 'Me conhecer melhor', para: { alquimia: 2, sonhos: 3, jung: 3, videncia: 2, arvore: 2, teosofia: 1, egito: 2, mesopotamia: 2, iching: 2, gnosticismo: 2, geomancia: 2, kundalini: 2, grecia: 1, elementos: 1 } },
    { id: 'mudar', nome: 'Mudar alguma coisa', para: { caos: 2, talismas: 2, cabala: 2, cerimonial: 2, hermetismo: 2, elementos: 2, nordica: 2, yoga: 2, alquimia: 1 } },
    { id: 'celebrar', nome: 'Celebrar e agradecer', para: { roda: 2, wicca: 2, grecia: 2, celta: 2, hinduismo: 2, popular: 2, teurgia: 2, angelica: 2, egito: 1 } },
  ] },
];
export type RespostasDeComeco = Readonly<Record<string, string>>;
/** Dois caminhos, do que mais combina para o segundo; no empate, a ordem da lista. Sem as três respostas, nada. Não é teste: é um palpite. */
export function porOndeComecar(respostas: RespostasDeComeco): Destino[] {
  const escolhidas = PERGUNTAS.map(item => item.opcoes.find(opcao => opcao.id === respostas[item.id]));
  if (escolhidas.some(opcao => !opcao)) return [];
  const soma = (id: string) => escolhidas.reduce((total, opcao) => total + (opcao!.para[id] ?? 0), 0);
  return [...DESTINOS].sort((a, b) => soma(b.id) - soma(a.id)).slice(0, 2);
}

const wiki = (nome: string, pagina: string, lingua = 'en') => ({ nome, url: `https://${lingua}.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DA_MAGIA = {
  abertura: 'Não há uma resposta só. Veja cinco, e fique com a sua.',
  prisma: 'A mesma luz, cinco cores. Toque num raio ou na resposta que mais parece com você.',
  jaFaz: 'Toque num costume e veja as cinco peças dentro dele.',
  velas: 'A mesma vela pode ser quatro coisas. O que muda é o que a pessoa faz com ela.',
  fronteira: 'Na vida, as linhas se misturam. E a palavra já foi arma: no Brasil, a lei de 1890 punia “a magia e seus sortilégios” e serviu para perseguir terreiros.',
  esperar: 'Um ritual pode fazer muito por dentro. Por fora, ele anda junto com o que você faz.',
  comecar: 'Três perguntas e dois palpites. Nada fica guardado.',
  historia: [
    { nome: 'O nome', texto: 'Vem do persa antigo: magu era o nome de um tipo de sacerdote. Os gregos ouviram, chamaram de mágos, e a palavra passou a servir para o rito dos outros.' },
    { nome: 'O medo', texto: 'Entre 1400 e 1775, tribunais da Europa e das colônias inglesas mataram de 40 a 60 mil pessoas por bruxaria.' },
    { nome: 'O truque', texto: 'Em 1584, Reginald Scot publicou um livro contra essa caça e explicou, nele, truques de mágicos. É um dos primeiros livros de mágica de palco.' },
    { nome: 'O estudo', texto: 'James Frazer viu duas ideias na magia: o parecido chama o parecido, e o que se tocou segue ligado. Ele a punha abaixo da religião e da ciência, escada que hoje quase ninguém aceita.' },
    { nome: 'A volta', texto: 'No século 20, Crowley e outros voltaram a usar a palavra com orgulho. Dali vêm boa parte da Wicca e da magia do caos.' },
  ],
  cuidados: ['Nenhum ritual pede que você pare um tratamento. Se alguém pedir, desconfie.', 'Desconfie também de quem cobra caro para tirar um mal que só essa pessoa vê.', 'Rito de tradição fechada se aprende com quem é da casa.'],
  deOnde: 'As ideias de autores e os estudos vêm das fontes abaixo. As cinco peças, os exemplos, as perguntas e os desenhos são do app, em rascunho, à espera de Matheus. Ler e responder não valem pontos.',
  fontes: [
    wiki('Magia, a palavra e as definições', 'Magic_(supernatural)'), wiki('A definição de Crowley', 'Thelema'), wiki('Malinowski, o rito e a incerteza', 'Ritual'), { nome: 'A pesca nas ilhas Trobriand (resumo da obra)', url: 'https://www.taylorfrancis.com/books/9780203866474/chapters/10.4324/9780203866474-25' },
    wiki('A magia simpática de Frazer', 'Sympathetic_magic'), wiki('O pensamento mágico', 'Magical_thinking'), { nome: 'Rituais e ansiedade, estudo de 2016', url: 'https://ideas.repec.org/a/eee/jobhdp/v137y2016icp71-85.html' }, { nome: 'Rituais e luto, estudo de 2014', url: 'https://dash.harvard.edu/bitstream/1/10683152/1/norton%20gino_rituals-and-grief.pdf' },
    wiki('A caça às bruxas', 'Witch_trials_in_the_early_modern_period'), wiki('O livro de Reginald Scot', 'The_Discoverie_of_Witchcraft'), wiki('Bater na madeira', 'Knocking_on_wood'), wiki('Moedas nas fontes', 'Wishing_well'), wiki('Superstição', 'Supersti%C3%A7%C3%A3o', 'pt'),
    { nome: 'As tradições do Ano-Novo no Brasil', url: 'https://agenciabrasil.ebc.com.br/radioagencia-nacional/cultura/audio/2023-12/tradicoes-de-ano-novo-no-brasil-tem-origem-na-umbanda-e-no-candomble' }, { nome: 'A lei de 1890 e os terreiros (governo federal)', url: 'https://www.gov.br/mdh/pt-br/navegue-por-temas/memoria-e-verdade-da-escravidao/publicacoes-1/liberte-nosso-sagrado-vol-ii_.pdf' },
  ],
} as const;
