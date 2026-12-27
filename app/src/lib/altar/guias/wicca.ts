/**
 * A Wicca por dentro (Matheus, 24/12/2026): o altar com oito peças, a Deusa e o Deus em cinco faces, o círculo passo a passo, a Rede como
 * pergunta antes de agir, as linhas e a história sem mito. História e costumes saem das fontes do fim do arquivo; os exemplos, as perguntas,
 * os gestos e "sem ter a peça" são do app, em rascunho. Nenhum rito fechado de coven é contado aqui. Puro.
 */
import type { Cena } from './tipos';

export type PecaId = 'pentaculo' | 'varinha' | 'athame' | 'calice' | 'velas' | 'livro' | 'caldeirao' | 'vassoura';
export interface PecaDoAltar extends Pick<Cena, 'nome' | 'tema' | 'observe' | 'gestos' | 'cuidado' | 'atalho'> {
  id: PecaId; /** Onde, em cem partes do desenho. */ x: number; y: number;
  oQueE: string; noRito: string; /** Para quem não tem a peça. */ semTer: string; naVida: string; deOnde: string;
}

export const PECAS_DO_ALTAR: readonly PecaDoAltar[] = [
  { id: 'velas', nome: 'As duas velas', x: 50, y: 29, tema: 'A Deusa e o Deus, lado a lado',
    oQueE: 'Uma vela para a Deusa e outra para o Deus. É comum serem prateada e dourada, como a Lua e o Sol.',
    noRito: 'São acesas no começo e apagadas no fim. Mostram que o tempo do rito começou.',
    semTer: 'Duas velas iguais servem, ou duas luzinhas a pilha.',
    naVida: 'Toda noite, Ana acende uma luz só para jantar. Quando apaga, o dia de trabalho acabou de verdade.',
    observe: 'O que em você precisa de luz agora, e o que precisa de descanso?', gestos: ['Jantar com uma luz mais baixa', 'Marcar uma hora para encerrar o trabalho', 'Agradecer por duas coisas antes de dormir'],
    deOnde: 'A dupla de Deusa e Deus está na Wicca desde Gardner. As cores das velas mudam de casa para casa.',
    cuidado: 'Vela acesa não fica sozinha, nem perto de cortina, papel, criança ou bicho.' },
  { id: 'livro', nome: 'Livro das Sombras', x: 19, y: 48, tema: 'O caderno de quem pratica',
    oQueE: 'Um caderno de ritos, receitas, sonhos e descobertas. Cada pessoa ou grupo tem o seu.',
    noRito: 'Fica aberto na página do rito. Depois, anota-se o que foi feito e o que se sentiu.',
    semTer: 'Qualquer caderno. No app, o diário e o livro de feitiços do Altar fazem esse papel.',
    naVida: 'Léo anota toda semana o que funcionou e o que não. Três meses depois, percebe que dorme melhor quando caminha à tarde.',
    observe: 'O que você já aprendeu e está quase esquecendo?', gestos: ['Escrever três linhas sobre o dia', 'Reler uma anotação antiga', 'Anotar uma receita da família'],
    deOnde: 'O primeiro foi de Gerald Gardner, entre os anos 1940 e 1950. Doreen Valiente achava que o nome veio de um artigo sobre um manual indiano que lia a sorte pela sombra.',
    atalho: { rotulo: 'Abrir o livro de feitiços', para: '/altar?aba=rituais' } },
  { id: 'pentaculo', nome: 'Pentáculo', x: 50, y: 53, tema: 'Terra: o que se firma',
    oQueE: 'Um disco com uma estrela de cinco pontas dentro de um círculo. Representa a Terra.',
    noRito: 'Fica no centro. O que se quer abençoar ou consagrar é posto em cima dele.',
    semTer: 'Um prato de barro ou de madeira, ou uma estrela desenhada num papel redondo.',
    naVida: 'Rui deixa as chaves e a carteira sempre no mesmo prato, na entrada. Põe ali também a conta que precisa pagar, para não fugir dela.',
    observe: 'O que precisa sair da ideia e ganhar um lugar?', gestos: ['Escolher um lugar fixo para as chaves', 'Pagar uma conta que estou adiando', 'Pôr a mão na terra por alguns minutos'],
    deOnde: 'O disco vem da magia cerimonial europeia. Uma leitura comum hoje: quatro pontas são os elementos, e a quinta é o espírito.',
    cuidado: 'Muita gente confunde a estrela com outra coisa. Use à vista só onde você se sentir em segurança.', atalho: { rotulo: 'Consagrar um objeto', para: '/altar?aba=objetos' } },
  { id: 'varinha', nome: 'Varinha', x: 81, y: 48, tema: 'Ar: o que se chama',
    oQueE: 'Um galho trabalhado, do tamanho do antebraço. Em geral representa o Ar; em algumas linhas, o Fogo.',
    noRito: 'Serve para convidar e apontar, com delicadeza. É um convite, e não uma ordem.',
    semTer: 'Um galho caído do chão, lixado com calma. Ou o dedo.',
    naVida: 'Antes da reunião, Bia escreve numa frase o que quer pedir. Na hora, fala só aquilo.',
    observe: 'O que você precisa pedir com clareza?', gestos: ['Fazer um pedido em uma frase só', 'Mandar a mensagem que estou adiando', 'Abrir as janelas pela manhã'],
    deOnde: 'Pode ser de madeira, metal ou pedra. Gardner dizia que ela chamava os espíritos com quem a lâmina não combinava.' },
  { id: 'calice', nome: 'Cálice', x: 25, y: 65, tema: 'Água: o que se recebe',
    oQueE: 'A taça do altar. Representa a Água e, para muitos, o ventre da Deusa.',
    noRito: 'Guarda a bebida que se abençoa e se divide no fim. Vinho é o costume; suco e água valem igual.',
    semTer: 'O seu copo mais bonito.',
    naVida: 'No domingo, a família de Téo passa um copo de suco de mão em mão. Quem segura conta uma coisa boa da semana.',
    observe: 'O que estão oferecendo a você, e você tem dificuldade de aceitar?', gestos: ['Beber um copo de água sem pressa', 'Aceitar uma ajuda que ofereceram', 'Convidar alguém para uma bebida'],
    deOnde: 'Junto da lâmina, o cálice mostra a união do Deus e da Deusa. Muitos nem o veem como ferramenta, e sim como símbolo dela.',
    cuidado: 'Ninguém é obrigado a beber álcool. Em grupo, use copos separados.', atalho: { rotulo: 'Beber água na Fonte', para: '/hidratacao' } },
  { id: 'athame', nome: 'Athame', x: 77, y: 66, tema: 'Fogo: o que se decide',
    oQueE: 'Uma faca de rito, em geral de cabo preto. Na linha de Gardner representa o Fogo; em outras, o Ar.',
    noRito: 'Traça o círculo no ar. Serve para apontar, e não para cortar; em muitas casas, jamais tira sangue.',
    semTer: 'O dedo indicador faz o mesmo. Muita gente prefere não ter lâmina nenhuma.',
    naVida: 'Malu olha a agenda e risca dois compromissos que aceitou só por educação. Avisa hoje mesmo, com gentileza.',
    observe: 'Que limite está na hora de riscar?', gestos: ['Dizer um não com gentileza', 'Cancelar algo que aceitei por educação', 'Decidir hoje o que estou empurrando'],
    deOnde: 'Gardner a chamava de arma da bruxa. Dentro da própria Wicca há quem discorde, e diga que ali não cabem armas.',
    cuidado: 'Lâmina é lâmina: sem fio, guardada, e longe de crianças. Não ande com ela na rua.' },
  { id: 'caldeirao', nome: 'Caldeirão', x: 32, y: 86, tema: 'O que se transforma',
    oQueE: 'Uma panela de ferro com três pés. Também lembra o ventre da Deusa, onde uma coisa vira outra.',
    noRito: 'Guarda um fogo pequeno, um incenso, água ou papéis com o que se quer soltar.',
    semTer: 'Uma panela velha, ou uma tigela com água para desfazer o papel sem fogo.',
    naVida: 'Iara junta sobras de legumes e faz uma sopa. Enquanto mexe, pensa no que, da semana, também dá para aproveitar.',
    observe: 'O que não serve mais assim, mas pode virar outra coisa?', gestos: ['Fazer uma sopa com o que tem em casa', 'Consertar algo em vez de jogar fora', 'Escrever o que quero soltar e rasgar o papel'],
    deOnde: 'A ligação com bruxas é antiga na Europa. Na Wicca, também se pensa no caldeirão da Cerridwen, das lendas do País de Gales.',
    cuidado: 'Fogo só ao ar livre ou num lugar bem aberto, com água ao lado. Brasa em ambiente fechado intoxica.', atalho: { rotulo: 'Fazer o feitiço Carta na água', para: '/altar?livro=carta-na-agua' } },
  { id: 'vassoura', nome: 'Vassoura', x: 84, y: 83, tema: 'O que se limpa antes de começar',
    oQueE: 'A vassoura de palha, chamada em inglês de besom. Limpa o lugar antes do rito.',
    noRito: 'Varre-se o espaço, às vezes sem encostar no chão. Nos casamentos wiccanos, o casal pula por cima dela.',
    semTer: 'A vassoura de casa. Uma janela aberta também limpa.',
    naVida: 'Antes de estudar, Caio tira tudo da mesa e passa um pano. Só depois abre o caderno.',
    observe: 'O que precisa sair para o novo caber?', gestos: ['Limpar a mesa antes de começar', 'Tirar cinco coisas que não uso', 'Varrer a entrada da casa'],
    deOnde: 'A bruxa na vassoura é imagem antiga da Europa. O casamento, chamado handfasting, é o rito em que ela mais aparece hoje.', atalho: { rotulo: 'Fazer o ritual Limpeza da casa', para: '/altar?aba=rituais&modelo=limpeza-casa' } },
];

