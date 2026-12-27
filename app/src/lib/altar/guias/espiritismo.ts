/**
 * Espiritismo (ADR-031, seção 55; Matheus, 26/12/2026): uma noite no centro, a viagem do espírito, de onde vem, o obsessor e a mediunidade.
 * É religião viva: a página conta o que ela ensina e diz de quem é a crença. Nada aqui ensina a receber espírito, a escrever por ele ou a dar
 * passe, e o app não diz que alguém é médium ou tem obsessor. Kardec, Bezerra e Chico aparecem pelos objetos, sem rosto. As perguntas e os
 * gestos são do app, em rascunho, até alguém de dentro ler. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';
import type { PassoDoDesenho, Resposta } from './umbanda';

// ---------- uma noite no centro ----------

export const NOITE_NO_CENTRO: readonly PassoDoDesenho[] = [
  { id: 'centro-chegada', nome: 'A chegada', texto: 'Alguém recebe na porta, escuta e explica como funciona. Não precisa ser da religião.' },
  { id: 'centro-palestra', nome: 'A palestra', texto: 'Uma pessoa fala sobre o Evangelho ou sobre a vida. Parece uma aula: a casa lê e estuda muito.' },
  { id: 'centro-passe', nome: 'O passe', texto: 'Os passistas estendem as mãos perto de quem está sentado, em silêncio. Para a religião, é doação de energia. A reunião com médiuns costuma ser outra, fechada.' },
  { id: 'centro-agua', nome: 'A água', texto: 'Um copinho de água, depois da prece. Os espíritas chamam de água fluidificada.' },
  { id: 'centro-saida', nome: 'A saída', texto: 'Uma prece curta e boa noite. Muitas casas também fazem sopa e juntam roupa para quem precisa.' },
];

// ---------- a viagem do espírito ----------

/** Um ponto da viagem: `x` e `y` em % do desenho em pé. */
export interface PontoDaViagem extends Resposta { x: number; y: number }
export const VIAGEM: readonly PontoDaViagem[] = [
  { id: 'nascer', nome: 'Nascer', texto: 'O espírito volta a um corpo. Ele esquece as vidas de antes, para começar sem esse peso.', x: 21, y: 78 },
  { id: 'viver', nome: 'Viver', texto: 'A vida é uma escola. Amar, errar e consertar fazem parte da lição.', x: 50, y: 88 },
  { id: 'morrer', nome: 'Morrer', texto: 'Só o corpo acaba. O espírito segue inteiro, com a memória e o jeito que tinha.', x: 80, y: 77 },
  { id: 'soltar', nome: 'Soltar-se', texto: 'Um corpo mais leve, o perispírito, acompanha o espírito. Uns se soltam logo. Outros demoram, presos ao que deixaram.', x: 85, y: 46 },
  { id: 'reencontrar', nome: 'Reencontrar', texto: 'Entre uma vida e outra, ele revê quem ama, olha o que fez e aprende. Não há inferno para sempre.', x: 50, y: 17 },
  { id: 'escolher', nome: 'Escolher a volta', texto: 'Antes de voltar, ele escolhe que tipo de prova vai enfrentar. E a cada volta pode ficar melhor, até não precisar mais.', x: 15, y: 45 },
];

// ---------- de onde vem ----------

