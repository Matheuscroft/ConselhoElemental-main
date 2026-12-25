/**
 * A Magia do Caos por dentro (Matheus, 25/12/2026): a estrela de oito setas, e em cada uma um jeito de praticar. O que é da tradição e da
 * história sai das fontes do fim do arquivo; os exemplos, as perguntas, os gestos, os seis lados do dado, as ideias de servidor, as figuras
 * e os usos de cada cor são do app, em rascunho. Tudo aparece como crença, nunca como fato. O que a tradição usa e faz mal ao corpo (jejum,
 * noite sem dormir, falta de ar, dor, drogas) é citado como história e não entra como prática. Puro.
 */
import type { Atalho, Cena } from './tipos';

type Usavel = Pick<Cena, 'nome' | 'tema' | 'observe' | 'gestos'>;
export type SetaId = 'sigilos' | 'crenca' | 'gnose' | 'servidores' | 'cores' | 'pop' | 'acaso' | 'resultados';
export interface Seta extends Usavel, Pick<Cena, 'cuidado'> { id: SetaId; /** O nome no desenho. */ curto: string; /** Onde, em cem partes do desenho. */ x: number; y: number; ideia: string; comoSeFaz: string; naVida: string; atalho: Atalho }

/** As luzes ficam num raio de 400 em volta de (600, 690), num desenho de 1200 por 1400. */
const naEstrela = (i: number) => { const a = -Math.PI / 2 + i * Math.PI / 4; return { x: (600 + Math.cos(a) * 400) / 12, y: (690 + Math.sin(a) * 400) / 14 }; };

