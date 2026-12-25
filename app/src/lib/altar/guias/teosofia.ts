/**
 * A Teosofia por dentro (Matheus, 25/12/2026): os sete corpos, os sete planos, as formas-pensamento, os sete raios, a viagem da alma, o
 * emblema, as práticas e a história sem mito. O que os livros dizem sai das fontes do fim do arquivo; os exemplos, as perguntas, os gestos
 * e as frases dos raios são do app, em rascunho. Corpos, cores e planos aparecem como crença, nunca como fato, e nada aqui lê a pessoa. Puro.
 */
import type { Atalho, Cena } from './tipos';

type Usavel = Pick<Cena, 'nome' | 'tema' | 'observe' | 'gestos'>;
export type CorpoSutilId = 'fisico' | 'eterico' | 'astral' | 'mental' | 'causal' | 'budico' | 'atmico';
export interface CorpoSutil extends Usavel, Pick<Cena, 'cuidado'> {
  id: CorpoSutilId; /** Onde, em cem partes do desenho. */ x: number; y: number;
  oQueE: string; /** Como os livros o descrevem. */ comoSeria: string; naVida: string; nomeAntigo: string; plano: string; atalho: Atalho;
}

/** De dentro para fora. Os nomes são os mesmos de `lib/corpos/corpos.ts`. */
export const CORPOS_DA_TEOSOFIA: readonly CorpoSutil[] = [
  { id: 'fisico', nome: 'Físico', x: 52, y: 52, tema: 'O corpo que se toca',
    oQueE: 'O corpo de carne e osso. Para a teosofia, ele é a ferramenta da alma neste mundo, e não a pessoa inteira.',
    comoSeria: 'É o único que todo mundo vê. Besant dizia que o corpo é criatura de hábito: aprende o que se repete.',
    naVida: 'Caio trocou o refrigerante do almoço por água. Na primeira semana sentiu falta. No fim do mês, nem lembrava.',
    observe: 'O que o meu corpo está pedindo há dias?', gestos: ['Beber um copo de água ao acordar', 'Dormir meia hora mais cedo hoje', 'Andar dez minutos depois do almoço'],
    nomeAntigo: 'Sthula sharira, "corpo denso"', plano: 'Físico', atalho: { rotulo: 'Cuidar do sono', para: '/repouso' } },
  { id: 'eterico', nome: 'Etérico', x: 37, y: 41, tema: 'O duplo que dá vida',
    oQueE: 'Uma cópia fina do corpo físico, que levaria a energia vital para cada parte dele.',
    comoSeria: 'Besant o descreve cinza-violeta, no mesmo formato do corpo. Ele não iria longe, e se desfaria pouco depois da morte.',
    naVida: 'Depois de uma tarde trancada no quarto, Bia desce até a praça. Dez minutos de sol e de ar, e volta outra.',
    observe: 'O que me devolve o ânimo, e o que gasta o meu sem eu perceber?', gestos: ['Tomar dez minutos de sol de manhã', 'Abrir a janela e respirar fundo cinco vezes', 'Fazer uma pausa longe da tela à tarde'],
    nomeAntigo: 'Linga sharira, o "duplo"', plano: 'Físico, na parte mais fina', cuidado: 'Cansaço que não passa merece uma consulta. Nenhuma leitura de energia faz o papel do médico.', atalho: { rotulo: 'Ver os chakras', para: '/chakras' } },
  { id: 'astral', nome: 'Astral', x: 64, y: 64, tema: 'O corpo que sente',
    oQueE: 'O corpo das emoções e dos desejos. Também é chamado de corpo emocional.',
    comoSeria: 'Um ovo de cores que mudam com o que se sente. Durante o sono, ele se afastaria do corpo físico, e daí viriam alguns sonhos.',
    naVida: 'Uma resposta atravessada de manhã, e o dia inteiro de Duda fica com a mesma cor. À noite, percebe que a raiva nem era daquilo.',
    observe: 'Que cor teria o meu dia hoje?', gestos: ['Dar nome ao que estou sentindo agora', 'Ouvir uma música que acalma', 'Esperar dez minutos antes de responder'],
    nomeAntigo: 'Kama rupa, "forma do desejo"', plano: 'Astral', cuidado: 'Se a tristeza pesar por muitos dias, fale com alguém de confiança ou com um profissional. O CVV atende de graça no 188, a qualquer hora.', atalho: { rotulo: 'Anotar na Maré', para: '/mare' } },
  { id: 'mental', nome: 'Mental', x: 29, y: 62, tema: 'O corpo que pensa',
    oQueE: 'O corpo do pensamento do dia a dia: contas, planos, palavras, lembranças.',
    comoSeria: 'Outro ovo de luz, em volta do astral. Pensar em ordem o deixaria mais firme, e cada pensamento criaria uma forma.',
    naVida: 'Rafa abre o celular para ver a hora e, vinte minutos depois, não viu a hora. No dia seguinte, põe um relógio na parede.',
    observe: 'Que pensamento anda repetindo sozinho?', gestos: ['Ler cinco páginas sem o celular por perto', 'Escrever a lista de amanhã antes de dormir', 'Fazer uma coisa só por quinze minutos'],
    nomeAntigo: 'Manas inferior, a mente ligada ao desejo', plano: 'Mental, na parte de baixo', atalho: { rotulo: 'Abrir a Biblioteca', para: '/biblioteca' } },
  { id: 'causal', nome: 'Causal', x: 74.5, y: 32, tema: 'O corpo que guarda',
    oQueE: 'O corpo que guardaria o melhor de cada vida: o que se aprendeu e as causas do que ainda virá.',
    comoSeria: 'Quase transparente em quem está começando, e cheio de cor em quem já aprendeu muito. A morte não o desfaria.',
    naVida: 'Nina não lembra das aulas de violão da infância. Mas pega o instrumento e a mão sabe onde ir. Algo ficou.',
    observe: 'O que eu aprendi este ano que não quero perder?', gestos: ['Escrever uma coisa que aprendi hoje', 'Ensinar a alguém algo que eu sei', 'Reler uma anotação antiga'],
    nomeAntigo: 'Karana sharira, "corpo da causa", nome que vem do Vedanta', plano: 'Mental, na parte de cima', atalho: { rotulo: 'Escrever no diário', para: '/diario' } },
  { id: 'budico', nome: 'Búdico', x: 22.5, y: 27, tema: 'O corpo que se une',
    oQueE: 'O corpo da compaixão e da intuição, em que a dor e a alegria do outro deixam de ser só do outro.',
    comoSeria: 'Os livros falam pouco dele. Dizem que ali a separação entre as pessoas cai, sem que ninguém deixe de ser quem é.',
    naVida: 'No ônibus lotado, um bebê ri, e por um instante o ônibus inteiro ri junto.',
    observe: 'Com quem eu me senti ligado esta semana?', gestos: ['Perguntar a alguém como está, e ouvir', 'Ajudar uma pessoa sem contar a ninguém', 'Agradecer a quem quase nunca é notado'],
    nomeAntigo: 'Buddhi, a alma espiritual', plano: 'Búdico', atalho: { rotulo: 'Ver a Comunidade', para: '/lacos/comunidade' } },
  { id: 'atmico', nome: 'Átmico', x: 50, y: 9, tema: 'A vontade mais funda',
    oQueE: 'O mais alto que se conta como corpo: a vontade do espírito, o "eu sou" sem mais nada.',
    comoSeria: 'Quase não há descrição. Para a teosofia, ele é o mesmo em todos, como uma luz só vista por muitas janelas.',
    naVida: 'Tom recusa um trabalho que pagava melhor. Não sabe explicar direito. Só sabe que era o certo, e dorme bem.',
    observe: 'O que eu faria mesmo que ninguém visse?', gestos: ['Ficar três minutos em silêncio', 'Escolher uma coisa importante para esta semana', 'Dizer um não que estou adiando'],
    nomeAntigo: 'Atma, o espírito', plano: 'Átmico', atalho: { rotulo: 'Ver as Grandes Obras', para: '/grandes-obras' } },
];

