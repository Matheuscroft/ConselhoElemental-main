/**
 * A Goécia por dentro (ADR-031, seção 45; Matheus, 26/12/2026): a lenda do vaso de bronze, quem os espíritos eram antes de virar demônios, o
 * desenho do círculo, de onde vem o livro e quem trabalha com eles hoje. Completa a lista dos 72, que mora em `lib/altar/espiritos`.
 * É história: não ensina evocação (sem palavras, hora, medida, material ou modo de usar o selo). O que o livro conta foi lido na edição de 1904;
 * as perguntas, os gestos e "O seu vaso" são do app, em rascunho. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';

// ---------- a lenda ----------

const testamento = 'Do Testamento de Salomão, escrito em grego. Os estudiosos discutem a data, do século 1 à Idade Média.';
export const LENDA: SalaDeCenas = {
  id: 'lenda', nome: 'A lenda', curto: 'Lenda', lugar: 'O vaso', x: 50, y: 50, uma: 'cena', tema: 'O rei, o anel e o vaso', abertura: 'Salomão foi rei de Israel, famoso por sábio. Séculos depois, contaram que ele também mandava nos espíritos.',
  deOnde: 'O Salomão dessas histórias é personagem de lenda. Ele não escreveu os livros de magia que levam o nome dele.',
  cenas: [
    { id: 'anel', nome: 'O anel', tema: 'O selo que manda', linhas: [['A história', 'Um demônio roubava metade do pagamento de um menino e sugava a força dele. Salomão rezou, e o arcanjo Miguel lhe deu um anel com um selo. Quem o anel tocava tinha de obedecer.'], ['De onde vem', testamento]], observe: 'O que, na sua vida, é pequeno como um anel e põe ordem em tudo?', gestos: ['Escolher uma regra simples para esta semana', 'Dizer não a um pedido que me cansa'] },
    { id: 'templo', nome: 'Os operários', tema: 'Demônios que carregam pedra', linhas: [['A história', 'Com o anel, Salomão pôs os demônios para construir o templo. A cada um perguntava o nome, o mal que fazia e qual anjo o vencia.'], ['De onde vem', 'Do Testamento de Salomão. O Talmude, dos judeus, conta algo parecido com Asmodeu. No Alcorão, são os jinn que constroem para Salomão.']], observe: 'Que defeito seu, bem guiado, também trabalha para você?', gestos: ['Dar nome a um hábito que me atrapalha', 'Usar a teimosia para terminar algo parado'] },
    { id: 'odre', nome: 'O vento no odre', tema: 'Um espírito preso num saco de couro', linhas: [['A história', 'Um vento destruía a Arábia. Salomão mandou um menino com o anel e um odre, que é um saco de couro. O vento entrou, e o menino amarrou a boca. Depois, o espírito preso ergueu a pedra que ninguém movia.'], ['De onde vem', testamento]], observe: 'Que vento seu precisa de um lugar onde caber?', gestos: ['Escrever num papel tudo o que está rodando na cabeça', 'Respirar devagar antes de responder uma mensagem'] },
    { id: 'lago', nome: 'O vaso no lago', tema: 'Setenta e dois de uma vez', linhas: [['A história', 'Salomão prendeu os 72 num vaso de bronze, por causa do orgulho deles, e o jogou num lago da Babilônia. O povo achou que era tesouro e quebrou o vaso. Todos fugiram para onde estavam antes. Só Belial entrou numa imagem e passou a dar respostas.'], ['De onde vem', 'Do fim da própria Goécia, do século 17.']], observe: 'O que você já abriu só por curiosidade?', gestos: ['Pensar uma noite antes de mexer num assunto antigo', 'Ler até o fim antes de aceitar'], atalho: { rotulo: 'Os 72, um por um', para: '/altar?compendio=espiritos' } },
    { id: 'pescador', nome: 'O gênio do jarro', tema: 'A mesma lenda nas Mil e Uma Noites', linhas: [['A história', 'Um pescador acha na rede um jarro com o selo de Salomão. Abre, e sai um gênio furioso, que quer matá-lo. O pescador diz que não acredita que ele coubesse ali. O gênio volta para mostrar, e o pescador fecha a tampa.'], ['De onde vem', 'Das Mil e Uma Noites. O gênio, ali, é um jinn.']], observe: 'Quando a calma resolveu o que a força não resolvia?', gestos: ['Fazer uma pergunta em vez de discutir', 'Contar dez respirações antes de reagir'] },
  ],
};
export const cenaDaLenda = (id: string | null | undefined) => LENDA.cenas.find(item => item.id === id);

// ---------- quem eram antes ----------

/** `id` é o do espírito em `ESPIRITOS`. A certeza é o quanto se sabe da ligação entre os dois nomes. */
export interface Rosto { id: string; antes: string; tema: string; texto: string; certeza: string }
export const ROSTOS: readonly Rosto[] = [
  { id: 'bael', antes: 'Baal', tema: 'O senhor da chuva, em Canaã', texto: 'Baal quer dizer senhor. Era o deus da tempestade, que mandava chuva para o trigo. Os profetas de Israel combateram o culto dele, e o nome ficou com o lado mau.', certeza: 'A ligação é aceita pelos estudiosos.' },
  { id: 'astaroth', antes: 'Astarte', tema: 'A deusa do amor e da guerra', texto: 'Era ligada à estrela da manhã, que é o planeta Vênus. A Bíblia hebraica a chama de Astoreth e, no plural, Astaroth. De tanto traduzir, a deusa virou um duque homem.', certeza: 'A ligação é aceita pelos estudiosos.' },
  { id: 'berith', antes: 'Baal-Berith', tema: 'O senhor da aliança', texto: 'Era o deus da cidade de Siquém, no livro dos Juízes. Berith quer dizer aliança, a palavra dada. No livro de magia, ele virou um soldado de vermelho.', certeza: 'É provável, pelo nome.' },
  { id: 'phenex', antes: 'A fênix', tema: 'A ave que renasce', texto: 'Gregos e romanos contavam da ave que morre e nasce de novo. Os primeiros cristãos viam nela um sinal de ressurreição. No livro, ela canta doce e espera voltar ao céu.', certeza: 'O nome é o mesmo.' },
  { id: 'asmoday', antes: 'Aeshma', tema: 'A ira, na Pérsia antiga', texto: 'Este já era do mal. Na religião persa, Aeshma era o demônio da raiva, com uma maça sangrenta na mão. Chegou ao livro de Tobias com o nome de Asmodeu.', certeza: 'É provável, mas se discute.' },
  { id: 'amon', antes: 'Amon do Egito', tema: 'O deus escondido, de Tebas', texto: 'Era o grande deus dos egípcios, e o carneiro era um dos animais dele. O nome é igual, mas o livro não diz de onde o tirou. Pode ser só parecido.', certeza: 'Não se sabe ao certo.' },
];
export const rostoDe = (id: string | null | undefined) => ROSTOS.find(item => item.id === id);