export type FaceId = 'donzela' | 'mae' | 'ancia' | 'carvalho' | 'azevinho';
export interface Face { id: FaceId; nome: string; /** Nos botões. */ curto: string; quem: 'A Deusa' | 'O Deus'; tema: string; oQueE: string; naVida: string; observe: string; gestos: readonly string[]; quando: string; atalho?: Cena['atalho'] }
export const FACES: readonly Face[] = [
  { id: 'donzela', nome: 'A Donzela', curto: 'Donzela', quem: 'A Deusa', tema: 'O começo', quando: 'Lua crescente e primavera',
    oQueE: 'A Deusa jovem, curiosa e livre. É a semente que acabou de abrir.',
    naVida: 'Você na primeira aula de um curso, sem saber nada e com vontade de tudo.', observe: 'O que você começaria se não precisasse ser bom nisso?', gestos: ['Experimentar algo pela primeira vez', 'Dar o primeiro passo de um projeto', 'Brincar por meia hora, sem motivo'] },
  { id: 'mae', nome: 'A Mãe', curto: 'Mãe', quem: 'A Deusa', tema: 'O que cresce porque alguém cuida', quando: 'Lua cheia e verão',
    oQueE: 'A Deusa no auge, que cria, alimenta e protege. Vale para filhos, projetos, plantas e amizades.',
    naVida: 'Você no meio da obra: já não é novidade, ainda não acabou, e depende do seu cuidado de hoje.', observe: 'Do que você cuida, e quem cuida de você?', gestos: ['Cuidar de alguém com um gesto pequeno', 'Pedir ajuda com o que está pesado', 'Voltar a um projeto parado'] },
  { id: 'ancia', nome: 'A Anciã', curto: 'Anciã', quem: 'A Deusa', tema: 'O que se sabe por ter vivido', quando: 'Lua minguante e inverno',
    oQueE: 'A Deusa velha, dona do próprio tempo. Sabe a hora de terminar e não tem medo do escuro.',
    naVida: 'Você fechando um ciclo: devolve a chave, agradece e leva só o que aprendeu.', observe: 'O que já terminou, e você ainda carrega?', gestos: ['Encerrar algo que já acabou', 'Ouvir uma história de alguém mais velho', 'Dormir mais cedo hoje'] },
  { id: 'carvalho', nome: 'O Rei do Carvalho', curto: 'Carvalho', quem: 'O Deus', tema: 'A luz que cresce', quando: 'Do solstício de inverno ao de verão',
    oQueE: 'A face clara do Deus: dias que aumentam, folha nova e força para fora.',
    naVida: 'Você na fase de dizer sim, sair, mostrar o trabalho e gastar energia.', observe: 'Onde vale a pena pôr a sua força agora?', gestos: ['Mover o corpo ao ar livre', 'Mostrar um trabalho a alguém', 'Tomar sol pela manhã'] },
  { id: 'azevinho', nome: 'O Rei do Azevinho', curto: 'Azevinho', quem: 'O Deus', tema: 'A luz que se recolhe', quando: 'Do solstício de verão ao de inverno',
    oQueE: 'A face escura do Deus: dias que encurtam, silêncio na mata e força para dentro. Escuro aqui é descanso, e não maldade.',
    naVida: 'Você na fase de dizer não, guardar, estudar e recuperar o fôlego.', observe: 'O que melhora se você parar um pouco?', gestos: ['Descansar sem culpa por uma hora', 'Guardar um dinheiro', 'Ficar uma noite em casa, sem tela'] },
];

