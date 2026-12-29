/**
 * A aba Explorar (AJ.53, Matheus, 26/12/2026): nove portas, uma por família de tradições, e as pontes, que são os assuntos que várias
 * famílias contam cada uma do seu jeito. Aqui só há nomes, endereços e textos curtos: o conteúdo mora nas páginas e nas fichas. As
 * partes de cada porta somam o catálogo inteiro, e o teste confere. Leve de propósito: a aba importa daqui. Puro.
 */
import { semAcento, type GrupoDeCaminho } from './caminhos';

export interface PaginaDoAltar { id: string; nome: string; texto: string; para: string; /** O que mais se procura e mora nela. Só para a busca. */ tambem?: string }
/** Toda página do Altar com desenho. `capa` é `public/compendio/capas/<id>.webp`, feita por `scripts/desenhos/capas.mjs`. */
export const PAGINAS_DO_ALTAR = [
  { id: 'magia', nome: 'O que é magia', texto: 'Cinco respostas e três perguntas para começar', para: '/altar?magia=' },
  { id: 'hermetismo', nome: 'Hermetismo', texto: 'As sete leis e as sete esferas', para: '/altar?compendio=hermetismo', tambem: 'caibalion corpus hermeticum tábua de esmeralda escada cadeia do ser mineral' },
  { id: 'arvore', nome: 'Árvore da Vida', texto: 'Dez sefirot e 22 caminhos', para: '/altar?compendio=cabala-hermetica', tambem: 'cabala sefirot sephiroth daath daat árvore da morte qliphoth qlippoth cascas' },
  { id: 'alquimia', nome: 'Alquimia', texto: 'As fases, os metais e os símbolos, num laboratório', para: '/altar?alquimia=', tambem: 'espagíria pedra filosofal ouroboros nigredo' },
  { id: 'cerimonial', nome: 'Magia cerimonial', texto: 'Rituais animados, com estrelas, gestos e nomes que soam', para: '/altar?cerimonial=', tambem: 'pentagrama golden dawn thelema abramelin enoquiana templo' },
  { id: 'gnosticismo', nome: 'Gnosticismo', texto: 'Sofia, o demiurgo e a subida da alma, num mapa', para: '/altar?gnosticismo=', tambem: 'arcontes abraxas nag hammadi demiurgo' },
  { id: 'geomancia', nome: 'Geomancia', texto: 'Risque pontos na areia e leia uma das 16 figuras', para: '/altar?geomancia=', tambem: 'oráculo ifá sikidy dante adivinhação' },
  { id: 'teosofia', nome: 'Teosofia', texto: 'Os sete corpos e os sete raios', para: '/altar?teosofia=', tambem: 'aura blavatsky astral' },
  { id: 'natural', nome: 'Magia natural', texto: 'Ímãs, ervas e testes de cozinha, num horto', para: '/altar?natural=', tambem: 'arruda ímã quente frio seco úmido' },
  { id: 'planetas', nome: 'Planetas', texto: 'Quadrados mágicos, selos e a palavra que vira sigilo', para: '/altar?compendio=planetas', tambem: 'saturno júpiter marte vênus mercúrio sigilo' },
  { id: 'teurgia', nome: 'Teurgia', texto: 'A escada das seis luzes, a corrente do Sol e uma oração em três tempos', para: '/altar?teurgia=', tambem: 'jâmblico proclo oráculos caldeus daimon oração hécate' },
  { id: 'angelica', nome: 'Magia angelical', texto: 'De onde vem pedir coisas a anjos, e um pedido simples', para: '/altar?angelica=', tambem: 'anjo cabalístico enoquiana john dee raziel ars notoria oração pedir cartas de anjos' },
  { id: 'goecia', nome: 'Goécia', texto: 'O vaso de Salomão, quem os demônios eram antes e o círculo', para: '/altar?goecia=', tambem: 'demônio salomão lemegeton evocação gênio' },
  { id: 'espiritos', nome: 'Os 72 da Goécia', texto: 'Os selos e a história de cada um. Só leitura', para: '/altar?compendio=espiritos', tambem: 'demônio daimon lemegeton' },
  { id: 'bruxaria', nome: 'Bruxaria', texto: 'Sete jeitos, um em cada parte da casa', para: '/altar?bruxaria=', tambem: 'cozinha lunar cristais mar verde' },
  { id: 'wicca', nome: 'Wicca', texto: 'O altar, a Deusa e o Deus, o círculo e a Rede', para: '/altar?wicca=', tambem: 'pentáculo athame caldeirão cálice livro das sombras' },
  { id: 'roda', nome: 'Roda do Ano', texto: 'Oito festas e as noites de Lua, no Sul ou no Norte', para: '/altar?roda=', tambem: 'sabá esbat samhain yule beltane lua cheia' },
  { id: 'elemental', nome: 'Magia elemental', texto: 'Fogo, água, ar e terra, e qual é o seu', para: '/altar?elemental=', tambem: 'salamandra ondina silfo gnomo éter' },
  { id: 'budismo', nome: 'Budismo', texto: 'As quatro verdades, o caminho e como meditar, num jardim', para: '/altar?budismo=', tambem: 'buda meditação zen samsara roda da vida bhavachakra bhavacakra seis mundos doze elos' },
  { id: 'hinduismo', nome: 'Hinduísmo', texto: 'Os objetivos, os caminhos e os deuses, à beira de um rio', para: '/altar?hinduismo=', tambem: 'ganesha shiva vishnu karma dharma samsara' },
  { id: 'yoga', nome: 'Yoga', texto: 'Oito passos numa montanha e a saudação ao Sol', para: '/altar?yoga=', tambem: 'pranayama respiração meditação' },
  { id: 'kundalini', nome: 'Kundalini', texto: 'O corpo sutil: canais, sete flores, a serpente e o néctar', para: '/altar?kundalini=', tambem: 'chakra prana serpente tantra' },
  { id: 'taoismo', nome: 'Taoismo', texto: 'O corpo como paisagem e os oito imortais', para: '/altar?taoismo=', tambem: 'tao qi chi yin yang jin jing shen essência' },
  { id: 'iching', nome: 'I Ching', texto: 'Os 64 hexagramas, as linhas que mudam e como perguntar', para: '/altar?iching=', tambem: 'trigrama oráculo' },
  { id: 'fengshui', nome: 'Feng shui', texto: 'A casa cômodo por cômodo e a sua planta', para: '/altar?fengshui=', tambem: 'baguá casa' },
  { id: 'fases', nome: 'Cinco elementos chineses', texto: 'Madeira, fogo, terra, metal e água', para: '/altar?compendio=yin-yang-e-cinco-fases-wuxing', tambem: 'wuxing yin yang' },
  { id: 'egito', nome: 'Egito', texto: 'As doze horas da noite e a balança do coração', para: '/altar?egito=', tambem: 'ísis osíris anúbis ankh hórus' },
  { id: 'mesopotamia', nome: 'Mesopotâmia', texto: 'Os sete portões de Inanna, Gilgamesh e os quatro ventos', para: '/altar?mesopotamia=', tambem: 'suméria babilônia assíria acádia enlil inanna ishtar anunnaki pazuzu lamassu respiração vento zigurate' },
  { id: 'grecia', nome: 'Grécia e Roma', texto: 'O Olimpo, o fio das Moiras e a data de hoje em Roma', para: '/altar?grecia=', tambem: 'zeus hécate delfos' },
  { id: 'nordica', nome: 'Tradição nórdica', texto: 'Os nove mundos, os deuses e os conselhos, numa árvore', para: '/altar?nordica=', tambem: 'odin thor freyja yggdrasil valhalla' },
  { id: 'celta', nome: 'Tradição celta', texto: 'As árvores do ogham e as cinco direções, num bosque', para: '/altar?celta=', tambem: 'druida ogham brigid' },
  { id: 'runas', nome: 'Runas', texto: 'Os alfabetos nórdicos e o que cada runa quer dizer', para: '/altar?compendio=runas' },
  { id: 'cristianismo', nome: 'Cristianismo', texto: 'Um labirinto para andar, histórias, gente teimosa e as feridas', para: '/altar?cristianismo=', tambem: 'cristã jesus bíblia igreja católica evangélica parábola santo santa mística são francisco teresa hildegarda beguina perdão lectio exame chartres' },
  { id: 'isla', nome: 'Islã', texto: 'Um padrão para desenhar, os sete vales, o sufismo e os jinns', para: '/altar?isla=', tambem: 'islamismo islâmico muçulmano muçulmana sufismo sufi dervixe mevlevi giro alá alcorão maomé meca ramadã jinn gênio rumi rabia ibn arabi hallaj malês nasrudin simorgh conferência dos pássaros esotérico batin' },
  { id: 'espiritismo', nome: 'Espiritismo', texto: 'Uma noite no centro, a viagem do espírito, o obsessor e Chico Xavier', para: '/altar?espiritismo=', tambem: 'espírita kardecismo kardec passe psicografia médium mediunidade reencarnação obsessão desobsessão bezerra de menezes centro' },
  { id: 'umbanda', nome: 'Umbanda', texto: 'Uma gira do começo ao fim, os guias e a primeira visita', para: '/altar?umbanda=', tambem: 'terreiro caboclo preto-velho erê exu pombagira zé pelintra ponto passe zélio' },
  { id: 'candomble', nome: 'Candomblé', texto: 'Doze orixás numa paisagem que se toca, as nações e a casa', para: '/altar?candomble=', tambem: 'orixá axé ogum oxóssi xangô iansã oxum iemanjá oxalá nanã búzios vodum inquice terreiro ketu jeje angola' },
  { id: 'quimbanda', nome: 'Quimbanda', texto: 'Três Exus na encruzilhada, a Pombagira e a fama', para: '/altar?quimbanda=', tambem: 'exu pombagira esquerda povo da rua maria padilha tranca-ruas kimbanda macumba' },
  { id: 'ceu', nome: 'O céu dos povos daqui', texto: 'A Ema, o Homem Velho e o ano do rio, num céu que gira', para: '/altar?ceu=', tambem: 'indígena índio tupi guarani tupinambá desana tukano kaingang tembé constelação estrelas astronomia via láctea cruzeiro do sul plêiades três marias eclipse anta veado onça' },
  { id: 'guarani', nome: 'Guarani', texto: 'O mundo que se acende, o espírito que é nome, o milho e as histórias', para: '/altar?guarani=', tambem: 'indígena índio mbya mbyá kaiowá nhandeva ñandeva nhanderu nhamandu tupã jakaira karai opy tekoa aldeia milho beija-flor coruja ipê tangará urutau tatu quati terra sem mal batismo nome-alma bem viver ayvu rapyta sandra benites' },
  { id: 'yanomami', nome: 'Yanomami', texto: 'O céu que se segura, a terra que é um corpo e a roça chamada pelo nome', para: '/altar?yanomami=', tambem: 'indígena índio davi kopenawa a queda do céu xapiri xapiripë omama yoasi xawara garimpo ouro floresta urihi hutukara në ropë koyori saúva roça mandioca xamã pajé roraima amazonas watoriki joseca bruce albert cesto fungo përɨsɨ haximu' },
  { id: 'popular', nome: 'Magia popular brasileira', texto: 'Benzimento, ervas, figa e a fitinha de três nós, numa vila', para: '/altar?popular=', tambem: 'arruda benzedeira mau-olhado simpatia promessa carranca sal grosso' },
  { id: 'caos', nome: 'Magia do caos', texto: 'Uma estrela de oito setas, com sigilos e servidores', para: '/altar?caos=', tambem: 'sigilo egrégora' },
  { id: 'sonhos', nome: 'Sonhos e viagem astral', texto: 'O sono por dentro, o sonho lúcido, sair do corpo e a casa de Jung', para: '/altar?sonhos=', tambem: 'projeção astral sonho lúcido pesadelo paralisia do sono pisadeira jung cordão de prata desdobramento conscienciologia experiência fora do corpo' },
  { id: 'protecao', nome: 'Proteção e limpeza', texto: 'Água, porta, círculo, som, fumaça e amuletos de muitos povos, num castelo', para: '/altar?protecao=', tambem: 'banho descarrego energia ruim inveja olho gordo olho turco hamsá mezuzá omamori misogi água benta incenso sálvia salmo 91 são jorge patuá mandinga escudo círculo de proteção limite golpe vidente amarração trabalho feito casa carregada' },
  { id: 'pocoes', nome: 'Poções', texto: 'As que curavam, encantavam ou matavam, numa estante de frascos', para: '/altar?pocoes=', tambem: 'garrafada elixir filtro de amor tônico veneno caldeirão circe ceridwen triaga hidromel amrita tristão tofana unguento banho de cheiro água de florida boticária raizeiro farmácia' },
  { id: 'talismas', nome: 'Velas, nós e talismãs', texto: 'Uma oficina para fazer o seu talismã, com velas, cores, nós, fios e sinais', para: '/altar?talismas=', tambem: 'talisma amuleto patuá fazer talismã oficina vela velas cor das velas vela de sete dias nó nós magia dos nós cordão fita fio vermelho pulseira ferradura trevo gato da sorte maneki-neko moeda sorte azar abracadabra escaravelho ex-voto promessa milagres quipo nó górdio desatadora dos nós martenitsa quadrado mágico lo shu símbolo sinal' },
  { id: 'videncia', nome: 'Adivinhação e vidência', texto: 'Água, espelho, bola de cristal, borra, mão, pêndulo e cartas, numa sala à noite', para: '/altar?videncia=', tambem: 'oráculo prever futuro sorte adivinhar scrying espelho negro bola de cristal borra de café folhas de chá quiromancia leitura das mãos radiestesia forquilha ouija jogo do copo tabuleiro cartomancia lenormand baralho cigano tarô búzios bibliomancia nostradamus pítia áugure presságio sinal intuição palpite vidente leitura fria dom clarividência' },
  { id: 'jung', nome: 'Jung e o inconsciente', texto: 'A máscara, a sombra, os nós e as figuras do fundo, numa ilha', para: '/altar?jung=', tambem: 'psicologia ego eu persona sombra anima animus arquétipo complexo inconsciente coletivo si-mesmo self individuação sincronicidade mandala introvertido extrovertido mbti nise da silveira sabina spielrein imaginação ativa livro vermelho' },
  { id: 'anjos', nome: 'Anjos', texto: 'As ordens, os 72 nomes e os selos', para: '/altar?compendio=anjos', tambem: 'miguel gabriel rafael arcanjo' },
  { id: 'cabala', nome: 'Cabala', texto: 'O pomar da mística judaica: quatro leituras, dez qualidades e 22 letras', para: '/altar?cabala=', tambem: 'kabbalah qabalah zohar sefirot luria tikun golem judaica cristã hermética guematria letras hebraicas shabat omer fio vermelho' },
  { id: 'guarda', nome: 'Quem caminha comigo', texto: 'Anjo da guarda, mentor, guias, ancestrais, Exu e até quem pesa, numa roda', para: '/altar?compendio=guarda', tambem: 'anjo da guarda espírito protetor daimon gênio mentor espiritual guia ancestral qarin jinn encosto obsessor dibuk eu superior' },
  { id: 'som', nome: 'O som, a voz e a palavra', texto: 'O primeiro som, mantras e a areia que dança, num vale com eco', para: '/altar?som=', tambem: 'mantra om voz canto tambor sino oração' },
  { id: 'energia', nome: 'A energia do mundo', texto: 'Qi, prana, axé, mana e a alma do mundo, numa paisagem que se toca', para: '/altar?energia=', tambem: 'ki chi pneuma ruach anima mundi luz astral energia cósmica universal vital reiki orgônio magnetismo mesmer od éter' },
  { id: 'opostos', nome: 'Os opostos', texto: 'Dois triângulos, o caduceu, o Bafomé e uma balança para os seus dois lados', para: '/altar?opostos=', tambem: 'baphomet bafomé caduceu hexagrama estrela de davi selo de salomão rebis jano yin yang shiva shakti dualidade polaridade equilíbrio caminho do meio solve coagula éliphas lévi' },
  { id: 'pedras', nome: 'Pedras', texto: 'O que cada tradição vê em cada uma', para: '/altar?compendio=pedras', tambem: 'cristal ametista quartzo' },
  { id: 'ervas', nome: 'Ervas', texto: 'Banho, defumação, proteção e os cuidados', para: '/altar?compendio=ervas', tambem: 'arruda alecrim banho' },
] as const satisfies readonly PaginaDoAltar[];
export type PaginaId = typeof PAGINAS_DO_ALTAR[number]['id'];
export const paginaDoAltar = (id: PaginaId): PaginaDoAltar => PAGINAS_DO_ALTAR.find(item => item.id === id)!;
export const capaDaPagina = (id: PaginaId) => `/compendio/capas/${id}.webp`;

