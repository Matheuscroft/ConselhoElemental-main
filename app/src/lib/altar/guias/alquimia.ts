/**
 * A alquimia por dentro (Matheus, 24/12/2026): um laboratório em que cada parte abre uma sala. História, símbolos e metais saem das fontes do
 * fim do arquivo; os exemplos, as perguntas, os gestos e "Em que fase estou?" são do app, em rascunho. Nenhuma receita de laboratório é dada
 * aqui: mercúrio, chumbo e ácidos ferem de verdade. Puro.
 */
import type { Atalho, Cena } from './tipos';

export type SalaId = 'fases' | 'operacoes' | 'principios' | 'metais' | 'elementos' | 'simbolos' | 'historia';
/** Uma cena de uma sala: as linhas são o que ela conta, na ordem da tela. */
export interface CenaDaAlquimia extends Pick<Cena, 'id' | 'nome' | 'tema' | 'observe' | 'gestos' | 'cuidado' | 'atalho' | 'modelo'> { linhas: readonly (readonly [nome: string, texto: string])[] }
export interface Sala {
  id: SalaId; nome: string; /** O nome curto, no desenho. */ curto: string; /** O que se toca no laboratório. */ lugar: string; /** Onde, em cem partes do desenho. */ x: number; y: number;
  tema: string; abertura: string; /** O nome de uma cena: "fase", "metal". */ uma?: string; cenas: readonly CenaDaAlquimia[]; deOnde?: string;
}

const OPUS: Atalho = { rotulo: 'Abrir a minha Magnum Opus', para: '/altar?aba=diario' };

const FASES: readonly CenaDaAlquimia[] = [
  { id: 'nigredo', nome: 'Nigredo', tema: 'Preto: o que se desfaz', atalho: OPUS,
    linhas: [
      ['O que é', 'A matéria escurece, apodrece ou queima. A forma antiga acaba, e a nova ainda não existe.'],
      ['A ave', 'O corvo.'],
      ['Na vida real', 'O emprego de Rosa acabou. Por um mês ela não sabe o que quer. Em vez de fingir que está tudo bem, conta a duas amigas e cuida do básico: comer, dormir, andar.'],
      ['O que ajuda', 'Não decidir tudo agora. Dar nome ao que terminou. Aceitar companhia.'],
    ],
    observe: 'O que já acabou, e você ainda segura?', gestos: ['Escrever o que terminou, em uma frase', 'Contar a alguém como estou de verdade', 'Jogar fora uma coisa quebrada'],
    cuidado: 'Fase difícil é uma coisa, e sofrimento que não passa é outra. Se pesar demais, fale com um profissional. O CVV atende de graça, a qualquer hora, pelo 188.' },
  { id: 'albedo', nome: 'Albedo', tema: 'Branco: o que se limpa', atalho: OPUS,
    linhas: [
      ['O que é', 'O que sobrou é lavado muitas vezes, até clarear. Fica só o que importa.'],
      ['A ave', 'O cisne.'],
      ['Na vida real', 'Depois da separação, Caio arruma a casa aos poucos. Separa o que é dele, o que era do outro e o que nunca foi de ninguém.'],
      ['O que ajuda', 'Rotina leve, água, silêncio e menos opinião dos outros.'],
    ],
    observe: 'O que sobra quando você tira o que não é seu?', gestos: ['Tomar um banho sem pressa', 'Ficar uma hora sem tela', 'Separar três coisas para doar'] },
  { id: 'citrinitas', nome: 'Citrinitas', tema: 'Amarelo: o que clareia', atalho: OPUS,
    linhas: [
      ['O que é', 'O amarelo do amanhecer. Você começa a entender o que viveu, e a luz já vem de dentro.'],
      ['A ave', 'O pavão, com todas as cores na cauda. Em muitos textos ele aparece antes, entre o preto e o branco.'],
      ['Na vida real', 'Numa conversa, Lia percebe que sempre aceita trabalho demais por medo de desagradar. Nada mudou ainda, mas agora ela enxerga.'],
      ['O que ajuda', 'Escrever, conversar, estudar. Testar a ideia numa coisa pequena.'],
    ],
    observe: 'O que você começou a entender há pouco?', gestos: ['Escrever o que aprendi este mês', 'Ver o amanhecer', 'Testar uma ideia por dez minutos'],
    cuidado: 'Muitos autores, depois do século XV, juntaram o amarelo ao vermelho e ficaram com três fases.' },
  { id: 'rubedo', nome: 'Rubedo', tema: 'Vermelho: o que se completa', atalho: OPUS,
    linhas: [
      ['O que é', 'A obra fica pronta e ganha vida. O que você entendeu vira jeito de viver.'],
      ['A ave', 'A fênix, que renasce do fogo. Às vezes, o pelicano.'],
      ['Na vida real', 'Rosa abre a sua oficina de costura. Usa ali o que aprendeu no emprego antigo e no mês em que ficou perdida.'],
      ['O que ajuda', 'Mostrar o que fez, agradecer a quem ajudou e ensinar alguém.'],
    ],
    observe: 'O que você aprendeu e já consegue mostrar na prática?', gestos: ['Mostrar um trabalho meu a alguém', 'Agradecer a quem me ajudou', 'Ensinar uma coisa que sei fazer'] },
];