/** De cima, no sentido do relógio. */
export const SETAS: readonly Seta[] = [
  { id: 'sigilos', nome: 'Sigilos', curto: 'Sigilos', tema: 'Um desejo que vira desenho',
    ideia: 'Um sigilo é um desejo escrito, espremido até virar um símbolo que só você sabe ler. É a prática mais conhecida da magia do caos.',
    comoSeFaz: 'Você escreve o que quer, tira as letras repetidas e junta o resto num desenho. Depois olha para ele com toda a atenção, e solta.',
    naVida: 'Lia quer dormir melhor. Desenha o sigilo, prende atrás do abajur e esquece dele. Mas, toda noite, ao apagar a luz, larga o celular.',
    observe: 'O que eu quero de verdade, dito em uma frase só?', gestos: ['Escrever em uma frase o que eu quero este mês', 'Fazer hoje o primeiro passo dessa frase', 'Pôr um lembrete onde eu vejo todo dia'],
    cuidado: 'O sigilo é sobre você. Desenhar para mandar na vontade de outra pessoa não é cuidado, e o app não ajuda nisso.', atalho: { rotulo: 'Fazer como ritual', para: '/altar?aba=rituais&modelo=sigilo' } },
  { id: 'crenca', nome: 'Crença como ferramenta', curto: 'Crença', tema: 'Trocar de lente',
    ideia: 'Para o caoísta, acreditar é uma ferramenta: veste-se para uma tarefa e tira-se depois. Nenhuma visão de mundo seria a verdade inteira.',
    comoSeFaz: 'Peter Carroll sugeria jogar um dado e viver um tempo com a visão sorteada, como o paganismo ou o ateísmo. Aqui o dado sorteia um jeito de olhar.',
    naVida: 'Beto acha que o dia já começou mal. Joga o dado e passa a tarde olhando tudo como um jogo. O trânsito vira uma fase difícil, e ele ri.',
    observe: 'Que certeza minha eu poderia largar por um dia?', gestos: ['Ouvir até o fim alguém que pensa diferente', 'Fazer um caminho novo para casa', 'Trocar um "sempre" por "às vezes" hoje'],
    cuidado: 'Remédio, dinheiro, trabalho e relações ficam fora do jogo. Se a realidade parecer estranha ou solta, pare e fale com um profissional de saúde.', atalho: { rotulo: 'Conhecer outras tradições', para: '/altar?compendio=' } },
  { id: 'gnose', nome: 'Gnose', curto: 'Gnose', tema: 'A mente num ponto só',
    ideia: 'Gnose, aqui, é o instante em que a cabeça para de falar e a atenção fica num ponto só. Seria nessa hora que o desejo entra.',
    comoSeFaz: 'Há dois caminhos. No calmo, tudo fica devagar até sobrar silêncio. No agitado, o corpo se enche de som e movimento até sobrar só o agora.',
    naVida: 'No meio da música preferida, Jô esquece da louça, da conta e da hora. Dura três minutos, e volta leve.',
    observe: 'O que faz a minha cabeça ficar quieta?', gestos: ['Dançar uma música inteira', 'Ficar dois minutos ouvindo os sons em volta', 'Andar dez minutos sem o celular'],
    cuidado: 'Os livros também citam jejum, noite sem dormir, respiração forçada, dor e drogas. Isso machuca, e o app não ensina. Se vier tontura ou aflição, pare, sente e olhe em volta.', atalho: { rotulo: 'Respirar nos Chakras', para: '/chakras' } },
  { id: 'servidores', nome: 'Servidores', curto: 'Servidores', tema: 'Um ajudante inventado',
    ideia: 'Um servidor é uma figura que você cria para uma tarefa só. Para uns é uma entidade. Para outros, um jeito de dar rosto a uma parte da mente.',
    comoSeFaz: 'Dê a ele um nome, uma função clara, uma aparência e um fim. Quando a tarefa acaba, você agradece e encerra.',
    naVida: 'Téo vive perdendo a chave. Cria a Clara, vigia das chaves, e põe um pratinho para ela na entrada. Desde então, a chave mora no pratinho.',
    observe: 'Que tarefa pequena eu vivo esquecendo?', gestos: ['Escolher um lugar fixo para a chave', 'Pôr um alarme para beber água', 'Deixar a roupa de amanhã separada'],
    cuidado: 'Um servidor é um lembrete com nome. Se uma voz ou presença assustar, mandar em você ou não for embora, procure um serviço de saúde.', atalho: { rotulo: 'Repetir nos Ciclos', para: '/ciclos' } },
  { id: 'cores', nome: 'Oito cores', curto: 'Cores', tema: 'Uma cor para cada assunto',
    ideia: 'No livro Liber Kaos, de 1992, Peter Carroll dividiu a magia em oito cores, uma para cada parte da vida.',
    comoSeFaz: 'Escolha a cor do que você está vivendo e deixe que ela apareça no dia: na roupa, na vela, no papel do sigilo.',
    naVida: 'Semana de prova. Nando põe um marcador laranja, a cor do pensamento, em cima da mesa. É a senha para começar a estudar.',
    observe: 'Que cor está faltando na minha semana?', gestos: ['Usar hoje uma roupa da cor que está faltando', 'Arrumar um canto da casa por cor', 'Separar um objeto que me lembre do que importa'],
    atalho: { rotulo: 'Escolher uma peça no Espelho', para: '/espelho' } },
  { id: 'pop', nome: 'Magia pop', curto: 'Pop', tema: 'O altar da cultura pop',
    ideia: 'Se o que vale é o quanto uma imagem mexe com você, um personagem de quadrinho pode servir tão bem quanto um deus antigo.',
    comoSeFaz: 'Escolha uma figura que tenha o que você precisa. Ponha uma imagem, uma música ou um objeto dela por perto e, na hora difícil, pergunte o que ela faria.',
    naVida: 'Antes da entrevista, Malu ouve no fone o tema da sua heroína favorita. Entra na sala com as costas retas.',
    observe: 'Que personagem me dá coragem, e por quê?', gestos: ['Fazer uma lista de músicas que me levantam', 'Rever uma cena que me dá coragem', 'Escrever uma qualidade que quero pegar emprestada'],
    cuidado: 'Emprestar a coragem de um personagem é bom. Correr os riscos que ele corre, não.', atalho: { rotulo: 'Abrir a Arcádia', para: '/arcadia' } },
  { id: 'acaso', nome: 'Acaso', curto: 'Acaso', tema: 'Cortar, misturar e ler',
    ideia: 'Nem tudo precisa ser planejado. O caoísta chama o acaso para sair do trilho e ver o que a cabeça arrumada não veria.',
    comoSeFaz: 'No recorte, um texto pronto é cortado em pedaços e montado de novo, fora de ordem. O escritor William Burroughs via nisso um tipo de magia.',
    naVida: 'Travada numa redação, Iara corta o próprio rascunho em tiras e embaralha. Duas frases que nunca se encontrariam viram o começo do texto.',
    observe: 'O que eu leio nessa mistura, e o que isso diz de mim?', gestos: ['Abrir um livro ao acaso e ler uma página', 'Deixar uma moeda escolher o lanche', 'Escrever cinco linhas sem parar para corrigir'],
    cuidado: 'O sentido quem dá é você. Não use o acaso para decidir algo sério.', atalho: { rotulo: 'Tirar uma carta no Oráculo', para: '/oraculo' } },
  { id: 'resultados', nome: 'Resultados', curto: 'Resultados', tema: 'Anotar o sim e o não',
    ideia: 'A magia do caos gosta de resultado: se funciona, fica; se não, muda. Para saber, é preciso anotar também o que não veio.',
    comoSeFaz: 'Escreva o que pediu, o que fez e o que aconteceu. Volte depois de um tempo e responda com sinceridade.',
    naVida: 'Rui jurava que os seus sigilos sempre davam certo. Foi olhar o caderno: de oito, três. E, nos três, ele tinha se mexido.',
    observe: 'Eu estou lembrando só do que deu certo?', gestos: ['Anotar uma coisa que tentei e não deu', 'Rever o que planejei no mês passado', 'Escrever o que eu fiz para algo dar certo'],
    cuidado: 'Não ter vindo não é falta de fé nem culpa sua.', atalho: { rotulo: 'Escrever no diário', para: '/diario' } },
].map((seta, i) => ({ ...seta, ...naEstrela(i) }) as Seta);
export const setaDe = (id: string | null | undefined) => SETAS.find(seta => seta.id === id);