export const ORIGEM_DO_ESPIRITISMO: SalaDeCenas = {
  id: 'origem-espirita', nome: 'De onde vem', curto: 'De onde vem', lugar: 'A estrada', x: 50, y: 50, uma: 'época', tema: 'De uma casa nos Estados Unidos a Uberaba', abertura: 'Começa com batidas numa parede, vira livro em Paris e cria raiz no Brasil.',
  deOnde: 'As datas vêm de livros, jornais e estudos. Uma parte é contada pelos próprios espíritas, e a cena avisa quando é assim.',
  cenas: [
    { id: 'batidas', nome: 'As batidas', tema: 'Hydesville, Estados Unidos, 1848', linhas: [['O que se conta', 'As irmãs Kate e Maggie Fox dizem conversar com um morto por batidas na casa. A notícia corre, e muita gente começa a tentar também.'], ['O que se discute', 'Em 1888, Maggie mostrou num teatro que fazia o som com os dedos do pé. Um ano depois, voltou atrás e disse que confessou por dinheiro.']], observe: 'Em que você quis tanto acreditar que não conferiu?', gestos: ['Conferir uma notícia antes de passar adiante', 'Admitir um erro pequeno para alguém'], cuidado: 'Essa história é do movimento que veio antes. O livro de Kardec só sai nove anos depois.' },
    { id: 'professor', nome: 'O professor', tema: 'Paris, 1857', linhas: [['O que houve', 'Mesas que giravam e batiam viraram moda nas salas de visita. O professor Rivail foi olhar, fez centenas de perguntas por meio de médiuns e pôs as respostas em ordem.'], ['O livro', 'O Livro dos Espíritos saiu em 18 de abril de 1857. Ele assinou com outro nome: Allan Kardec.'], ['Como ele via', 'Queria juntar ciência, filosofia e moral. A ciência não aceitou a parte dela.']], observe: 'Que pergunta você carrega há anos sem procurar resposta?', gestos: ['Escrever três perguntas que quero responder', 'Ler dez páginas sobre um assunto novo'] },
    { id: 'salvador', nome: 'A Bahia primeiro', tema: 'Salvador, 1865', linhas: [['O que houve', 'O jornalista Teles de Menezes funda um grupo e faz a primeira sessão registrada no país, em 17 de setembro.'], ['Depois', 'No Rio, em 1884, nasce a Federação Espírita Brasileira.']], observe: 'Com quem você gostaria de estudar alguma coisa?', gestos: ['Chamar alguém para ler o mesmo livro', 'Entrar num grupo de estudo'] },
    { id: 'lei', nome: 'Caso de polícia', tema: '1890', linhas: [['O que houve', 'O Código Penal da República transforma em crime "praticar o espiritismo".'], ['Quem pagou mais', 'Os espíritas reclamaram. O relator respondeu que a lei mirava o "baixo espiritismo", apelido que caía sobre as casas negras e pobres.']], observe: 'Quando você se livrou de uma culpa, ela caiu em quem?', gestos: ['Corrigir um boato sobre alguém', 'Defender quem não está na sala'], atalho: { rotulo: 'A mesma lei e os terreiros', para: '/altar?candomble=' } },
    { id: 'medico', nome: 'O médico dos pobres', tema: 'Bezerra de Menezes, 1831 a 1900', linhas: [['Quem foi', 'Médico e político cearense que viveu no Rio e presidiu a Federação. Atendia de graça quem não podia pagar.'], ['O que se conta', 'Uma mãe não tinha como comprar o remédio do filho, e ele deu a ela o próprio anel de formatura.']], observe: 'O que você sabe fazer que alguém precisa e não pode pagar?', gestos: ['Oferecer uma hora do meu trabalho a alguém', 'Doar uma roupa boa a quem precisa'], cuidado: 'A história do anel vem das biografias escritas por espíritas.' },
    { id: 'lapis', nome: 'O lápis de Chico', tema: 'Chico Xavier, 1910 a 2002', linhas: [['Quem foi', 'Mineiro, funcionário público e o médium mais conhecido do país. São mais de 400 livros, que ele dizia não serem dele.'], ['O dinheiro', 'Cedeu os direitos dos livros para a caridade.'], ['No tribunal', 'Em 1944, a família do escritor Humberto de Campos cobrou direitos na Justiça. O juiz não quis decidir se existe mediunidade.'], ['Na TV', 'Em 1971, a entrevista dele no Pinga-Fogo parou o país.']], observe: 'O que você faria mesmo sem levar o crédito?', gestos: ['Ajudar alguém sem contar para ninguém', 'Escrever uma carta à mão para uma pessoa'] },
  ],
};
export const epocaEspirita = (id: string | null | undefined) => ORIGEM_DO_ESPIRITISMO.cenas.find(item => item.id === id);

// ---------- o obsessor ----------