export interface Plano { id: string; nome: string; antigo: string; cor: string; corpos: string; texto: string }
/** De cima para baixo, como na subida desenhada. */
export const PLANOS: readonly Plano[] = [
  { id: 'divino', nome: 'Divino', antigo: 'Adi, "o primeiro"', cor: '#fff6de', corpos: 'Nenhum corpo humano', texto: 'A origem de tudo. Os livros dizem que ele fica além do alcance das pessoas.' },
  { id: 'monadico', nome: 'Monádico', antigo: 'Anupadaka, "sem pais"', cor: '#d9c4ff', corpos: 'A mônada, a centelha de cada um', texto: 'A casa da centelha divina que existe em cada pessoa. Entrou na lista, junto com o divino, em livros mais novos.' },
  { id: 'atmico', nome: 'Átmico', antigo: 'Também chamado de espiritual', cor: '#ffdf98', corpos: 'O corpo átmico', texto: 'O plano da vontade espiritual. No dia a dia, lembra a escolha feita em silêncio, sem precisar de plateia.' },
  { id: 'budico', nome: 'Búdico', antigo: 'O plano da intuição', cor: '#7ab0ff', corpos: 'O corpo búdico', texto: 'O plano da união. No dia a dia, lembra o instante em que se entende alguém sem explicação.' },
  { id: 'mental', nome: 'Mental', antigo: 'O plano do pensamento', cor: '#ffd454', corpos: 'O corpo mental embaixo e o causal em cima', texto: 'O mundo das ideias. Embaixo ficam os pensamentos com forma, e em cima as ideias puras. O descanso entre as vidas seria aqui.' },
  { id: 'astral', nome: 'Astral', antigo: 'O plano do desejo', cor: '#f0709a', corpos: 'O corpo astral', texto: 'O mundo das emoções e dos sonhos. Depois da morte, a pessoa passaria por ele para soltar os desejos.' },
  { id: 'fisico', nome: 'Físico', antigo: 'O plano da matéria', cor: '#e0a368', corpos: 'O corpo físico e o etérico', texto: 'O mundo que se toca. Tem uma parte densa, dos sólidos, líquidos e gases, e outra fina, a etérica.' },
];