const OPERACOES: readonly CenaDaAlquimia[] = [
  { id: 'calcinar', nome: 'Calcinar', tema: 'Queimar até a cinza',
    linhas: [['No laboratório', 'Aquecer com fogo forte, até sobrar só a cinza.'], ['Em você', 'Deixar cair o orgulho, a pose, a desculpa de sempre.'], ['Na vida real', 'Ivo erra na frente da equipe. Em vez de se explicar, diz: errei, vou refazer. A raiva passa em um minuto.']],
    observe: 'Que desculpa sua já perdeu a validade?', gestos: ['Admitir um erro sem me explicar', 'Fazer um exercício que me faça suar', 'Rasgar uma lista que já não serve'],
    cuidado: 'Queimar é imagem. Papel no fogo, só com pia, água e janela aberta.' },
  { id: 'dissolver', nome: 'Dissolver', tema: 'Deixar a água levar',
    linhas: [['No laboratório', 'Pôr a cinza na água, ou em outro líquido, até ela sumir ali dentro.'], ['Em você', 'Afrouxar o controle e deixar o sentimento vir.'], ['Na vida real', 'Nina segura o choro há semanas. No sábado põe uma música, chora, toma banho e dorme melhor.']],
    observe: 'Que sentimento está pedindo passagem?', gestos: ['Ouvir uma música que me emociona', 'Tomar um banho demorado', 'Mandar mensagem a quem sinto falta'], atalho: { rotulo: 'Beber água na Fonte', para: '/hidratacao' } },
  { id: 'separar', nome: 'Separar', tema: 'Filtrar o que fica',
    linhas: [['No laboratório', 'Coar e peneirar. O puro vai para um lado, e o resto para o outro.'], ['Em você', 'Ver o que é seu e o que é dos outros, o que é fato e o que é medo.'], ['Na vida real', 'Edu tem vinte tarefas. Divide em três: é minha, é de outro, não precisa existir. Sobram seis.']],
    observe: 'O que você carrega que é de outra pessoa?', gestos: ['Riscar três tarefas da lista', 'Devolver uma coisa que não é minha', 'Separar fato e medo num papel'], atalho: { rotulo: 'Fazer uma faxina', para: '/altar?aba=rituais&modelo=limpeza-casa' } },
  { id: 'juntar', nome: 'Juntar', tema: 'Casar os opostos',
    linhas: [['No laboratório', 'Unir o que foi limpo numa coisa nova. Os textos chamam isso de casamento.'], ['Em você', 'Fazer razão e sentimento trabalharem juntos.'], ['Na vida real', 'Bel quer segurança e quer viajar. Em vez de escolher um lado, guarda um pouco por mês e marca a viagem para setembro.']],
    observe: 'Que dois lados seus vivem brigando?', gestos: ['Achar um meio-termo e escrever', 'Pedir ajuda a quem pensa diferente', 'Juntar duas tarefas numa só'] },
  { id: 'fermentar', nome: 'Fermentar', tema: 'Esperar a vida entrar',
    linhas: [['No laboratório', 'Pôr um fermento e dar tempo, como no pão e no vinho.'], ['Em você', 'Algo novo começa a crescer. Por fora ainda parece parado.'], ['Na vida real', 'Davi começou a tocar violão. Na terceira semana nada soa bem. Ele continua dez minutos por dia, e na sétima sai uma música.']],
    observe: 'O que precisa de tempo, e não de mais força?', gestos: ['Praticar dez minutos', 'Fazer um pão', 'Esperar um dia antes de responder'], atalho: { rotulo: 'Cozinhar no Caldeirão', para: '/caldeirao' } },
  { id: 'destilar', nome: 'Destilar', tema: 'Ficar com a essência',
    linhas: [['No laboratório', 'Ferver, deixar o vapor subir e recolher as gotas. Repete-se muitas vezes.'], ['Em você', 'Rever e tirar o excesso, até restar o que é verdade.'], ['Na vida real', 'Gui escreve um texto de três páginas. No dia seguinte corta para uma. No outro, sobram quatro frases, e são as melhores.']],
    observe: 'Se só coubesse uma frase, qual seria?', gestos: ['Resumir meu plano em uma frase', 'Reler e cortar pela metade', 'Dizer só o que importa'], atalho: { rotulo: 'Escrever no meu diário', para: '/diario' } },
  { id: 'coagular', nome: 'Coagular', tema: 'Dar corpo',
    linhas: [['No laboratório', 'O líquido vira sólido. É aqui que a pedra aparece.'], ['Em você', 'A ideia vira hábito, objeto, decisão tomada.'], ['Na vida real', 'Há meses Tati diz que vai estudar à noite. Hoje ela põe uma cadeira, uma luz e um caderno no canto da sala. Agora o estudo tem lugar.']],
    observe: 'O que falta para isso existir no mundo?', gestos: ['Dar um lugar fixo a um hábito', 'Terminar uma coisa pequena hoje', 'Marcar data para começar'] },
];

