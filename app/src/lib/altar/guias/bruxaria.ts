/**
 * A Bruxaria por dentro (Matheus, 24/12/2026): sete jeitos de praticar, cada um numa parte da casa da bruxa, mais a história sem mito e
 * os quatro verbos. História e costumes saem das fontes do fim do arquivo; os exemplos, as perguntas, os gestos e o "qual combina" são do
 * app, em rascunho. É tradição, e não promessa de efeito. Nada aqui é para beber nem para passar na pele. Puro.
 */
import type { Cena } from './tipos';

export type JeitoId = 'bruxaria-verde' | 'bruxaria-de-cozinha' | 'bruxaria-lunar' | 'bruxaria-do-mar' | 'bruxaria-de-cristais' | 'bruxaria-hedge-da-cerca' | 'bruxaria-ecletica';
/** `desenho` é o caminho em `public`, sem a extensão. */
export interface CoisaQueSeUsa { nome: string; desenho: string; texto: string }
/** O id é o da ficha do Compêndio. */
export interface JeitoDeBruxaria extends Pick<Cena, 'nome' | 'tema' | 'observe' | 'gestos' | 'cuidado' | 'atalho'> {
  id: JeitoId; /** O que se toca na casa. */ lugar: string; /** Onde, em cem partes do desenho. */ x: number; y: number;
  oQueE: string; paraQuem: string; umDia: string; deOnde: string; fazer: readonly string[]; usa: readonly CoisaQueSeUsa[];
  /** Do livro de feitiços do Altar. */ feiticos: readonly string[]; /** Um ritual pronto. */ modelo: string;
}

const altar = (nome: string, desenho: string, texto: string): CoisaQueSeUsa => ({ nome, desenho: `/altar/${desenho}`, texto });
const erva = (nome: string, desenho: string, texto: string): CoisaQueSeUsa => ({ nome, desenho: `/compendio/ervas/${desenho}`, texto });
const pedra = (nome: string, desenho: string, texto: string): CoisaQueSeUsa => ({ nome, desenho: `/compendio/pedras/${desenho}`, texto });
const peca = (nome: string, desenho: string, texto: string): CoisaQueSeUsa => ({ nome, desenho: `/compendio/bruxaria/${desenho}`, texto });

