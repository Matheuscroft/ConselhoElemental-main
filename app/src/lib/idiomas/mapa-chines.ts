/**
 * Mapa do chinês mandarim, em caracteres simplificados (ADR-012). RASCUNHO de 10/12/2026, ainda sem revisão de quem
 * domina o idioma.
 *
 * Os níveis são os do HSK de nove níveis. A gramática de 1 a 6 foi comparada com as listas do site Mandarin Temple, que
 * diz seguir o programa do HSK 3.0 de novembro de 2025; o programa oficial não foi conferido. O 7-9, o vocabulário, a
 * escrita, a pronúncia e as situações são proposta do app. Nos primeiros níveis o exemplo traz o pinyin.
 */
import type { MapaDeIdioma, NivelDe, Topico, Trilha } from './mapa';

type Nivel = NivelDe<'hsk'>;
type Linha = [id: string, nome: string, resumo: string, exemplo: string, conferir?: string];
const bloco = (trilha: Trilha, nivel: Nivel, linhas: Linha[]): Topico<'hsk'>[] =>
  linhas.map(([id, nome, resumo, exemplo, conferir]) => ({ id: `zh-${id}`, trilha, nivel, nome, resumo, exemplo, ...(conferir ? { conferir } : {}) }));

export const MAPA_CHINES: MapaDeIdioma<'hsk'> = {
  idioma: 'zh',
  nome: 'Chinês',
  escala: 'hsk',
  situacao: 'rascunho',
  topicos: [
    // Gramática
    ...bloco('gramatica', '1', [
      ['shi', '是', 'Ser, entre dois nomes', '我是学生。(Wǒ shì xuésheng.)'],
      ['adjetivo-predicado', '很 + adjetivo', 'O adjetivo sem verbo ser', '她很高。(Tā hěn gāo.)'],
      ['de-posse', '的', 'Posse e descrição', '我的书 (wǒ de shū)'],
      ['perguntas', '吗、呢、吧', 'Perguntar e suavizar', '你好吗？(Nǐ hǎo ma?)'],
      ['palavras-interrogativas', '什么、谁、哪儿、几、多少', 'Perguntar sem mudar a ordem', '你去哪儿？(Nǐ qù nǎr?)'],
      ['negacao', '不 e 没', 'Negar o presente e o passado', '我没有钱。(Wǒ méiyǒu qián.)'],
      ['classificadores', '个、本、口、块', 'A palavra que acompanha o número', '三本书 (sān běn shū)'],
      ['modais', '会、能、可以、想、要', 'Saber, poder e querer', '我会说一点儿中文。(Wǒ huì shuō yìdiǎnr Zhōngwén.)'],
      ['zai', '在 + lugar', 'Onde se faz', '我在家吃饭。(Wǒ zài jiā chīfàn.)'],
      ['zhengzai', '在、正在 + verbo', 'O que está acontecendo', '他正在睡觉。(Tā zhèngzài shuìjiào.)'],
      ['le', '了', 'Ação concluída e situação nova', '下雨了。(Xià yǔ le.)'],
      ['ye-dou', '也、都、还', 'Também, todos e ainda', '我们都喜欢。(Wǒmen dōu xǐhuan.)'],
    ]),
    ...bloco('gramatica', '2', [
      ['bi', 'A 比 B', 'Comparar', '今天比昨天热。(Jīntiān bǐ zuótiān rè.)'],
      ['guo', '动词 + 过', 'Já ter feito', '我去过北京。(Wǒ qùguo Běijīng.)'],
      ['zhe', '动词 + 着', 'Estado que continua', '门开着。(Mén kāizhe.)'],
      ['de-complemento', '得', 'Dizer como a ação saiu', '他说得很好。(Tā shuō de hěn hǎo.)'],
      ['di', '地', 'Transformar em advérbio', '高兴地说 (gāoxìng de shuō)'],
      ['reduplicacao', '动词重叠', 'Fazer um pouco', '看一看 (kàn yi kàn)'],
      ['preposicoes', '从、到、往、给、跟', 'De, até, rumo a, para e com', '从这儿往前走。(Cóng zhèr wǎng qián zǒu.)'],
      ['bie', '别', 'Pedir para não fazer', '别担心。(Bié dānxīn.)'],
      ['kuaiyao', '快要……了', 'Está para acontecer', '快要下课了。(Kuàiyào xiàkè le.)'],
      ['causa', '因为……所以', 'Porque e por isso', '因为累，所以没去。(Yīnwèi lèi, suǒyǐ méi qù.)'],
      ['shi-de', '是……的', 'Destacar quando, onde ou como', '我是坐车来的。(Wǒ shì zuò chē lái de.)'],
    ]),
    ...bloco('gramatica', '3', [
      ['ba', '把字句', 'Dizer o que se faz com o objeto', '请把门关上。(Qǐng bǎ mén guānshang.)'],
      ['bei', '被字句', 'Voz passiva', '杯子被我打破了。'],
      ['resultado', '结果补语', 'O resultado grudado no verbo', '我听懂了。'],
      ['yibian', '一边……一边', 'Duas ações ao mesmo tempo', '一边走一边说'],
      ['yueyue', '越来越、越……越', 'Cada vez mais', '天气越来越冷。'],
      ['ruguo', '如果……就、……的话', 'Se', '如果有空，就来吧。'],
      ['zhiyao-zhiyou', '只要……就、只有……才', 'Basta que, e só se', '只有努力才行。'],
      ['budan', '不但……而且', 'Não só, mas também', '不但便宜，而且好。'],
      ['cai-jiu', '才 e 就', 'Tarde demais ou cedo', '八点才起床。'],
      ['weile', '为了、关于、根据', 'Para, sobre e conforme', '为了健康'],
    ]),
    ...bloco('gramatica', '4', [
      ['lian-dou', '连……都', 'Até mesmo', '连孩子都知道。'],
      ['que-queshi', '却、不过', 'Mas, porém', '他很忙，却来了。'],
      ['jiran', '既然……就', 'Já que', '既然来了，就坐吧。'],
      ['youyu', '由于、因此', 'Causa e consequência, formais', '由于天气原因'],
      ['suizhe', '随着', 'À medida que', '随着经济发展'],
      ['duiyu', '对于、按照、作为', 'Quanto a, segundo e como', '按照规定'],
      ['jingran', '竟然、到底、千万', 'Surpresa, insistência e alerta', '千万别忘了。'],
      ['laibuji', '来得及、来不及', 'Dar ou não dar tempo', '来不及了。'],
    ]),
    ...bloco('gramatica', '5', [
      ['yidan', '一旦……就', 'Uma vez que acontecer', '一旦决定，就不改。'],
      ['bijing', '毕竟、反正、简直', 'Dar o tom da frase', '毕竟他还小。'],
      ['ping', '凭、据、依据', 'Com base em', '据说他搬家了。'],
      ['conger', '从而、可见、总之', 'Concluir num texto', '可见问题不小。'],
      ['youzucheng', '由……组成', 'Do que é feito', '由三部分组成'],
      ['yilai', '自……以来', 'Desde então', '改革以来'],
    ]),
    ...bloco('gramatica', '6', [
      ['suo-de', '所 + 动词 + 的', 'Aquilo que', '我所知道的'],
      ['zhiyu', '至于、除……之外', 'Quanto a, e além de', '至于价格，再说吧。'],
      ['weibi', '未必、不料', 'Nem sempre, e de repente', '贵的未必好。'],
      ['sufixos', '—化、—式、—型、—性', 'Formar palavras com sufixos', '现代化'],
      ['yehao', 'A 也好，B 也好', 'Seja um, seja outro', '去也好，不去也好。'],
    ]),
    ...bloco('gramatica', '7-9', [
      ['wenyan', '书面语与文言成分', 'Restos do chinês clássico no texto formal', '之、其、则'],
      ['retorica', '反问与修辞', 'Perguntas retóricas e figuras', '难道不是吗？'],
      ['registre', '语体转换', 'A mesma ideia em tons diferentes', '恳请您谅解 / 不好意思啊'],
    ]),
    // Vocabulário
    ...bloco('vocabulario', '1', [
      ['v-saudacoes', '问候', 'Cumprimentos', '你好，再见'],
      ['v-numeros', '数字和时间', 'Números, datas e horas', '三点一刻'],
      ['v-familia', '家人', 'Família', '爸爸、妹妹'],
    ]),
    ...bloco('vocabulario', '2', [
      ['v-comida', '饮食', 'Comida e restaurante', '米饭、服务员'],
      ['v-compras', '购物', 'Compras e pagamento', '便宜、扫码'],
      ['v-cidade', '交通', 'Transporte e cidade', '地铁、路口'],
    ]),
    ...bloco('vocabulario', '3', [
      ['v-saude', '健康', 'Corpo e sintomas', '发烧、医院'],
      ['v-trabalho', '工作和学习', 'Trabalho e estudo', '会议、成绩'],
      ['v-separaveis', '离合词', 'Verbos que se abrem ao meio', '见面、见个面'],
    ]),
    ...bloco('vocabulario', '4', [
      ['v-sentimentos', '情绪和性格', 'Emoções e jeito de ser', '紧张、幽默'],
      ['v-internet', '网络', 'Aplicativos e redes', '下载、点赞'],
      ['v-compostos', '构词法', 'Entender a palavra pelas partes', '电脑、电话、电影'],
    ]),
    ...bloco('vocabulario', '5', [
      ['v-sociedade', '社会和经济', 'Notícias e economia', '房价、消费'],
      ['v-chengyu', '成语', 'Expressões de quatro caracteres', '马马虎虎'],
    ]),
    ...bloco('vocabulario', '6', [
      ['v-academico', '书面词汇', 'Artigo e relatório', '显著、实施'],
      ['v-sinonimos', '近义词', 'Palavras próximas com uso diferente', '帮助、帮忙'],
    ]),
    ...bloco('vocabulario', '7-9', [
      ['v-proverbios', '俗语和典故', 'Ditados e alusões', '塞翁失马'],
      ['v-regional', '方言词和流行语', 'Regionalismos e gíria', '给力'],
    ]),
    // Escrita
    ...bloco('escrita', '1', [
      ['e-pinyin', '拼音', 'A escrita em letras latinas', 'nǐ hǎo'],
      ['e-tracos', '笔画和笔顺', 'Os traços e a ordem deles', '一、十、人'],
      ['e-caracteres-um', '汉字：第一批', 'Os primeiros caracteres', '我、你、好、中'],
    ]),
    ...bloco('escrita', '2', [
      ['e-radicais', '部首', 'As partes que dão pista do sentido', '氵、口、亻'],
      ['e-digitar', '拼音输入', 'Digitar em chinês pelo pinyin', 'zhongwen → 中文'],
    ]),
    ...bloco('escrita', '3', [
      ['e-fonetico', '形声字', 'Uma parte dá o sentido, outra o som', '妈、吗、码'],
      ['e-caracteres-tres', '汉字：初等', 'Fechar os caracteres do nível elementar', '需、愿'],
    ]),
    ...bloco('escrita', '4', [
      ['e-pontuacao', '标点', 'A pontuação chinesa', '。、《》'],
      ['e-parecidos', '形近字', 'Caracteres que se confundem', '己、已'],
    ]),
    ...bloco('escrita', '5', [
      ['e-redacao', '写短文', 'Contar e opinar por escrito', '首先……其次'],
    ]),
    ...bloco('escrita', '6', [
      ['e-tradicional', '繁体字', 'Reconhecer a forma tradicional', '学 e 學'],
    ]),
    ...bloco('escrita', '7-9', [
      ['e-estilo', '公文与论文写作', 'Documento oficial e artigo', '特此通知'],
    ]),
    // Pronúncia, pensada para quem fala português do Brasil
    ...bloco('pronuncia', '1', [
      ['p-tons', '四声和轻声', 'Os quatro tons e o neutro', 'mā má mǎ mà'],
      ['p-aspiradas', '送气音', 'A diferença é o sopro, não a voz', 'b e p, d e t'],
      ['p-retroflexas', 'zh ch sh r e j q x', 'Os dois grupos de chiado', 'shī e xī'],
      ['p-u-trema', 'ü', 'O u com bico', 'lǜ e lù'],
    ]),
    ...bloco('pronuncia', '2', [
      ['p-mudanca-tom', '变调', 'Tons que mudam em sequência', 'nǐ hǎo soa ní hǎo'],
      ['p-n-ng', '-n e -ng', 'Fechar o nasal no lugar certo', 'fàn e fàng'],
    ]),
    ...bloco('pronuncia', '3', [
      ['p-erhua', '儿化', 'O r no fim de certas palavras', '哪儿 (nǎr)'],
      ['p-frase', '语调', 'A melodia da frase sem perder os tons', '你来吗？'],
    ]),
    ...bloco('pronuncia', '4', [
      ['p-sotaques', '各地口音', 'Sotaques do sul e do norte', 'shi soando si'],
    ]),
    // Situações
    ...bloco('situacoes', '1', [
      ['s-apresentar', 'Me apresentar', 'Dizer quem é e de onde vem', '我是巴西人。'],
      ['s-comprar', 'Comprar e perguntar o preço', 'Loja e mercado', '这个多少钱？'],
      ['s-repetir', 'Pedir para repetir', 'Dizer que não entendeu', '请再说一遍。'],
    ]),
    ...bloco('situacoes', '2', [
      ['s-pedir-comida', 'Pedir comida e bebida', 'Restaurante e conta', '服务员，买单。'],
      ['s-direcoes', 'Pedir e dar direções', 'Metrô e rua', '地铁站怎么走？'],
    ]),
    ...bloco('situacoes', '3', [
      ['s-medico', 'Explicar um sintoma', 'Médico e farmácia', '我嗓子疼。'],
      ['s-convite', 'Combinar um programa', 'Convidar, aceitar e recusar', '周末有空吗？'],
    ]),
    ...bloco('situacoes', '4', [
      ['s-historia', 'Contar o que aconteceu', 'Em ordem, com reações', '你猜怎么了？'],
      ['s-telefone', 'Falar ao telefone e por mensagem de voz', 'Sem ver quem fala', '喂，哪位？'],
    ]),
    ...bloco('situacoes', '5', [
      ['s-entrevista', 'Entrevista de emprego', 'Falar da experiência', '我之前负责……'],
      ['s-serie', 'Acompanhar série', 'Fala em velocidade normal', '不会吧！'],
    ]),
    ...bloco('situacoes', '6', [
      ['s-reuniao', 'Reunião e negociação', 'Propor e discordar com tato', '我有一点不同的看法。'],
      ['s-noticias', 'Acompanhar o noticiário', 'Entender sem apoio', '据新华社报道'],
    ]),
    ...bloco('situacoes', '7-9', [
      ['s-literatura', 'Ler literatura no original', 'Estilo e o que fica nas entrelinhas', '言外之意'],
      ['s-mediar', 'Resumir e mediar', 'Explicar a alguém o que outros disseram', '他的意思是……'],
    ]),
  ],
};