/** Os lados do círculo. No Sul o Sol passa pelo Norte: muita gente troca Fogo e Terra de lugar, e gira ao contrário. */
export const LADOS = [
  { id: 'leste', nome: 'Leste', norte: 'ar', sul: 'ar' }, { id: 'sul', nome: 'Sul', norte: 'fogo', sul: 'terra' }, { id: 'oeste', nome: 'Oeste', norte: 'agua', sul: 'agua' }, { id: 'norte', nome: 'Norte', norte: 'terra', sul: 'fogo' },
] as const;
export const ELEMENTO_DO_LADO = {
  ar: { nome: 'Ar', texto: 'O amanhecer, a palavra e a ideia nova.', gesto: 'Respire fundo três vezes.' }, fogo: { nome: 'Fogo', texto: 'O meio-dia, a coragem e a vontade.', gesto: 'Esfregue as mãos até esquentar.' },
  agua: { nome: 'Água', texto: 'O entardecer, o sentir e o que se solta.', gesto: 'Molhe a ponta dos dedos.' }, terra: { nome: 'Terra', texto: 'A noite, o corpo e o que sustenta.', gesto: 'Sinta o peso dos pés no chão.' },
} as const;
export const CIRCULO = {
  abertura: 'O círculo é um templo que se monta em qualquer lugar e se desfaz no fim. Toque num lado.',
  giro: { south: 'No Sul, o Sol passa pelo Norte. Por isso muita gente gira no sentido anti-horário e põe o Fogo no Norte.', north: 'No Norte, o Sol passa pelo Sul. O círculo gira no sentido horário, com o Fogo no Sul.' },
  passos: [
    { nome: 'Limpar', noRito: 'Varrer ou defumar o lugar, e lavar as mãos.', naVida: 'Arrume a mesa e silencie o celular.' },
    { nome: 'Traçar', noRito: 'Dar uma volta marcando o limite com a mão ou uma peça.', naVida: 'Diga até que horas aquilo vai.' },
    { nome: 'Chamar os quatro lados', noRito: 'Saudar o Ar, o Fogo, a Água e a Terra.', naVida: 'Note a respiração, a vontade, o que sente e o corpo.' },
    { nome: 'Convidar', noRito: 'Receber a Deusa e o Deus, com palavras suas.', naVida: 'Lembre por quem ou por que você faz isso.' },
    { nome: 'Fazer', noRito: 'Celebrar, pedir, agradecer ou meditar.', naVida: 'Uma coisa só, por inteiro.' },
    { nome: 'Partilhar', noRito: 'Abençoar e dividir pão ou bolo, e uma bebida.', naVida: 'Coma algo. Ajuda a voltar ao chão.' },
    { nome: 'Agradecer e abrir', noRito: 'Despedir-se de cada um e desfazer o círculo, girando ao contrário.', naVida: 'Diga que acabou, e guarde as coisas.' },
  ],
  modelo: 'circulo-da-wicca',
  deOnde: 'A ordem segue o costume mais comum. Cada linha tem a sua, e as palavras de iniciação dos covens não são públicas. A coluna do dia a dia é do app.',
} as const;