export const JEITOS: readonly JeitoDeBruxaria[] = [
  { id: 'bruxaria-verde', nome: 'Bruxaria verde', lugar: 'A horta', x: 83, y: 85, tema: 'Plantas, estações e o cuidado com a terra',
    oQueE: 'A magia de quem cultiva. A planta é parceira: conhecer, regar, colher na hora certa e agradecer já fazem parte do rito.',
    paraQuem: 'Para quem se acalma com a mão na terra, mesmo que seja um vaso só na janela.',
    umDia: 'Antes do trabalho, Lia rega o manjericão e repara numa folha nova. Colhe um raminho de alecrim, deixa ao lado do teclado e lembra dele a cada vez que a tarde aperta.',
    fazer: ['Cuidar de uma planta e anotar como ela muda.', 'Secar um maço de ervas de cabeça para baixo, à sombra.', 'Celebrar a troca das estações com o que nasce perto de casa.'],
    usa: [erva('Alecrim', 'alecrim', 'Lembrança e proteção'), erva('Lavanda', 'lavanda', 'Calma e sono'), erva('Manjericão', 'manjericao', 'Fartura e casa boa'), peca('Pilão', 'pilao', 'Para amassar e misturar')],
    observe: 'O que você está cultivando, e o que anda sem água?', gestos: ['Regar as plantas da casa', 'Plantar uma muda num vaso', 'Caminhar 10 minutos onde haja árvores'],
    feiticos: ['moeda-semeada', 'pote-da-casa'], modelo: 'festa-da-estacao',
    deOnde: 'O nome é recente e se espalhou por livros e redes. A inspiração é antiga: gente que curava a vizinhança com plantas. No Brasil, benzedeiras rezam com ramos de arruda ou vassourinha, dentro da fé de cada uma.',
    cuidado: 'Planta pode fazer mal, mesmo a de vaso. Não tome nem passe na pele sem orientação de quem entende, e veja se é segura para crianças e bichos.', atalho: { rotulo: 'Cuidar no Jardim', para: '/jardim' } },
  { id: 'bruxaria-de-cozinha', nome: 'Bruxaria de cozinha', lugar: 'O fogão', x: 77, y: 62, tema: 'O fogo da casa e a mesa posta',
    oQueE: 'A cozinha é o altar. O que se pensa enquanto se mexe a panela faz parte da receita, e servir alguém é o rito.',
    paraQuem: 'Para quem mostra carinho com comida e gosta de casa cheia, ou de um jantar bem feito para si.',
    umDia: 'No domingo, Davi faz pão. Enquanto sova, pensa em cada pessoa que vai comer. Põe a mesa, acende uma vela longe do pano e agradece antes de cortar.',
    fazer: ['Escolher uma intenção antes de acender o fogo.', 'Usar o que é da estação.', 'Limpar a cozinha à noite, como quem fecha um templo.'],
    usa: [peca('Caldeirão', 'caldeirao', 'Hoje, a sua melhor panela'), peca('Pão', 'pao', 'Partilha e gratidão'), altar('Sal', 'sal', 'Limpeza e proteção'), erva('Louro', 'louro', 'Vitória e fartura')],
    observe: 'A quem você quer alimentar hoje, contando com você?', gestos: ['Cozinhar uma refeição sem pressa', 'Pôr a mesa bonita num dia comum', 'Lavar a louça antes de dormir'],
    feiticos: ['folha-do-pedido', 'sal-na-porta'], modelo: 'bencao-casa',
    deOnde: 'O nome é moderno. No norte da Europa existe um costume parecido no nome: uma boneca de bruxa pendurada na cozinha para dar sorte. A origem dela é discutida.',
    cuidado: 'Aqui, ingrediente é comida de verdade: nada de óleo, erva ou incenso de ritual na panela. Fogo aceso não fica sozinho.', atalho: { rotulo: 'Abrir o Caldeirão', para: '/caldeirao' } },
  { id: 'bruxaria-lunar', nome: 'Bruxaria lunar', lugar: 'A Lua', x: 24, y: 17, tema: 'Um ritmo para começar, celebrar e soltar',
    oQueE: 'As fases da Lua viram um calendário para a vida: na nova se começa, na cheia se celebra, na minguante se solta.',
    paraQuem: 'Para quem gosta de olhar o céu e funciona melhor com ciclos do que com metas sem fim.',
    umDia: 'Na Lua nova, Nara escreve uma intenção só. Na cheia, vai à janela e conta três coisas boas do mês. Na minguante, tira um peso da agenda.',
    fazer: ['Olhar a Lua e saber a fase, sem aplicativo.', 'Escrever uma intenção na Lua nova.', 'Agradecer na Lua cheia, e soltar algo na minguante.'],
    usa: [altar('Copo de água', 'calice', 'Passa a noite sob a Lua'), altar('Vela', 'vela', 'A luz da intenção'), altar('Espelho', 'espelho', 'Olhar para si'), pedra('Pedra da lua', 'pedra-da-lua', 'Ligada à Lua pelo brilho')],
    observe: 'Em que fase está o que você vive: começo, auge ou despedida?', gestos: ['Olhar o céu por cinco minutos à noite', 'Escrever três coisas boas do mês', 'Tirar um compromisso da agenda'],
    feiticos: ['agua-da-lua', 'carta-na-agua'], modelo: 'lua-cheia',
    deOnde: 'Contar o tempo pela Lua é muito antigo, em muitos povos. Já o encontro na Lua cheia, o esbá, e o nome "bruxaria lunar" são modernos.',
    cuidado: 'A Lua puxa as marés, mas não há prova de que mude o humor ou o corpo. Use como lembrete, e não como regra. A água da Lua não é para beber.', atalho: { rotulo: 'Ver a Lua de hoje', para: '/lua' } },
  { id: 'bruxaria-do-mar', nome: 'Bruxaria do mar', lugar: 'O mar', x: 16, y: 55, tema: 'Maré, vento, sal e concha',
    oQueE: 'A magia da costa. A maré dá a hora: o que se quer chamar vai com a cheia, e o que se quer soltar vai com a vazante.',
    paraQuem: 'Para quem sai do banho de mar outra pessoa. Longe da praia, vale o rio, a chuva ou o chuveiro.',
    umDia: 'De férias, Caio olha a tábua de marés. Na vazante, escreve na areia o que quer deixar para trás e fica até a onda apagar. Leva embora o lixo que achou.',
    fazer: ['Escrever na areia e deixar a onda apagar.', 'Dar três nós numa corda, um para cada passo de um plano, e desfazer um a cada passo dado.', 'Tomar um banho com calma, como quem volta do mar.'],
    usa: [peca('Búzio', 'buzio', 'O som do mar em casa'), peca('Corda de três nós', 'corda', 'O vento guardado'), peca('Estrela-do-mar', 'estrela-do-mar', 'Só desenho: a viva fica no mar'), altar('Sal', 'sal', 'O mar que cabe na mão')],
    observe: 'O que está na hora de chegar, e o que a maré pode levar?', gestos: ['Tomar um banho demorado, sem celular', 'Recolher o lixo de um trecho de praia ou rio', 'Desfazer um nó: dar o primeiro passo de um plano'],
    feiticos: ['carta-na-agua', 'no-de-protecao'], modelo: 'despedida',
    deOnde: 'Vender vento a marinheiros é um costume registrado. Num relato do século XIV, na Ilha de Man, mulheres entregavam o vento preso em três nós de um fio, para soltar um a um. Na Cornualha, um museu de bruxaria retomou o costume em 1998. O nome "bruxaria do mar" é moderno. No Brasil, o mar é também de Iemanjá, orixá do candomblé e da umbanda, que são religiões próprias.',
    cuidado: 'Não entre no mar à noite, só ou com bandeira vermelha. Não deixe vidro, vela nem plástico na praia, e não leve concha com bicho dentro.' },
  { id: 'bruxaria-de-cristais', nome: 'Bruxaria de cristais', lugar: 'As pedras na janela', x: 57, y: 65, tema: 'Uma pedra para lembrar de uma intenção',
    oQueE: 'Cada pedra guarda um sentido, dado pela cor, pela história e por quem a escolhe. Ela serve de âncora: ao tocar, você lembra do que decidiu.',
    paraQuem: 'Para quem se liga a objetos, gosta de cor e textura e tem uma gaveta cheia de pedrinhas.',
    umDia: 'Antes de uma conversa difícil, Rosa põe no bolso o olho de tigre. Quando a voz treme, aperta a pedra, respira e termina a frase.',
    fazer: ['Escolher uma pedra pelo que ela lembra, e não pelo preço.', 'Dizer em voz alta o que ela vai guardar.', 'Deixá-la onde você a encontre todo dia.'],
    usa: [pedra('Ametista', 'ametista', 'Clareza e descanso'), pedra('Quartzo rosa', 'quartzo-rosa', 'Carinho, a começar por si'), pedra('Citrino', 'citrino', 'Ânimo e fartura'), pedra('Turmalina negra', 'turmalina-negra', 'Limite e proteção')],
    observe: 'Que decisão você precisa lembrar no meio do dia?', gestos: ['Pôr no bolso algo que me lembre do que decidi', 'Arrumar um canto bonito da casa', 'Respirar três vezes antes de responder'],
    feiticos: ['pedra-no-bolso', 'espelho-gentil'], modelo: 'uma-ideia-no-dia',
    deOnde: 'Usar pedra como amuleto é antigo: há exemplos no Egito, na Grécia e em Roma. Fazer disso um tipo de bruxaria é ideia recente.',
    cuidado: 'Não há prova de que pedra cure. Não ponha pedra em água de beber, porque algumas soltam metais tóxicos. A mineração pode ferir gente e natureza: prefira as que você já tem.', atalho: { rotulo: 'Ver as pedras', para: '/altar?compendio=pedras' } },
  { id: 'bruxaria-hedge-da-cerca', nome: 'Bruxaria da cerca', lugar: 'O portão da cerca', x: 16, y: 79, tema: 'O limiar entre a aldeia e o desconhecido',
    oQueE: 'A cerca viva separava a casa do mato. Quem anda por este jeito fica nesse limite: escuta os sonhos, o silêncio e a memória dos que vieram antes.',
    paraQuem: 'Para quem gosta de estar só, lembra dos sonhos e se sente bem em trilhas, encruzilhadas e fins de tarde.',
    umDia: 'Ao acordar, Tom fica quieto e anota o sonho antes de pegar o celular. À tarde, volta a pé por um caminho que não conhecia e repara numa porta antiga.',
    fazer: ['Anotar os sonhos num caderno, ainda na cama.', 'Ficar um tempo em silêncio na hora em que o dia vira noite.', 'Lembrar de quem veio antes, com uma foto ou uma história.'],
    usa: [peca('Lanterna', 'lanterna', 'Luz para ir e para voltar'), peca('Coruja', 'coruja', 'Quem enxerga no escuro'), altar('Chave', 'chave', 'Abre e também fecha'), erva('Artemísia', 'artemisia', 'Tradição dos sonhos, só para olhar')],
    observe: 'O que você já sabe, e só escuta quando faz silêncio?', gestos: ['Anotar o sonho ao acordar', 'Voltar para casa por um caminho novo', 'Ficar 10 minutos em silêncio no fim da tarde'],
    feiticos: ['saquinho-do-sono', 'chave-nova'], modelo: 'antepassados',
    deOnde: 'Em inglês é hedge witchcraft. Há quem ligue a cerca à palavra antiga hægtesse, "bruxa"; estudiosos acham possível, mas não certo. O jeito de hoje tomou forma no século XX.',
    cuidado: 'Nada de ervas para "viajar": várias da tradição são venenosas. Se o silêncio trouxer angústia, medo ou vozes, pare e procure ajuda.', atalho: { rotulo: 'Cuidar do sono no Repouso', para: '/repouso' } },
  { id: 'bruxaria-ecletica', nome: 'Bruxaria eclética', lugar: 'A mesa do quintal', x: 43, y: 87, tema: 'Um pouco de cada coisa, com critério',
    oQueE: 'O caminho de quem monta o seu. Junta o que faz sentido, de vários lugares, e muda com o tempo.',
    paraQuem: 'Para quem lê de tudo, testa, guarda o que serve e não quer escolher um nome só.',
    umDia: 'Bia tira uma carta de manhã, leva uma pedra no bolso e acende uma vela na sexta. No fim do mês relê o caderno, fica com duas práticas e larga a que virou obrigação.',
    fazer: ['Manter um caderno do que fez e do que sentiu.', 'Ficar com pouca coisa, e bem feita.', 'Saber de onde vem cada prática antes de usar.'],
    usa: [peca('Livro', 'livro', 'O seu caderno de prática'), altar('Baralho', 'baralho', 'Perguntas em imagens'), altar('Vela', 'vela', 'Marca o começo e o fim'), altar('Incenso', 'incenso', 'Muda o ar do lugar')],
    observe: 'Do que você já experimentou, o que ficou de verdade?', gestos: ['Escrever o que funcionou nesta semana', 'Largar um hábito que virou obrigação', 'Ler sobre a origem de algo que uso'],
    feiticos: ['vela-da-coragem', 'chave-nova'], modelo: 'quatro-elementos',
    deOnde: 'É a forma mais solta da bruxaria de hoje, feita sobretudo por quem pratica só, longe de grupos e iniciações.',
    cuidado: 'Nem tudo é de pegar. Ritos do candomblé, da umbanda e de povos indígenas têm dono, casa e iniciação: aprenda com quem é de lá, e não copie.', atalho: { rotulo: 'Ver o seu altar', para: '/altar' } },
];
export const jeitoPorId = (id: string | null | undefined) => JEITOS.find(jeito => jeito.id === id);

