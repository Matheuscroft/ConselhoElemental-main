/**
 * A Teurgia por dentro (ADR-031, seção 46; Matheus, 26/12/2026): o pavio de Proclo, a escada das seis luzes de Jâmblico, a corrente do Sol, a
 * oração em três tempos, cinco histórias e o que a separa da Goécia. É o par de `goecia.ts`.
 * O que os antigos dizem foi lido nos textos: Jâmblico, "Sobre os mistérios" (Taylor, em domínio público), Proclo, "Sobre a arte sagrada", e
 * Eunápio, "Vidas dos filósofos". A oração de hoje, as perguntas e os gestos são do app, em rascunho. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';

// ---------- a escada das luzes ----------

export type LuzId = 'deuses' | 'arcanjos' | 'anjos' | 'daimons' | 'herois' | 'almas';
export interface Luz { id: LuzId; nome: string; aparece: string; deixa: string; /** O lugar na escada, em cem partes da figura. */ x: number; y: number }
/** De cima para baixo, na ordem de Jâmblico, livro II, capítulos 3 a 9. */
export const LUZES: readonly Luz[] = [
  { id: 'deuses', nome: 'Deuses', aparece: 'Uma luz parada, tão grande que às vezes esconde o céu, o Sol e a Lua. É fina demais para os olhos.', deixa: 'Saúde no corpo, virtude na alma e clareza no pensamento. E uma alegria imensa.', x: 50, y: 11.4 },
  { id: 'arcanjos', nome: 'Arcanjos', aparece: 'Luz cheia e calma, com outras luzes em volta. Impõe respeito, mas é mansa.', deixa: 'Um estado limpo e uma força que não balança.', x: 28.8, y: 26.8 },
  { id: 'anjos', nome: 'Anjos', aparece: 'Luz menor e mais suave, que se move com calma. Perto dela dá para respirar.', deixa: 'Sabedoria, verdade e ordem por dentro.', x: 71.2, y: 42.2 },
  { id: 'daimons', nome: 'Daimons', aparece: 'Fogo turvo e agitado. Muda de forma e de tamanho.', deixa: 'Peso no corpo e apego às coisas da terra.', x: 28.8, y: 57.6 },
  { id: 'herois', nome: 'Heróis', aparece: 'Fogo que corre. O chão treme e se ouvem sons.', deixa: 'Vontade de fazer algo grande e generoso.', x: 71.2, y: 73 },
  { id: 'almas', nome: 'Almas', aparece: 'Uma forma de sombra, misturada, que não para de mudar.', deixa: 'As puras deixam esperança. As outras puxam para baixo.', x: 28.8, y: 88.3 },
];
export const luzDe = (id: string | null | undefined) => LUZES.find(item => item.id === id);

// ---------- a corrente do Sol ----------

export interface Elo { id: string; nome: string; texto: string }
export const CORRENTE: readonly Elo[] = [
  { id: 'lotus', nome: 'O lótus', texto: 'Fecha à noite, abre conforme o Sol sobe e se recolhe quando ele desce. As pétalas são a boca dele, e esse é o seu hino.' },
  { id: 'heliotropio', nome: 'O heliotrópio', texto: 'Uma flor que se vira para o Sol. Se desse para ouvir o ar que ela move, seria o canto que uma planta consegue cantar.' },
  { id: 'galo', nome: 'O galo', texto: 'Sente onde o Sol está e canta quando ele nasce. Diziam que até o leão recua diante dele.' },
  { id: 'leao', nome: 'O leão', texto: 'É bicho do Sol, como o galo. É maior e mais forte, mas tem menos sinais do Sol.' },
  { id: 'pedra', nome: 'A pedra do Sol', texto: 'Tem raios dourados por dentro e imita os raios de cima.' },
  { id: 'louro', nome: 'O louro', texto: 'Guardaria a substância do fogo do céu.' },
  { id: 'palmeira', nome: 'A palmeira', texto: 'As folhas se abrem como raios.' },
];
export const eloDe = (id: string | null | undefined) => CORRENTE.find(item => item.id === id);

// ---------- a oração em três tempos ----------

export interface Tempo { id: string; nome: string; antes: string; hoje: string }
/** Jâmblico, livro V, capítulo 26. O `hoje` é do app. */
export const TEMPOS: readonly Tempo[] = [
  { id: 'juntar', nome: 'Juntar', antes: 'A primeira oração reúne. É o começo do contato, e o fruto dela é a luz.', hoje: 'Pare. Solte o ar devagar. Diga com quem você quer falar: um deus, um santo, a vida ou o melhor de você.' },
  { id: 'concordar', nome: 'Concordar', antes: 'A segunda liga. O que é de cima e o que é daqui passam a trabalhar juntos.', hoje: 'Agradeça uma coisa que já recebeu. Depois diga uma só vontade sua, e o que você mesmo vai fazer por ela.' },
  { id: 'descansar', nome: 'Descansar', antes: 'A terceira sela. A alma repousa nos deuses, como um barco no porto.', hoje: 'Não peça mais nada. Fique em silêncio por algumas respirações. Quando quiser, termine com um obrigado.' },
];