export type FormaId = 'afeto' | 'protecao' | 'devocao' | 'simpatia' | 'curiosidade' | 'ambicao' | 'raiva' | 'ciume' | 'medo' | 'cobica';
export interface Forma extends Usavel, Pick<Cena, 'cuidado'> { id: FormaId; oQueE: string; /** O que a cor e o desenho querem dizer no livro. */ porQue: string; naVida: string }
export const FORMAS: readonly Forma[] = [
  { id: 'afeto', nome: 'Afeto', tema: 'Uma nuvem cor-de-rosa que gira',
    oQueE: 'O carinho sem alvo certo: bem-estar com todo mundo e com o dia.', porQue: 'O rosa é a cor do afeto. Como o sentimento não aponta para ninguém, a forma fica solta e sem borda.',
    naVida: 'Domingo, a casa cheia, cheiro de bolo. Lia olha para a mesa e gosta de todos ao mesmo tempo.', observe: 'Em que lugar eu me sinto assim?', gestos: ['Chamar alguém para um café', 'Fazer um elogio sincero', 'Mandar uma foto antiga para a família'] },
  { id: 'protecao', nome: 'Proteção', tema: 'Asas em volta de um sol',
    oQueE: 'O desejo de guardar alguém e de dar paz.', porQue: 'As asas são do cuidado, e o centro dourado é a força de quem protege. A borda é clara porque o pensamento é claro.',
    naVida: 'O filho viaja sozinho pela primeira vez. Marta não liga de hora em hora. Só pensa: "vai bem".', observe: 'Quem eu quero ver bem hoje?', gestos: ['Perguntar se a pessoa chegou bem', 'Oferecer companhia a quem está com medo', 'Desejar o bem a alguém em silêncio'] },
  { id: 'devocao', nome: 'Devoção', tema: 'Uma ponta azul que sobe',
    oQueE: 'A entrega a algo maior: Deus, uma causa, a arte.', porQue: 'O azul é a cor do sentimento religioso. A devoção vaga vira uma nuvem. A decidida sobe em ponta, bem afiada.',
    naVida: 'Seu Jorge reza a mesma oração há quarenta anos. Hoje, uma frase dela parece nova.', observe: 'A que eu me entrego de verdade?', gestos: ['Ficar um minuto em silêncio de manhã', 'Visitar um lugar que me dá paz', 'Dedicar meia hora ao que mais importa'] },
  { id: 'simpatia', nome: 'Simpatia por todos', tema: 'Linhas verdes em forma de folha',
    oQueE: 'O sentimento de que os outros também são gente como a gente, inclusive quem nunca se viu.', porQue: 'O verde vivo é a cor da simpatia, e o rosa entre as linhas é o amor. A ordem do desenho mostra um pensamento firme.',
    naVida: 'Na fila do posto, Ivo troca de lugar com uma mulher que está de pé há muito tempo.', observe: 'De quem eu esqueço quando estou com pressa?', gestos: ['Dar lugar a alguém', 'Aprender o nome de um vizinho', 'Separar uma roupa para doar'] },
  { id: 'curiosidade', nome: 'Vontade de saber', tema: 'Um saca-rolhas amarelo',
    oQueE: 'A pergunta que não para até entender.', porQue: 'O amarelo é a cor da inteligência. A espiral avança e gira, como quem olha a questão por todos os lados.',
    naVida: 'Theo desmonta o ventilador para ver por que faz barulho. Era só um parafuso solto. Agora ele sabe.', observe: 'Que pergunta eu carrego há tempo?', gestos: ['Pesquisar uma dúvida antiga', 'Perguntar a quem entende do assunto', 'Ler sobre algo que nunca estudei'] },
  { id: 'ambicao', nome: 'Ambição', tema: 'Um projétil laranja com ganchos',
    oQueE: 'A vontade forte de chegar lá.', porQue: 'O laranja é a cor do orgulho e da ambição, e a ponta mira o alto. Os ganchos mostram que já se quer agarrar o que está na frente.',
    naVida: 'Paula quer a promoção. Estuda de noite e chega cedo. Um dia nota que parou de comemorar com a equipe.', observe: 'O que eu quero, e para quê?', gestos: ['Escrever o próximo passo de uma meta', 'Comemorar a conquista de um colega', 'Dividir o crédito de um trabalho'] },
  { id: 'raiva', nome: 'Raiva', tema: 'Um estouro vermelho, vazio no meio',
    oQueE: 'A explosão que vem de repente e passa.', porQue: 'O vermelho é a cor da raiva. O centro vazio diz que foi um susto do momento, sem plano por trás. A raiva guardada seria um punhal fino.',
    naVida: 'O pneu fura na chuva. Beto dá um grito, chuta o pneu, e dali a pouco já está rindo de si.', observe: 'O que a minha raiva está tentando defender?', gestos: ['Dar uma volta antes de responder', 'Dizer o que me incomodou, sem gritar', 'Pedir desculpa por uma resposta dura'],
    cuidado: 'Sentir raiva é humano. Se ela machuca você ou alguém, peça ajuda. Violência contra a mulher se denuncia no 180.' },
  { id: 'ciume', nome: 'Ciúme', tema: 'Uma serpente de cabeça erguida',
    oQueE: 'O medo de perder, sempre de olho.', porQue: 'O verde escuro com marrom é a cor do ciúme. A serpente vigia, à espera de achar o que teme.',
    naVida: 'Gil olha de novo a hora em que a mensagem foi vista. Já é a quinta vez. A única notícia é o próprio medo.', observe: 'O que eu tenho medo de perder?', gestos: ['Contar o que sinto sem acusar', 'Deixar o celular do outro em paz', 'Fazer algo só meu hoje'],
    cuidado: 'Vigiar, proibir e ameaçar não são prova de amor. Se isso acontece com você, o 180 atende e orienta.' },
  { id: 'medo', nome: 'Medo', tema: 'Meias-luas que saltam, do cinza ao vermelho',
    oQueE: 'O susto que quebra o pensamento em pedaços.', porQue: 'O cinza pálido é a cor do medo. As luas saltam para fora da pessoa, e o vermelho aparece quando ela começa a reagir.',
    naVida: 'Um barulho na cozinha às três da manhã. O coração dispara. Era o gato, e uma panela.', observe: 'Do que eu tenho medo agora: do que é, ou do que imagino?', gestos: ['Soltar o ar devagar dez vezes', 'Contar um medo a alguém de confiança', 'Dar um passo pequeno no que me assusta'],
    cuidado: 'Medo que aparece do nada, aperta o peito e se repete tem tratamento. Procure um serviço de saúde.' },
  { id: 'cobica', nome: 'Cobiça', tema: 'Garras de um verde turvo',
    oQueE: 'O querer que agarra, mesmo sem precisar.', porQue: 'O verde sujo de marrom junta esperteza e egoísmo. As garras se viram para baixo, para o que se quer pegar.',
    naVida: 'O carrinho da promoção está cheio. Nana fecha a página e, no dia seguinte, não lembra de nada do que havia nele.', observe: 'Eu quero isso ou só não quero ficar sem?', gestos: ['Esperar um dia antes de comprar', 'Usar algo que está parado em casa', 'Dividir uma coisa boa que recebi'] },
];

