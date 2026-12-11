/**
 * Mapa do coreano (ADR-012). RASCUNHO de 10/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Os níveis são os mais aproximados de todos os mapas: o TOPIK não publica lista de gramática. Os padrões de 1 a 4
 * foram comparados com as listas do TOPIK Guide, feitas sobre provas antigas, que só separam iniciante (1 e 2) de
 * intermediário (3 e 4). O 5, o 6, o vocabulário, a escrita, a pronúncia e as situações são proposta do app.
 * Nos primeiros níveis o exemplo traz a leitura em letras latinas.
 */
import type { MapaDeIdioma, NivelDe, Topico, Trilha } from './mapa';

type Nivel = NivelDe<'topik'>;
type Linha = [id: string, nome: string, resumo: string, exemplo: string, conferir?: string];
const bloco = (trilha: Trilha, nivel: Nivel, linhas: Linha[]): Topico<'topik'>[] =>
  linhas.map(([id, nome, resumo, exemplo, conferir]) => ({ id: `ko-${id}`, trilha, nivel, nome, resumo, exemplo, ...(conferir ? { conferir } : {}) }));

export const MAPA_COREANO: MapaDeIdioma<'topik'> = {
  idioma: 'ko',
  nome: 'Coreano',
  escala: 'topik',
  situacao: 'rascunho',
  topicos: [
    // Gramática
    ...bloco('gramatica', '1', [
      ['copula', '이다 / 아니다', 'Ser e não ser', '학생이에요. (haksaeng-ieyo)'],
      ['existencia', '있다 / 없다', 'Haver, estar e ter', '시간 없어요. (sigan eopseoyo)'],
      ['particulas-tema', '은/는, 이/가, 을/를', 'Tema, sujeito e objeto', '저는 커피를 마셔요. (jeoneun keopireul masyeoyo)'],
      ['particulas-lugar', '에, 에서, 까지', 'Onde, para onde e até', '집에서 일해요. (jibeseo ilhaeyo)'],
      ['polido', '-아요/어요, -ㅂ니다/습니다', 'Os dois níveis educados', '감사합니다. (gamsahamnida)'],
      ['negacao', '안, 못, -지 않다', 'Não faço e não consigo', '못 가요. (mot gayo)'],
      ['passado', '-았/었-', 'O passado', '먹었어요. (meogeosseoyo)'],
      ['futuro', '-(으)ㄹ 거예요', 'Futuro e intenção', '갈 거예요. (gal geoyeyo)'],
      ['conectivos-basicos', '-고, -지만', 'E, mas', '싸고 좋아요. (ssago joayo)'],
      ['querer', '-고 싶다', 'Querer fazer', '보고 싶어요. (bogo sipeoyo)'],
      ['pedidos', '-(으)세요, 주세요', 'Pedir com educação', '물 주세요. (mul juseyo)'],
    ]),
    ...bloco('gramatica', '2', [
      ['causa', '-아서/어서, -(으)니까, -기 때문에', 'Os jeitos de dizer porque', '비가 와서 못 갔어요. (biga waseo mot gasseoyo)'],
      ['condicao', '-(으)면', 'Se e quando', '시간 있으면 와요. (sigan isseumyeon wayo)'],
      ['simultaneo', '-(으)면서', 'Enquanto', '음악을 들으면서 걸어요. (eumageul deureumyeonseo georeoyo)'],
      ['contexto', '-(으)ㄴ/는데', 'Preparar o terreno, ou contrastar', '비가 오는데 갈 거예요? (biga oneunde gal geoyeyo)'],
      ['poder', '-(으)ㄹ 수 있다/없다, -(으)ㄹ 줄 알다', 'Poder e saber fazer', '수영할 줄 알아요. (suyeonghal jul arayo)'],
      ['obrigacao', '-아/어야 하다, -아/어도 되다', 'Precisar e poder', '가야 해요. (gaya haeyo)'],
      ['progressivo', '-고 있다, -는 중이다', 'O que está acontecendo', '공부하고 있어요. (gongbuhago isseoyo)'],
      ['tentar-fazer-por', '-아/어 보다, -아/어 주다', 'Experimentar e fazer por alguém', '입어 봐요. (ibeo bwayo)'],
      ['propor', '-(으)ㄹ까요?, -(으)ㅂ시다, -(으)ㄹ게요', 'Propor e prometer', '갈까요? (galkkayo)'],
      ['intencao', '-(으)려고, -(으)러, -기로 하다', 'Pretender, ir para e decidir', '배우러 가요. (baeureo gayo)'],
      ['quando-depois', '-(으)ㄹ 때, -(으)ㄴ 후에', 'Quando e depois de', '밥 먹은 후에 (bap meogeun hue)'],
      ['experiencia', '-(으)ㄴ 적이 있다', 'Já ter feito', '간 적이 있어요. (gan jeogi isseoyo)'],
      ['honorifico', '-(으)시-', 'Respeito por quem faz a ação', '선생님이 가세요. (seonsaengnimi gaseyo)'],
      ['modificadores', '-(으)ㄴ, -는, -(으)ㄹ', 'Orações antes do nome', '먹는 사람 (meongneun saram)'],
    ]),
    ...bloco('gramatica', '3', [
      ['discurso-indireto', '간접화법', 'Contar o que disseram', '온다고 했어요.'],
      ['passiva', '피동', 'Voz passiva', '문이 열렸어요.'],
      ['causativa', '사동', 'Fazer alguém ou algo', '아이에게 밥을 먹였어요.'],
      ['interrupcao', '-다가', 'No meio de uma ação, outra', '가다가 넘어졌어요.'],
      ['proposito', '-도록, -게 되다', 'Para que, e acabar acontecendo', '늦지 않도록 하세요.'],
      ['talvez', '-(으)ㄹ지도 모르다, -나 보다', 'Talvez e pelo visto', '비가 올지도 몰라요.'],
      ['quase-medo', '-(으)ㄹ 뻔하다, -(으)ㄹ까 봐', 'Quase, e por medo de', '넘어질 뻔했어요.'],
      ['estado', '-아/어 있다', 'O estado que ficou', '문이 열려 있어요.'],
    ]),
    ...bloco('gramatica', '4', [
      ['retrospectivo', '-더라고요, -던데요', 'Contar o que se presenciou', '맛있더라고요.'],
      ['descoberta', '-더니, -았/었더니', 'Depois disso notei que', '먹었더니 배가 아파요.'],
      ['por-estar', '-느라고', 'Por estar fazendo uma coisa', '자느라고 못 받았어요.'],
      ['alem-de', '-(으)ㄴ/는 데다가, 반면에', 'Além disso e por outro lado', '싼 데다가 맛있어요.'],
      ['mesmo-que', '-더라도, -(으)면서도', 'Mesmo que, e apesar de', '바쁘더라도 와요.'],
      ['culpa-ocasiao', '탓에, 김에', 'Por culpa de, e já que', '나온 김에 장을 봤어요.'],
      ['nem-mesmo', '조차, 마저, 커녕', 'Nem sequer, até', '밥은커녕 물도 없어요.'],
      ['vale-pena', '-(으)ㄹ 만하다, -(으)ㄹ 수밖에 없다', 'Vale a pena, e não resta senão', '읽을 만해요.'],
    ]),
    ...bloco('gramatica', '5', [
      ['formal-escrito', '-(으)며, -고자', 'Ligações do texto formal', '발전하고자 합니다.'],
      ['segundo-o-que', '-는 바에 따르면, -(으)로 미루어', 'Segundo e a julgar por', '알려진 바에 따르면'],
      ['concessao-forte', '-(으)ㄹ지언정, -(으)ㄴ들', 'Ainda que, de que adianta', '후회한들 소용없어요.'],
      ['nominalizadores', '-(으)ㅁ, -기', 'Transformar verbo em nome', '확인 바람.'],
    ]),
    ...bloco('gramatica', '6', [
      ['literarias', '-거늘, -(으)리라', 'Formas de texto literário e discurso', '꼭 이루리라.'],
      ['registro', '말투 바꾸기', 'A mesma ideia em níveis de fala diferentes', '드십시오 / 먹어'],
    ]),
    // Vocabulário
    ...bloco('vocabulario', '1', [
      ['v-saudacoes', '인사', 'Cumprimentos e fórmulas', '안녕하세요'],
      ['v-numeros', '숫자와 시간', 'Os dois sistemas de números e as horas', '세 시 삼십 분'],
      ['v-familia', '가족', 'Família, que muda conforme quem fala', '오빠, 언니, 형, 누나'],
      ['v-comida', '음식', 'Comida e bebida', '밥, 반찬'],
    ]),
    ...bloco('vocabulario', '2', [
      ['v-cidade', '장소와 교통', 'Cidade e transporte', '지하철, 환승'],
      ['v-compras', '쇼핑', 'Compras e pagamento', '할인, 영수증'],
      ['v-saude', '건강', 'Corpo e sintomas', '감기, 약국'],
      ['v-contadores', '단위 명사', 'Contadores', '개, 명, 잔, 권'],
    ]),
    ...bloco('vocabulario', '3', [
      ['v-sentimentos', '감정과 성격', 'Emoções e jeito de ser', '서운하다, 꼼꼼하다'],
      ['v-trabalho', '직장 생활', 'Trabalho', '회식, 야근'],
      ['v-sino-coreano', '한자어', 'As raízes chinesas que repetem', '학교, 학생, 방학'],
    ]),
    ...bloco('vocabulario', '4', [
      ['v-sociedade', '사회와 경제', 'Notícias e economia', '물가, 저출산'],
      ['v-onomatopeia', '의성어·의태어', 'Palavras que imitam som e jeito', '두근두근'],
      ['v-idiomaticas', '관용어', 'Expressões fixas', '발이 넓다'],
    ]),
    ...bloco('vocabulario', '5', [
      ['v-academico', '학술 어휘', 'Artigo e relatório', '양상, 도출'],
      ['v-proverbios', '속담', 'Provérbios', '티끌 모아 태산'],
    ]),
    ...bloco('vocabulario', '6', [
      ['v-quatro', '사자성어', 'Expressões de quatro sílabas', '일석이조'],
      ['v-gira', '신조어와 사투리', 'Gíria nova e dialetos', '대박'],
    ]),
    // Escrita
    ...bloco('escrita', '1', [
      ['e-vogais', '한글 모음', 'As vogais do alfabeto', 'ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ'],
      ['e-consoantes', '한글 자음', 'As consoantes do alfabeto', 'ㄱ ㄴ ㄷ ㄹ ㅁ'],
      ['e-blocos', '음절 쓰기', 'Montar a sílaba em bloco', 'ㅎ + ㅏ + ㄴ = 한'],
    ]),
    ...bloco('escrita', '2', [
      ['e-batchim', '받침', 'As consoantes do fim da sílaba, também as duplas', '값, 닭'],
      ['e-teclado', '한글 타자', 'Digitar em coreano', '두벌식'],
    ]),
    ...bloco('escrita', '3', [
      ['e-espacamento', '띄어쓰기', 'Onde vai o espaço', '할 수 있다'],
      ['e-ortografia', '맞춤법', 'Grafias que soam igual', '되다 / 돼'],
    ]),
    ...bloco('escrita', '4', [
      ['e-texto-curto', '설명문 쓰기', 'Explicar um gráfico ou um assunto', '그래프에 따르면'],
    ]),
    ...bloco('escrita', '5', [
      ['e-redacao', '논술', 'Redação argumentativa', '따라서 ~아야 한다'],
    ]),
    ...bloco('escrita', '6', [
      ['e-estilo', '문어체', 'O estilo da escrita formal', '~(이)라 할 수 있다'],
    ]),
    // Pronúncia, pensada para quem fala português do Brasil
    ...bloco('pronuncia', '1', [
      ['p-vogais', '어/오, 으/우', 'Vogais que o português não separa', '거리 e 고리'],
      ['p-tres-series', '예사소리·거센소리·된소리', 'Consoantes simples, sopradas e tensas', '가, 카, 까'],
      ['p-finais', '받침 소리', 'Fechar a sílaba sem pôr "i" depois', '밥, 옷'],
    ]),
    ...bloco('pronuncia', '2', [
      ['p-ligacao', '연음', 'A consoante final passa para a sílaba seguinte', '음악 (으막)'],
      ['p-assimilacao', '비음화', 'Consoante que vira nasal', '합니다 (함니다)'],
    ]),
    ...bloco('pronuncia', '3', [
      ['p-outras-mudancas', '구개음화와 경음화', 'Outras mudanças de som', '같이 (가치)'],
      ['p-entonacao', '억양', 'Perguntar e afirmar', '가요? 가요.'],
    ]),
    ...bloco('pronuncia', '4', [
      ['p-fala-rapida', '구어 축약', 'O que se encurta na fala', '뭐 해? → 머 해?'],
    ]),
    // Situações
    ...bloco('situacoes', '1', [
      ['s-apresentar', 'Me apresentar', 'Dizer quem é e de onde vem', '저는 브라질에서 왔어요.'],
      ['s-pedir-comida', 'Pedir comida e bebida', 'Restaurante e conta', '여기요, 주문할게요.'],
      ['s-comprar', 'Comprar e perguntar o preço', 'Loja e mercado', '얼마예요?'],
    ]),
    ...bloco('situacoes', '2', [
      ['s-direcoes', 'Pedir e dar direções', 'Metrô e rua', '지하철역이 어디예요?'],
      ['s-medico', 'Explicar um sintoma', 'Médico e farmácia', '목이 아파요.'],
      ['s-convite', 'Combinar um programa', 'Convidar, aceitar e recusar', '주말에 시간 있어요?'],
    ]),
    ...bloco('situacoes', '3', [
      ['s-historia', 'Contar o que aconteceu', 'Em ordem, com reações', '있잖아…'],
      ['s-telefone', 'Falar ao telefone', 'Atender e deixar recado', '여보세요?'],
      ['s-serie', 'Acompanhar série com legenda em coreano', 'Fala informal e rápida', '진짜?'],
    ]),
    ...bloco('situacoes', '4', [
      ['s-entrevista', 'Entrevista de emprego', 'Falar de si em tom formal', '지원 동기는…'],
      ['s-email', 'E-mail de trabalho', 'Aberturas e fechos', '안녕하십니까.'],
    ]),
    ...bloco('situacoes', '5', [
      ['s-noticias', 'Acompanhar o noticiário', 'Entender sem apoio', '정부는 발표했습니다.'],
      ['s-debate', 'Debater um tema difícil', 'Defender, ceder e rebater', '말씀은 이해하지만…'],
    ]),
    ...bloco('situacoes', '6', [
      ['s-literatura', 'Ler literatura no original', 'Estilo e o que fica nas entrelinhas', '행간을 읽다'],
    ]),
  ],
};