// ---------- sigilos ----------

export const FRASES_DE_EXEMPLO = ['Eu durmo bem', 'Eu termino o que começo', 'Eu falo com calma'] as const;
export const PASSOS_DO_SIGILO: readonly { nome: string; texto: string }[] = [
  { nome: 'Escrever', texto: 'Uma frase curta, no presente e sobre você. Diga o que quer, e não o que quer evitar.' },
  { nome: 'Desenhar', texto: 'Tire as letras repetidas e junte o resto até não dar mais para ler.' },
  { nome: 'Carregar', texto: 'Olhe para o desenho com a atenção inteira, no jeito calmo ou no agitado.' },
  { nome: 'Soltar', texto: 'Guarde, dobre ou desfaça o papel, e vá cuidar da vida. A tradição pede para esquecer.' },
];
export const OUTROS_SIGILOS: readonly { nome: string; texto: string; atalho?: Atalho }[] = [
  { nome: 'Só com imagem', texto: 'Em vez de letras, um desenho simples do que se quer, simplificado até virar símbolo.' },
  { nome: 'Com a voz', texto: 'A frase é misturada até virar um som sem sentido, que se repete como um canto.' },
  { nome: 'Alfabeto do desejo', texto: 'Austin Osman Spare inventou sinais próprios para o que sentia. Você pode criar os seus aos poucos, um para cada vontade.' },
  { nome: 'Runas juntas', texto: 'Duas ou três runas no mesmo tronco. O app monta para você.', atalho: { rotulo: 'Juntar runas', para: '/altar?compendio=runas' } },
  { nome: 'No quadrado de um planeta', texto: 'Cada letra vira um número, e uma linha passa por eles no quadrado mágico.', atalho: { rotulo: 'Traçar uma palavra', para: '/altar?compendio=planetas' } },
  { nome: 'O selo antigo', texto: 'Na magia medieval era outra coisa: a assinatura de um espírito. Os 72 selos da Goécia são os mais famosos.', atalho: { rotulo: 'Ver os 72', para: '/altar?compendio=espiritos' } },
];

// ---------- crença ----------

