/**
 * Perguntas do nivelamento de coreano (ADR-012). RASCUNHO de 15/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Seis blocos de doze perguntas, do TOPIK 1 ao TOPIK 6 (o teste sorteia seis de cada bloco, então refazer traz perguntas
 * novas), cada uma ligada a um tópico do mapa. Além de gramática e vocabulário, entram perguntas de escrita (hangul,
 * batchim, espaçamento e ortografia), sempre em múltipla escolha. O mapa do coreano é o menos firme de todos (o TOPIK não
 * publica lista de gramática), então os blocos podem mudar de nível quando o mapa for revisto. Critério: uma só resposta
 * correta, e as erradas são erros que quem aprende costuma cometer. Nos níveis altos o mapa tem poucos tópicos medidos,
 * então alguns aparecem duas ou três vezes.
 */
import { montarBanco, type BlocosDePerguntas } from './nivelamento-banco';

const BLOCOS: BlocosDePerguntas = [
  ['1', [
    ['copula', "저는 한국 학생___.", "이에요", ["예요", "에요", "이요"], "Depois de substantivo que termina em consonante usa-se 이에요: 학생이에요. Depois de vogal, 예요: 의사예요."],
    ['existencia', "‘Não tenho tempo’ se diz como?", "시간이 없어요", ["시간이 아니에요", "시간이 안 해요", "시간이 못해요"], "없다 é não haver ou não ter: 시간이 없어요. 아니다 só nega ‘ser’."],
    ['particulas-tema', "저___ 커피를 마셔요.", "는", ["은", "이", "을"], "Depois de vogal, o tema leva 는: 저는. Depois de consonante, 은: 선생님은."],
    ['particulas-lugar', "저는 집___ 공부해요. (Estudo em casa.)", "에서", ["에", "을", "가"], "Para o lugar onde a ação acontece usa-se 에서: 집에서 공부해요. 에 indica o destino ou o lugar de existir."],
    ['negacao', "‘Não consigo ir’ se diz como?", "못 가요", ["안 가요", "가지 않아요", "가 아니에요"], "못 (mot) nega a capacidade: 못 가요, não consigo ir. 안 e -지 않다 negam a vontade ou o fato: não vou."],
    ['passado', "어제 김치를 ___. (Ontem comi kimchi.)", "먹었어요", ["먹어요", "먹을 거예요", "먹고 싶어요"], "O passado leva -았/었-: 먹었어요. 먹어요 é o presente, 먹을 거예요 o futuro e 먹고 싶어요, querer comer."],
    ['futuro', "내일 친구를 만날 ___. (Amanhã vou encontrar um amigo.)", "거예요", ["적이 있어요", "중이에요", "뻔했어요"], "-(으)ㄹ 거예요 dá o futuro ou a intenção: 만날 거예요."],
    ['pedidos', "식당에서 물 ___. (Pedindo água com educação.)", "주세요", ["줘라", "주었어요", "주지 않아요"], "주세요 (juseyo) é o pedido educado: 물 주세요, me dá água, por favor."],
    ['v-numeros', "‘3시 30분’은 한국어로 어떻게 말해요?", "세 시 삼십 분", ["삼 시 삼십 분", "셋 시 삼십 분", "세 시 서른 분"], "A hora usa os números coreanos puros (세 시), e os minutos os sino-coreanos (삼십 분)."],
    ['v-familia', "Um homem chama a irmã mais velha de quê?", "누나", ["언니", "형", "오빠"], "O homem chama a irmã mais velha de 누나 e o irmão mais velho de 형. A mulher usa 언니 e 오빠."],
    ['e-vogais', "Qual destas vogais soa como o ‘u’ de ‘uva’?", "ㅜ", ["ㅗ", "ㅡ", "ㅓ"], "ㅜ (u) é o ‘u’ do português. ㅗ é ‘ô’, ㅓ é um ‘ó’ mais fechado e ㅡ é o ‘eu’ sem arredondar os lábios."],
    ['e-blocos', "Juntando ㅎ + ㅏ + ㄴ em um bloco, que sílaba se forma?", "한", ["안", "합", "헌"], "ㅎ (h) + ㅏ (a) + ㄴ (n) formam 한 (han). 안 começa com ㅇ, 합 termina com ㅂ e 헌 leva ㅓ."],
  ]],
  ['2', [
    ['causa', "비가 와___ 못 갔어요. (Como choveu, não fui.)", "서", ["고", "면", "지만"], "-아서/어서 dá a causa: 와서, porque veio. A forma é 비가 와서."],
    ['condicao', "시간이 있___ 같이 가요. (Se tiver tempo, vamos juntos.)", "으면", ["지만", "으러", "도록"], "-(으)면 é se ou quando: 있으면, se tiver."],
    ['simultaneo', "음악을 들___ 공부해요. (Estudo ouvindo música.)", "으면서", ["으니까", "지만", "거나"], "-(으)면서 liga duas ações ao mesmo tempo: 들으면서 공부해요."],
    ['poder', "저는 수영할 ___ 알아요. (Sei nadar.)", "줄", ["수", "적", "뻔"], "-(으)ㄹ 줄 알다 é saber fazer por aprendizado: 수영할 줄 알아요. -(으)ㄹ 수 있다 é poder, sem ‘알다’."],
    ['obrigacao', "내일 일찍 일어나___ 해요. (Preciso acordar cedo.)", "야", ["면", "도", "고"], "-아/어야 하다 é precisar ou ter de: 일어나야 해요."],
    ['progressivo', "지금 한국어를 공부하___ 있어요. (Agora estou estudando coreano.)", "고", ["아", "면", "지"], "-고 있다 mostra o que está acontecendo: 공부하고 있어요."],
    ['propor', "같이 점심 먹___? (Vamos almoçar juntos?)", "을까요", ["었어요", "지만요", "으세요"], "-(으)ㄹ까요? propõe ou pergunta o que o outro acha: 먹을까요?, vamos comer?"],
    ['intencao', "한국어를 배우___ 한국에 가요. (Vou à Coreia para aprender coreano.)", "러", ["고", "면", "지만"], "-(으)러 + verbo de movimento diz para quê se vai: 배우러 가요."],
    ['experiencia', "저는 한국에 간 ___ 있어요. (Já estive na Coreia.)", "적이", ["중이", "뻔이", "줄을"], "-(으)ㄴ 적이 있다 fala de experiência passada: 간 적이 있어요, já fui."],
    ['honorifico', "Para mostrar respeito pelo professor, qual forma completa: 선생님이 학교에 ___.", "가세요", ["가요", "가자", "가라"], "-(으)시- honra quem faz a ação: 선생님이 가세요. 가요 é só educado, sem honrar o sujeito."],
    ['v-contadores', "커피 두 ___ 주세요. (Dois cafés, por favor.)", "잔", ["명", "권", "마리"], "Para copos e xícaras o contador é 잔: 커피 두 잔. 명 é pessoa, 권 é livro e 마리 é animal."],
    ['e-batchim', "Como se lê ‘값’ sozinha?", "갑", ["갓", "감", "각"], "No fim da sílaba o batchim duplo ㅄ lê-se só ㅂ: 값 soa como 갑 (gap)."],
  ]],
  ['3', [
    ['discurso-indireto', "그 사람이 내일 ___ 했어요. (Ele disse que vem amanhã.)", "온다고", ["오고", "오는데", "오러"], "O discurso indireto usa -ㄴ/는다고 하다: 온다고 했어요, disse que vem."],
    ['passiva', "문이 저절로 ___. (A porta se abriu sozinha.)", "열렸어요", ["열었어요", "열게요", "열고 싶어요"], "A voz passiva tem a forma 열리다: 열렸어요, foi aberta ou abriu. 열었어요 é eu abri."],
    ['causativa', "엄마가 아이에게 밥을 ___. (A mãe fez a criança comer.)", "먹였어요", ["먹었어요", "먹혔어요", "먹고 싶어요"], "A causativa de 먹다 é 먹이다: 먹였어요, fez comer. 먹혔어요 seria foi comido."],
    ['interrupcao', "집에 가___ 친구를 만났어요. (No caminho para casa, encontrei um amigo.)", "다가", ["려고", "아서", "도록"], "-다가 mostra uma ação interrompida por outra: 가다가 만났어요, indo, encontrei."],
    ['talvez', "내일 비가 올___ 몰라요. (Talvez chova amanhã.)", "지도", ["까도", "적이", "줄도"], "-(으)ㄹ지도 모르다 é talvez: 올지도 몰라요."],
    ['quase-medo', "길에서 넘어질 ___ 했어요. (Quase caí na rua.)", "뻔", ["줄", "적", "중"], "-(으)ㄹ 뻔하다 é quase, mas não chegou a acontecer: 넘어질 뻔했어요."],
    ['estado', "창문이 ___. (A janela está aberta, como resultado.)", "열려 있어요", ["열고 있어요", "열었어요", "열 거예요"], "-아/어 있다 descreve o estado que ficou: 열려 있어요. 열고 있어요 é estar abrindo algo."],
    ['v-sentimentos', "‘꼼꼼하다’는 무슨 뜻이에요?", "meticuloso, atento aos detalhes", ["preguiçoso", "ciumento", "engraçado"], "꼼꼼하다 (kkomkkomhada) descreve quem faz tudo com cuidado e atenção aos detalhes."],
    ['v-trabalho', "‘야근’은 무슨 뜻이에요?", "trabalhar além do horário, à noite", ["férias", "entrevista de emprego", "aposentadoria"], "야근 (yageun) é a hora extra, trabalhar à noite depois do expediente."],
    ['v-sino-coreano', "‘학교, 학생, 방학’에서 ‘학’은 무슨 뜻이에요?", "estudo, aprender", ["casa", "livro", "amigo"], "Em 학교 (escola), 학생 (estudante) e 방학 (férias escolares) a raiz chinesa 학 (學) quer dizer estudo."],
    ['e-espacamento', "Qual está espaçada corretamente?", "할 수 있다", ["할수 있다", "할 수있다", "할수있다"], "Em coreano ‘수’ é uma palavra separada: 할 수 있다, com espaço dos dois lados."],
    ['e-ortografia', "이렇게 하면 안 ___.", "돼요", ["되요", "됬요", "돼어요"], "되어요 se contrai em 돼요. A grafia ‘되요’ é o erro mais comum: 돼 é a forma contraída de 되어, e 되 aparece sozinho em 되다 e 되고."],
  ]],
  ['4', [
    ['retrospectivo', "어제 그 식당에 갔는데 음식이 정말 맛있___. (Fui lá e vi que é gostoso.)", "더라고요", ["을 거예요", "으려고요", "는 중이에요"], "-더라고요 conta o que a própria pessoa viu ou sentiu: 맛있더라고요, era gostoso, reparei."],
    ['descoberta', "약을 먹___ 배가 더 아파요. (Depois de tomar o remédio, a barriga piorou.)", "었더니", ["으려고", "느라고", "더라도"], "-았/었더니 mostra o que se notou depois de uma ação: 먹었더니 아파요, tomei e passei a sentir dor."],
    ['por-estar', "게임하___ 숙제를 못 했어요. (Por estar jogando, não fiz o dever.)", "느라고", ["더라도", "려고", "도록"], "-느라고 dá a causa por estar ocupado com outra coisa: 게임하느라고 못 했어요."],
    ['alem-de', "이 식당은 싼 ___ 맛도 좋아요. (Além de barato, também é gostoso.)", "데다가", ["탓에", "김에", "바람에"], "-(으)ㄴ/는 데다가 soma uma segunda qualidade: 싼 데다가 맛도 좋아요."],
    ['mesmo-que', "아무리 바쁘___ 꼭 오세요. (Mesmo que esteja ocupado, venha.)", "더라도", ["느라고", "더니", "는 김에"], "-더라도 é mesmo que: 바쁘더라도 꼭 오세요."],
    ['culpa-ocasiao', "시장에 나온 ___ 과일도 샀어요. (Já que saí ao mercado, comprei frutas também.)", "김에", ["때문에", "수밖에", "척에"], "-(으)ㄴ 김에 é aproveitando que: 나온 김에, já que saí."],
    ['nem-mesmo', "너무 가난해서 밥은___ 물도 없어요. (Não tem nem arroz, nem água.)", "커녕", ["뿐", "까지", "부터"], "은/는커녕 é nem sequer, muito menos: 밥은커녕 물도 없어요."],
    ['vale-pena', "이 책은 한 번 읽을 ___. (Este livro vale ser lido.)", "만해요", ["뻔해요", "적이에요", "줄 알아요"], "-(으)ㄹ 만하다 é valer a pena ou ser razoável: 읽을 만해요."],
    ['v-sociedade', "‘저출산’은 무슨 뜻이에요?", "baixa taxa de natalidade", ["inflação alta", "desemprego", "aumento de salário"], "저출산 (jeochulsan) é a natalidade baixa, um tema constante nas notícias."],
    ['v-onomatopeia', "Quando se usa ‘두근두근’?", "para o coração batendo de nervoso ou emoção", ["para chuva forte", "para algo muito macio", "para alguém andando devagar"], "두근두근 (dugeundugeun) imita as batidas do coração, de nervoso ou de emoção."],
    ['v-idiomaticas', "‘발이 넓다’는 무슨 뜻이에요?", "conhecer muita gente", ["andar rápido", "ter pés grandes", "ser muito alto"], "Literalmente ‘ter pés largos’, mas quer dizer conhecer muita gente e ter muitos contatos."],
    ['e-texto-curto', "Em um texto que explica um gráfico, qual frase está no estilo certo?", "조사에 따르면 학생의 70%가 운동을 한다.", ["조사에 따르면 학생의 70%가 운동을 해요.", "조사에 따르면 학생의 70%가 운동을 하자.", "조사에 따르면 학생의 70%가 운동을 해라."], "Texto explicativo usa a forma plana -ㄴ/는다 (한다), sem 해요, e cita a fonte com ‘~에 따르면’."],
  ]],
  ['5', [
    ['formal-escrito', "저희는 더 나은 서비스를 제공하___ 노력하고 있습니다. (Para fornecer um serviço melhor.)", "고자", ["다가", "더니", "느라고"], "-고자 indica o objetivo em registro formal: 제공하고자 노력하고 있습니다."],
    ['formal-escrito', "경제가 성장하___ 생활 수준도 높아졌다. (A economia cresceu e o padrão de vida também.)", "며", ["려고", "거든", "도록"], "-(으)며 liga duas ideias no texto formal, como -고: 성장하며 높아졌다."],
    ['segundo-o-que', "알려진 ___ 따르면, 그 회사는 내년에 문을 닫는다.", "바에", ["수에", "적에", "줄에"], "-는 바에 따르면 é segundo o que: 알려진 바에 따르면, segundo o que se sabe."],
    ['segundo-o-que', "그의 표정으로 ___ 보아 시험에 합격한 것 같다. (A julgar pela expressão dele...)", "미루어", ["따라", "앞서", "맞춰"], "-(으)로 미루어 보다 é julgar por: 표정으로 미루어 보아, a julgar pela expressão."],
    ['concessao-forte', "이제 와서 후회___ 소용없어요. (De que adianta se arrepender agora?)", "한들", ["하러", "하다가", "하려고"], "-(으)ㄴ들 é de que adianta, ainda que: 후회한들 소용없어요, arrepender-se não adianta."],
    ['concessao-forte', "죽을___ 거짓말은 하지 않겠다. (Mesmo que eu morra, não mentirei.)", "지언정", ["지만", "거나", "더니"], "-(으)ㄹ지언정 é ainda que, preferindo isto àquilo: 죽을지언정 거짓말은 하지 않겠다."],
    ['nominalizadores', "‘기쁘다’를 명사로 만들면?", "기쁨", ["기쁜", "기뻐서", "기쁘고"], "-(으)ㅁ transforma o adjetivo em substantivo: 기쁘다 vira 기쁨, alegria."],
    ['nominalizadores', "‘나는 책 ___를 좋아한다’에서 ‘읽다’를 알맞게 바꾸면?", "읽기", ["읽은", "읽어", "읽는다"], "Para dizer gostar de uma ação usa-se -기: 읽기를 좋아한다, gosto de ler."],
    ['v-academico', "‘도출’은 무슨 뜻이에요?", "tirar uma conclusão ou resultado", ["pedir desculpas", "guardar com cuidado", "dividir em partes"], "도출 (dochul) é derivar ou extrair: 결론을 도출하다, tirar uma conclusão."],
    ['v-academico', "‘양상’은 무슨 뜻이에요?", "aspecto, forma como algo se mostra", ["quantidade", "ordem", "motivo"], "양상 (yangsang) é o aspecto ou o quadro de algo: 다양한 양상, vários aspectos."],
    ['v-proverbios', "‘티끌 모아 태산’은 무슨 뜻이에요?", "juntando pouco a pouco, vira muito", ["quem espera sempre alcança", "a pressa é inimiga da perfeição", "cada macaco no seu galho"], "Literalmente ‘juntando grãos de poeira vira uma montanha’: pouco a pouco, forma-se muito."],
    ['e-redacao', "Que conector abre bem o parágrafo final de uma redação argumentativa?", "따라서", ["그런데", "예를 들어", "그러나"], "따라서 (portanto) introduz a conclusão. 그런데 muda de assunto, 예를 들어 dá exemplo e 그러나 contrasta."],
  ]],
  ['6', [
    ['literarias', "그는 ‘꼭 이루___’라고 다짐했다. (Ele prometeu: realizarei sem falta.)", "리라", ["려고", "더라", "거든"], "-(으)리라 é forma literária de propósito ou promessa: 이루리라, hei de realizar."],
    ['literarias', "Onde costuma aparecer ‘-거늘’?", "em textos literários ou antigos", ["em mensagens de celular entre amigos", "em placas de trânsito", "em propagandas de loja"], "-거늘 é de registro literário e clássico: se até isso é assim, quanto mais..."],
    ['literarias', "Qual destas é uma terminação de tom literário?", "-리라", ["-거든요", "-잖아요", "-ㄹ게요"], "-리라 é literária. -거든요, -잖아요 e -ㄹ게요 são da fala do dia a dia."],
    ['registro', "A um superior, como perguntar ‘밥 먹었어?’ do jeito mais respeitoso?", "식사하셨습니까?", ["밥 먹었어요?", "밥 먹었냐?", "밥 먹었니?"], "O mais respeitoso junta o substantivo honorífico 식사 e -(으)시- com -습니까: 식사하셨습니까?"],
    ['registro', "‘먹어.’ (ordem) no tom mais respeitoso fica como?", "드십시오", ["먹어라", "먹자", "먹을게"], "드십시오 usa o verbo honorífico 드시다 com -(으)십시오, a ordem mais polida."],
    ['v-quatro', "‘일석이조’는 무슨 뜻이에요?", "um gesto, dois benefícios", ["uma pedra no sapato", "pedra por pedra", "fazer uma coisa duas vezes"], "일석이조 (一石二鳥): uma pedra, dois pássaros, ou seja, matar dois coelhos de uma vez."],
    ['v-quatro', "‘우유부단’은 무슨 뜻이에요?", "indeciso, que não consegue decidir", ["corajoso", "preguiçoso", "sincero"], "우유부단 (優柔不斷) descreve quem hesita e não decide."],
    ['v-quatro', "‘다다익선’은 무슨 뜻이에요?", "quanto mais, melhor", ["quem muito fala pouco faz", "tudo tem seu tempo", "pouco basta"], "다다익선 (多多益善) quer dizer que quanto mais, melhor."],
    ['v-gira', "‘대박’은 hoje em dia se usa mais para dizer o quê?", "incrível, uau, sucesso enorme", ["cansado", "atrasado", "entediante"], "대박 (daebak) é gíria para algo incrível ou um grande sucesso, e também serve de exclamação."],
    ['v-gira', "‘ㅇㅈ’ no chat quer dizer o quê?", "concordo (인정)", ["obrigado", "desculpe", "não sei"], "ㅇㅈ são as iniciais de 인정 (injeong), reconhecer ou concordar, usada em conversas por escrito."],
    ['e-estilo', "O que ‘~(이)라 할 수 있다’ faz em um texto formal?", "conclui com distância e cuidado, em tom escrito", ["pede algo a um amigo", "faz uma piada", "expressa surpresa"], "~(이)라 할 수 있다 é fórmula da escrita formal: pode-se dizer que, sem afirmar de modo seco."],
    ['e-estilo', "Qual destas é uma frase de estilo escrito formal?", "이 현상은 사회적 문제라 할 수 있다.", ["이 현상은 사회적 문제거든요.", "이 현상은 문제잖아.", "이 현상은 문제인 거 같아요."], "As outras três são da fala. O estilo escrito usa terminações como ‘-라 할 수 있다’ e a forma plana."],
  ]],
];

export const PERGUNTAS_DE_NIVEL_COREANO = montarBanco('ko', BLOCOS);