export interface Raio { numero: number; nome: string; ideal: string; campo: string; /** A frase em que alguém se reconhece. */ frase: string; texto: string; passa: string }
export const RAIOS: readonly Raio[] = [
  { numero: 1, nome: 'Vontade', ideal: 'Liberdade', campo: 'governar e liderar', frase: 'Quando ninguém decide, eu decido.', texto: 'O caminho de quem tem firmeza e abre a estrada para os outros passarem.', passa: 'Mandar quando bastava perguntar.' },
  { numero: 2, nome: 'Sabedoria', ideal: 'União', campo: 'ensinar e cuidar de gente', frase: 'As pessoas me contam as coisas.', texto: 'O caminho de quem entende os outros e ensina com paciência. Também é chamado de amor-sabedoria.', passa: 'Carregar o problema de todos.' },
  { numero: 3, nome: 'Ação inteligente', ideal: 'Compreensão', campo: 'pensar e planejar', frase: 'Eu sempre acho outro jeito de fazer.', texto: 'O caminho de quem se adapta, tem tato e faz a coisa certa na hora certa.', passa: 'Planejar tanto que não começa.' },
  { numero: 4, nome: 'Harmonia', ideal: 'Harmonia', campo: 'arte e interpretação', frase: 'Uma coisa feia ou uma briga estraga o meu dia.', texto: 'O caminho de quem procura o equilíbrio e transforma o conflito em beleza.', passa: 'Ir do alto ao fundo no mesmo dia.' },
  { numero: 5, nome: 'Conhecimento', ideal: 'Verdade', campo: 'ciência', frase: 'Eu preciso ver como funciona por dentro.', texto: 'O caminho de quem observa com cuidado, mede e confere antes de afirmar.', passa: 'Ter razão e perder a conversa.' },
  { numero: 6, nome: 'Devoção', ideal: 'Bondade', campo: 'religião e causas', frase: 'Quando eu acredito, eu vou até o fim.', texto: 'O caminho dos santos e místicos de todas as religiões: amar e servir.', passa: 'Não ouvir quem acredita diferente.' },
  { numero: 7, nome: 'Ordem e rito', ideal: 'Beleza', campo: 'cerimônia e forma', frase: 'Eu gosto de cada coisa no seu lugar.', texto: 'O caminho de quem dá forma às ideias, com ritmo, capricho e cerimônia.', passa: 'Apegar-se ao jeito e esquecer o motivo.' },
];
export const TEXTO_DOS_RAIOS = {
  abertura: 'Toda vida viria de uma luz só, que se abre em sete. Cada pessoa teria um raio mais forte, que é o seu jeito de servir ao mundo.',
  pergunta: 'Qual frase parece mais com você?',
  deOnde: 'Os nomes e ideais seguem Ernest Wood e C. W. Leadbeater. As cores do desenho são as do arco-íris, e não as dos raios: cada escola dá uma cor diferente a cada um. As frases são do app e servem de conversa, não de teste.',
} as const;