const PRINCIPIOS: readonly CenaDaAlquimia[] = [
  { id: 'enxofre', nome: 'Enxofre', tema: 'A alma: o que queima',
    linhas: [['Na lenha', 'É a chama.'], ['O que representa', 'O calor, o desejo, o que torna você único.'], ['Quando falta', 'Tudo está em ordem, e nada tem graça.'], ['Quando sobra', 'Muita vontade, pouca paciência. Você se queima, e às vezes queima os outros.'], ['Na vida real', 'Jô percebe que só fala com brilho nos olhos quando o assunto é cozinha. Vai procurar um curso.']],
    observe: 'Sobre o que você fala com brilho nos olhos?', gestos: ['Fazer uma coisa só porque eu gosto', 'Dizer a alguém o que eu quero', 'Descansar antes de responder com raiva'] },
  { id: 'mercurio-principio', nome: 'Mercúrio', tema: 'O espírito: o que se move',
    linhas: [['Na lenha', 'É a fumaça.'], ['O que representa', 'O que liga, muda e circula: a conversa, a ideia, a respiração.'], ['Quando falta', 'Você sabe o que quer e tem estrutura, mas nada anda. Falta conversa.'], ['Quando sobra', 'Muita ideia, muita conversa, pouco chão.'], ['Na vida real', 'Dois sócios brigam por e-mail há dias. Um deles liga. Em dez minutos, está resolvido.']],
    observe: 'Que conversa faria tudo andar?', gestos: ['Ligar em vez de escrever', 'Respirar fundo dez vezes', 'Mudar o caminho de sempre'], cuidado: 'O mercúrio dos três princípios é uma ideia. O metal é veneno: não se guarda nem se mexe.' },
  { id: 'sal', nome: 'Sal', tema: 'O corpo: o que fica',
    linhas: [['Na lenha', 'É a cinza.'], ['O que representa', 'A forma, o corpo, a casa, o hábito.'], ['Quando falta', 'Planos bonitos que evaporam. Horários soltos, corpo esquecido.'], ['Quando sobra', 'Rigidez. Tudo tem que ser como sempre foi.'], ['Na vida real', 'Mel vive cheia de ideias e cansada. Começa pelo sal: dormir na mesma hora por uma semana.']],
    observe: 'Que hábito sustenta você?', gestos: ['Dormir na mesma hora hoje', 'Fazer uma refeição sentada, com calma', 'Arrumar um canto da casa'], atalho: { rotulo: 'Cuidar do Repouso', para: '/repouso' } },
];