export interface Olhar extends Usavel { id: string; texto: string; faca: string }
/** Os seis lados do dado. São jeitos de olhar, e não religiões: ninguém veste a fé dos outros por brincadeira. */
export const OLHARES: readonly Olhar[] = [
  { id: 'vivo', nome: 'Tudo está vivo', tema: 'A árvore, a rua, a xícara', texto: 'Hoje, cada coisa tem um jeito e merece um bom-dia.', faca: 'Cumprimente três coisas que você nunca nota. Trate cada uma como se ela percebesse.', observe: 'O que mudou no meu cuidado com as coisas?', gestos: ['Regar uma planta com calma', 'Consertar algo em vez de jogar fora', 'Dar bom-dia a quem cruzar comigo'] },
  { id: 'plano', nome: 'Há um desenho maior', tema: 'Nada seria por acaso', texto: 'Hoje, tudo o que acontece faz parte de um desenho que você ainda não vê inteiro.', faca: 'Quando algo atrapalhar, pergunte: e se isto estiver no lugar certo?', observe: 'Isso me deu paz ou me deixou parado?', gestos: ['Agradecer por uma mudança de planos', 'Escrever três coisas que me trouxeram até aqui', 'Ligar para alguém que apareceu na hora certa'] },
  { id: 'medir', nome: 'Só o que se mede', tema: 'Ver para crer', texto: 'Hoje, vale o que dá para contar, pesar e conferir.', faca: 'Escolha um palpite seu e procure uma prova contra ele.', observe: 'O que eu achava que sabia, e não sabia?', gestos: ['Conferir uma notícia antes de repassar', 'Contar quantos copos de água eu bebo', 'Marcar quanto tempo passo no celular'] },
  { id: 'vazio', nome: 'A tela em branco', tema: 'Nada vem com sentido pronto', texto: 'Hoje, nada significa nada até você decidir o que significa.', faca: 'Faça uma coisa pequena só porque escolheu, sem outro motivo.', observe: 'O que eu escolheria se ninguém esperasse nada de mim?', gestos: ['Dizer não a algo que faço só por costume', 'Escolher uma coisa que importa hoje', 'Passar meia hora sem precisar ser útil'] },
  { id: 'jogo', nome: 'Tudo é um jogo', tema: 'Fases, peças e risadas', texto: 'Hoje, o dia é um jogo: tem regra, tem fase difícil e dá para recomeçar.', faca: 'Dê um nome de fase ao que está chato e invente um prêmio para o fim.', observe: 'Onde eu estava levando a sério demais?', gestos: ['Fazer uma tarefa chata contra o relógio', 'Rir de um erro meu', 'Jogar uma partida com alguém'] },
  { id: 'ligado', nome: 'Tudo está ligado', tema: 'Mexer num fio balança a teia', texto: 'Hoje, cada gesto chega em alguém que você não vê.', faca: 'Siga uma coisa até a origem: quem plantou, quem trouxe, quem fez.', observe: 'Quem sentiu o que eu fiz hoje?', gestos: ['Agradecer a quem fez a minha comida', 'Recolher um lixo que não é meu', 'Mandar uma mensagem boa sem motivo'] },
];

// ---------- gnose ----------

export interface CaminhoDaGnose { id: 'calmo' | 'agitado'; nome: string; texto: string; jeitos: readonly { nome: string; texto: string }[]; /** O passo com relógio. */ passo: { tipo: 'silencio' | 'movimento'; minutos: number; texto: string } }
export const CAMINHOS_DA_GNOSE: readonly CaminhoDaGnose[] = [
  { id: 'calmo', nome: 'O calmo', texto: 'Tudo vai ficando devagar, até sobrar uma coisa só.', jeitos: [
    { nome: 'Olhar parado', texto: 'Escolha um ponto e volte a ele cada vez que a cabeça fugir. Pode piscar.' }, { nome: 'Respiração lenta', texto: 'Solte o ar mais devagar do que puxa, sem prender e sem forçar.' }, { nome: 'Corpo solto', texto: 'Relaxe do pé à testa, uma parte de cada vez.' }],
    passo: { tipo: 'silencio', minutos: 1, texto: 'Um minuto olhando para um ponto só. Se a cabeça fugir, volte.' } },
  { id: 'agitado', nome: 'O agitado', texto: 'O corpo se enche de som e movimento, até sobrar só o agora.', jeitos: [
    { nome: 'Dança', texto: 'Uma música inteira, do jeito que vier, num lugar com espaço.' }, { nome: 'Batida', texto: 'Tambor, palma ou mão na perna, sempre no mesmo ritmo.' }, { nome: 'Voz e riso', texto: 'Um som repetido em voz alta, ou uma risada até ela virar de verdade.' }],
    passo: { tipo: 'movimento', minutos: 1, texto: 'Um minuto batendo palmas ou balançando o corpo. No fim, pare de repente e escute.' } },
];

