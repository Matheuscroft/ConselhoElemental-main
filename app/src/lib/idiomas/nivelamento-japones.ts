/**
 * Perguntas do nivelamento de japonês (ADR-012). RASCUNHO de 15/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Cinco blocos de doze perguntas, do N5 ao N1 (o teste sorteia seis de cada bloco, então refazer traz perguntas novas),
 * cada uma ligada a um tópico do mapa. Além de gramática e vocabulário, entram perguntas de escrita (ler os caracteres),
 * sempre em múltipla escolha. Alternativas no próprio alfabeto; a leitura em rōmaji fica só na explicação.
 * Critério: uma só resposta correta, e as erradas são erros que quem aprende costuma cometer.
 * No N1 o mapa tem poucos tópicos medidos, então alguns aparecem duas vezes.
 */
import { montarBanco, type BlocosDePerguntas } from './nivelamento-banco';

const BLOCOS: BlocosDePerguntas = [
  ['N5', [
    ['wa-ga', "これ___ わたしの本です。", "は", ["を", "に", "で"], "Para apresentar o tema da frase, usa-se は (lido wa): これは わたしの本です, isto é o meu livro."],
    ['wo-ni-de', "図書館___ 本を読みます。", "で", ["を", "が", "へ"], "O lugar onde a ação acontece leva で: toshokan de hon o yomimasu, leio livros na biblioteca."],
    ['arimasu-imasu', "あの机の上に本が___。", "あります", ["います", "です", "ります"], "Para coisas sem vida usa-se あります (arimasu). います é para pessoas e animais."],
    ['masu', "きのう、テレビを___。", "見ました", ["見ます", "見ません", "見ましょう"], "Kinō (ontem) pede o passado: mimashita, vi."],
    ['adjetivos', "庭のこの花は___です。", "きれい", ["きれいい", "きれいな", "きれいの"], "Kirei é um adjetivo な. Antes de です fica sem な: kirei desu."],
    ['te-kudasai', "ちょっと、ここで___ください。", "待って", ["待ち", "待つ", "待った"], "O pedido é a forma て do verbo + ください: matte kudasai, espere, por favor."],
    ['tai', "のどがかわきました。水が___です。", "飲みたい", ["飲みます", "飲んだ", "飲む"], "Para dizer que quer fazer algo, usa-se a raiz + たい: nomitai, quero beber."],
    ['v-numeros', "「ひとつ、ふたつ、___」", "みっつ", ["さんつ", "みつつ", "さんこ"], "A contagem tradicional é hitotsu, futatsu, mittsu (みっつ), e assim por diante."],
    ['v-familia', "お母さんの姉は わたしの___です。", "おばさん", ["おじさん", "おばあさん", "いもうと"], "A irmã mais velha da mãe é obasan, tia. Ojisan é tio e obāsan é avó."],
    ['e-hiragana', "Qual é a escrita em hiragana de sakura (cerejeira)?", "さくら", ["さくる", "ざくら", "さぐら"], "Sa-ku-ra se escreve さくら. Os outros trocam um som ou um traço."],
    ['e-katakana', "「コーヒー」はどんな意味?", "café", ["chá", "leite", "suco"], "コーヒー (kōhī) vem do inglês coffee e escreve-se em katakana, como as palavras estrangeiras."],
    ['e-kanji-um', "「山」という漢字の読み方は?", "やま", ["かわ", "うみ", "き"], "山 é yama, montanha. Kawa é rio (川), umi é mar (海) e ki é árvore (木)."],
  ]],
  ['N4', [
    ['potencial', "わたしは日本語が___。", "話せます", ["話します", "話しました", "話しましょう"], "Para dizer que consegue, usa-se a forma potencial: hanasemasu, consigo falar."],
    ['dar-receber', "友達が わたしに本を___。", "貸してくれました", ["貸してもらいました", "貸してあげました", "貸してください"], "Quando outra pessoa faz algo por mim, usa-se てくれる: kashite kuremashita. てあげる é quando eu faço."],
    ['condicionais', "もし時間が___、いっしょに行きましょう。", "あったら", ["あるで", "ありたら", "あるたら"], "A condição com たら forma-se com o passado: attara, se houver tempo."],
    ['te-shimau', "昨日、宿題を忘れて___。", "しまいました", ["あげました", "みました", "おきました"], "てしまう marca algo que acabou mal ou por completo: wasurete shimaimashita, acabei esquecendo."],
    ['passiva', "わたしは先生に___。", "ほめられました", ["ほめました", "ほめさせました", "ほめてくれました"], "Quem recebe a ação, eu, fica na passiva: homeraremashita, fui elogiado pelo professor."],
    ['nagara', "音楽を聞き___勉強します。", "ながら", ["ために", "ばかり", "ながす"], "Duas ações ao mesmo tempo: raiz + ながら, kikinagara, ouvindo."],
    ['yasui-nikui', "この字は小さくて___です。", "読みにくい", ["読みやすい", "読みすぎる", "読みたい"], "Nikui indica dificuldade: yominikui, difícil de ler. Yasui é o contrário."],
    ['ka-douka', "彼が来る___、わかりません。", "かどうか", ["ために", "ながら", "ように"], "Para uma pergunta de sim ou não dentro da frase, usa-se かどうか: se ele virá ou não."],
    ['v-cidade', "「交差点」はどういう意味?", "cruzamento", ["ponte", "semáforo", "calçada"], "交差点 (kōsaten) é o cruzamento. O semáforo é 信号 (shingō)."],
    ['v-keigo-basico', "先生にお礼を言うとき、いちばん丁寧なのはどれ?", "ありがとうございます", ["ありがとうだよ", "ありがとな", "サンキュー"], "Com um professor usa-se a forma educada: arigatō gozaimasu. As outras são informais."],
    ['e-leituras', "「富士山」の「山」の「さん」は、どんな読み方?", "音読み", ["訓読み", "当て字", "送り仮名"], "Sa-n é a leitura chinesa (on'yomi). A japonesa (kun'yomi) é yama."],
    ['e-kanji-dois', "「会社」という言葉の読み方は?", "かいしゃ", ["かいしょ", "がいしゃ", "かいじゃ"], "会社 é kaisha, empresa."],
  ]],
  ['N3', [
    ['you-ni-naru', "毎日練習したので、泳げる___なりました。", "ように", ["ことに", "ために", "ばかりに"], "ようになる indica uma mudança gradual: oyogeru yō ni narimashita, passei a conseguir nadar."],
    ['koto-naru', "来月、大阪に引っ越す___なりました。", "ことに", ["ように", "ために", "そうに"], "ことになる indica algo que ficou decidido, sem foco em quem decidiu: hikkosu koto ni narimashita."],
    ['rashii-ppoi', "ニュースによると、明日は雪が降る___。", "らしい", ["っぽい", "がち", "ほど"], "らしい marca uma informação ouvida de fora: furu rashii, parece que vai nevar."],
    ['ba-hodo', "勉強すれば___、おもしろくなります。", "するほど", ["するのに", "するまで", "するなら"], "A estrutura é ば + o mesmo verbo + ほど: benkyō sureba suru hodo, quanto mais estuda."],
    ['ni-yotte', "天気予報___、明日は雨だそうです。", "によると", ["によって", "について", "にとって"], "によると indica a fonte da informação: tenki yohō ni yoru to, segundo a previsão."],
    ['okage-sei', "先生の___、試験に合格できました。", "おかげで", ["せいで", "ばかりに", "くせに"], "おかげで agradece uma causa positiva. せいで aponta culpa."],
    ['sae', "お金___あれば、何でも買えます。", "さえ", ["まで", "ほど", "ばかり"], "さえ ～ば quer dizer bastaria: okane sae areba, bastando dinheiro."],
    ['mama', "窓を開けた___、出かけてしまいました。", "まま", ["ところ", "ばかり", "ながら"], "まま indica que o estado ficou como estava: aketa mama, deixando a janela aberta."],
    ['v-onomatopeia', "雨が___降っている。", "しとしと", ["ぺらぺら", "ぴかぴか", "ぐるぐる"], "Shitoshito é o som da chuva fina e contínua. Perapera é fluência, pikapika é brilho e guruguru é girar."],
    ['v-keigo', "Qual é o verbo honorífico de 食べる, para o presidente da empresa?", "召し上がる", ["いただく", "頂戴する", "食う"], "Meshiagaru é o sonkeigo (honorífico) de comer. Itadaku é humilde, e 食う é grosseiro."],
    ['e-kanji-tres', "「経験」という言葉の読み方は?", "けいけん", ["けんけい", "きょうけん", "けいげん"], "経験 é keiken, experiência."],
    ['e-furigana', "「あたらしい」を漢字で書くと?", "新しい", ["新い", "新らしい", "新しいい"], "O okurigana de 新しい é しい. 新らしい é um erro frequente."],
  ]],
  ['N2', [
    ['uchi-ni', "若い___、いろいろな経験をしたほうがいい。", "うちに", ["あとで", "ながら", "ために"], "うちに quer dizer enquanto ainda dá: wakai uchi ni, enquanto é jovem."],
    ['ijou-karaniwa', "引き受けた___、最後までやります。", "以上は", ["からといって", "くせに", "あげく"], "以上は indica uma obrigação que decorre de uma decisão: já que aceitei, farei até o fim."],
    ['osore', "台風が近づいていて、大きな被害が出る___。", "おそれがある", ["はずがない", "に決まっている", "ことになっている"], "おそれがある expressa o risco de algo ruim: há o perigo de grandes danos."],
    ['kaneru', "お客様のご要望には、お応え___ます。", "しかね", ["しがち", "しやすい", "しにく"], "かねる quer dizer não conseguir: okotae shikanemasu, não podemos atender (polido)."],
    ['kara-to-itte', "高い___、いい商品とは限らない。", "からといって", ["からには", "ために", "くせに"], "からといって nega a conclusão óbvia: só porque é caro, não quer dizer que seja bom."],
    ['kuse-ni', "知っている___、教えてくれない。", "くせに", ["おかげで", "ために", "うちに"], "くせに reprova a contradição: ainda que saiba, não me diz."],
    ['ageku', "さんざん悩んだ___、会社を辞めることにした。", "あげく", ["うえで", "かわりに", "ままで"], "あげく indica o resultado, em geral ruim, de um longo esforço: depois de muito sofrer."],
    ['gatai-gachi', "彼は約束を忘れ___だ。", "がち", ["がたい", "かねる", "べき"], "がち marca uma tendência: wasuregachi, costuma esquecer."],
    ['v-compostos', "「見逃す」はどういう意味?", "deixar passar sem ver, ou fingir que não viu", ["ver de longe", "olhar de novo", "ver de perto"], "見逃す (minogasu) é perder algo por não ver, ou deixar passar de propósito."],
    ['v-idiomaticas', "「耳が痛い」はどういう意味?", "ouvir algo verdadeiro que incomoda", ["ter dor de ouvido", "ouvir muito bem", "não ouvir nada"], "耳が痛い (mimi ga itai) é quando a crítica é justa e dói ouvir."],
    ['e-kanji-quatro', "「貿易」という言葉の読み方は?", "ぼうえき", ["ぼうやく", "ぼえき", "むえき"], "貿易 é bōeki, comércio exterior."],
    ['e-homofonos', "彼は日本文化に___がある。(interesse)", "関心", ["感心", "歓心", "完心"], "Kanshin 関心 é interesse. 感心 é admiração, e 歓心 é favor, como em ganhar a simpatia."],
  ]],
  ['N1', [
    ['formas-literarias', "「鬼のごとく怒る」の「ごとく」に近いのは?", "ように", ["ために", "ばかりに", "くせに"], "ごとく é a forma literária de ように: oni no gotoku, como um demônio."],
    ['formas-literarias', "「入るべからず」はどういう意味?", "Proibido entrar", ["Pode entrar", "Entre depressa", "Entrada gratuita"], "べからず é a proibição literária, comum em avisos: hairu bekarazu, não se deve entrar."],
    ['to-aimatte', "実力と運が___、優勝できた。", "相まって", ["伴って", "兼ねて", "限って"], "Aimatte, na forma と相まって, indica dois fatores que se somam: a habilidade e a sorte juntas."],
    ['nai-dewa', "彼女の優しさに、感動を禁じ___。", "得ない", ["得る", "得た", "得ず"], "禁じ得ない (kinjienai) é uma expressão fixa: não conseguir conter a emoção."],
    ['ya-inaya', "家に着く___、電話が鳴った。", "や否や", ["からには", "ものの", "かたわら"], "や否や indica algo que acontece assim que outra ação acaba: tsuku ya inaya."],
    ['keigo-avancado', "「見る」の謙譲語(あなたが目上の人の物を見る)は?", "拝見する", ["ご覧になる", "見られる", "見てくださる"], "Haiken suru é o kenjōgo, a forma humilde. Go-ran ni naru eleva o outro."],
    ['v-quatro-kanji', "「一石二鳥」はどういう意味?", "matar dois coelhos com uma cajadada", ["perder tudo de uma vez", "esperar sem agir", "fazer algo em vão"], "Isseki nichō, um golpe, dois pássaros: obter dois benefícios com uma só ação."],
    ['v-quatro-kanji', "「十人十色」はどういう意味?", "cada pessoa é diferente", ["dez pessoas fazem o mesmo", "dez cores se misturam", "muito tempo passou"], "Jūnin toiro: dez pessoas, dez cores, ou seja, cada um tem seu gosto."],
    ['v-academico', "Em texto acadêmico, qual verbo equivale a tratar ou discutir um tema?", "論じる", ["喋る", "騒ぐ", "話し合う"], "論じる (ronjiru) é o verbo da escrita formal para discutir um assunto."],
    ['v-dialetos', "No dialeto de Kansai, 「ほんま」equivale a qual palavra padrão?", "本当", ["先生", "全部", "大丈夫"], "Honma é a forma de Kansai de hontō, verdade ou de verdade."],
    ['e-kanji-cinco', "「憂鬱」という言葉の読み方は?", "ゆううつ", ["ゆうゆつ", "ゆううち", "ゆうとう"], "憂鬱 é yūutsu, melancolia."],
    ['e-composicao', "Numa redação formal, qual final de frase é o mais adequado?", "である", ["だよ", "じゃん", "っす"], "No texto escrito formal usa-se である (de aru), ou ですます. As outras são da fala."],
  ]],
];

export const PERGUNTAS_DE_NIVEL_JAPONES = montarBanco('ja', BLOCOS);