const METAIS: readonly CenaDaAlquimia[] = [
  { id: 'ouro', nome: 'Ouro', tema: 'Sol, domingo', linhas: [['O metal', 'Não enferruja e não perde o brilho. Por isso virou o sinal do que está completo.'], ['O que representa', 'O centro, a dignidade, o valor que não depende de aplauso.'], ['Na vida real', 'No domingo, Ana faz uma coisa que gosta e não posta. Fica só para ela.']], observe: 'O que em você continua valendo, mesmo num dia ruim?', gestos: ['Tomar sol por alguns minutos', 'Dizer uma qualidade minha em voz alta', 'Fazer algo de que gosto, sem mostrar'] },
  { id: 'prata', nome: 'Prata', tema: 'Lua, segunda-feira', linhas: [['O metal', 'É o que mais reflete a luz. Com o tempo escurece, e volta a brilhar quando alguém cuida.'], ['O que representa', 'A memória, o cuidado, os ritmos do corpo e do humor.'], ['Na vida real', 'Segunda à noite, Rê anota como dormiu e como está. Em um mês, entende por que certas semanas pesam.']], observe: 'O que em você só precisa de um pouco de cuidado para brilhar de novo?', gestos: ['Anotar como dormi', 'Ligar para alguém da família', 'Limpar um objeto de que gosto'], atalho: { rotulo: 'Ver a Lua de hoje', para: '/lua' } },
  { id: 'ferro', nome: 'Ferro', tema: 'Marte, terça-feira', linhas: [['O metal', 'Forte, vira ferramenta e vira arma. Está também no sangue. Parado e úmido, enferruja.'], ['O que representa', 'A coragem, a força, o limite.'], ['Na vida real', 'Leo adia uma conversa difícil há um mês. Na terça, marca hora, fala com respeito e sai mais leve.']], observe: 'Onde a sua força está enferrujando?', gestos: ['Ter a conversa que estou adiando', 'Mexer o corpo por vinte minutos', 'Dizer não a uma coisa'], atalho: { rotulo: 'Ir aos Treinos', para: '/treinos' } },
  { id: 'mercurio', nome: 'Mercúrio', tema: 'Mercúrio, quarta-feira', linhas: [['O metal', 'É líquido e corre como água. Tocava a imaginação por ser metal e não parar quieto.'], ['O que representa', 'A troca, a palavra, a rapidez, o aprendizado.'], ['Na vida real', 'Na quarta, Sam responde de uma vez as mensagens da semana. O resto dos dias fica mais calmo.']], observe: 'Que recado você ainda não deu?', gestos: ['Responder uma mensagem antiga', 'Aprender uma palavra nova', 'Perguntar em vez de supor'], cuidado: 'O mercúrio de verdade é tóxico, e o vapor também. Termômetro quebrado não se varre nem se aspira: siga a orientação do serviço de saúde.', atalho: { rotulo: 'Estudar um idioma', para: '/idiomas' } },
  { id: 'estanho', nome: 'Estanho', tema: 'Júpiter, quinta-feira', linhas: [['O metal', 'Macio e claro. Junto com o cobre, faz o bronze, mais forte que os dois.'], ['O que representa', 'A generosidade, a confiança, crescer junto com alguém.'], ['Na vida real', 'Na quinta, Fábia indica um colega para uma vaga. Meses depois, é ele quem abre uma porta para ela.']], observe: 'Com quem você fica mais forte?', gestos: ['Elogiar alguém com sinceridade', 'Oferecer ajuda antes de pedirem', 'Agradecer pelo que já tenho'] },
  { id: 'cobre', nome: 'Cobre', tema: 'Vênus, sexta-feira', linhas: [['O metal', 'Quente na cor, conduz bem o calor e ganha com os anos uma camada verde. O nome vem de Chipre, a ilha ligada a Afrodite, a Vênus dos gregos.'], ['O que representa', 'O afeto, a beleza, o prazer e o acordo.'], ['Na vida real', 'Na sexta, o casal janta sem celular, com a toalha boa. Não é aniversário de ninguém.']], observe: 'Que beleza simples você tem deixado para depois?', gestos: ['Pôr a mesa com capricho', 'Dar um abraço demorado', 'Levar uma flor para casa'], atalho: { rotulo: 'Ver os seus Laços', para: '/lacos' } },
  { id: 'chumbo', nome: 'Chumbo', tema: 'Saturno, sábado', linhas: [['O metal', 'Pesado, mole e escuro. Os alquimistas queriam levar o chumbo até o ouro.'], ['O que representa', 'O peso, o tempo, a responsabilidade. É de onde a obra parte.'], ['Na vida real', 'No sábado, Téo encara a gaveta das contas. São duas horas chatas, e a semana inteira fica leve.']], observe: 'Que peso, se você olhasse de frente, ensinaria algo?', gestos: ['Resolver uma pendência antiga', 'Arrumar uma gaveta', 'Visitar uma pessoa mais velha'], cuidado: 'Chumbo faz mal à saúde, sobretudo a crianças. Fique só com o símbolo.', atalho: { rotulo: 'Abrir o Cofre', para: '/cofre' } },
];