/** A energia da natureza e dos elementos, na bruxaria de hoje (Matheus, 27/12/2026). Mora em `/altar?wicca=forca`. */
export const FORCA = {
  id: 'forca', nome: 'A força que se junta',
  abertura: 'Na bruxaria de hoje, a natureza é viva e tem uma força que dá para sentir. Ela está no corpo, na Lua, nas ervas, nas pedras e nos quatro elementos. O rito junta essa força, aponta para um pedido e devolve o que sobrou.',
  passos: [
    { nome: 'Juntar', noRito: 'Respirar junto, cantar, bater palma ou dançar em roda, cada vez mais forte.', naVida: 'Ponha uma música e mexa o corpo até esquentar.' },
    { nome: 'Dirigir', noRito: 'No ponto mais alto, todos pensam na mesma coisa. Chamam isso de cone de poder.', naVida: 'Escolha uma coisa só e diga em voz alta.' },
    { nome: 'Devolver', noRito: 'Pôr as mãos no chão, relaxar e deixar a força voltar para a terra.', naVida: 'Sente no chão, solte os ombros e beba água.' },
  ],
  chamada: 'Firmar algo com os quatro', comoUsar: 'A autora Starhawk ensina a dar os quatro elementos a um saquinho de ervas. Serve também para uma pedra ou um anel.',
  elementos: [
    { id: 'ar', nome: 'Ar', cena: 'respiracao', gesto: 'Sopre devagar.' }, { id: 'fogo', nome: 'Fogo', cena: 'vela', gesto: 'Erga diante da vela, sem chegar perto da chama.' },
    { id: 'agua', nome: 'Água', cena: 'agua', gesto: 'Respingue uma gota.' }, { id: 'terra', nome: 'Terra', cena: 'pedras', gesto: 'Encoste no sal ou numa pedra.' },
  ],
  deOnde: 'Vem de "The Spiral Dance", livro de Starhawk, publicado em 1979. Ela passa o saquinho pela chama. Aqui ele fica longe, porque erva seca pega fogo. Falar de tudo isso como energia é um jeito moderno. Nenhum aparelho mediu essa força, e muita gente a sente.',
} as const;