// ---------- as histórias ----------

const eunapio = 'De Eunápio, que escreveu a vida desses filósofos por volta do ano 400. Ele admirava todos eles.';
export const HISTORIAS: SalaDeCenas = {
  id: 'historias', nome: 'Histórias', curto: 'Histórias', lugar: 'O templo', x: 50, y: 50, uma: 'cena', tema: 'Gente que fazia teurgia', abertura: 'Eram filósofos. Estudavam Platão de manhã e faziam ritos à tarde. Muita lenda cresceu em volta deles.',
  deOnde: 'São histórias contadas por admiradores ou rivais. Valem como retrato da época, e não como prova.',
  cenas: [
    { id: 'chuva', nome: 'A chuva', tema: 'Juliano, o Teurgo', linhas: [['A história', 'O exército de Roma estava cercado e morria de sede. Contavam que Juliano trouxe a tempestade que salvou todos.'], ['De onde vem', 'Da guerra do imperador Marco Aurélio, no século 2. Pelo menos quatro outros grupos religiosos disseram que a chuva foi deles.']], observe: 'Quando algo dá certo, quem mais ajudou?', gestos: ['Agradecer a quem me ajudou sem aparecer', 'Dividir o mérito de algo que deu certo'] },
    { id: 'fontes', nome: 'As duas fontes', tema: 'Jâmblico e os alunos curiosos', linhas: [['A história', 'Corria que Jâmblico flutuava e ficava dourado ao rezar. Ele, que quase nunca ria, riu: quem contou isso era um brincalhão. Mas os alunos insistiam. Um dia, nas águas quentes de Gadara, tocou duas fontes, e de cada uma saiu um menino, Eros e Anteros, que o abraçaram como a um pai.'], ['De onde vem', `${eunapio} Ele mesmo diz que conta isso com receio, por ser de ouvir falar.`]], observe: 'Que boato bonito sobre você não é verdade?', gestos: ['Admitir uma coisa que eu não sei', 'Tomar um banho demorado, sem celular'], atalho: { rotulo: 'O daimon e o gênio', para: '/altar?compendio=guarda' } },
    { id: 'sosipatra', nome: 'Sosípatra', tema: 'A mestra de Pérgamo', linhas: [['A história', 'Quando era menina, dois velhos viajantes a ensinaram por cinco anos. Adulta, dava aulas de filosofia em casa. Os alunos saíam da aula de um mestre famoso e iam ouvir a dela, que admiravam ainda mais.'], ['De onde vem', `${eunapio} Nenhum texto dela sobreviveu, e há quem ache a história quase toda inventada.`]], observe: 'Quem te ensinou algo que não se aprende em livro?', gestos: ['Mandar notícias a alguém que me ensinou', 'Ensinar uma coisa simples a alguém'] },
    { id: 'estatua', nome: 'A estátua que sorriu', tema: 'Máximo e a deusa Hécate', linhas: [['A história', 'Máximo queimou um grão de incenso e cantou um hino. A estátua de Hécate sorriu, e as tochas nas mãos dela se acenderam sozinhas.'], ['O outro lado', 'Quem contou foi um colega, Eusébio, e era uma crítica. Para ele aquilo era teatro. O que importa, dizia, é limpar a alma pela razão.'], ['De onde vem', eunapio]], observe: 'O que te impressiona e o que te melhora são a mesma coisa?', gestos: ['Trocar uma hora de vídeo por algo que me faz bem', 'Arrumar um canto da casa com cuidado'], atalho: { rotulo: 'Hécate e os deuses gregos', para: '/altar?grecia=' } },
    { id: 'imperador', nome: 'O imperador do Sol', tema: 'Juliano, o último imperador pagão', linhas: [['A história', 'Juliano ouviu a crítica à estátua e foi correndo atrás de Máximo. Como imperador, tentou trazer de volta os deuses antigos, e escreveu um hino ao Sol. Morreu na guerra, antes de completar dois anos no trono.'], ['De onde vem', 'De Eunápio e dos textos do próprio Juliano, no século 4.']], observe: 'O que você ainda ama, mesmo fora de moda?', gestos: ['Ver o nascer ou o pôr do sol, sem foto', 'Ouvir uma música antiga até o fim'], atalho: { rotulo: 'As saudações ao Sol', para: '/altar?cerimonial=resh' } },
  ],
};
export const historiaDe = (id: string | null | undefined) => HISTORIAS.cenas.find(item => item.id === id);