const SIMBOLOS: readonly CenaDaAlquimia[] = [
  { id: 'ouroboros', nome: 'Ouroboros', tema: 'A cobra que morde a cauda', linhas: [['O que mostra', 'O ciclo sem fim: acabar e começar são o mesmo ponto. Um desenho antigo de Alexandria traz dentro da cobra a frase "o um é o todo".'], ['De onde vem', 'É mais velho que a alquimia. Já aparece no Egito, no túmulo de Tutancâmon.'], ['Na vida real', 'Todo janeiro, Vera promete a mesma coisa e larga em março. Este ano ela olha o que acontece em fevereiro, e muda isso.']], observe: 'Que história se repete na sua vida?', gestos: ['Escrever o que sempre se repete', 'Terminar o dia como quero começar o outro', 'Mudar um passo de um hábito antigo'] },
  { id: 'leao-verde', nome: 'Leão verde', tema: 'A força que devora o Sol', linhas: [['O que mostra', 'Um leão verde come o Sol, e o Sol sangra. Muitos leem ali um ácido que dissolve o ouro. Outros, a força crua da natureza.'], ['De onde vem', 'É uma imagem famosa dos livros dos séculos XV e XVI, como o Rosarium.'], ['Na vida real', 'Quando sente ciúme, Beto quer mandar dez mensagens. Vai correr primeiro. Depois escreve uma só, e boa.']], observe: 'Que força em você precisa de direção?', gestos: ['Correr ou caminhar antes de responder', 'Pôr a energia num trabalho manual', 'Esperar a raiva baixar'] },
  { id: 'rei-e-rainha', nome: 'O Rei e a Rainha', tema: 'O casamento do Sol e da Lua', linhas: [['O que mostra', 'O Sol e a Lua se casam: quente e frio, ouro e prata, enxofre e mercúrio. Da união nasce o rebis, a "coisa dupla".'], ['Como ler hoje', 'Não é sobre homem e mulher, nem sobre ter par. São dois lados que qualquer pessoa tem.'], ['Na vida real', 'Kai é duro no trabalho e carinhoso em casa. Experimenta levar um pouco de um para o outro.']], observe: 'Que lado seu aparece só em um lugar?', gestos: ['Ser gentil onde costumo ser duro', 'Ser firme onde costumo ceder', 'Ouvir os dois lados antes de decidir'], modelo: 'transmutacao' },
  { id: 'ovo', nome: 'O ovo dos filósofos', tema: 'O vaso fechado', linhas: [['O que mostra', 'Um frasco redondo e bem fechado, onde a obra amadurece em calor brando. Aberto cedo, tudo se perde.'], ['De onde vem', 'Dos vasos selados dos alquimistas ficou a expressão "hermeticamente fechado".'], ['Na vida real', 'Duda tem uma ideia nova. Em vez de contar a todo mundo, cuida dela em silêncio por um mês.']], observe: 'O que ainda não está na hora de contar?', gestos: ['Guardar um plano só para mim', 'Proteger uma hora do meu dia', 'Fazer uma coisa de cada vez'] },
  { id: 'pedra', nome: 'A pedra filosofal', tema: 'O que transforma o que toca', linhas: [['O que mostra', 'O fim da obra. Diziam que ela mudava metal comum em ouro e dava o elixir da vida.'], ['Sem mito', 'Ninguém provou ter feito a pedra. O que ficou foi a imagem: quem se transforma muda o que está em volta.'], ['Na vida real', 'Dona Iara chega, e a sala se acalma. Ela não faz nada de especial. Aprendeu a ficar em paz, e isso pega.']], observe: 'Como fica um lugar depois que você passa por ele?', gestos: ['Deixar um lugar melhor do que achei', 'Ouvir alguém sem interromper', 'Fazer uma gentileza sem contar'], cuidado: 'Nenhum elixir cura doença. Desconfie de quem vende um.' },
];