// ---------- servidores ----------

/** Prontas para começar: a pessoa muda o que quiser antes de salvar. */
export const IDEIAS_DE_SERVIDOR: readonly { nome: string; funcao: string }[] = [
  { nome: 'Clara, vigia das chaves', funcao: 'Me lembrar de pôr a chave sempre no mesmo lugar' },
  { nome: 'Noturno', funcao: 'Me chamar para largar o celular e ir dormir' },
  { nome: 'Faísca', funcao: 'Me empurrar para começar, nem que sejam cinco minutos' },
  { nome: 'Gota', funcao: 'Me lembrar de beber água durante o dia' },
  { nome: 'Pausa', funcao: 'Me fazer respirar antes de responder com raiva' },
  { nome: 'Farol', funcao: 'Me trazer de volta quando eu me perder no estudo' },
];
export const PARENTES_DO_SERVIDOR: readonly { nome: string; texto: string }[] = [
  { nome: 'Servidor', texto: 'Uma pessoa cria, para uma tarefa, com começo e fim.' },
  { nome: 'Tulpa', texto: 'Um companheiro imaginado por muito tempo, que pareceria ter vontade própria. A palavra é tibetana, mas esse uso nasceu no Ocidente.' },
  { nome: 'Egrégora', texto: 'A presença que um grupo inteiro alimentaria: uma torcida, uma escola, uma empresa.' },
];

// ---------- cores ----------