export const TEXTOS_DA_TEURGIA = {
  abertura: 'Teurgia quer dizer obra divina. É a magia de quem não quer mandar nos deuses, e sim chegar perto deles.',
  apagado: 'Proclo explicava assim: esquente um pavio e chegue perto da lamparina, sem encostar.',
  aceso: 'Ele acende sem tocar no fogo. O pavio é você, preparado. O fogo vem de cima.',
  escada: 'Jâmblico dizia que cada ser aparece com a sua luz. Toque numa delas.',
  daimon: 'Daimon, aqui, ainda não é demônio. É quem fica no meio do caminho, entre os deuses e a gente. Jâmblico fala também dos arcontes, os que governam o mundo.',
  medida: 'A medida dele serve para o dia a dia: olhe o que cada coisa deixa em você depois que passa.',
  corrente: 'Para Proclo, cada deus tem uma corrente que desce até a flor e a pedra. Esta é a do Sol. Arraste o dia e veja quem responde.',
  natureza: 'Muitas flores abrem e fecham mesmo com a luz. Dizer que isso é oração já é fé.',
  oracao: 'Jâmblico contava três tempos em toda oração. A parte de hoje é do app: leve, sem objeto e sem segredo.',
  selada: 'Pronto. Leve um gesto dela para o dia, se quiser.',
  par: 'As duas palavras são gregas, e as duas falam de espíritos. O que muda é o jeito.',
  lados: [
    { nome: 'Teurgia', itens: ['Pede e se prepara.', 'Fala com os deuses e com quem os serve.', 'Quer subir: ficar mais perto do divino.', 'O sinal de que deu certo é a pessoa mudar.'] },
    { nome: 'Goécia', itens: ['Manda e ameaça.', 'Fala com espíritos presos por um rei.', 'Quer receber: tesouro, saber, amor.', 'O sinal de que deu certo é o pedido vir.'] },
  ],
  agostinho: 'Nem todos viam diferença. Para Santo Agostinho, no século 5, as duas eram engano de demônios.',
  limite: 'O app não ensina a animar estátua nem a receber espírito. Nenhum rito troca médico, remédio ou terapia, e ninguém precisa pagar para falar com o divino.',
  historia: [
    { nome: 'Século 2', texto: 'A palavra aparece nos Oráculos Caldeus, versos em grego ligados a dois Julianos, pai e filho. Só restam pedaços.' },
    { nome: 'Por volta de 300', texto: 'O filósofo Porfírio pergunta: se os deuses são perfeitos, para que rito? Jâmblico, na Síria, responde com um livro inteiro. Só pensar não basta, diz ele, porque a gente também é corpo.' },
    { nome: 'Século 5', texto: 'Proclo, em Atenas, explica as correntes que ligam o céu às pedras e às plantas.' },
    { nome: 'Entre os cristãos', texto: 'Um autor que assinava Dionísio usa a mesma palavra para as obras de Deus. É dele também a lista dos nove coros de anjos.' },
    { nome: 'Renascimento', texto: 'Marsílio Ficino traduz esses filósofos para o latim. Agrippa descreve a teurgia como magia feita com anjos, e avisa que ela também engana.' },
    { nome: 'Século 17', texto: 'Um dos livros da Chave Menor de Salomão se chama Teurgia-Goécia e lista espíritos do ar, bons e maus misturados. O nome já tinha mudado de sentido.' },
    { nome: 'De 1888 para cá', texto: 'A Golden Dawn chama de teurgia o trabalho de subir até o próprio eu superior. Hoje há também quem refaça os ritos antigos.' },
  ],
  fontes: [
    { nome: 'Jâmblico, Sobre os mistérios', url: 'https://www.gutenberg.org/ebooks/72815' },
    { nome: 'Proclo, Sobre a arte sagrada', url: 'https://renaissanceastrology.com/procluspriestlyart.html' },
    { nome: 'A oração do heliotrópio (Harvard)', url: 'https://cswr.hds.harvard.edu/prayer-heliotrope' },
    { nome: 'Eunápio, Vidas dos filósofos', url: 'https://tertullian.org/fathers/eunapius_02_text.htm' },
    { nome: 'Teurgia', url: 'https://en.wikipedia.org/wiki/Theurgy' },
    { nome: 'Os Oráculos Caldeus', url: 'https://en.wikipedia.org/wiki/Chaldean_Oracles' },
    { nome: 'Jâmblico', url: 'https://en.wikipedia.org/wiki/Iamblichus' },
    { nome: 'Sosípatra', url: 'https://en.wikipedia.org/wiki/Sosipatra' },
    { nome: 'A Chave Menor de Salomão', url: 'https://en.wikipedia.org/wiki/The_Lesser_Key_of_Solomon' },
  ],
  deOnde: 'O que os antigos dizem foi lido nos textos deles. A oração de hoje, as perguntas e os gestos são do app, em rascunho, à espera de Matheus. Ler e tocar não valem pontos.',
} as const;
/** Os gestos de depois da oração: vão para os Encargos sem dizer de onde vieram. */
export const DEPOIS_DA_ORACAO = { nome: 'Depois da oração', observe: 'O pavio se prepara antes. O que você pode preparar hoje?', gestos: ['Um minuto de silêncio antes de começar o dia', 'Agradecer uma coisa antes de dormir'] } as const;