export const VIAGEM = {
  abertura: 'Para a teosofia, uma vida é como um dia de escola. A alma vai, aprende, descansa e volta.',
  passos: [
    { nome: 'Nascer', texto: 'A alma veste corpos novos, um de cada vez: o mental, o astral e o físico. Traz as qualidades que já tinha, como sementes.', naVida: 'Todo começo leva alguma coisa do que veio antes.' },
    { nome: 'Viver', texto: 'Cada ato, desejo e pensamento deixa um efeito. É isso que se chama de carma: causa e efeito, sem juiz.', naVida: 'O que você repete hoje é o que vai achar fácil daqui a um ano.' },
    { nome: 'Deixar o corpo', texto: 'Na morte, o corpo físico fica, e o etérico se desfaz em poucas horas.', naVida: 'Despedir-se também é uma tarefa, e pede tempo.' },
    { nome: 'Soltar os desejos', texto: 'No plano astral, a pessoa se desprende do que ainda queria, até esse corpo também se desfazer.', naVida: 'Há vontades que só vão embora quando são olhadas.' },
    { nome: 'Descansar', texto: 'Vem o devachan, um repouso feliz com o melhor do que se viveu. Blavatsky falava em mil anos ou mais.', naVida: 'O descanso é parte do caminho, e não falta de esforço.' },
    { nome: 'Guardar', texto: 'O que se aprendeu fica no corpo causal. O resto se vai.', naVida: 'No fim do dia, pergunte o que vale levar para amanhã.' },
    { nome: 'Voltar', texto: 'A alma sente vontade de viver de novo, e recomeça de onde parou.', naVida: 'Recomeçar não é voltar ao zero.' },
  ],
  limite: 'Carma não é castigo. Ninguém merece doença, pobreza ou violência, e essa ideia nunca serve para culpar quem sofre ou deixar de ajudar.',
} as const;