export type PonteId = 'elementos' | 'som' | 'corpo' | 'ceu' | 'espiritos' | 'ervas' | 'selos' | 'protecao' | 'sonhos' | 'opostos' | 'energia' | 'sopro' | 'pocoes';
/** `ids`: os do catálogo, separados por espaço. */
export interface ParteDaPorta { nome: string; ids: string }
export interface Porta { id: GrupoDeCaminho; nome: string; curto: string; /** O que é próprio daqui. */ proprio: string; confunda: string; paginas: readonly PaginaId[]; partes: readonly ParteDaPorta[]; /** No céu das pontes, em cem partes. */ x: number; y: number }

/** Na ordem da grade. */
export const PORTAS: readonly Porta[] = [
  { id: 'bruxaria', nome: 'Bruxaria e paganismo', curto: 'Bruxaria', x: 19, y: 15, proprio: 'A natureza é sagrada, e a prática mora em casa e nas estações.', confunda: 'Não é adoração ao diabo. E a Wicca é uma religião, que veio a público em 1954: nem toda bruxaria é Wicca.',
    paginas: ['bruxaria', 'wicca', 'roda', 'elemental'], partes: [
      { nome: 'Bruxaria', ids: 'bruxaria-tradicional bruxaria-verde bruxaria-de-cozinha bruxaria-lunar bruxaria-do-mar bruxaria-de-cristais bruxaria-hedge-da-cerca bruxaria-ecletica feiticaria stregheria magia-elemental' },
      { nome: 'Wicca', ids: 'wicca wicca-dianica-feri-e-reclaiming' },
      { nome: 'Paganismo de hoje', ids: 'paganismo paganismo-celta paganismo-romano druidismo-moderno paganismo-nordico-heathenry-asatru helenismo kemetismo fe-nativa-eslava-e-romuva povos-fino-balticos discordianismo' }] },
  { id: 'hermetica', nome: 'Hermética e cerimonial', curto: 'Hermética', x: 51, y: 11, proprio: 'O que está em cima espelha o que está embaixo, e se aprende com estudo, símbolo e grau.', confunda: 'Não é bruxaria: aqui há livro, templo e ordem. E a cabala hermética não é a cabala judaica.',
    paginas: ['hermetismo', 'arvore', 'alquimia', 'cerimonial', 'geomancia', 'gnosticismo', 'teosofia', 'natural', 'planetas', 'teurgia', 'angelica', 'goecia', 'espiritos'], partes: [
      { nome: 'Hermetismo e alquimia', ids: 'hermetismo corpus-hermeticum tabua-de-esmeralda caibalion franz-bardon alquimia-ocidental paracelsismo magia-natural magia-planetaria picatrix-e-magia-astral geomancia' },
      { nome: 'Magia cerimonial', ids: 'magia-cerimonial magia-salomonica goetia abramelin magia-enoquiana teurgia cabala-hermetica' },
      { nome: 'Ordens e escolas', ids: 'golden-dawn thelema rosacruz martinismo maconaria teosofia antroposofia quarto-caminho' },
      { nome: 'Gnose', ids: 'gnosticismo gnose-de-samael-aun-weor' },
      { nome: 'Mão esquerda', ids: 'caminhos-da-mao-esquerda-e-direita satanismo-de-lavey luciferianismo satanismo-teista' }] },
  { id: 'asiatica', nome: 'Oriente', curto: 'Oriente', x: 53, y: 82, proprio: 'O corpo, o sopro e a mente são o lugar da prática.', confunda: 'Não é uma coisa só. Índia, China, Tibete e Japão têm caminhos diferentes, e muitos são religiões vivas.',
    paginas: ['budismo', 'hinduismo', 'yoga', 'kundalini', 'taoismo', 'iching', 'fengshui', 'fases'], partes: [
      { nome: 'Índia', ids: 'hinduismo mantra yantra mudra pranayama tantra kundalini shaktipat puja-e-homa aghori ayurveda siquismo-e-jainismo hare-krishna meditacao-transcendental-e-brahma-kumaris' },
      { nome: 'China', ids: 'taoismo yin-yang-e-cinco-fases-wuxing tai-chi qigong feng-shui alquimia-interna-neidan talismas-taoistas-fulu religiao-popular-chinesa confucionismo falun-gong' },
      { nome: 'Budismo e Tibete', ids: 'budismo budismo-zen-vipassana-metta vajrayana yoga-dos-sonhos tummo bon' },
      { nome: 'Japão', ids: 'reiki xintoismo-omamori-e-ofuda onmyodo kuji-in shugendo johrei-igreja-messianica seicho-no-ie soka-gakkai tenrikyo-mahikari-e-perfect-liberty' },
      { nome: 'Sudeste da Ásia', ids: 'sak-yant caodaismo-e-ao-mau nats-de-mianmar' }] },
  { id: 'antiga', nome: 'Povos antigos', curto: 'Antigos', x: 50, y: 46, proprio: 'Deuses de um lugar, com festa, oferenda e destino.', confunda: 'Boa parte se perdeu no caminho. O que se pratica hoje em nome deles é reconstrução, e mora em Bruxaria e paganismo.',
    paginas: ['egito', 'mesopotamia', 'grecia', 'nordica', 'celta', 'runas'], partes: [
      { nome: 'Egito e Oriente Próximo', ids: 'egipcia-heka mesopotamica merkabah' },
      { nome: 'Grécia e Roma', ids: 'greco-romana papiros-magicos-gregos romana-etrusca-e-celta-antigas' },
      { nome: 'Norte e oeste da Europa', ids: 'magia-runica sei-r galdr bastoes-magicos-islandeses druidas-antigos' },
      { nome: 'Em muitos povos', ids: 'culto-aos-antepassados necromancia' }] },
  { id: 'popular', nome: 'Magia do povo', curto: 'Popular', x: 14, y: 45, proprio: 'Passa de avó para neto, com erva, fita e reza baixa.', confunda: 'Não tem templo nem grau. Quase sempre anda junto de uma fé, e quem benze costuma se dizer pessoa de religião.',
    paginas: ['popular', 'pocoes', 'protecao', 'talismas', 'videncia'], partes: [
      { nome: 'No Brasil', ids: 'benzimento simpatias sao-cipriano mau-olhado-e-figa carranca promessa-e-ex-voto fitinha-cirio-e-lavagem banho-de-ervas defumacao curandeirismo' },
      { nome: 'De outros lugares', ids: 'hoodoo braucherei cunning-folk tradicoes-ciganas-romani' }] },
  { id: 'afro', nome: 'Afro-brasileira e diáspora', curto: 'Afro', x: 19, y: 77, proprio: 'Casa, linhagem e tambor: se vive em comunidade.', confunda: 'Candomblé e umbanda são religiões diferentes, e as duas são religião, não tipo de feitiço. O que pede iniciação se aprende na casa.',
    paginas: ['umbanda', 'candomble', 'quimbanda'], partes: [
      { nome: 'No Brasil', ids: 'candomble umbanda quimbanda batuque tambor-de-mina tereco xango-do-nordeste encantaria catimbo-e-jurema-sagrada umbandaime' },
      { nome: 'Caribe e Américas', ids: 'santeria-lucumi palo vodu-haitiano voodoo-da-louisiana rastafari obeah-winti-e-orisha-de-trinidad maria-lionza espiritismo-latino-e-caribenho' },
      { nome: 'África', ids: 'ifa ioruba-e-outras-religioes-africanas vodum-da-africa-ocidental akan-gana-e-costa-do-marfim curadores-do-sul-da-africa' }] },
  { id: 'indigena', nome: 'Povos indígenas e xamânica', curto: 'Indígena', x: 84, y: 79, proprio: 'A terra, os bichos e os antepassados são parentes.', confunda: 'Cada povo tem o seu caminho. "Xamã" é palavra da Sibéria, que virou nome geral para coisas bem diferentes.',
    paginas: ['ceu', 'guarani', 'yanomami'], partes: [
      { nome: 'No Brasil', ids: 'pajelanca guarani tore santo-daime uniao-do-vegetal barquinha' },
      { nome: 'Nas Américas', ids: 'andina mapuche-machi asteca-e-maia povos-da-america-do-norte igreja-nativa-americana' },
      { nome: 'Oceania e Sudeste da Ásia', ids: 'havaiana-ho-oponopono maori-tohunga aborigene-australiana filipina-babaylan-e-indonesia-dukun javanesa-kejawen-e-hinduismo-de-bali' },
      { nome: 'Norte e leste da Ásia, e o Ártico', ids: 'tengrismo coreana-musok inuite-e-sami' },
      { nome: 'Ideias gerais', ids: 'xamanismo neoxamanismo animismo' }] },
  { id: 'crista', nome: 'Fé e oração', curto: 'Fé e oração', x: 83, y: 19, proprio: 'Cristã, judaica, islâmica, espírita e outras: o centro é Deus, a prece e o cuidado.', confunda: 'Religião não é tipo de magia, e muita gente daqui não aceita essa palavra. Está aqui porque também tem rito, bênção e objeto consagrado.',
    paginas: ['cristianismo', 'isla', 'cabala', 'espiritismo', 'anjos', 'guarda'], partes: [
      { nome: 'Cristã', ids: 'cristianismo catolica-popular sacramentais uncao-dos-enfermos imposicao-das-maos jejum hesicasmo mistica-e-oracao-contemplativa via-sacra-adoracao-romaria pentecostal-e-carismatica cabala-crista santos-dos-ultimos-dias-mormons santa-muerte' },
      { nome: 'Judaica', ids: 'judaismo cabala-judaica cabala-pratica' },
      { nome: 'Islâmica', ids: 'isla dhikr ruqyah marabuto-e-zar amuleto-escrito-islamico-ta-wiz' },
      { nome: 'Espírita e brasileira', ids: 'espiritismo passe-espirita mediunidade-e-psicografia racionalismo-cristao cultura-racional vale-do-amanhecer' },
      { nome: 'Outras', ids: 'fe-baha-i zoroastrismo samaritanos-drusos-iazidis-e-mandeus' }] },
  { id: 'moderna', nome: 'Moderna e mental', curto: 'Moderna', x: 86, y: 49, proprio: 'O foco é a mente: imaginar, testar e anotar o que aconteceu.', confunda: 'É nova: quase tudo aqui nasceu do século XIX para cá, mesmo quando se apresenta como antigo.',
    paginas: ['caos', 'sonhos', 'jung'], partes: [
      { nome: 'Magia do caos', ids: 'magia-do-caos sigilos servidores tulpa egregora tecnomagia-e-tecnopaganismo' },
      { nome: 'Pensamento e imaginação', ids: 'novo-pensamento lei-da-atracao visualizacao-criativa psiquica-e-intuitiva' },
      { nome: 'Nova Era', ids: 'nova-era mestres-ascensos-e-chama-violeta registros-akashicos eckankar unitario-universalismo' },
      { nome: 'Fora do corpo', ids: 'projecao-astral conscienciologia' },
      { nome: 'Terapias e aparelhos', ids: 'apometria radionica constelacao-familiar florais-e-aromaterapia' }] },
];
export const portaPorId = (id: string | null | undefined) => PORTAS.find(porta => porta.id === id);
/** A porta de uma página. O som e "O que é magia" são de todas, e as listas também. */
export const portaDaPagina = (id: PaginaId) => PORTAS.find(porta => porta.paginas.includes(id));
export const caminhosDaParte = (parte: ParteDaPorta) => parte.ids.split(' ');

