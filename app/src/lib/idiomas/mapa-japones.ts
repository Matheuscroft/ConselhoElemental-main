/**
 * Mapa do japonês (ADR-012). RASCUNHO de 10/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * O JLPT não publica lista oficial de gramática, então os níveis são aproximados. A gramática de N5 a N2 foi comparada
 * com as listas do guia do JLPT no Wikibooks, que é colaborativo. O N1, o vocabulário, a escrita, a pronúncia e as
 * situações são proposta do app, sem essa comparação. Onde o app e a fonte divergem, `conferir` diz como.
 * Nos primeiros níveis o exemplo traz a leitura em letras latinas.
 */
import type { MapaDeIdioma, NivelDe, Topico, Trilha } from './mapa';

type Nivel = NivelDe<'jlpt'>;
type Linha = [id: string, nome: string, resumo: string, exemplo: string, conferir?: string];
const bloco = (trilha: Trilha, nivel: Nivel, linhas: Linha[]): Topico<'jlpt'>[] =>
  linhas.map(([id, nome, resumo, exemplo, conferir]) => ({ id: `ja-${id}`, trilha, nivel, nome, resumo, exemplo, ...(conferir ? { conferir } : {}) }));

export const MAPA_JAPONES: MapaDeIdioma<'jlpt'> = {
  idioma: 'ja',
  nome: 'Japonês',
  escala: 'jlpt',
  situacao: 'rascunho',
  topicos: [
    // Gramática
    ...bloco('gramatica', 'N5', [
      ['desu', 'です／ではありません', 'Ser, afirmando e negando', '学生です。(Gakusei desu.)'],
      ['wa-ga', 'は e が', 'Tema da frase e sujeito', '私はレオです。(Watashi wa Reo desu.)'],
      ['wo-ni-de', 'を、に、で、へ', 'Objeto, destino, hora e lugar da ação', '図書館で本を読みます。(Toshokan de hon o yomimasu.)'],
      ['mo-to-ya', 'も、と、や', 'Também, e, entre outros', 'パンと卵 (pan to tamago)'],
      ['arimasu-imasu', 'あります／います', 'Haver: coisas e seres vivos', '猫がいます。(Neko ga imasu.)'],
      ['masu', '～ます／～ました', 'A forma educada, no presente e no passado', '起きました。(Okimashita.)'],
      ['adjetivos', 'い-adjetivos e な-adjetivos', 'Os dois tipos de adjetivo', '高い山、静かな町 (takai yama, shizuka na machi)'],
      ['te-kudasai', '～てください', 'Pedir', '待ってください。(Matte kudasai.)'],
      ['te-iru', '～ている', 'Ação em andamento ou estado', '食べています。(Tabete imasu.)'],
      ['te-mo-ii', '～てもいい／～てはいけない', 'Permissão e proibição', '座ってもいいですか。(Suwatte mo ii desu ka.)'],
      ['mashou', '～ましょう／～ませんか', 'Propor e convidar', '行きませんか。(Ikimasen ka.)'],
      ['tai', '～たい', 'Querer fazer', '水が飲みたいです。(Mizu ga nomitai desu.)'],
      ['ta-koto', '～たことがある', 'Já ter feito', '日本へ行ったことがある。(Nihon e itta koto ga aru.)'],
      ['tari', '～たり～たりする', 'Citar algumas ações', '読んだり寝たりする。(Yondari netari suru.)'],
      ['kara-node', '～から、～ので', 'Dizer o motivo', '雨なので行きません。(Ame na node ikimasen.)'],
      ['comparacao', '～より、～のほうが、いちばん', 'Comparar', '夏のほうが好きです。(Natsu no hou ga suki desu.)'],
      ['mae-kara', '～まえに、～てから', 'Antes de e depois de', '寝るまえに読む。(Neru mae ni yomu.)'],
      ['n-desu', '～んです', 'Explicar a situação', 'どうしたんですか。(Doushita n desu ka.)'],
    ]),
    ...bloco('gramatica', 'N4', [
      ['forma-simples', '普通形', 'A forma informal, base de muita coisa', '行く、行かない、行った (iku, ikanai, itta)'],
      ['potencial', '可能形', 'Conseguir fazer', '漢字が読める。(Kanji ga yomeru.)'],
      ['volitiva', '意向形 (～よう)', 'Vamos, e pretendo', '帰ろうと思う。(Kaerou to omou.)'],
      ['dar-receber', '～てあげる、～てくれる、～てもらう', 'Quem faz o favor a quem', '友達が手伝ってくれた。(Tomodachi ga tetsudatte kureta.)'],
      ['condicionais', '～たら、～ば、～と、～なら', 'Os quatro jeitos de dizer se', '雨だったら行かない。(Ame dattara ikanai.)'],
      ['temo', '～ても', 'Mesmo que', '高くても買う。(Takakute mo kau.)'],
      ['te-oku-aru', '～ておく、～てある', 'Deixar feito', '予約しておきます。(Yoyaku shite okimasu.)'],
      ['te-shimau', '～てしまう', 'Terminar, ou fazer sem querer', '忘れてしまった。(Wasurete shimatta.)'],
      ['te-miru', '～てみる', 'Experimentar', '食べてみる。(Tabete miru.)'],
      ['souda-mitai', '～そうだ、～ようだ、～みたい', 'Parece que, ouvi dizer', '雨が降りそうだ。(Ame ga furisou da.)'],
      ['kamo-hazu', '～かもしれない、～はずだ', 'Talvez e deve ser', '来るはずです。(Kuru hazu desu.)'],
      ['passiva', '受身形', 'Voz passiva, inclusive a de incômodo', '雨に降られた。(Ame ni furareta.)'],
      ['causativa', '使役形', 'Fazer ou deixar alguém fazer', '子供に野菜を食べさせる。(Kodomo ni yasai o tabesaseru.)'],
      ['nagara', '～ながら', 'Duas ações ao mesmo tempo', '歩きながら話す。(Arukinagara hanasu.)'],
      ['yasui-nikui', '～やすい、～にくい、～すぎる', 'Fácil, difícil e demais', '読みやすい本 (yomiyasui hon)'],
      ['ka-douka', '～かどうか', 'Se sim ou não', '来るかどうか分からない。(Kuru ka douka wakaranai.)'],
      ['tameni', '～ために、～ように', 'Para quê', '留学するために働く。(Ryuugaku suru tame ni hataraku.)', 'O Wikibooks lista ために no N3.'],
    ]),
    ...bloco('gramatica', 'N3', [
      ['you-ni-naru', '～ようになる、～ようにする', 'Passar a, e tratar de', '話せるようになった。'],
      ['koto-naru', '～ことになる、～ことにする', 'Ficou decidido, e decidi', '転勤することになった。'],
      ['rashii-ppoi', '～らしい、～っぽい', 'Parece, e tem jeito de', '子供っぽい人'],
      ['ba-hodo', '～ば～ほど', 'Quanto mais, mais', '読めば読むほど面白い。'],
      ['ni-yotte', '～によって、～によると', 'Conforme e segundo', '国によって違う。'],
      ['nitsuite', '～に関する、～について', 'Sobre um assunto', '環境に関する本'],
      ['okage-sei', '～おかげで、～せいで', 'Graças a e por culpa de', '先生のおかげで合格した。'],
      ['sae', '～さえ～ば', 'Basta que', '時間さえあれば。'],
      ['bakari', '～ばかり', 'Só isso, o tempo todo', 'ゲームばかりしている。'],
      ['mama', '～まま', 'Do jeito que ficou', '窓を開けたまま寝た。'],
      ['chigainai', '～に違いない', 'Só pode ser', '彼が犯人に違いない。'],
      ['mono-da', '～たものだ', 'Lembrar um hábito antigo', 'よく遊んだものだ。'],
      ['kawari', '～代わりに', 'Em vez de', '映画の代わりに本を読む。'],
    ]),
    ...bloco('gramatica', 'N2', [
      ['uchi-ni', '～うちに', 'Enquanto ainda', '温かいうちに食べて。'],
      ['ijou-karaniwa', '～以上は、～からには', 'Já que', '約束した以上は守る。'],
      ['ippou', '～一方、～一方だ', 'Por outro lado, e só aumenta', '物価は上がる一方だ。'],
      ['osore', '～おそれがある', 'Há risco de', '大雨のおそれがある。'],
      ['kaneru', '～かねる、～かねない', 'Não posso, e pode acabar', '分かりかねます。'],
      ['kara-to-itte', '～からといって', 'Não é só porque', '高いからといって良いとは限らない。'],
      ['kuse-ni', '～くせに', 'Apesar de, em tom de crítica', '知っているくせに。'],
      ['ageku', '～あげく', 'Depois de tanto, deu nisso', '迷ったあげく、買わなかった。'],
      ['gatai-gachi', '～がたい、～がち、～気味', 'Difícil de, tende a, um pouco', '忘れがたい思い出'],
      ['koto-kara', '～ことから、～ことなく', 'Pelo fato de, e sem', '休むことなく働く。'],
    ]),
    ...bloco('gramatica', 'N1', [
      ['formas-literarias', '～ごとく、～べからず', 'Formas antigas que ainda aparecem', '立ち入るべからず。'],
      ['to-aimatte', '～と相まって、～をもって', 'Ligações do texto formal', '本日をもって終了します。'],
      ['nai-dewa', '～ずにはおかない、～を禁じ得ない', 'Não há como não', '涙を禁じ得ない。'],
      ['ya-inaya', '～や否や、～なり', 'Assim que', '帰るや否や寝た。'],
      ['keigo-avancado', '最高敬語', 'O respeito das ocasiões formais', 'ご高覧賜りますよう'],
    ]),
    // Vocabulário
    ...bloco('vocabulario', 'N5', [
      ['v-saudacoes', 'あいさつ', 'Cumprimentos e fórmulas do dia', 'おはよう、いただきます'],
      ['v-numeros', '数と時間、助数詞', 'Números, horas e contadores', '一本、二枚、三人'],
      ['v-familia', '家族', 'A própria família e a dos outros', '母とお母さん'],
      ['v-casa', '家と生活', 'Casa, comida e rotina', '部屋、朝ご飯'],
    ]),
    ...bloco('vocabulario', 'N4', [
      ['v-cidade', '町と交通', 'Cidade e transporte', '乗り換え、交差点'],
      ['v-trabalho', '仕事と学校', 'Trabalho e estudo', '会議、締め切り'],
      ['v-saude', '体と健康', 'Corpo e sintomas', '熱、薬局'],
      ['v-keigo-basico', '丁寧な言葉', 'Palavras educadas do comércio', 'いらっしゃいませ'],
    ]),
    ...bloco('vocabulario', 'N3', [
      ['v-onomatopeia', '擬音語・擬態語', 'Palavras que imitam som e jeito', 'わくわく、ぺらぺら'],
      ['v-sentimentos', '感情と性格', 'Emoções e jeito de ser', '懐かしい、几帳面'],
      ['v-keigo', '尊敬語と謙譲語', 'Falar do outro e de si com respeito', 'いらっしゃる、参る'],
      ['v-katakana-emprestimos', '外来語', 'Empréstimos que enganam', 'マンション、テンション'],
    ]),
    ...bloco('vocabulario', 'N2', [
      ['v-sociedade', '社会と経済', 'Notícias, política e economia', '少子化、景気'],
      ['v-compostos', '複合動詞', 'Verbos grudados', '取り扱う、見直す'],
      ['v-idiomaticas', '慣用句', 'Expressões com partes do corpo e outras', '手が離せない'],
    ]),
    ...bloco('vocabulario', 'N1', [
      ['v-quatro-kanji', '四字熟語', 'Expressões de quatro caracteres', '一期一会'],
      ['v-academico', '学術と文章語', 'Vocabulário de artigo e ensaio', '概ね、顕著'],
      ['v-dialetos', '方言と若者言葉', 'Dialetos e gíria', 'めっちゃ、おおきに'],
    ]),
    // Escrita
    ...bloco('escrita', 'N5', [
      ['e-hiragana', 'ひらがな', 'O primeiro silabário', 'あ、い、う'],
      ['e-katakana', 'カタカナ', 'O silabário dos nomes e empréstimos', 'コーヒー'],
      ['e-tracos', '書き順', 'A ordem dos traços', '一、二、三、十'],
      ['e-kanji-um', '漢字 (cerca de 100)', 'Números, tempo, pessoas e natureza', '日、月、人、山'],
    ]),
    ...bloco('escrita', 'N4', [
      ['e-kanji-dois', '漢字 (até cerca de 300)', 'Verbos e lugares do dia a dia', '行、食、駅'],
      ['e-radicais', '部首', 'As partes que dão pista do sentido', 'さんずい (氵)'],
      ['e-leituras', '音読みと訓読み', 'As duas leituras de um kanji', '水曜日 e 水'],
    ]),
    ...bloco('escrita', 'N3', [
      ['e-kanji-tres', '漢字 (até cerca de 650)', 'Placas, mensagens e textos curtos', '連絡、予定'],
      ['e-furigana', '送り仮名', 'O kana que acompanha o kanji', '送る、送り'],
    ]),
    ...bloco('escrita', 'N2', [
      ['e-kanji-quatro', '漢字 (até cerca de 1000)', 'Jornal e documentos comuns', '政府、契約'],
      ['e-homofonos', '同音異義語', 'Mesmo som, kanji diferente', '機会、機械'],
    ]),
    ...bloco('escrita', 'N1', [
      ['e-kanji-cinco', '常用漢字 (cerca de 2000)', 'Os kanji de uso geral', '憂鬱、顕著'],
      ['e-composicao', '文章の書き方', 'Pontuação e estilo escrito', 'である調'],
    ]),
    // Pronúncia, pensada para quem fala português do Brasil
    ...bloco('pronuncia', 'N5', [
      ['p-vogais', '母音', 'Cinco vogais, sem nasal e sem sumir no fim', 'あいうえお'],
      ['p-longas', '長音', 'Vogal longa muda a palavra', 'おばさん e おばあさん'],
      ['p-pequeno-tsu', '促音と撥音', 'A parada do っ e o som do ん', 'きて e きって'],
      ['p-r-h', 'ら行とは行', 'O r leve e o h soprado', 'ら、は'],
    ]),
    ...bloco('pronuncia', 'N4', [
      ['p-mora', '拍', 'Cada kana dura o mesmo tempo', 'に・っ・ぽ・ん'],
      ['p-sem-chiar', 'ち・じ e vogais de apoio', 'Não pôr "i" depois de consoante nem chiar à toa', 'です (des)'],
    ]),
    ...bloco('pronuncia', 'N3', [
      ['p-acento-tonal', '高低アクセント', 'O tom que separa palavras', '橋 e 箸'],
    ]),
    ...bloco('pronuncia', 'N2', [
      ['p-contracoes', '縮約形', 'O que se encurta na fala', 'しちゃう、わかんない'],
    ]),
    // Situações
    ...bloco('situacoes', 'N5', [
      ['s-apresentar', 'Me apresentar', 'Dizer quem é e de onde vem', 'はじめまして。'],
      ['s-comprar', 'Comprar e perguntar o preço', 'Loja de conveniência e mercado', 'これはいくらですか。'],
      ['s-pedir-comida', 'Pedir comida e bebida', 'Restaurante e conta', 'お会計お願いします。'],
      ['s-repetir', 'Pedir para repetir', 'Dizer que não entendeu', 'もう一度お願いします。'],
    ]),
    ...bloco('situacoes', 'N4', [
      ['s-direcoes', 'Pedir e dar direções', 'Estação e rua', '駅はどこですか。'],
      ['s-medico', 'Explicar um sintoma', 'Médico e farmácia', '頭が痛いです。'],
      ['s-convite', 'Combinar um programa', 'Convidar, aceitar e recusar sem ser rude', '土曜日はちょっと…'],
    ]),
    ...bloco('situacoes', 'N3', [
      ['s-historia', 'Contar o que aconteceu', 'Em ordem, com reações', '実はね…'],
      ['s-telefone', 'Falar ao telefone', 'Atender e deixar recado', '少々お待ちください。'],
      ['s-anime', 'Acompanhar série com legenda em japonês', 'Fala informal e rápida', 'まじで？'],
    ]),
    ...bloco('situacoes', 'N2', [
      ['s-entrevista', 'Entrevista de emprego', 'Falar de si com keigo', '御社を志望した理由は…'],
      ['s-email', 'E-mail de trabalho', 'As fórmulas de abertura e fecho', 'いつもお世話になっております。'],
      ['s-noticias', 'Acompanhar o noticiário', 'Entender sem apoio', '政府は発表しました。'],
    ]),
    ...bloco('situacoes', 'N1', [
      ['s-debate', 'Debater um tema difícil', 'Defender, ceder e rebater', 'おっしゃることは分かりますが…'],
      ['s-literatura', 'Ler literatura no original', 'Estilo e o que fica nas entrelinhas', '行間を読む'],
    ]),
  ],
};