export const REDE = {
  frase: 'Sem prejudicar ninguém, faça o que quiser.',
  abertura: 'É o conselho mais conhecido da Wicca, chamado de Rede. A palavra é antiga e quer dizer "conselho", e não "lei".',
  perguntas: ['Quem isso pode ferir, contando comigo?', 'Estou respeitando a escolha dos outros, ou tentando mandar nela?', 'Eu quero isso mesmo, ou é só a raiva ou a pressa de hoje?'],
  casos: [
    { nome: 'Posso fazer algo para uma pessoa me amar?', texto: 'Para muitos wiccanos, não: mexe com a vontade dela. Dá para trabalhar o seu lado, como a coragem e o amor-próprio.', atalho: { rotulo: 'Espelho gentil', para: '/altar?livro=espelho-gentil' } },
    { nome: 'E para alguém ficar bem de saúde?', texto: 'O costume é pedir licença antes. E o rito acompanha o tratamento, nunca substitui.', atalho: { rotulo: 'Enfermaria', para: '/enfermaria' } },
    { nome: 'E contra quem me fez mal?', texto: 'O caminho mais comum é proteger-se e pôr limite, em vez de atacar. Se houver ameaça ou violência, procure ajuda: 190 na emergência, 180 para mulheres.', atalho: { rotulo: 'Sete nós, para proteção', para: '/altar?livro=no-de-protecao' } },
  ],
  retorno: 'Há também a ideia de que tudo o que se faz volta três vezes. Nem todo wiccano acredita nela, e alguns a acham um exagero da Rede.',
  modelo: 'antes-de-decidir',
  deOnde: 'Doreen Valiente disse a frase em público em 1964. A tradução, as perguntas e as respostas são do app, a partir do que a maioria conta.',
} as const;