export interface RespostaDeJeito { texto: string; jeitos: readonly JeitoId[] }
/** Quatro perguntas do dia a dia. Nenhuma resposta fecha porta. */
export const PERGUNTAS: readonly { pergunta: string; respostas: readonly RespostaDeJeito[] }[] = [
  { pergunta: 'Num dia livre, você prefere…', respostas: [
    { texto: 'Mexer com plantas', jeitos: ['bruxaria-verde'] }, { texto: 'Cozinhar com calma', jeitos: ['bruxaria-de-cozinha'] }, { texto: 'Ficar perto da água', jeitos: ['bruxaria-do-mar'] }, { texto: 'Arrumar as coisas de que gosta', jeitos: ['bruxaria-de-cristais'] }] },
  { pergunta: 'À noite, o que chama você?', respostas: [
    { texto: 'O céu', jeitos: ['bruxaria-lunar'] }, { texto: 'Os sonhos', jeitos: ['bruxaria-hedge-da-cerca'] }, { texto: 'A mesa cheia', jeitos: ['bruxaria-de-cozinha'] }, { texto: 'Um assunto novo para ler', jeitos: ['bruxaria-ecletica'] }] },
  { pergunta: 'Para se acalmar, o que ajuda?', respostas: [
    { texto: 'Andar no meio do verde', jeitos: ['bruxaria-verde'] }, { texto: 'Um banho demorado', jeitos: ['bruxaria-do-mar'] }, { texto: 'Segurar um objeto querido', jeitos: ['bruxaria-de-cristais'] }, { texto: 'Silêncio, sem ninguém', jeitos: ['bruxaria-hedge-da-cerca'] }] },
  { pergunta: 'Como você leva uma prática adiante?', respostas: [
    { texto: 'Seguindo um ritmo do mês', jeitos: ['bruxaria-lunar', 'bruxaria-do-mar'] }, { texto: 'Um pouco todo dia', jeitos: ['bruxaria-verde', 'bruxaria-de-cozinha'] }, { texto: 'Misturando e inventando', jeitos: ['bruxaria-ecletica'] }, { texto: 'Com um lembrete à vista', jeitos: ['bruxaria-de-cristais'] }] },
];
/** Um ou dois jeitos, os mais citados. No empate, vale a ordem em que apareceram. Nada é guardado. */
export function qualCombina(respostas: readonly (number | undefined)[]): readonly JeitoId[] {
  const votos = new Map<JeitoId, number>();
  respostas.forEach((escolha, i) => { if (escolha !== undefined) for (const id of PERGUNTAS[i]?.respostas[escolha]?.jeitos ?? []) votos.set(id, (votos.get(id) ?? 0) + 1); });
  const maior = Math.max(0, ...votos.values());
  return [...votos].filter(([, n]) => n === maior).slice(0, 2).map(([id]) => id);
}