export const OBSESSOR: readonly Resposta[] = [
  { id: 'quem-e', nome: 'Quem é o obsessor?', texto: 'Para o espiritismo, é alguém que já viveu e insiste em atrapalhar um vivo, por mágoa, vingança ou apego. Não é demônio.' },
  { id: 'conversa', nome: 'Como se cuida?', texto: 'Com conversa. Kardec pede firmeza e bondade com o espírito, e prece por ele. As casas chamam isso de desobsessão, e a reunião costuma ser fechada.' },
  { id: 'exorcismo', nome: 'É exorcismo?', texto: 'Não. Kardec escreveu que as fórmulas de exorcismo só fazem esses espíritos rir. A ideia é convencer, e não expulsar.' },
  { id: 'minha-parte', nome: 'E a pessoa, faz o quê?', texto: 'Muda o que está ao alcance dela: o rancor, o hábito, a companhia. Para Kardec, sem isso o resto não segura.' },
  { id: 'doenca', nome: 'E se for doença?', texto: 'Pode ser, e o app não diz que alguém tem obsessor. Depressão, epilepsia, psicose e luto pedem médico e psicólogo. Voz que manda ou vontade de morrer pede ajuda agora: SAMU 192 ou CVV 188.' },
];

// ---------- a mediunidade ----------

export const MEDIUNIDADE: readonly Resposta[] = [
  { id: 'escrita', nome: 'Escrita', texto: 'É a psicografia. O médium escreve, e a mensagem é atribuída a um espírito. Pode ser um recado, um poema ou um livro inteiro.' },
  { id: 'fala', nome: 'Fala', texto: 'É a psicofonia. O espírito falaria pela voz do médium. Quem conduz a reunião conversa com ele.' },
  { id: 'visao', nome: 'Visão e escuta', texto: 'Alguns médiuns dizem ver ou ouvir espíritos. Se isso assusta, manda ou atrapalha a vida, procure um médico.' },
  { id: 'todos', nome: 'Todo mundo tem?', texto: 'Kardec diz que quase todos têm um começo disso. O nome médium fica para quem tem de um jeito forte. Ninguém é obrigado a desenvolver.' },
  { id: 'provas', nome: 'E a prova?', texto: 'A ciência não aceita como provado que a mensagem venha de um morto. Pesquisadores estudam o assunto há mais de um século, e muita fraude já apareceu.' },
  { id: 'passe-funciona', nome: 'O passe funciona?', texto: 'Estudos pequenos viram menos ansiedade em quem tomou passe. É pouco para afirmar, e ele não troca tratamento.' },
];

// ---------- espiritismo e umbanda ----------

export const ESPIRITISMO_E_UMBANDA: readonly (readonly [nome: string, espiritismo: string, umbanda: string])[] = [
  ['De onde vem', 'Paris, 1857', 'Brasil, de raiz africana, indígena, católica e espírita'],
  ['O que se vê', 'Cadeiras, mesa e livros', 'Altar, roupa branca, velas e ervas'],
  ['O som', 'Silêncio e prece', 'Canto, palma e, em muitas casas, tambor'],
  ['Os espíritos', 'Falam quase sempre em reunião fechada', 'Aconselham na gira, frente a frente'],
  ['Os orixás', 'Não fazem parte', 'Fazem parte'],
];

// ---------- dúvidas ----------

export const DUVIDAS: readonly Resposta[] = [
  { id: 'preciso-crer', nome: 'Preciso acreditar para ir?', texto: 'Não. A palestra e o passe costumam ser abertos. Vá, escute e saia quando quiser.' },
  { id: 'cobram', nome: 'Cobram?', texto: 'Não deveriam. A regra é dar de graça o que se recebeu de graça. A casa pode vender livro e aceitar doação.' },
  { id: 'carta', nome: 'Posso pedir carta de quem morreu?', texto: 'Poucas casas fazem, e ninguém pode prometer. Desconfie de quem cobra ou pergunta demais antes: dado de família se acha na internet. A saudade também pede gente viva por perto.' },
  { id: 'a-sos', nome: 'O médium quer me atender a sós', texto: 'Não aceite. A Federação Espírita Brasileira orienta que atendimento não se faz só com o médium e a pessoa. Toque íntimo é crime: ligue 180 ou Disque 100. Em perigo, 190.' },
  { id: 'cristao', nome: 'É uma religião cristã?', texto: 'Os espíritas dizem que sim, porque seguem o ensino de Jesus. Muitas igrejas dizem que não, por causa da reencarnação e porque falta a Trindade.' },
  { id: 'racismo', nome: 'Kardec escreveu coisas racistas?', texto: 'Sim. Há trechos que põem africanos e asiáticos abaixo dos europeus, uma ideia daquele tempo que a ciência derrubou. O Ministério Público da Bahia já cobrou as editoras por isso. Muitos espíritas criticam esses textos.' },
];