export interface CorDoCaos extends Usavel { id: string; cor: string; x: number; y: number; texto: string; cuidado?: string; atalho: Atalho }
const naRoda = (i: number) => { const a = -Math.PI / 2 + i * Math.PI / 4; return { x: (600 + Math.cos(a) * 400) / 12, y: (600 + Math.sin(a) * 400) / 12 }; };
/** De cima, no sentido do relógio, como no desenho. O tema de cada cor é de Carroll; o resto é do app. */
export const CORES_DO_CAOS: readonly CorDoCaos[] = [
  { id: 'octarina', nome: 'Octarina', cor: '#c4a4ff', tema: 'A magia em si', texto: 'A cor que só quem faz magia veria. O nome saiu dos livros de humor de Terry Pratchett. Cada um a imagina de um jeito.', observe: 'De que cor é o meu lado mais curioso?', gestos: ['Aprender uma coisa só por curiosidade', 'Anotar um sonho ao acordar', 'Mudar um costume antigo de lugar'], atalho: { rotulo: 'Livro de feitiços', para: '/altar?livro=' } },
  { id: 'laranja', nome: 'Laranja', cor: '#ff8e2c', tema: 'Pensamento', texto: 'Ideias rápidas, estudo, conversa e jogo de cintura.', observe: 'O que eu quero entender melhor?', gestos: ['Estudar quinze minutos sem pausa', 'Explicar uma ideia com as minhas palavras', 'Fazer uma pergunta que tenho vergonha de fazer'], atalho: { rotulo: 'Abrir o Liceu', para: '/liceu' } },
  { id: 'vermelho', nome: 'Vermelho', cor: '#f0402c', tema: 'Luta', texto: 'Garra, defesa e disposição. Carroll a chamou de magia da guerra.', observe: 'Pelo que vale a pena eu brigar?', gestos: ['Treinar vinte minutos', 'Dizer um não com calma e firmeza', 'Resolver hoje o que venho adiando'], cuidado: 'A força aqui é para se defender e agir, nunca para ferir. Em caso de violência contra a mulher, ligue 180. Em perigo, 190.', atalho: { rotulo: 'Ir para os Treinos', para: '/treinos' } },
  { id: 'roxo', nome: 'Roxo', cor: '#a040e8', tema: 'Desejo', texto: 'O corpo, o prazer e a vontade de criar. Carroll a chamou de magia do sexo.', observe: 'O que me dá prazer sem me fazer mal?', gestos: ['Fazer algo gostoso sem pressa', 'Criar uma coisa com as mãos', 'Conversar sobre o que eu gosto e o que não gosto'], cuidado: 'Só vale entre adultos e com a vontade clara de todos.', atalho: { rotulo: 'Criar no Ateliê', para: '/atelie' } },
  { id: 'preto', nome: 'Preto', cor: '#241c34', tema: 'Fim', texto: 'Despedidas, desapego e a lembrança de que o tempo acaba. Carroll a chamou de magia da morte. Aqui, preto não quer dizer maldade.', observe: 'O que já acabou, e eu ainda carrego?', gestos: ['Doar uma coisa que não uso mais', 'Encerrar uma tarefa que perdeu o sentido', 'Escrever uma despedida, mesmo sem enviar'], cuidado: 'Se o pensamento for de morrer ou se machucar, fale com alguém agora. O CVV atende de graça no 188, a qualquer hora.', atalho: { rotulo: 'Olhar as sombras', para: '/altar?aba=diario' } },
  { id: 'azul', nome: 'Azul', cor: '#3f7dff', tema: 'Riqueza', texto: 'Dinheiro, trabalho e fartura. Pede também saber o que é bastante.', observe: 'Quanto é o bastante para mim?', gestos: ['Anotar os gastos de hoje', 'Guardar um valor, mesmo pequeno', 'Pesquisar o preço antes de comprar'], cuidado: 'Nenhum sigilo garante dinheiro. Não aposte nem se endivide por causa de um.', atalho: { rotulo: 'Abrir o Cofre', para: '/cofre' } },
  { id: 'verde', nome: 'Verde', cor: '#2fbf6c', tema: 'Amor', texto: 'Carinho, amizade e abertura, a começar por você.', observe: 'Quem eu gostaria de ter mais perto?', gestos: ['Mandar uma mensagem para quem eu gosto', 'Elogiar alguém com sinceridade', 'Fazer um carinho em mim hoje'], cuidado: 'Amor não se amarra. Trabalhe a sua abertura, e não a vontade do outro.', atalho: { rotulo: 'Ver os Laços', para: '/lacos' } },
  { id: 'amarelo', nome: 'Amarelo', cor: '#ffd23c', tema: 'O eu', texto: 'Autoestima, presença e o jeito de aparecer no mundo.', observe: 'Como eu quero que me vejam?', gestos: ['Vestir algo em que eu me sinto bem', 'Escrever três qualidades minhas', 'Falar numa roda em que eu ficaria calado'], atalho: { rotulo: 'Abrir o Espelho', para: '/espelho' } },
].map((cor, i) => ({ ...cor, ...naRoda(i) }));

// ---------- cultura pop ----------

