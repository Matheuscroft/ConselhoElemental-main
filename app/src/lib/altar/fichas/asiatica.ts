/** Fichas longas de Asiática (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Tradições vivas: em rascunho até Matheus revisar. */
import type { TextoLongo } from './tipos';

export const ASIATICA: Readonly<Record<string, TextoLongo>> = {
  taoismo: {
    historia: 'Nasceu na China como filosofia e como religião. As primeiras menções à meditação chinesa são de antes de 221 a.C. Muitas práticas de saúde e artes marciais da China beberam dele.',
    crencas: 'O Tao é o caminho e a origem de tudo, e muda sem parar. Viver bem é seguir esse fluxo. O wu wei é agir sem forçar e sem pressa contra a natureza das coisas.',
  },
  'yin-yang-e-cinco-fases-wuxing': {
    historia: 'São ideias da filosofia antiga da China, usadas para entender a natureza, a saúde, o calendário e o governo. No século VI chegaram também ao Japão.',
    crencas: 'Yin e yang são forças opostas que se completam: uma recolhe, a outra expande, e uma traz a semente da outra. As cinco fases são madeira, fogo, terra, metal e água. Elas são movimentos, que se geram e se contêm, e não substâncias paradas.',
  },
  'tai-chi': {
    historia: 'É uma arte marcial chinesa. A prática mais antiga bem documentada é de aldeias de Henan, no século XVII. Hoje, para a maioria, é exercício, descanso e esporte.',
    crencas: 'O movimento lento e contínuo junta corpo, respiração e atenção. Costuma ser chamado de meditação em movimento.',
  },
  'religiao-popular-chinesa': {
    historia: 'É a religião do dia a dia de muitos chineses, dentro e fora da China. Há cerca de mil anos já se misturava ao budismo, ao taoismo e ao confucionismo. O governo a trata como patrimônio cultural.',
    crencas: 'Honra espíritos, deuses do lugar e antepassados, com incenso, comida e festa. Os deuses podem ser da natureza ou gente que viveu e foi exemplo. A família de hoje e a de antes seguem ligadas.',
  },
  confucionismo: {
    historia: 'Vem de Confúcio, que viveu na China por volta de 500 a.C. É descrito como filosofia, religião ou modo de vida, e marcou o governo e a família em boa parte da Ásia.',
    crencas: 'A pessoa se cultiva e melhora o mundo a partir das suas relações. As virtudes são bondade, justiça, respeito aos ritos, sabedoria e sinceridade. Acima está o Céu, uma ordem moral.',
  },
  hinduismo: {
    historia: 'É um nome geral para muitas tradições da Índia, ligadas aos Vedas. Costuma ser chamado de a religião mais antiga ainda viva. Muitos preferem dizer Sanatana Dharma, a lei eterna.',
    crencas: 'O dharma é a ordem do mundo e o dever de cada um. A alma renasce, conforme o carma, até a libertação. O divino pode ser visto como um só ou em muitas formas, como Vishnu, Shiva e a Deusa. Há vários caminhos: devoção, ação, conhecimento e yoga.',
  },
  budismo: {
    historia: 'Nasceu na Índia com o Buda, que viveu entre os séculos VI e IV a.C. Espalhou-se pela Ásia e hoje tem cerca de 320 milhões de pessoas, em escolas diferentes.',
    crencas: 'A vida traz insatisfação, e o apego a alimenta. Há um caminho para despertar e se libertar, o caminho do meio, sem excesso nem castigo. Ética, meditação e sabedoria andam juntas.',
  },
  mantra: {
    historia: 'É um som, uma palavra ou uma frase sagrada. Aparece em textos muito antigos da Índia e está no hinduísmo, no budismo, no jainismo e no siquismo.',
    crencas: 'O som repetido com atenção ajudaria a mente e a aproximaria do divino. Om é tido no hinduísmo como o primeiro som. Alguns mantras são recebidos de um mestre.',
  },
  yantra: {
    historia: 'É um desenho geométrico, ligado sobretudo ao tantra. Usa-se em templos, em casa e na meditação.',
    crencas: 'Cada yantra se liga a uma divindade. Contemplar o desenho concentra a mente e serve de lugar para a presença divina.',
  },
  mudra: {
    historia: 'A palavra do sânscrito quer dizer selo ou gesto. Aparece no hinduísmo, no budismo e no jainismo, nas imagens sagradas, no yoga e na dança da Índia.',
    crencas: 'O gesto das mãos guarda um sentido, como proteção, ensino ou meditação. No yoga, também se diz que ele conduz a energia do corpo, o prana.',
  },
  pranayama: {
    historia: 'É a prática de respiração do yoga, citada em textos antigos da Índia. Nos Yoga Sutras de Patanjali, é um dos oito passos.',
    crencas: 'O prana é o sopro e a força de vida. Cuidar da respiração acalma a mente e prepara a meditação. Prender o ar e as técnicas fortes pedem professor. Aqui, só respiração suave.',
  },
  tantra: {
    historia: 'Desenvolveu-se na Índia a partir do meio do primeiro milênio, entre devotos de Shiva e da Deusa, e depois no budismo. A palavra também dá nome aos textos dessas tradições. No Ocidente foi muito reduzido a sexo, o que não conta a história toda.',
    crencas: 'O corpo é divino, e o mundo pode ser caminho para a libertação. Shiva e Shakti, consciência e força, se unem dentro da pessoa. Usa mantra, rito e meditação, com iniciação por um mestre.',
  },
  kundalini: {
    historia: 'É uma ideia do tantra da Índia, adotada pelo hatha yoga na Idade Média. No século XIX chegou ao Ocidente.',
    crencas: 'Uma energia divina feminina repousa na base da coluna, como uma serpente enrolada. A prática a despertaria e a faria subir. A tradição pede guia, e quem sentir angústia ou confusão deve parar e buscar ajuda.',
  },
  shaktipat: {
    historia: 'É a transmissão de energia espiritual no hinduísmo, de mestre para discípulo ou direto da divindade.',
    crencas: 'Pode vir por uma palavra, um olhar, um pensamento ou um toque. É graça: ninguém a força nem a provoca. Marca a entrada na família espiritual do mestre.',
  },
  vajrayana: {
    historia: 'É o budismo tântrico, surgido na Índia entre os séculos V e VII. Floresceu no Tibete e em regiões do Himalaia, e tem ramos no Japão.',
    crencas: 'Seria um caminho rápido para o despertar, em benefício de todos os seres. Usa mantra, mandala, visualização e ritos. O mestre e a iniciação são indispensáveis.',
  },
  'yoga-dos-sonhos': {
    historia: 'Faz parte das práticas avançadas do budismo tibetano e do Bön, passadas de mestre a discípulo.',
    crencas: 'A pessoa aprende a perceber que sonha e pratica dentro do sonho. Isso mostraria que a vida desperta também é passageira, e prepararia para a morte.',
  },
  bon: {
    historia: 'É a tradição religiosa própria do Tibete, com muitas semelhanças com o budismo tibetano. Estudiosos discutem a relação entre os dois, e veem nele também elementos mais antigos.',
    crencas: 'Busca o despertar, como o budismo, com textos, mestres e história próprios. Mantém ritos ligados aos espíritos do lugar e ao equilíbrio da vida.',
  },
  'talismas-taoistas-fulu': {
    historia: 'São símbolos e escritas feitos por sacerdotes taoistas. Inspiraram o ofuda do Japão e o bujeok da Coreia.',
    crencas: 'O desenho seria uma ordem ou um pedido ao mundo espiritual, para proteger e afastar o mal. Só quem foi preparado o escreve, e o sentido muitas vezes fica na escola.',
  },
  'alquimia-interna-neidan': {
    historia: 'É uma prática taoista que levou para dentro do corpo a linguagem da alquimia de laboratório. Usa também as cinco fases.',
    crencas: 'O corpo é o caldeirão. Nele se cultivam os três tesouros: jing, a essência; qi, o sopro; e shen, o espírito. O fim é voltar à unidade do Tao. Pede mestre.',
  },
  qigong: {
    historia: 'Tem raízes na medicina, na filosofia e nas artes marciais da China. É praticado no mundo todo como exercício, descanso e meditação.',
    crencas: 'O qi é a força de vida. Postura, movimento lento, respiração e mente calma ajudariam a cultivá-lo e equilibrá-lo.',
  },
  'feng-shui': {
    historia: 'O nome quer dizer vento e água. Nasceu na China antiga, para escolher o lugar e a direção de casas, templos e túmulos. No Ocidente virou, muitas vezes, dica de decoração.',
    crencas: 'O qi corre pela paisagem e pelas construções. O bom lugar deixa essa força circular e traz harmonia. Não há prova científica do efeito.',
  },
  reiki: {
    historia: 'Foi criado no Japão, nos anos 1920, por Mikao Usui. Não há prova de que essa energia exista, e o Reiki é considerado pseudociência.',
    crencas: 'Uma energia universal passaria pelas mãos de quem aplica, para dar equilíbrio. Muita gente o procura para relaxar. Não descobre nem trata doença.',
  },
  'xintoismo-omamori-e-ofuda': {
    historia: 'É a religião própria do Japão, que conviveu por séculos com o budismo. Os santuários públicos são os jinja, e muitas casas têm um pequeno altar, o kamidana. O omamori se encontra em santuários e templos, para qualquer pessoa.',
    crencas: 'Os kami vivem em tudo: montanhas, árvores, vento, antepassados. Pureza e gratidão mantêm a harmonia com eles. O omamori acompanha a pessoa, e o ofuda protege a casa.',
  },
  onmyodo: {
    historia: 'É o caminho do yin e do yang no Japão. Em 701, a corte criou cargos para os onmyōji, que cuidavam de calendário, astronomia e adivinhação.',
    crencas: 'Data, hora e direção têm boa ou má influência. Conhecê-las ajuda a escolher o momento e a evitar o azar. Junta as cinco fases, o taoismo, o budismo e o xintoísmo.',
  },
  'kuji-in': {
    historia: 'São nove sílabas com gestos das mãos. Estudiosos apontam origem taoista, e não budista. Entrou nas práticas de montanha do Japão, no Shugendō.',
    crencas: 'As nove sílabas são rin, pyō, tō, sha, kai, jin, retsu, zai e zen. Juntas, dariam proteção e foco. É mais comum entre leigos do que nas escolas budistas tradicionais.',
  },
  shugendo: {
    historia: 'Nasceu no Japão a partir do século VII, do encontro do budismo esotérico com o culto às montanhas, o xintoísmo e o taoismo. Quem pratica é chamado de yamabushi.',
    crencas: 'A montanha é sagrada e ensina. Caminhada longa, esforço e rito levam ao despertar e dão força para ajudar os outros. As práticas duras se fazem com o grupo e quem guia.',
  },
  'sak-yant': {
    historia: 'É a tatuagem sagrada do Sudeste Asiático, com origem ligada ao Império Khmer, por volta do século IX. É comum na Tailândia, no Camboja e no Laos.',
    crencas: 'O desenho, feito por um monge ou mestre com oração, daria proteção e força. Quem recebe assume regras e tabus, como não comer certos alimentos, e a força duraria enquanto eles forem cumpridos.',
  },
  'puja-e-homa': {
    historia: 'A puja é o culto de devoção do hinduísmo, em casa ou no templo. O homa é o rito do fogo, vindo da religião védica e adotado também por budistas e jainistas.',
    crencas: 'Na puja se oferecem luz, flor, água ou comida, e o encontro é de olhar: a pessoa vê a divindade e é vista por ela. No homa, a oferenda vai ao fogo, com um sacerdote.',
  },
  aghori: {
    historia: 'É uma pequena ordem de ascetas devotos de Shiva, do norte da Índia. São herdeiros de um grupo medieval, os Kapalika.',
    crencas: 'Shiva está em tudo, então nada seria impuro. Por isso vivem perto de lugares de cremação e quebram tabus ligados à morte. É caminho de poucos, e o app só conta que existe.',
  },
  'budismo-zen-vipassana-metta': {
    historia: 'O zen nasceu na China, com o nome de chan, e seguiu para Coreia, Vietnã e Japão. A vipassana é a meditação da visão clara, forte na tradição theravada. A metta vem de textos antigos da Índia.',
    crencas: 'No zen, sentar em silêncio já mostra a natureza desperta. Na vipassana, observa-se que tudo muda, que o apego dói e que não há um eu fixo. Na metta, deseja-se o bem a si e a todos.',
  },
  'siquismo-e-jainismo': {
    historia: 'O siquismo nasceu no Punjab, no fim do século XV, com o Guru Nanak. Depois de dez gurus, o livro sagrado passou a ser o guia. O jainismo é bem mais antigo e segue 24 mestres, os tirthankaras.',
    crencas: 'Os siques creem num só criador, na igualdade de todos, no serviço e no trabalho honesto. Os jainistas põem a não violência acima de tudo, com qualquer ser vivo. Para eles, a verdade tem muitos lados, e ninguém a vê inteira.',
  },
  ayurveda: {
    historia: 'É um sistema de cuidado da Índia, com mais de dois mil anos, ainda muito usado lá e no Nepal. A ciência considera a teoria pseudociência. Alguns preparados podem conter metais tóxicos.',
    crencas: 'A saúde é equilíbrio entre corpo, mente e ambiente. Alimentação, óleo, massagem, ervas e rotina ajudariam a mantê-lo. Fale com um médico antes de tomar qualquer preparado.',
  },
  tummo: {
    historia: 'É uma prática do budismo tibetano, ligada aos Seis Dharmas de Naropa. Tummo é também o nome de uma deusa do calor.',
    crencas: 'O calor interior ajudaria a energia a entrar no canal central e abriria a mente. Exige prender a respiração e preparo longo, então só se faz com mestre. O app não ensina.',
  },
  'johrei-igreja-messianica': {
    historia: 'A Igreja Messiânica Mundial foi fundada no Japão, em 1935, por Mokiti Okada, chamado de Meishu-Sama.',
    crencas: 'O johrei é a luz de Deus passada pela mão, para purificar o espírito. O ideal é um mundo de verdade, bem e beleza, sem doença, miséria nem conflito. Não substitui tratamento de saúde.',
  },
  'seicho-no-ie': {
    historia: 'Foi fundada no Japão, em 1930, por Masaharu Taniguchi. O nome quer dizer casa do crescimento. O Brasil é um dos países onde mais cresceu.',
    crencas: 'A imagem verdadeira de cada pessoa, o Jissô, é perfeita e filha de Deus. Agradecer à família, aos antepassados e à natureza faz essa imagem aparecer. Vê uma mesma essência em todas as religiões.',
  },
  'soka-gakkai': {
    historia: 'Foi criada no Japão, em 1930, pelos educadores Makiguchi e Toda. Segue o monge Nichiren, do século XIII. Daisaku Ikeda, terceiro presidente, foi o nome mais conhecido. Algumas escolas budistas não a reconhecem.',
    crencas: 'O Sutra do Lótus é o ensino maior. Recitar Nam-myoho-renge-kyo desperta a força que já está na pessoa. Mudar a si é o começo de mudar o mundo.',
  },
  'tenrikyo-mahikari-e-perfect-liberty': {
    historia: 'São três religiões novas do Japão. A Tenrikyo nasceu no século XIX, com Miki Nakayama. A Perfect Liberty é de 1924, de Tokuharu Miki. A Mahikari é de 1959, de Yoshikazu Okada.',
    crencas: 'Na Tenrikyo, Deus quer que as pessoas vivam com alegria e se ajudem. A Perfect Liberty busca a paz no mundo. Na Mahikari, a luz verdadeira passa pela palma da mão.',
  },
  'hare-krishna': {
    historia: 'A ISKCON foi fundada em Nova York, em 1966, por Prabhupada. Vem de uma tradição da Índia muito mais antiga, de devoção a Krishna.',
    crencas: 'Krishna é o Ser Supremo, e servi-lo com amor é o caminho. Canta-se o mantra Hare Krishna, estuda-se a Bhagavad Gita e se oferece o alimento antes de comer.',
  },
  'meditacao-transcendental-e-brahma-kumaris': {
    historia: 'A Meditação Transcendental foi ensinada por Maharishi Mahesh Yogi a partir dos anos 1950, em cursos pagos. A Brahma Kumaris nasceu nos anos 1930, onde hoje é o Paquistão, e é dirigida sobretudo por mulheres.',
    crencas: 'Na primeira, repete-se um mantra em silêncio duas vezes por dia, para descansar a mente. Na segunda, a pessoa se reconhece como alma, além de raça, país e gênero, e medita para lembrar disso.',
  },
  'falun-gong': {
    historia: 'Foi criado na China por Li Hongzhi, em 1992, na onda de interesse pelo qigong. É proibido e perseguido na China desde 1999. A promessa de curar doenças sem médico é perigosa.',
    crencas: 'Junta exercícios lentos, meditação e conduta moral, com ideias budistas e taoistas. O nome fala da Roda da Lei. O seu livro central é o Zhuan Falun.',
  },
  'caodaismo-e-ao-mau': {
    historia: 'As duas são do Vietnã. O caodaísmo foi estabelecido em Tây Ninh, em 1926. O Đạo Mẫu é o culto às deusas mães, organizado no século XVI a partir da religião popular.',
    crencas: 'O caodaísmo crê num só Deus e une ideias do confucionismo, do taoismo, do budismo e do catolicismo, com oração, não violência e comida vegetariana. No Đạo Mẫu, as mães divinas protegem, e os espíritos se manifestam em rito com música.',
  },
  'nats-de-mianmar': {
    historia: 'É o culto aos espíritos em Mianmar, ao lado do budismo. O rei Anawrahta organizou a lista dos 37 grandes nats.',
    crencas: 'Muitos nats foram pessoas que morreram de forma violenta. Outros são espíritos da água, das árvores e dos lugares. Recebem oferendas para que protejam e não façam mal.',
  },
};