/** O nome de tudo que o endereço pode pedir fora das cenas, e a seção em que cai. */
export const LUGARES_DO_ESPIRITISMO: readonly (readonly [secao: string, itens: readonly Resposta[]])[] = [['viagem', VIAGEM], ['obsessor', OBSESSOR], ['mediunidade', MEDIUNIDADE], ['duvidas', DUVIDAS]];

export const TEXTOS_DO_ESPIRITISMO = {
  abertura: 'Uma religião que estuda: o espírito vive, volta e aprende. E o cuidado com os outros vem na frente.',
  centro: 'A casa se chama centro. Toque para ver uma noite, do começo ao fim. É um exemplo: cada casa faz do seu jeito.',
  viagem: 'É o coração do que o espiritismo ensina. Toque nos pontos, ou siga a luz.',
  obsessor: 'É daqui que vem a palavra. "Encosto" é o nome popular, e também o de outras igrejas.',
  mediunidade: 'Mediunidade é o nome que Kardec deu à ponte entre vivos e mortos. Os centros pedem estudo antes, e trabalho em grupo.',
  lado: 'Muita casa de Umbanda se chamou de "espírita" para escapar da polícia e do preconceito. Os nomes se misturaram, mas são duas religiões. Em geral é assim:',
  nome: '"Kardecismo" é apelido. Muitos preferem dizer só espiritismo.',
  hoje: 'No Censo de 2022, 1,8% dos brasileiros se disseram espíritas. Em 2010, eram 2,2%.',
  limite: 'O app conta, e quem ensina é o centro. Aqui não há como receber mensagem, dar passe ou descobrir se você é médium. Nada disso troca médico, remédio ou terapia.',
  ajuda: 'Se a dor está grande, fale com alguém agora. O CVV atende no 188, de graça, a qualquer hora.',
  deOnde: 'As perguntas e os gestos são do app, em rascunho. Falta a leitura de alguém da religião. Ler aqui não vale pontos.',
  fontes: [
    { nome: 'O Livro dos Médiuns, capítulo 23 (tradução de Guillon Ribeiro)', url: 'https://uemmg.org.br/wp-content/uploads/2024/02/5livro-dos-mediuns_guillon.pdf' },
    { nome: 'O Livro dos Espíritos, pergunta 477 (em inglês)', url: 'https://kardecpedia.com/en/study-guide/2/the-spirits-book/795/book-two-the-spirit-world/chapter-ix-intervention-of-spirits-on-the-physical-world/the-possessed/477' },
    { nome: 'O Livro dos Espíritos (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/O_Livro_dos_Esp%C3%ADritos' },
    { nome: 'As irmãs Fox (Wikipédia, em inglês)', url: 'https://en.wikipedia.org/wiki/Fox_sisters' },
    { nome: 'Espiritismo no Brasil (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/Espiritismo_no_Brasil' },
    { nome: 'A criminalização do espiritismo em 1890 (Biblioteca Nacional)', url: 'https://antigo.bn.gov.br/sites/default/files/documentos/producao/pesquisa/2015/impressos-criminalizacao-espiritismo-codigo-penal-1890.pdf' },
    { nome: 'Bezerra de Menezes (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/Bezerra_de_Menezes' },
    { nome: 'Chico Xavier (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/Chico_Xavier' },
    { nome: 'O processo de 1944 (Migalhas)', url: 'https://www.migalhas.com.br/quentes/294062/psicografia-em-1944-chico-xavier-era-processado-por-direito-autoral' },
    { nome: 'O passe e a ansiedade, estudo pequeno (em inglês)', url: 'https://clinicaltrials.gov/study/NCT02376959' },
    { nome: 'Atendimento a sós: a nota da Federação (DOL)', url: 'https://dol.com.br/noticias/brasil/noticia-561486-federacao-espirita-condena-atendimentos-individuais-apos-denuncias-contra-joao-de-deus.html' },
    { nome: 'O racismo nos textos de Kardec (CartaCapital)', url: 'https://www.cartacapital.com.br/?p=257312' },
    { nome: 'Censo 2022 (Agência Gov)', url: 'https://agenciagov.ebc.com.br/noticias/202506/censo-2022-catolicos-seguem-em-queda-evangelicos-e-sem-religiao-crescem-no-pais' },
  ],
} as const;