export interface VozDaPonte { porta: GrupoDeCaminho; quem: string; texto: string; para: string }
export interface Ponte { id: PonteId; nome: string; parece: string; muda: string; vozes: readonly VozDaPonte[]; /** O mesmo assunto, fora das portas. */ mais: readonly PaginaId[]; tema?: string; /** Onde se pratica, fora do Altar. */ fazer?: { rotulo: string; para: string } }
/** Os textos resumem o que as páginas já contam, com as fontes que elas citam. */
export const PONTES: readonly Ponte[] = [
  { id: 'elementos', nome: 'Os elementos', parece: 'Muitos povos explicaram o mundo com poucas forças da natureza.', muda: 'O nome pode ser igual, e a ideia, outra. Na Grécia são matérias, na China são fases, no Egito são deuses.', tema: 'elementos', mais: [], vozes: [
    { porta: 'bruxaria', quem: 'Magia elemental e Wicca', texto: 'Fogo, água, ar e terra, cada um com um lugar no altar. Muitos somam o espírito.', para: '/altar?elemental=' },
    { porta: 'hermetica', quem: 'Alquimia', texto: 'Quatro, feitos de qualidades: o fogo é quente e seco, a água é fria e úmida.', para: '/altar?alquimia=elementos' },
    { porta: 'antiga', quem: 'Grécia', texto: 'As quatro raízes de Empédocles, que o Amor junta e a Discórdia separa.', para: '/altar?elemental=historia' },
    { porta: 'antiga', quem: 'Celtas', texto: 'Terra, mar e céu. São três lugares, e não matérias.', para: '/altar?celta=tres' },
    { porta: 'indigena', quem: 'Andes', texto: 'A Terra não é elemento, é mãe: com Pachamama se divide o que se come e se bebe.', para: '/altar?compendio=andina' },
    { porta: 'asiatica', quem: 'China', texto: 'Madeira, fogo, terra, metal e água. São fases que se seguem, como as estações.', para: '/altar?compendio=yin-yang-e-cinco-fases-wuxing' },
    { porta: 'asiatica', quem: 'Índia', texto: 'Terra, água, fogo, ar e espaço formam o mundo e o corpo.', para: '/altar?elemental=mundo' }] },
  { id: 'som', nome: 'Som e palavra', parece: 'Dizer em voz alta já é parte do ato, e repetir acalma e firma.', muda: 'Num lugar a palavra é segredo. No outro, todos respondem juntos.', tema: 'sons', mais: ['som'], vozes: [
    { porta: 'asiatica', quem: 'Índia', texto: 'O mantra: uma sílaba, um nome ou um verso que se repete.', para: '/altar?som=mantras' },
    { porta: 'crista', quem: 'Cristãos', texto: 'O terço, com a ave-maria e os dedos andando nas contas.', para: '/altar?som=contas' },
    { porta: 'crista', quem: 'Judaísmo', texto: 'O nigun: uma melodia sem letra, cantada em roda.', para: '/altar?cabala=cantar' },
    { porta: 'crista', quem: 'Islã', texto: 'O dhikr, que quer dizer lembrança: nomes e louvores de Deus, em voz alta ou em silêncio.', para: '/altar?som=dhikr' },
    { porta: 'afro', quem: 'Umbanda e candomblé', texto: 'O canto e o tambor são parte da cerimônia, e toca quem foi preparado.', para: '/altar?som=ponto' },
    { porta: 'indigena', quem: 'Guarani', texto: 'O espírito é também nome. Por isso se fala baixo, e antes de falar se escuta.', para: '/altar?guarani=nhee' },
    { porta: 'antiga', quem: 'Egito', texto: 'Ísis só cura Rá quando ele diz o nome secreto.', para: '/altar?som=nome-secreto' },
    { porta: 'popular', quem: 'Quem benze', texto: 'Uma reza baixinha, só para quem está ali.', para: '/altar?popular=benzimento' }] },
  { id: 'corpo', nome: 'Corpo e respiração', parece: 'O sopro liga o corpo ao que não se vê, e há um caminho por dentro.', muda: 'Os mapas não se encaixam. Chakra, campo de cinábrio e corpo astral vêm de lugares diferentes.', tema: 'corpos', mais: [], vozes: [
    { porta: 'asiatica', quem: 'Índia', texto: 'Três canais e sete flores na coluna, com a serpente que sobe.', para: '/altar?kundalini=' },
    { porta: 'asiatica', quem: 'Yoga', texto: 'Oito passos, da regra de vida ao silêncio. O fôlego fica no meio.', para: '/altar?yoga=folego' },
    { porta: 'asiatica', quem: 'China', texto: 'O corpo é uma montanha. O sopro sobe pelas costas e volta pela frente.', para: '/altar?taoismo=' },
    { porta: 'asiatica', quem: 'Tibete', texto: 'Uma gota branca na cabeça e uma vermelha no umbigo, com o fogo de dentro.', para: '/altar?kundalini=tibetana' },
    { porta: 'hermetica', quem: 'Teosofia', texto: 'Sete corpos, do físico ao divino. É dos séculos XIX e XX, e usou palavras da Índia.', para: '/altar?teosofia=' }] },
  { id: 'ceu', nome: 'Céu e planetas', parece: 'O céu serve de relógio: diz quando plantar, festejar e pedir.', muda: 'Uns seguem a Lua e as estações. Outros, os sete planetas e os dias da semana.', tema: 'planetas', mais: [], vozes: [
    { porta: 'bruxaria', quem: 'Roda do Ano', texto: 'Oito festas que seguem o Sol e a colheita, e as noites de Lua.', para: '/altar?roda=' },
    { porta: 'hermetica', quem: 'Magia dos planetas', texto: 'Cada planeta tem um dia, um metal, um quadrado de números e um selo.', para: '/altar?compendio=planetas' },
    { porta: 'hermetica', quem: 'Gnosticismo', texto: 'Aqui o céu é barreira: sete guardas que a alma precisa passar.', para: '/altar?gnosticismo=' },
    { porta: 'antiga', quem: 'Egito', texto: 'O Sol atravessa doze horas de noite e renasce de manhã.', para: '/altar?egito=' },
    { porta: 'antiga', quem: 'Roma', texto: 'Um calendário cheio de festas, com um deus para cada data.', para: '/altar?grecia=' },
    { porta: 'indigena', quem: 'Guaranis', texto: 'Uma Ema feita de estrelas e de manchas escuras avisa que o inverno chegou.', para: '/altar?ceu=ema' },
    { porta: 'indigena', quem: 'Desanas, no Rio Negro', texto: 'A chuva leva o nome da constelação que está se pondo, e o peixe sobe com ela.', para: '/altar?ceu=jararaca' }] },
  { id: 'espiritos', nome: 'Anjos e espíritos', parece: 'Alguém que não se vê acompanha, avisa ou protege.', muda: 'Anjo, daimon, gênio, guia e espírito de grimório não são a mesma figura com outro nome.', tema: 'anjos', mais: [], vozes: [
    { porta: 'crista', quem: 'Judaísmo e cristianismo', texto: 'Anjos em ordens, enviados por Deus. Um deles anda ao lado de cada pessoa.', para: '/altar?compendio=anjos' },
    { porta: 'crista', quem: 'Espiritismo', texto: 'Espíritos são pessoas que já viveram e continuam aprendendo. Um deles cuida de cada um.', para: '/altar?compendio=guarda&item=mentor' },
    { porta: 'crista', quem: 'Islã', texto: 'Anjos guardam e anotam. E há o qarin, que sussurra.', para: '/altar?compendio=guarda&item=qarin' },
    { porta: 'antiga', quem: 'Grécia', texto: 'O daimon fica entre os deuses e as pessoas. O de Sócrates só dizia "não faça".', para: '/altar?compendio=guarda&item=daimon' },
    { porta: 'antiga', quem: 'Roma', texto: 'O gênio nasce com cada um, e o dia dele é o aniversário.', para: '/altar?compendio=guarda&item=genio' },
    { porta: 'hermetica', quem: 'Magia angelical', texto: 'Livros antigos que pedem coisas aos anjos, pelo nome.', para: '/altar?angelica=razim' },
    { porta: 'hermetica', quem: 'Teurgia', texto: 'Uma escada de luzes: deuses, arcanjos, anjos, daimons, heróis e almas.', para: '/altar?teurgia=daimons' },
    { porta: 'hermetica', quem: 'Goécia', texto: 'Uma lista de 72 espíritos com selo, num livro do século XVII. No app é só leitura.', para: '/altar?compendio=espiritos' },
    { porta: 'indigena', quem: 'Pankararu', texto: 'O Toré, dança e rito, se liga ao culto dos Encantados.', para: '/altar?compendio=tore' },
    { porta: 'afro', quem: 'Umbanda', texto: 'As entidades chegam na gira, para aconselhar. Quem ensina é o terreiro.', para: '/altar?umbanda=' }] },
  { id: 'ervas', nome: 'Ervas e pedras', parece: 'A planta e a pedra guardam uma força, e servem de lembrete na mão.', muda: 'A mesma erva tem uso, nome e dono diferentes em cada casa. E a força é crença: remédio é outra coisa.', mais: ['ervas', 'pedras'], vozes: [
    { porta: 'popular', quem: 'No Brasil', texto: 'O vaso de sete ervas na entrada da casa, contra a inveja.', para: '/altar?popular=ervas' },
    { porta: 'bruxaria', quem: 'Bruxaria verde e de cozinha', texto: 'A horta e o fogão: a erva entra no vaso, no pão e no banho.', para: '/altar?bruxaria=bruxaria-verde' },
    { porta: 'bruxaria', quem: 'Bruxaria de cristais', texto: 'Cada pedra com um sentido, na mão ou na mesa.', para: '/altar?bruxaria=bruxaria-de-cristais' },
    { porta: 'hermetica', quem: 'Magia natural', texto: 'As assinaturas: a forma da planta seria um recado do que ela cura. Como remédio, errou muito.', para: '/altar?natural=assinaturas' },
    { porta: 'antiga', quem: 'Celtas', texto: 'As árvores do ogham, o alfabeto de traços.', para: '/altar?celta=arvores' },
    { porta: 'afro', quem: 'Candomblé', texto: 'As folhas são sagradas, e quem as conhece aprendeu na casa.', para: '/altar?candomble=ossaim' }] },
  { id: 'selos', nome: 'Símbolos e selos', parece: 'Um risco pequeno guarda uma ideia grande.', muda: 'Runa é letra. Selo é a assinatura de alguém. Sigilo é seu, e ninguém mais precisa entender.', tema: 'simbolos', mais: [], vozes: [
    { porta: 'antiga', quem: 'Povos do norte', texto: 'As runas: letras de verdade, com nome e som.', para: '/altar?compendio=runas' },
    { porta: 'crista', quem: 'Judaísmo', texto: 'As 22 letras: com elas, diz um livro antigo, o mundo foi feito.', para: '/altar?cabala=letras' },
    { porta: 'hermetica', quem: 'Planetas', texto: 'Selos tirados de quadrados de números.', para: '/altar?compendio=planetas' },
    { porta: 'moderna', quem: 'Magia do caos', texto: 'O sigilo: um desejo seu, que vira desenho.', para: '/altar?caos=sigilos' },
    { porta: 'asiatica', quem: 'China', texto: 'Linhas inteiras e partidas formam os 64 hexagramas do I Ching.', para: '/altar?iching=' },
    { porta: 'crista', quem: 'Anjos', texto: 'Nomes e selos dos anjos dos dias, em livros antigos.', para: '/altar?compendio=anjos&parte=selos' }] },
  { id: 'protecao', nome: 'Proteção e limpeza', parece: 'Quase todo mundo começa pela porta de casa, e limpar vem antes de pedir.', muda: 'Uns afastam o que faz mal. Outros arrumam o lugar para o que é bom entrar.', tema: 'objetos', mais: ['protecao'], vozes: [
    { porta: 'popular', quem: 'No Brasil', texto: 'A figa, a arruda e o sal grosso atrás da porta.', para: '/altar?popular=figa' },
    { porta: 'afro', quem: 'Umbanda', texto: 'Antes da gira, a fumaça das ervas passa pela casa e por cada pessoa.', para: '/altar?umbanda=' },
    { porta: 'afro', quem: 'Exus, na Umbanda', texto: 'Guardam a porta e a rua, protegem e aconselham.', para: '/altar?quimbanda=' },
    { porta: 'afro', quem: 'Africanos no Brasil e em Portugal', texto: 'A bolsa de mandinga: um saquinho com orações, ervas e conchas, contra a faca e o azar.', para: '/altar?protecao=bolsa-de-mandinga' },
    { porta: 'asiatica', quem: 'Feng shui', texto: 'Quatro guardiões em volta da casa, e a entrada livre e clara.', para: '/altar?fengshui=guardioes' },
    { porta: 'bruxaria', quem: 'Wicca', texto: 'O círculo: um lugar marcado antes de começar, e desfeito no fim.', para: '/altar?wicca=' },
    { porta: 'hermetica', quem: 'Magia cerimonial', texto: 'O ritual do pentagrama, que limpa os quatro lados.', para: '/altar?cerimonial=pentagrama' },
    { porta: 'crista', quem: 'Católicos', texto: 'Água benta, medalha e escapulário lembram um compromisso. A força é de Deus, e não do objeto.', para: '/altar?compendio=sacramentais' }] },
  { id: 'sonhos', nome: 'Sonhos', parece: 'Em quase todo lugar, o sonho é levado a sério e contado a alguém.', muda: 'Para uns, ele vem de fora: um deus, um parente, um espírito. Para outros, vem de dentro.', tema: 'corpos', mais: [], vozes: [
    { porta: 'moderna', quem: 'Jung', texto: 'O sonho põe na balança o que faltou de dia.', para: '/altar?sonhos=jung' },
    { porta: 'moderna', quem: 'Viagem astral', texto: 'O corpo dorme, e a pessoa conta que saiu dele.', para: '/altar?sonhos=viagem' },
    { porta: 'asiatica', quem: 'Tibete', texto: 'Perceber que é sonho, para ver que o medo também é feito de mente.', para: '/altar?sonhos=ioga-dos-sonhos' },
    { porta: 'antiga', quem: 'Grécia', texto: 'Dormir no templo de Asclépio à espera de um sonho que cuida.', para: '/altar?sonhos=templo-de-asclepio' },
    { porta: 'indigena', quem: 'Yanomami', texto: 'Sonhar é ir longe e encontrar os outros, que sentem a sua falta.', para: '/altar?sonhos=yanomami' },
    { porta: 'crista', quem: 'Judeus e cristãos', texto: 'José ouve o sonho do faraó e diz o que fazer com ele.', para: '/altar?sonhos=jose-e-jaco' }] },
  { id: 'opostos', nome: 'Os opostos', parece: 'O mundo se move entre dois lados, e um precisa do outro.', muda: 'Uns juntam os dois. Outros deixam cada um ter a sua hora. E há quem saia dos dois.', mais: ['opostos'], vozes: [
    { porta: 'asiatica', quem: 'China', texto: 'O yin recolhe, o yang expande, e cada um guarda a semente do outro.', para: '/altar?opostos=yin-e-yang' },
    { porta: 'asiatica', quem: 'Budismo', texto: 'O caminho do meio: nem o luxo, nem o castigo do corpo.', para: '/altar?opostos=sair-dos-dois' },
    { porta: 'asiatica', quem: 'Índia', texto: 'Shiva e Parvati num corpo só, metade de cada um.', para: '/altar?opostos=shiva-e-parvati' },
    { porta: 'hermetica', quem: 'Hermetismo', texto: 'A lei da polaridade: quente e frio são graus da mesma coisa.', para: '/altar?compendio=hermetismo' },
    { porta: 'hermetica', quem: 'Árvore da Vida', texto: 'Dois pilares opostos, a Misericórdia e a Severidade, e um no meio que equilibra.', para: '/altar?compendio=cabala-hermetica' },
    { porta: 'hermetica', quem: 'Alquimia', texto: 'Separar, limpar e depois casar o Sol com a Lua.', para: '/altar?alquimia=juntar' },
    { porta: 'antiga', quem: 'Grécia', texto: 'Hermes pôs a vara entre duas serpentes que brigavam, e elas pararam.', para: '/altar?opostos=caduceu' },
    { porta: 'antiga', quem: 'Roma', texto: 'Jano, o deus das portas, com um rosto para cada lado.', para: '/altar?opostos=jano' },
    { porta: 'moderna', quem: 'Jung', texto: 'O que a pessoa não aceita em si vira sombra. O trabalho é olhar para os dois lados.', para: '/altar?jung=' }] },
  { id: 'energia', nome: 'A energia do mundo', parece: 'Algo que não se vê move a vida e passa por tudo.', muda: 'Para uns é sopro. Para outros é trovão, respeito ou palavra. Chamar tudo de "energia" apaga o que cada povo diz.', mais: ['energia'], vozes: [
    { porta: 'asiatica', quem: 'China', texto: 'O qi, ar e vapor: junto, é vida; espalhado, é morte.', para: '/altar?energia=qi' },
    { porta: 'asiatica', quem: 'Índia', texto: 'O prana, o sopro que se divide em cinco ventos no corpo.', para: '/altar?energia=prana' },
    { porta: 'antiga', quem: 'Grécia', texto: 'O pneuma, um sopro de ar e fogo que mantém cada coisa inteira.', para: '/altar?energia=pneuma' },
    { porta: 'crista', quem: 'Povo judeu', texto: 'Ruach: a mesma palavra para vento e espírito.', para: '/altar?energia=ruach' },
    { porta: 'indigena', quem: 'Ilhas do Pacífico', texto: 'O mana, que é força e também respeito.', para: '/altar?energia=mana' },
    { porta: 'afro', quem: 'Iorubás e Candomblé', texto: 'O axé, que se junta, se perde e se passa. Quem cuida é a casa.', para: '/altar?energia=axe' },
    { porta: 'hermetica', quem: 'Hermetismo', texto: 'A alma do mundo: o universo inteiro como um bicho vivo.', para: '/altar?energia=alma-do-mundo' },
    { porta: 'moderna', quem: 'Quem tentou medir', texto: 'O fluido, o od e o orgônio: cada época procurou essa força com o aparelho que tinha.', para: '/altar?energia=magnetismo' },
    { porta: 'bruxaria', quem: 'Wicca e bruxaria de hoje', texto: 'Juntar a força do corpo, da Lua, das ervas e dos quatro elementos, dar um rumo a ela e devolver o resto ao chão.', para: '/altar?wicca=forca' }] },
  { id: 'pocoes', nome: 'A bebida que muda', parece: 'Quem bebe daquele copo não volta o mesmo: fica sábio, curado, apaixonado ou perdido.', muda: 'Para uns é história. Para outros é remédio de casa. E há quem beba dentro da fé, com regra e com companhia.', mais: ['pocoes'], vozes: [
    { porta: 'antiga', quem: 'Gales', texto: 'Três gotas do caldeirão de Ceridwen dão sabedoria. O resto é veneno.', para: '/altar?pocoes=tres-gotas' },
    { porta: 'antiga', quem: 'Povos do norte', texto: 'O hidromel da poesia, que Odin roubou voando.', para: '/altar?pocoes=hidromel' },
    { porta: 'antiga', quem: 'Gregos', texto: 'Cevada na taça de Elêusis, e cevada na mesa de Circe.', para: '/altar?pocoes=kykeon' },
    { porta: 'asiatica', quem: 'Índia', texto: 'Deuses e demônios batem o mar juntos para tirar a amrita.', para: '/altar?pocoes=mar-batido' },
    { porta: 'asiatica', quem: 'China', texto: 'O elixir para viver sempre, que matou imperadores.', para: '/altar?pocoes=imperadores' },
    { porta: 'hermetica', quem: 'Alquimistas', texto: 'A pedra que daria o elixir da vida. Ninguém provou ter feito.', para: '/altar?alquimia=pedra' },
    { porta: 'popular', quem: 'No Brasil', texto: 'A garrafada do raizeiro: raiz, casca e folha no vinho ou na cachaça.', para: '/altar?pocoes=garrafada' },
    { porta: 'bruxaria', quem: 'Wicca', texto: 'O caldeirão é o lugar onde as coisas mudam.', para: '/altar?wicca=caldeirao' },
    { porta: 'afro', quem: 'Candomblé', texto: 'Folha, água e canto, com quem conhece. Quem ensina é a casa.', para: '/altar?candomble=ossaim' },
    { porta: 'indigena', quem: 'Santo Daime', texto: 'A bebida é sacramento: só dentro do rito, e com quem cuida.', para: '/altar?compendio=santo-daime' },
    { porta: 'crista', quem: 'Cristãos', texto: 'O pão e o vinho da ceia. Não é poção: é mesa, memória e fé.', para: '/altar?cristianismo=' }] },
  { id: 'sopro', nome: 'O sopro da vida', parece: 'Quem respira está vivo. Por isso, em muitas línguas, ar e alma dividem a mesma palavra.', muda: 'Para uns, o sopro vem de um deus. Para outros, é o próprio corpo, e basta prestar atenção nele.', mais: [], fazer: { rotulo: 'Respirar com guia, no Sopro', para: '/sopro' }, vozes: [
    { porta: 'antiga', quem: 'Mesopotâmia', texto: 'Zi, em sumério, quer dizer vida, sopro e garganta, tudo junto.', para: '/altar?mesopotamia=zi' },
    { porta: 'antiga', quem: 'Egito', texto: 'O ka, a força que separa o vivo do morto. O deus Khnum moldava cada um no torno.', para: '/altar?egito=ka' },
    { porta: 'crista', quem: 'Povo judeu', texto: 'Neshamá, uma das partes da alma, vem do verbo respirar.', para: '/altar?cabala=neshama' },
    { porta: 'crista', quem: 'Cristãos do Oriente', texto: 'Sentar, respirar e deixar o barulho de dentro baixar.', para: '/altar?cristianismo=silencio' },
    { porta: 'hermetica', quem: 'Gnósticos', texto: 'Quem fez o mundo sopra no rosto de Adão, e a luz passa para ele sem querer.', para: '/altar?gnosticismo=o-sopro' },
    { porta: 'hermetica', quem: 'Magia natural', texto: 'Haveria um sopro fino entre o corpo e a alma, e os perfumes seriam a comida dele.', para: '/altar?natural=perfume' },
    { porta: 'asiatica', quem: 'Yoga', texto: 'Cuidar do ar que entra e que sai. Para a tradição, a energia vital vai junto.', para: '/altar?yoga=folego' },
    { porta: 'asiatica', quem: 'Budismo', texto: 'Sentir o ar sem mudar nada. A mente foge, e voltar é a prática.', para: '/altar?budismo=sentar' },
    { porta: 'bruxaria', quem: 'Magia elemental', texto: 'O ar é o elemento que entra e sai de você o dia inteiro, sem pedir licença.', para: '/altar?elemental=respiracao' }] },
];
export const pontePorId = (id: string | null | undefined) => PONTES.find(ponte => ponte.id === id);
export const pontesDaPorta = (id: GrupoDeCaminho) => PONTES.filter(ponte => ponte.vozes.some(voz => voz.porta === id));
/** As portas que uma ponte liga, sem repetir. */
export const portasDaPonte = (ponte: Ponte) => PORTAS.filter(porta => ponte.vozes.some(voz => voz.porta === porta.id));
/** Um fio que passa por todas, de cima para baixo e da esquerda para a direita. */
export const fiosDaPonte = (ponte: Ponte): (readonly [Porta, Porta])[] => { const ligadas = [...portasDaPonte(ponte)].sort((a, b) => a.y - b.y || a.x - b.x); return ligadas.slice(1).map((porta, i) => [ligadas[i], porta] as const); };

/** Páginas, portas e pontes na busca, sem acento. */
export function buscarNoExplorar(busca: string): { paginas: readonly PaginaDoAltar[]; portas: readonly Porta[]; pontes: readonly Ponte[] } {
  const alvo = semAcento(busca.trim());
  if (!alvo) return { paginas: [], portas: [], pontes: [] };
  const tem = (...textos: string[]) => textos.some(texto => semAcento(texto).includes(alvo));
  return { paginas: (PAGINAS_DO_ALTAR as readonly PaginaDoAltar[]).filter(item => tem(item.nome, item.texto, item.tambem ?? '')), portas: PORTAS.filter(item => tem(item.nome, item.curto)), pontes: PONTES.filter(item => tem(item.nome, ...item.vozes.flatMap(voz => [voz.quem, voz.texto]))) };
}