/** Um diagrama só, com o quinto no meio. `x` e `y` são a posição na roda, em cem partes. */
export const ELEMENTOS_DA_ALQUIMIA = [
  { id: 'fogo', nome: 'Fogo', curto: 'Fogo', x: 50, y: 13, natureza: 'Quente e seco', texto: 'Transforma e separa. É o calor do forno.', app: 'No app, o Fogo é ação, trabalho e projeto.', para: '/pilares/fogo' },
  { id: 'ar', nome: 'Ar', curto: 'Ar', x: 87, y: 50, natureza: 'Quente e úmido', texto: 'Sobe e espalha. É o vapor que sai do vaso.', app: 'No app, o Ar é mente, estudo e conversa.', para: '/pilares/ar' },
  { id: 'agua', nome: 'Água', curto: 'Água', x: 50, y: 82, natureza: 'Fria e úmida', texto: 'Dissolve e une. É o banho que amolece.', app: 'No app, a Água é emoção, laços e espiritualidade.', para: '/pilares/agua' },
  { id: 'terra', nome: 'Terra', curto: 'Terra', x: 13, y: 50, natureza: 'Fria e seca', texto: 'Fixa e dá corpo. É a cinza que fica.', app: 'No app, a Terra é corpo, saúde e recursos.', para: '/pilares/terra' },
  { id: 'quinta', nome: 'Quinta-essência', curto: 'O quinto', x: 50, y: 49, natureza: 'Nem quente nem fria', texto: 'O quinto, mais sutil que os quatro. Procurava-se tirar de cada coisa a sua parte mais pura.', app: 'No app os pilares são quatro. O quinto é o que os une: você.', para: '/pilares' },
] as const;
export const TROCA_DOS_ELEMENTOS = 'Cada vizinho divide uma qualidade com o outro. Por isso, para os antigos, um podia virar o outro: a água, que é fria e úmida, esquenta e vira ar.';

export const VASOS = [
  { nome: 'Atanor', desenho: 'atanor', texto: 'O forno de calor brando, que fica aceso por dias.' },
  { nome: 'Alambique', desenho: 'alambique', texto: 'Para destilar: o vapor sobe, esfria e pinga do outro lado.' },
  { nome: 'Retorta', desenho: 'retorta', texto: 'Um frasco de pescoço longo e dobrado, também para destilar.' },
  { nome: 'Cadinho', desenho: 'cadinho', texto: 'O pote que aguenta o fogo forte e derrete o metal.' },
] as const;

export const SALAS: readonly Sala[] = [
  { id: 'fases', nome: 'As quatro fases', curto: 'Fases', lugar: 'O vitral', x: 26, y: 20, tema: 'Preto, branco, amarelo e vermelho', uma: 'fase', cenas: FASES,
    abertura: 'A Grande Obra muda de cor quatro vezes. Serve de mapa para uma mudança na vida: onde estou, e o que cabe fazer agora.',
    deOnde: 'As quatro cores já estão em textos gregos dos primeiros séculos. As aves mudam de autor para autor. A leitura como caminho interior ficou conhecida com Carl Jung, no século XX.' },
  { id: 'metais', nome: 'Os sete metais', curto: 'Metais', lugar: 'A prateleira', x: 77, y: 25, tema: 'Um metal, um planeta, um dia', uma: 'metal', cenas: METAIS,
    abertura: 'Os antigos conheciam sete metais e sete astros que andam no céu. Ligaram um ao outro, e o mesmo sinal servia para os dois.',
    deOnde: 'A ligação entre metais, astros e dias é antiga. O que cada um representa muda de autor para autor; o uso no dia a dia é do app.' },
  { id: 'operacoes', nome: 'As sete operações', curto: 'Operações', lugar: 'O forno', x: 19, y: 60, tema: 'O que se faz com a matéria, e com a vida', uma: 'operação', cenas: OPERACOES,
    abertura: 'São os verbos do alquimista. Escolha o que você precisa fazer agora. Não é preciso seguir a ordem.',
    deOnde: 'Não existe lista única: há de sete, de doze e de quatorze passos, com nomes diferentes. Esta de sete é a mais usada hoje. Costuma ser ligada à Tábua de Esmeralda, mas o texto não traz esses nomes.' },
  { id: 'principios', nome: 'Os três princípios', curto: 'Princípios', lugar: 'Os três potes', x: 50, y: 56, tema: 'Enxofre, mercúrio e sal', uma: 'princípio', cenas: PRINCIPIOS,
    abertura: 'Paracelso, no século XVI, dizia que tudo é feito de três. Quando a lenha queima, dá para ver: a chama, a fumaça e a cinza.',
    deOnde: 'Antes dele, os alquimistas árabes já explicavam os metais por enxofre e mercúrio. Paracelso somou o sal. "Quando falta" e "quando sobra" são leitura do app.' },
  { id: 'elementos', nome: 'Os elementos', curto: 'Elementos', lugar: 'O mapa na mesa', x: 81, y: 61, tema: 'Os quatro, e o quinto', cenas: [],
    abertura: 'A base de tudo eram os quatro elementos dos gregos, os mesmos que dão nome aos pilares do app.' },
  { id: 'simbolos', nome: 'Os símbolos', curto: 'Símbolos', lugar: 'O medalhão', x: 52, y: 30, tema: 'O que os desenhos escondem', uma: 'símbolo', cenas: SIMBOLOS,
    abertura: 'Os alquimistas falavam por imagens, para guardar segredo. O mesmo desenho pode ter mais de um sentido.',
    deOnde: 'As imagens vêm de manuscritos e livros antigos; os daqui foram desenhados para o app. Os exemplos são nossos.' },
  { id: 'historia', nome: 'A história, sem mito', curto: 'História', lugar: 'O livro', x: 57, y: 84, tema: 'Do Egito à química', cenas: [], abertura: '' },
];
export const salaPorId = (id: string) => SALAS.find(sala => sala.id === id);
/** Uma cena também abre a sala dela: `?alquimia=ouro`. */
export const salaDe = (id: string) => salaPorId(id) ?? SALAS.find(sala => sala.cenas.some(cena => cena.id === id));