export const LINHAS = [
  { nome: 'Gardneriana', quando: 'Inglaterra, anos 1950', texto: 'A primeira. Tem coven, três graus e iniciação, passada de pessoa a pessoa desde Gerald Gardner.' },
  { nome: 'Alexandrina', quando: 'Inglaterra, anos 1960', texto: 'De Alex e Maxine Sanders. É próxima da gardneriana, com mais magia cerimonial.' },
  { nome: 'Diânica', quando: 'Estados Unidos, anos 1970', texto: 'O centro é a Deusa. A linha mais conhecida nasceu do feminismo e tem grupos só de mulheres.', ficha: 'wicca-dianica-feri-e-reclaiming' },
  { nome: 'Eclética e solitária', quando: 'Cresceu nos anos 1980 e 1990', texto: 'Sem coven e sem linhagem. Autores como Scott Cunningham espalharam a ideia de se dedicar por conta própria.' },
  { nome: 'No Brasil', quando: 'Desde os anos 1980', texto: 'Chegou por livros e feiras esotéricas. A partir dos anos 2000 surgiram linhas daqui, como a Tradição Diânica do Brasil e a Diânica Nemorensis.' },
] as const;

export const COMECO = {
  abertura: 'O costume fala em estudar por um ano e um dia antes da iniciação. É um bom ritmo também para quem vai só.',
  itens: [
    { nome: 'Primeiro, a Lua', texto: 'Por um mês, olhe o céu à noite e anote a fase e o seu humor.', atalho: { rotulo: 'A Lua de hoje', para: '/lua' } },
    { nome: 'Depois, uma festa', texto: 'Celebre o próximo sabá com uma comida da estação.', atalho: { rotulo: 'Roda do Ano', para: '/altar?roda=' } },
    { nome: 'Então, um altar pequeno', texto: 'Quatro coisas que você já tem, uma para cada elemento.', atalho: { rotulo: 'O seu altar', para: '/altar' } },
    { nome: 'Leia de mais de um autor', texto: 'Quando dois livros discordam, você aprende mais.' },
    { nome: 'No fim do ano, decida', texto: 'Continuar, mudar ou parar. As três respostas valem.' },
  ],
  grupo: 'Se for procurar um grupo: gente séria não tem pressa, não cobra caro, aceita perguntas e respeita um não. Ninguém é obrigado a tirar a roupa, beber, ser tocado ou guardar segredo do que o machuca. Menor de idade, só com a família sabendo.',
} as const;