export interface Simbolo { id: string; nome: string; /** Em cem partes do desenho. */ x: number; y: number; texto: string }
export const EMBLEMA: readonly Simbolo[] = [
  { id: 'om', nome: 'Om', x: 50, y: 11.3, texto: 'O som sagrado da Índia, no alto de tudo. Lembra a palavra que cria o mundo.' },
  { id: 'serpente', nome: 'Serpente', x: 80.8, y: 53, texto: 'Ela morde a própria cauda e fecha o círculo. É a sabedoria, e o ciclo que termina e recomeça sem parar.' },
  { id: 'triangulos', nome: 'Triângulos', x: 29, y: 65, texto: 'Um aponta para cima e o outro para baixo: a matéria que sobe e o espírito que desce. Entrelaçados, um não existe sem o outro.' },
  { id: 'ankh', nome: 'Ankh', x: 50, y: 53, texto: 'A cruz egípcia da vida, bem no centro. É o espírito que se ergue da matéria, e a vida que passa pela morte.' },
  { id: 'lema', nome: 'Lema', x: 50, y: 94.6, texto: '"Não há religião superior à verdade." Veio da família do marajá de Benares, na Índia, e entrou no emblema depois da mudança para lá.' },
];
export const SUASTICA = 'O emblema original tem mais um sinal, logo abaixo do Om: uma suástica pequena. Na Índia, ela é um símbolo de boa sorte com milhares de anos, e aqui queria dizer a energia que cria e transforma. O nazismo roubou esse sinal décadas depois. Por respeito a quem sofreu com ele, o nosso desenho fica sem.';