export const VERBOS = {
  abertura: 'Quatro perguntas para levar uma intenção do pensamento ao gesto.',
  deOnde: 'Os quatro verbos são de Éliphas Lévi, ocultista francês do século XIX. A bruxaria moderna os adotou, e hoje há quem os chame de pirâmide da bruxa. As perguntas são do app.',
  itens: [
    { nome: 'Saber', texto: 'O que eu sei sobre isso, e o que falta aprender?' },
    { nome: 'Querer', texto: 'Eu quero mesmo, ou acho que deveria querer?' },
    { nome: 'Ousar', texto: 'Qual é o passo que dá um pouco de medo?' },
    { nome: 'Calar', texto: 'O que guardo comigo até ficar firme?' },
  ],
  modelo: 'quatro-verbos',
} as const;

export const TEXTOS_DA_BRUXARIA = {
  abertura: 'Bruxaria não é uma coisa só. Aqui estão sete jeitos comuns de praticar hoje, um em cada parte da casa. Nenhum pede iniciação, e dá para misturar.',
  casa: 'Toque numa parte da casa.',
  combina: 'Quatro perguntas simples. É só um ponto de partida, e nada fica guardado.',
  historia: [
    { nome: 'O que é uma bruxa?', texto: 'Depende de quem fala. Por séculos, foi quase sempre acusação: alguém que faria mal por magia. No século XX, pessoas passaram a usar a palavra para si, com orgulho.' },
    { nome: 'E a caça às bruxas?', texto: 'Na Europa e nas colônias, entre os séculos XV e XVIII, estima-se que cerca de 100 mil pessoas foram processadas, e de 40 a 60 mil, mortas. A maioria era de mulheres. Eram pessoas acusadas, e não um grupo organizado.' },
    { nome: 'Era uma religião antiga e secreta?', texto: 'Essa ideia ficou famosa com a egiptóloga Margaret Murray, nos anos 1920, e inspirou a Wicca. Os historiadores a rejeitam: não há prova de que os perseguidos seguissem uma religião pagã escondida.' },
    { nome: 'Então nada é antigo?', texto: 'Muitos gestos são. Em várias aldeias havia quem benzesse, fizesse amuletos e procurasse coisas perdidas; na Inglaterra, chamavam-se cunning folk. Em geral eram cristãos, e não se diziam bruxos.' },
    { nome: 'E os nomes "verde", "do mar", "de cristais"?', texto: 'São modernos, vindos de livros e da internet. Não há lista oficial, e os guias não concordam entre si. Use como mapa, e não como carteirinha.' },
    { nome: 'É o mesmo que Wicca?', texto: 'Não. Wicca é uma religião, com deuses, ritos e festas. Dá para praticar bruxaria sem ser da Wicca, e ter outra religião ou nenhuma. Druidismo e paganismo nórdico também são religiões próprias.' },
  ],
  deOnde: 'História e costumes, das fontes abaixo. Para os sete nomes só há guias populares. Os exemplos, as perguntas, os gestos e o teste são do app.',
  fontes: [
    { nome: 'Museum of Witchcraft and Magic: a venda de vento', url: 'https://museumofwitchcraftandmagic.co.uk/news/selling-the-wind/' },
    { nome: 'Ethan Doyle White, The New Witches of the West (Cambridge, 2024)', url: 'https://www.cambridge.org/core/elements/new-witches-of-the-west/45D3E534B9335FDBF333F8BDDABCD9D0' },
    { nome: 'Oxford University Press: a palavra hag', url: 'https://blog.oup.com/2025/03/the-hags-revenge-and-vindication/' },
    { nome: 'Caça às bruxas', url: 'https://en.wikipedia.org/wiki/Witch_trials_in_the_early_modern_period' },
    { nome: 'A tese do culto das bruxas', url: 'https://en.wikipedia.org/wiki/Witch-cult_hypothesis' },
    { nome: 'Cunning folk', url: 'https://en.wikipedia.org/wiki/Cunning_folk_in_Britain' },
    { nome: 'A bruxa de cozinha', url: 'https://en.wikipedia.org/wiki/Kitchen_witch' },
    { nome: 'Cura por cristais', url: 'https://en.wikipedia.org/wiki/Crystal_healing' },
    { nome: 'Benzedeira', url: 'https://pt.wikipedia.org/wiki/Benzedeira' },
    { nome: 'Éliphas Lévi', url: 'https://en.wikipedia.org/wiki/%C3%89liphas_L%C3%A9vi' },
  ],
} as const;