/** O metal de cada dia, de domingo a sábado. */
const METAL_DO_DIA = ['ouro', 'prata', 'ferro', 'mercurio', 'estanho', 'cobre', 'chumbo'] as const;
export const metalDoDia = (dia: Date) => METAIS.find(metal => metal.id === METAL_DO_DIA[dia.getDay()])!;

/** "O que você precisa agora?": cada frase leva a uma operação. */
export const SITUACOES_DA_ALQUIMIA: readonly { frase: string; cena: string }[] = [
  { frase: 'Errei e estou me justificando', cena: 'calcinar' }, { frase: 'Estou segurando o que sinto', cena: 'dissolver' }, { frase: 'Tenho coisas demais', cena: 'separar' }, { frase: 'Quero duas coisas opostas', cena: 'juntar' },
  { frase: 'Comecei e nada acontece', cena: 'fermentar' }, { frase: 'Está tudo confuso e comprido', cena: 'destilar' }, { frase: 'A ideia não sai do papel', cena: 'coagular' },
];

type Fase = 'nigredo' | 'albedo' | 'citrinitas' | 'rubedo';
const ORDEM: readonly Fase[] = ['nigredo', 'albedo', 'citrinitas', 'rubedo'];
export const PERGUNTAS_DA_FASE: readonly { pergunta: string; respostas: readonly { texto: string; fase: Fase }[] }[] = [
  { pergunta: 'Pense numa mudança que você está vivendo. Como ela está?', respostas: [{ texto: 'Algo acabou', fase: 'nigredo' }, { texto: 'Estou arrumando o que ficou', fase: 'albedo' }, { texto: 'Comecei a entender', fase: 'citrinitas' }, { texto: 'Já vivo diferente', fase: 'rubedo' }] },
  { pergunta: 'O que você mais quer hoje?', respostas: [{ texto: 'Que isso passe', fase: 'nigredo' }, { texto: 'Silêncio', fase: 'albedo' }, { texto: 'Conversar sobre isso', fase: 'citrinitas' }, { texto: 'Mostrar o que fiz', fase: 'rubedo' }] },
  { pergunta: 'E a sua energia?', respostas: [{ texto: 'Pesada', fase: 'nigredo' }, { texto: 'Pouca, mas calma', fase: 'albedo' }, { texto: 'Voltando', fase: 'citrinitas' }, { texto: 'Firme', fase: 'rubedo' }] },
];
/** A fase mais marcada. No empate, a que vem antes: não se pula etapa. */
export const emQueFase = (respostas: readonly (number | undefined)[]): Fase => {
  const votos = PERGUNTAS_DA_FASE.map((item, i) => item.respostas[respostas[i] ?? -1]?.fase), conta = (fase: Fase) => votos.filter(voto => voto === fase).length;
  return ORDEM.reduce((melhor, fase) => conta(fase) > conta(melhor) ? fase : melhor);
};

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DA_ALQUIMIA = {
  abertura: 'A arte de transformar: o metal no forno, e a pessoa na vida. É mãe da química e irmã do hermetismo.',
  laboratorio: 'Toque em uma parte do laboratório.',
  fase: 'Três perguntas sobre uma mudança sua. Nada fica guardado, e não é diagnóstico: é um jeito de olhar.',
  precisa: 'O que você precisa agora?',
  vasos: 'Os vasos do laboratório',
  historia: [
    { nome: 'Onde começa', texto: 'No Egito de língua grega, nos primeiros séculos da nossa era. Zósimo de Panópolis, por volta do ano 300, escreveu os livros de alquimia mais antigos que chegaram até nós.' },
    { nome: 'Uma mulher na origem', texto: 'Zósimo cita como mestra Maria, a Judia, que viveu em Alexandria entre os séculos I e III. O nome dela está na cozinha até hoje: banho-maria.' },
    { nome: 'O mundo árabe', texto: 'A palavra alquimia chegou a nós pelo árabe. Os textos de Jabir explicam os metais por enxofre e mercúrio, ideia que durou até o século XVIII. É provável que Jabir seja o nome de uma escola inteira, e não de uma pessoa só.' },
    { nome: 'A Europa', texto: 'No século XII, os textos árabes foram traduzidos para o latim. No XVI, Paracelso levou a alquimia para a medicina.' },
    { nome: 'Newton também', texto: 'Isaac Newton escreveu cerca de um milhão de palavras sobre alquimia. No tempo dele, ela e a química ainda eram uma coisa só.' },
    { nome: 'Alguém fez ouro?', texto: 'Ninguém provou ter feito. Mas, tentando, os alquimistas criaram fornos, vasos e técnicas que ajudaram a formar a química.' },
    { nome: 'Era tudo símbolo?', texto: 'Não. Historiadores como Lawrence Principe e William Newman mostram que a maioria trabalhava com matéria de verdade, num laboratório. A ideia de que tudo falava só da alma cresceu com os ocultistas do século XIX e com Jung, no XX.' },
    { nome: 'E aqui no app?', texto: 'Usamos as imagens para pensar na vida. É uma leitura moderna, e vale como tal.' },
  ],
  aviso: 'Não tente nada disso em casa. Mercúrio, chumbo, antimônio e ácidos intoxicam e queimam.',
  deOnde: 'História e símbolos vêm das fontes acima. Os exemplos, as perguntas e os gestos são do app, em rascunho, à espera de Matheus e de quem estuda o assunto.',
  modelo: 'dissolver-e-juntar',
  fontes: [
    wiki('Magnum opus', 'Magnum_opus_(alchemy)'), wiki('Nigredo', 'Nigredo'), wiki('Albedo', 'Albedo_(alchemy)'), wiki('Citrinitas', 'Citrinitas'), wiki('Rubedo', 'Rubedo'),
    { nome: 'As aves na alquimia, Adam McLean', url: 'https://alchemywebsite.com/animal.html' }, { nome: 'Os elementos e os três princípios, Oxford', url: 'https://www.cabinet.ox.ac.uk/node/3388' }, wiki('Planetas e metais', 'Classical_planets_in_Western_alchemy'), wiki('Metais da Antiguidade', 'Metals_of_antiquity'),
    wiki('Maria, a Judia', 'Mary_the_Jewess'), wiki('Zósimo', 'Zosimos_of_Panopolis'), wiki('Jabir', 'Jabir_ibn_Hayyan'), wiki('Ouroboros', 'Ouroboros'), { nome: 'O casamento alquímico, Princeton', url: 'https://dpul.princeton.edu/alchemy/feature/the-chemical-wedding' }, wiki('Rebis', 'Rebis'),
    { nome: 'A alquimia de Newton, Universidade de Indiana', url: 'https://webapp1.dlib.indiana.edu/newton/project/about.do' }, { nome: 'Alchemy Restored, Lawrence Principe', url: 'https://www.journals.uchicago.edu/doi/10.1086/660139' }, wiki('Alquimia', 'Alchemy'),
  ],
} as const;