export const PRATICAS = {
  abertura: 'A teosofia pede estudo, silêncio e serviço. Dá para começar com poucos minutos.',
  itens: [
    { nome: 'Concentração', texto: 'Escolha algo de que você goste: uma flor, uma frase, uma qualidade. Pense só nisso por três minutos. Quando a mente fugir, traga de volta sem briga. Se a cabeça pesar, pare.' },
    { nome: 'Um pensamento contra a preocupação', texto: 'Besant dizia que a preocupação é um caminho gasto na mente, e que se abre outro ao lado. Ao acordar, fique três minutos com uma frase de paz, todos os dias.' },
    { nome: 'Pensar bem de alguém', texto: 'Imagine a pessoa com clareza e deseje a ela uma coisa boa. Sem tentar mandar no que ela faz: a escolha é dela.' },
    { nome: 'Revisão do dia', texto: 'À noite, passe o dia de trás para a frente, como quem vê um filme. Onde agi bem? O que faria diferente? É uma ideia do app, inspirada no exame de si que os teosofistas pedem.', atalho: { rotulo: 'Escrever no diário', para: '/diario' } },
    { nome: 'Fraternidade', texto: 'É o primeiro objetivo da Sociedade, sem distinção de raça, crença, sexo, casta ou cor. Escolha um gesto por semana para alguém de fora do seu círculo.', atalho: { rotulo: 'Ver ações na Comunidade', para: '/lacos/comunidade' } },
  ],
  modelo: 'sete-corpos',
} as const satisfies { abertura: string; itens: readonly { nome: string; texto: string; atalho?: Atalho }[]; modelo: string };