// ---------- o desenho no chão ----------

export type ParteId = 'circulo' | 'serpente' | 'mestre' | 'estrelas' | 'triangulo' | 'disco' | 'vaso';
export interface Parte { id: ParteId; nome: string; texto: string; simbolo: string }
export const PARTES: readonly Parte[] = [
  { id: 'circulo', nome: 'O círculo', texto: 'Quem fica dentro está protegido. Em volta vão nomes de Deus, de anjos e das esferas da Cabala.', simbolo: 'O seu espaço: até aqui sou eu.' },
  { id: 'serpente', nome: 'A serpente', texto: 'Num dos manuscritos, os nomes vão escritos no corpo de uma serpente enrolada. Nos outros, só os nomes dão a volta.', simbolo: 'O tempo, que dá voltas em torno da gente.' },
  { id: 'mestre', nome: 'O quadrado', texto: 'É vermelho e fica bem no meio, com a palavra mestre. Ali fica quem conduz.', simbolo: 'O chão firme, de onde se fala.' },
  { id: 'estrelas', nome: 'As estrelas', texto: 'De seis pontas dentro do círculo e de cinco do lado de fora, com nomes de Deus nas pontas.', simbolo: 'O que está em cima e o que está embaixo, em paz.' },
  { id: 'triangulo', nome: 'O triângulo', texto: 'Fica do lado de fora. É onde o espírito teria de aparecer. Leva o nome de Miguel e, no meio, um disco verde-escuro.', simbolo: 'Um lugar marcado para o que assusta.' },
  { id: 'disco', nome: 'O disco', texto: 'De ouro ou prata, seguro na frente do rosto. Serviria contra o bafo de fogo e enxofre do espírito.', simbolo: 'Não respirar a raiva do outro.' },
  { id: 'vaso', nome: 'O vaso', texto: 'De bronze, com o selo na tampa. Lembra o vaso da lenda.', simbolo: 'Guardar para depois o que não cabe agora.' },
];
export const parteDe = (id: string | null | undefined) => PARTES.find(item => item.id === id);