export interface Figura extends Usavel { id: string; texto: string; pergunta: string }
/** Papéis que voltam em toda história: a pessoa põe neles quem quiser. */
export const FIGURAS: readonly Figura[] = [
  { id: 'heroi', nome: 'Quem salva', tema: 'Coragem com cuidado', texto: 'Tem medo e vai assim mesmo, porque alguém precisa.', pergunta: 'O que essa pessoa faria nos próximos dez minutos?', observe: 'Quem precisa da minha coragem hoje?', gestos: ['Fazer primeiro o que me dá medo', 'Defender alguém que ficou de fora', 'Ficar de pé com as costas retas por um minuto'] },
  { id: 'mestre', nome: 'Quem ensina', tema: 'Paciência', texto: 'Já errou muito, e por isso não tem pressa.', pergunta: 'Que conselho curto ela me daria?', observe: 'O que eu já sei e esqueço de usar?', gestos: ['Pedir conselho a alguém mais velho', 'Ensinar uma coisa simples a alguém', 'Repetir com calma algo que errei'] },
  { id: 'trapaceiro', nome: 'Quem apronta', tema: 'Jogo de cintura', texto: 'Acha a porta que ninguém viu e ri no caminho.', pergunta: 'Qual é a saída que ninguém tentou?', observe: 'Que regra eu inventei sozinho?', gestos: ['Resolver um problema do jeito mais bobo', 'Contar uma piada hoje', 'Trocar a ordem da minha rotina'] },
  { id: 'detetive', nome: 'Quem investiga', tema: 'Atenção', texto: 'Olha duas vezes, desconfia do óbvio e pergunta.', pergunta: 'Que detalhe eu deixei passar?', observe: 'O que eu estou supondo sem saber?', gestos: ['Fazer três perguntas antes de opinar', 'Reler uma mensagem antes de responder', 'Procurar a causa de algo que se repete'] },
  { id: 'cura', nome: 'Quem cuida', tema: 'Ternura', texto: 'Fica atrás da batalha, com água, curativo e tempo.', pergunta: 'O que ela diria que eu preciso agora?', observe: 'De quem eu cuido, e quem cuida de mim?', gestos: ['Preparar algo bom para comer', 'Marcar uma consulta que estou adiando', 'Perguntar a alguém se dormiu bem'] },
  { id: 'resiste', nome: 'Quem resiste', tema: 'Seguir', texto: 'Perdeu quase tudo e ainda acende a fogueira.', pergunta: 'Qual é o próximo passo pequeno?', observe: 'O que me segurou nos dias ruins?', gestos: ['Fazer só a próxima coisa da lista', 'Descansar sem culpa por vinte minutos', 'Pedir ajuda com uma coisa'] },
];
export const HIPERSIGILO = 'Uma obra inteira também pode ser um sigilo. O roteirista Grant Morrison chamou assim a sua série de quadrinhos Os Invisíveis, de 1994 a 2000. Pode ser um diário, uma lista de músicas, um caderno de desenhos: algo que você faz por meses, e que vai mudando você.';

// ---------- acaso ----------

export const TEXTO_PARA_RECORTAR = 'De manhã a porta do quintal abre devagar e um gato atravessa a chuva com o sol no bolso. O caminho de volta ainda sabe o meu nome, e a janela guarda uma pergunta que ninguém fez.';
export const MAIOR_RECORTE = 600;
/** Corta em tiras de duas a quatro palavras e embaralha. `sorte` devolve de 0 a 1, sem chegar a 1. */
export function recortar(texto: string, sorte: () => number): string[] {
  const palavras = texto.slice(0, MAIOR_RECORTE).split(/\s+/).map(palavra => palavra.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLocaleLowerCase('pt-BR')).filter(Boolean), tiras: string[] = [];
  for (let i = 0; i < palavras.length;) { const n = 2 + Math.floor(sorte() * 3); tiras.push(palavras.slice(i, i + n).join(' ')); i += n; }
  for (let i = tiras.length - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [tiras[i], tiras[j]] = [tiras[j], tiras[i]]; }
  return tiras;
}