export const TEXTOS_DA_TEOSOFIA = {
  abertura: 'Uma escola de 1875 que juntou ideias da Índia, do Egito e da Grécia para falar da alma, do universo e do que une as pessoas.',
  corpos: 'Toque numa camada para conhecer. É uma crença, contada como os livros contam: ninguém mede esses corpos.',
  planos: 'Os planos são os mundos em que cada corpo viveria. Não ficam um em cima do outro: estariam todos aqui, cada vez mais finos. São sete planos e sete corpos, mas as listas não se encaixam uma na outra.',
  formas: 'Em 1901, Annie Besant e C. W. Leadbeater publicaram um livro com a forma e a cor que cada sentimento teria. O que você está sentindo?',
  regras: 'No livro, a qualidade do pensamento dá a cor, a natureza dele dá a forma, e a clareza dá a borda.',
  formasDeOnde: 'Os desenhos são nossos, feitos a partir das descrições do livro. Não existe sentimento errado: cada um conta alguma coisa.',
  deOnde: 'O que os livros dizem vem das fontes acima. Os exemplos, as perguntas, os gestos e as frases dos raios são do app, em rascunho.',
  historia: [
    { nome: 'O começo', texto: 'Helena Blavatsky, Henry Olcott e William Judge fundaram a Sociedade Teosófica em Nova York, em 1875. Poucos anos depois, ela se mudou para a Índia. Blavatsky escreveu "Ísis sem Véu", de 1877, e "A Doutrina Secreta", de 1888.' },
    { nome: 'As acusações de fraude', texto: 'Blavatsky dizia receber cartas de Mestres. Em 1884, um casal que trabalhava com ela contou que os fenômenos eram truques. Em 1885, um relatório da Sociedade de Pesquisas Psíquicas concluiu que era fraude. Em 1986, um perito criticou os métodos desse relatório. Isso enfraquece a acusação, mas não prova os fenômenos.' },
    { nome: 'Quem descreveu os corpos', texto: 'Blavatsky falava em sete princípios. A lista de corpos e planos desta página vem mais de Annie Besant, presidente a partir de 1907, e de C. W. Leadbeater. Ele saiu em 1906, por causa de conselhos sobre sexo que dava a meninos, e foi readmitido no fim de 1908.' },
    { nome: 'O mestre que disse não', texto: 'Em 1909, Leadbeater viu um menino indiano, Krishnamurti, e a Sociedade o criou para ser o novo guia do mundo. Em 1929, diante de seus seguidores, ele desfez a ordem criada para ele. Disse que a verdade é uma terra sem caminhos.' },
    { nome: 'As "raças-raiz"', texto: 'Blavatsky contou a história humana em "raças" que se sucedem. É uma ideia do tempo dela, sem base na ciência, e com passagens racistas. Grupos racistas da Áustria e da Alemanha a usaram depois. Não faz parte do que esta página propõe.' },
    { nome: 'Na arte', texto: 'Os pintores Kandinsky e Mondrian leram teosofia e entraram na Sociedade em 1909. A sueca Hilma af Klint pintou de 1906 a 1915 uma série enorme de quadros abstratos, ligada às mesmas ideias.' },
    { nome: 'No Brasil', texto: 'A Sociedade Teosófica no Brasil nasceu em novembro de 1919, no Rio de Janeiro. Hoje a sede fica em Brasília.' },
  ],
  fontes: [
    { nome: 'Sociedade Teosófica, o emblema', url: 'https://www.ts-adyar.org/emblem' },
    { nome: 'Sociedade Teosófica, Brasil', url: 'https://www.ts-adyar.org/brazil' },
    { nome: 'Besant, "Man and His Bodies"', url: 'https://www.anandgholap.net/Man_And_His_Bodies-AB.htm' },
    { nome: 'Besant, "Thought Power"', url: 'https://www.anandgholap.net/Thought_Power-AB.htm' },
    { nome: 'Besant e Leadbeater, "Thought-Forms"', url: 'https://www.gutenberg.org/files/16269/16269-h/16269-h.htm' },
    { nome: 'Theosophy Wiki, os sete princípios', url: 'https://theosophy.wiki/en/Seven_Principles' },
    { nome: 'Theosophy Wiki, os corpos sutis', url: 'https://theosophy.wiki/en/Subtle_Bodies' },
    { nome: 'Theosophy Wiki, os sete raios', url: 'https://theosophy.wiki/en/Seven_Rays' },
    { nome: 'Theosophy Wiki, meditação', url: 'https://theosophy.wiki/en/Meditation' },
    { nome: 'Psi Encyclopedia, o relatório Hodgson', url: 'https://psi-encyclopedia.spr.ac.uk/articles/hodgson-report-theosophy/' },
    { nome: 'Wikipédia, os planos', url: 'https://en.wikipedia.org/wiki/Theosophical_mysticism' },
    { nome: 'Wikipédia, Helena Blavatsky', url: 'https://en.wikipedia.org/wiki/Helena_Blavatsky' },
    { nome: 'Wikipédia, Krishnamurti', url: 'https://en.wikipedia.org/wiki/Jiddu_Krishnamurti' },
    { nome: 'Wikipédia, as raças-raiz', url: 'https://en.wikipedia.org/wiki/Root_race' },
  ],
} as const;