export const TEXTOS_DA_WICCA = {
  abertura: 'Uma religião da natureza, com uma Deusa e um Deus, as fases da Lua e as oito festas do ano. Dá para conhecer sem se converter.',
  altar: 'Toque numa peça do altar.',
  faces: 'Cada um pode entender os dois à sua maneira: seres reais, faces de uma força só ou símbolos. Homens e mulheres vivem as cinco faces, em qualquer idade.',
  historia: [
    { nome: 'É antiga?', texto: 'Não. Tomou forma na Inglaterra em meados do século XX e ficou conhecida em 1954, com um livro de Gerald Gardner, funcionário público aposentado. O historiador Ronald Hutton a descreve como, provavelmente, a primeira religião completa que a Inglaterra deu ao mundo.' },
    { nome: 'Mas Gardner dizia que era', texto: 'Ele contou que entrou em 1939 num grupo secreto que guardava a religião das bruxas. Até hoje ninguém achou prova desse grupo. O mais provável é que ele e amigos tenham criado a Wicca, com partes de fontes mais velhas.' },
    { nome: 'Quem foi Doreen Valiente?', texto: 'Uma poeta que entrou em 1953. Reescreveu boa parte dos textos, tirou muito do que vinha de Aleister Crowley e escreveu alguns dos mais conhecidos.' },
    { nome: 'E os deuses, são antigos?', texto: 'Há deusas de três formas e deuses de chifres na Antiguidade, como Hécate e Cernunnos. Já a Donzela, a Mãe e a Anciã juntas vêm sobretudo do poeta Robert Graves, em 1948. Que todos adorassem uma só Grande Deusa, os pré-historiadores não confirmam.' },
    { nome: 'Tem a ver com o diabo?', texto: 'Não. O diabo é figura do cristianismo e não faz parte da Wicca. O Deus de chifres é ligado aos animais, à mata e ao Sol.' },
    { nome: 'E deuses em par, para quem não é um casal de homem e mulher?', texto: 'As primeiras linhas davam muito peso ao par, e Gardner via mal pessoas homossexuais. Hoje elas são aceitas na maior parte da Wicca, embora ainda haja grupos presos à ideia antiga.' },
    { nome: 'Quantos são?', texto: 'Não há conta certa. No censo de 2021, cerca de 13 mil pessoas se disseram wiccanas na Inglaterra e no País de Gales.' },
  ],
  deOnde: 'História e costumes, das fontes abaixo. Os exemplos, as perguntas, os gestos e o que usar no lugar de cada peça são do app.',
  fontes: [
    { nome: 'Ronald Hutton, Modern Pagan Witchcraft (Gresham College, 2025)', url: 'https://www.gresham.ac.uk/sites/default/files/transcript/2025-04-28_1425_Hutton-T.pdf' },
    { nome: 'Sexualidade, espiritualidade e conjugalidades na Wicca brasileira (SciELO)', url: 'https://www.scielo.br/j/rs/a/rH8csXnSbDXxg6GPF6ZdyQf/?lang=pt' },
    { nome: 'Janluis Duarte, Reinventando tradições: a bruxaria neopagã no Brasil (UnB, 2013)', url: 'https://www.repositorio.unb.br/bitstream/10482/17004/1/2013_JanluisDuarte.pdf' },
    { nome: 'Wicca', url: 'https://en.wikipedia.org/wiki/Wicca' },
    { nome: 'As peças do altar', url: 'https://en.wikipedia.org/wiki/Magical_tools_in_Wicca' },
    { nome: 'O Livro das Sombras', url: 'https://en.wikipedia.org/wiki/Book_of_Shadows' },
    { nome: 'A Deusa Tríplice', url: 'https://en.wikipedia.org/wiki/Triple_Goddess_(Neopaganism)' },
    { nome: 'O Deus Cornífero', url: 'https://en.wikipedia.org/wiki/Horned_God' },
    { nome: 'O círculo', url: 'https://en.wikipedia.org/wiki/Magic_circle' },
    { nome: 'O círculo no Hemisfério Sul (relato de praticantes)', url: 'https://templedarkmoon.blogspot.com/p/circling-in-southern-hemisphere.html' },
    { nome: 'A Rede', url: 'https://en.wikipedia.org/wiki/Wiccan_Rede' },
    { nome: 'O retorno triplo', url: 'https://en.wikipedia.org/wiki/Rule_of_Three_(Wicca)' },
    { nome: 'Starhawk, The Spiral Dance: a força, o cone e a terra', url: 'https://theanarchistlibrary.org/library/starhawk-the-spiral-dance' },
    { nome: 'Doreen Valiente', url: 'https://en.wikipedia.org/wiki/Doreen_Valiente' },
  ],
} as const;