export const TEXTOS_DO_CAOS = {
  abertura: 'Uma magia sem livro sagrado: cada um monta a sua, testa e guarda o que serve.',
  estrela: 'Oito setas para oito lados: tudo é possível ao mesmo tempo. Toque numa para abrir. É uma crença, e não uma ciência.',
  dado: 'Role o dado e passe um dia com o olhar que sair. No fim, tire os óculos.',
  dadoDeOnde: 'O dado é ideia de Peter Carroll. Os seis lados são do app: em vez de vestir a religião dos outros, você troca o jeito de olhar.',
  cores: 'Toque numa cor para ver o assunto dela.',
  coresDeOnde: 'O assunto de cada cor é de Carroll. A ordem na roda, as perguntas e os gestos são do app.',
  figuras: 'Seis papéis que voltam em toda história. Ponha neles a personagem que quiser.',
  recorte: 'Use o texto de exemplo ou cole um seu: um rascunho, uma letra que você escreveu, um dia do diário. Nada fica guardado.',
  recorteDeOnde: 'Em 1920, o poeta Tristan Tzara ensinou a fazer um poema com palavras sorteadas de um chapéu. Nos anos 1950, o artista Brion Gysin chegou ao recorte ao cortar jornais, e mostrou a William Burroughs.',
  resultados: 'O que veio, o que veio em parte e o que não veio. Os três contam.',
  apofenia: 'Nossa cabeça adora ligar coisas que não têm ligação. Isso tem nome: apofenia. Anotar os "não" é o que mostra a diferença.',
  historia: [
    { nome: 'Antes do nome', texto: 'Austin Osman Spare, artista de Londres nascido em 1886, criou o jeito moderno de fazer sigilos e publicou O Livro do Prazer em 1913. Morreu na mesma cidade, em 1956.' },
    { nome: 'Inglaterra, anos 1970', texto: 'Peter Carroll e Ray Sherwin juntaram as ideias de Spare, o ocultismo e o espírito do punk. Em 1978 saíram os dois primeiros livros: Liber Null e O Livro dos Resultados.' },
    { nome: 'A estrela', texto: 'Ela nasceu na fantasia: o escritor Michael Moorcock a criou nos anos 1960, para as histórias de Elric. Oito setas eram o caos, e uma só, a lei. O russo Aleksandr Dugin, de extrema direita, adotou uma versão dela. Isso não tem a ver com a magia do caos.' },
    { nome: 'O riso', texto: 'O discordianismo, uma religião meio piada que honra Éris, a deusa grega da confusão, deu à magia do caos o costume de não se levar a sério.' },
    { nome: 'O racha', texto: 'O grupo mais conhecido, os Illuminates of Thanateros, rachou no começo dos anos 1990. Um dos líderes, Ralph Tegtmeier, levou para dentro ideias racistas, que Carroll criticou, e perto de um terço das pessoas saiu.' },
    { nome: '"Nada é verdadeiro"', texto: 'A frase famosa diz que nada é verdadeiro e tudo é permitido. Ela fala de não ter dogma. Não é licença para mentir nem para machucar.' },
    { nome: 'O que dizem de fora', texto: 'Estudiosos a chamam de religião inventada, sem que isso seja xingamento: ela mesma admite que inventa. Não há prova de que um sigilo mude algo fora de quem o faz.' },
  ],
  fontes: [
    { nome: 'Chaos magic', url: 'https://en.wikipedia.org/wiki/Chaos_magic' }, { nome: 'Sigil', url: 'https://en.wikipedia.org/wiki/Sigil' }, { nome: 'Austin Osman Spare', url: 'https://en.wikipedia.org/wiki/Austin_Osman_Spare' },
    { nome: 'Illuminates of Thanateros', url: 'https://en.wikipedia.org/wiki/Illuminates_of_Thanateros' }, { nome: 'Symbol of Chaos', url: 'https://en.wikipedia.org/wiki/Symbol_of_Chaos' }, { nome: 'Gnosis (chaos magic)', url: 'https://en.wikipedia.org/wiki/Gnosis_(chaos_magic)' },
    { nome: 'Peter J. Carroll', url: 'https://en.wikipedia.org/wiki/Peter_J._Carroll' }, { nome: 'As oito cores, no Sacred Texts', url: 'https://sacred-texts.com/eso/chaos/octarine.txt' }, { nome: 'Servidores, por Marik', url: 'https://www.spiralnature.com/magick/sigservgodpt2/' },
    { nome: 'Practical Sigil Magic, resenha', url: 'https://www.paralibrum.com/reviews/practical-sigil-magic' }, { nome: 'Cut-up technique', url: 'https://en.wikipedia.org/wiki/Cut-up_technique' }, { nome: 'Grant Morrison', url: 'https://en.wikipedia.org/wiki/Grant_Morrison' }, { nome: 'Apophenia', url: 'https://en.wikipedia.org/wiki/Apophenia' },
  ],
  deOnde: 'A história e o que cada prática é vêm das fontes. Os exemplos, as perguntas, os gestos, os lados do dado, os servidores prontos e as figuras são do app.',
} as const;