// ---------- hoje ----------

export interface JeitoDeOlhar { id: string; nome: string; texto: string }
export const JEITOS: readonly JeitoDeOlhar[] = [
  { id: 'manda', nome: 'Quem manda neles', texto: 'Segue o livro. Fica no círculo e dá ordens ao espírito em nome de Deus. É o jeito dos manuscritos, cheio de ameaças.' },
  { id: 'respeita', nome: 'Quem os trata como deuses', texto: 'Vê neles deuses antigos que foram difamados. Não manda: oferece vela e incenso, pede e agradece. Chama-se demonolatria. No século 16 a palavra era acusação contra bruxas. Como caminho escolhido, é do século 20 para cá.' },
  { id: 'dentro', nome: 'Quem olha para dentro', texto: 'Na edição de 1904, Aleister Crowley escreveu que os espíritos da Goécia são partes do cérebro humano. Chamar um deles seria acordar um lado seu.' },
  { id: 'estuda', nome: 'Quem estuda a história', texto: 'Lê o livro como um retrato da Europa da época: a corte com reis e duques, os medos e os sonhos de achar tesouro, falar línguas e ser amado.' },
];

export const TEXTOS_DA_GOECIA = {
  abertura: 'Um rei, um vaso e 72 espíritos. O que é lenda, o que é história e quem eles eram antes.',
  aviso: 'Aqui estão a história e os símbolos. O app não ensina a chamar espíritos.',
  fechado: 'Conta a lenda que o rei Salomão prendeu 72 espíritos neste vaso de bronze e o jogou num lago da Babilônia.',
  aberto: 'O povo achou que era tesouro e quebrou o selo. Os 72 saíram de uma vez.',
  rostos: 'Quando uma religião vence outra, os deuses antigos às vezes viram demônios. Arraste para ver quem estava por baixo da figura de 1863.',
  poucos: 'Isso vale para alguns. Da maioria dos 72, ninguém sabe a origem do nome.',
  chao: 'O livro traz este desenho. Toque numa parte para saber o que ela queria dizer.',
  doApp: 'A segunda frase de cada parte é uma leitura do app, para pensar na vida. O livro não diz isso.',
  hoje: 'Quatro jeitos de olhar para o mesmo livro, com gente de verdade em cada um.',
  comum: 'O que os que praticam têm em comum: um nome, um pedido claro, algo em troca e um agradecimento. Lembra a promessa a um santo.',
  fe: 'Não há prova de que esses espíritos existam ou atendam. É questão de fé.',
  cuidados: [
    { nome: 'Exu não é demônio', texto: 'Ele não está na Goécia. É orixá no Candomblé e guia na Umbanda. A mistura nasceu do preconceito contra essas religiões.' },
    { nome: 'Medo não é prova', texto: 'Desconfie de quem diz que há um demônio em você e cobra para tirar.' },
    { nome: 'Quando pedir ajuda', texto: 'Voz, visão ou medo que não passa é assunto para médico ou psicólogo. Não pare remédio por causa de um ritual.' },
  ],
  seuVaso: 'Escreva o que anda rondando a sua cabeça. O vaso segura até a hora que você marcar.',
  guardado: 'Está no vaso. Marque quinze minutos, hoje ou amanhã, só para isso. Fora dessa hora, ele fica fechado.',
  soAqui: 'O que você escreve fica só nesta tela e some quando você sai. Marcar hora para a preocupação é um exercício da psicologia. Os estudos têm resultado misto: ajuda alguns, outros não.',
  historia: [
    { nome: 'A palavra', texto: 'Vem do grego goés, quem faz feitiço, talvez de um verbo que quer dizer lamentar os mortos. Já na Antiguidade era também xingamento: charlatão.' },
    { nome: 'Século 15', texto: 'Um manuscrito francês, o Livro dos Espíritos, lista 47. Trinta deles são quase iguais aos da Goécia.' },
    { nome: '1577', texto: 'Johann Weyer, médico que defendia mulheres acusadas de bruxaria, publica uma lista com 69, sem nenhum selo.' },
    { nome: 'Século 17', texto: 'Alguém que não assinou junta cinco livros na Chave Menor de Salomão. A Goécia é o primeiro, agora com 72 nomes e os selos.' },
    { nome: '1904', texto: 'Samuel Mathers e Aleister Crowley publicam a versão em inglês, que quase todo mundo usa até hoje.' },
    { nome: 'No cinema', texto: 'O rei Paimon é o centro do filme Hereditário, de 2018. Outros nomes da lista vivem em jogos e mangás.' },
    { nome: 'E a teurgia?', texto: 'No Renascimento, Agrippa pôs as duas lado a lado: goécia, com espíritos impuros, e teurgia, com os divinos. Para ele, a primeira era proibida.' },
  ],
  fontes: [
    { nome: 'A edição de 1904, no Projeto Gutenberg', url: 'https://www.gutenberg.org/ebooks/72679' },
    { nome: 'A Chave Menor de Salomão', url: 'https://en.wikipedia.org/wiki/The_Lesser_Key_of_Solomon' },
    { nome: 'O Testamento de Salomão', url: 'https://en.wikipedia.org/wiki/Testament_of_Solomon' },
    { nome: 'A lista de Weyer', url: 'https://en.wikipedia.org/wiki/Pseudomonarchia_Daemonum' },
    { nome: 'A palavra goécia', url: 'https://www.etymonline.com/word/Goetia' },
    { nome: 'Baal', url: 'https://en.wikipedia.org/wiki/Baal' },
    { nome: 'De Astarte a Astaroth', url: 'https://en.wikipedia.org/wiki/Astaroth' },
    { nome: 'Baal-Berith', url: 'https://en.wikipedia.org/wiki/Baal_Berith' },
    { nome: 'Asmodeu e Aeshma', url: 'https://en.wikipedia.org/wiki/Asmodeus' },
    { nome: 'Amon', url: 'https://en.wikipedia.org/wiki/Amun' },
    { nome: 'A fênix', url: 'https://en.wikipedia.org/wiki/Phoenix_(mythology)' },
    { nome: 'Paimon', url: 'https://en.wikipedia.org/wiki/Paimon' },
    { nome: 'O que é demonolatria, por quem pratica', url: 'https://demonolatria.com/en/what-is-demonolatry.html' },
    { nome: 'Marcar hora para a preocupação', url: 'https://pubmed.ncbi.nlm.nih.gov/22977265/' },
  ],
  deOnde: 'O que o livro conta foi lido na edição de 1904. As perguntas, os gestos, os símbolos do círculo e "O seu vaso" são do app, em rascunho, à espera de Matheus. Ler e tocar não valem pontos.',
} as const;
/** Os gestos de quem marca a hora: vão para os Encargos sem dizer de onde vieram. */
export const HORA_MARCADA = { nome: 'Marcar a hora', observe: 'Quinze minutos bastam. Qual é o primeiro passo possível?', gestos: ['Quinze minutos para olhar uma preocupação', 'Escrever uma preocupação e um passo possível'] } as const;
