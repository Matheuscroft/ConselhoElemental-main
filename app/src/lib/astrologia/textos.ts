/**
 * Textos do Astrolábio, escritos para o app: reflexão, sem previsão e sem falar de saúde, dinheiro ou destino
 * (ADR-013). EM REVISÃO até alguém conferir. Sol, Lua e Ascendente têm texto próprio em cada signo; os demais são
 * montados com o que o astro, o signo e a casa representam.
 */
import type { AstroId } from './astros';
import type { AstroDeRetorno } from './ciclos';
import type { CorpoComAspecto, TipoDeAspecto } from './aspectos';
import type { PontoExtraId } from './pontos';
import { textoProprioDoAspecto } from './textos-aspectos';
import { PONTO_NA_CASA, PONTO_NO_SIGNO, temTextoProprio } from './textos-pontos-extras';
import { TOM_DO_TRANSITO, TRANSITO_SOBRE_O_ANGULO, TRANSITO_SOBRE_O_MESMO } from './textos-transitos';
import { textoProprioDaLigacao } from './textos-relacoes';
import { ASTRO_NA_CASA } from './textos-casas';
import { RETROGRADO_NO_SIGNO, type CorpoRetrogrado } from './textos-retrogrados';
import {
  JUPITER_NO_SIGNO, MARTE_NO_SIGNO, MERCURIO_NO_SIGNO, NETUNO_NO_SIGNO, PLUTAO_NO_SIGNO, SATURNO_NO_SIGNO, URANO_NO_SIGNO, VENUS_NO_SIGNO,
} from './textos-planetas';
import type { PontoNatal } from './transitos';

export const TEXTOS_EM_REVISAO = true;

export const SOL_NO_SIGNO: readonly string[] = [
  'A identidade pode se firmar agindo: começar, testar, ir na frente. Esperar demais costuma apagar o brilho. Vale notar onde a coragem de iniciar pede também a paciência de continuar.',
  'A identidade pode se firmar no que é concreto e leva tempo: construir, cuidar, saborear. A constância é uma força. Vale perguntar quando a firmeza virou apenas resistência a mudar.',
  'A identidade pode se firmar na troca: perguntar, ligar ideias, contar o que descobriu. A curiosidade renova. Vale escolher, entre tantos fios, quais merecem ser levados até o fim.',
  'A identidade pode se firmar no vínculo: proteger, lembrar, fazer de um lugar um abrigo. A sensibilidade orienta. Vale distinguir o cuidado que acolhe do receio que fecha a porta.',
  'A identidade pode se firmar ao criar e se mostrar: dar de si com calor e assinatura própria. O reconhecimento alimenta. Vale lembrar o que continua valendo quando ninguém está olhando.',
  'A identidade pode se firmar no ofício: observar, ajustar, ser útil de verdade. O detalhe revela o todo. Vale tratar o próprio inacabado com a mesma gentileza oferecida aos outros.',
  'A identidade pode se firmar no encontro: ponderar, mediar, buscar o justo e o belo. O outro funciona como espelho. Vale notar a própria preferência antes de procurar o acordo.',
  'A identidade pode se firmar na profundidade: ir até a raiz, atravessar o que é intenso, renascer de uma fase. Meio-termo cansa. Vale escolher o que pode ser contado sem precisar controlar.',
  'A identidade pode se firmar na busca de sentido: explorar, aprender longe, apostar numa direção. O horizonte anima. Vale conferir se a promessa cabe nos dias comuns.',
  'A identidade pode se firmar na responsabilidade: planejar, subir um degrau por vez, entregar o combinado. O tempo joga a favor. Vale reservar espaço para ser mais do que o que se realiza.',
  'A identidade pode se firmar no que é coletivo e diferente: questionar o costume, imaginar outro arranjo, juntar gente. A liberdade importa. Vale reparar se a distância protege ou isola.',
  'A identidade pode se firmar na empatia e na imaginação: sentir o clima, criar, dissolver fronteiras. A intuição conduz. Vale marcar onde termina o que é seu e começa o que é do outro.',
];

export const LUA_NO_SIGNO: readonly string[] = [
  'A emoção pode chegar rápida e direta, pedindo movimento. Acalmar costuma passar por fazer algo com o corpo. Entre o impulso e a resposta, um respiro ajuda.',
  'O conforto pode estar no ritmo conhecido: comida, textura, silêncio, coisas no lugar. A calma é um modo de se recompor. Mudanças pedem tempo para serem digeridas.',
  'Sentir pode passar por nomear: conversar, escrever, entender o que aconteceu. A leveza alivia. Algumas coisas continuam pedindo presença mesmo depois de explicadas.',
  'A memória e o clima do lugar podem pesar muito no humor. Acolher e ser acolhido recompõe. Vale dizer o que precisa, em vez de esperar que adivinhem.',
  'O afeto pode pedir calor visível: atenção, brincadeira, reconhecimento. A generosidade é natural. Quando a resposta não vem, vale não ler isso como falta de valor.',
  'A calma pode vir de arrumar, organizar, resolver o que está à mão. Cuidar é fazer. Nem toda inquietação é um problema para consertar.',
  'O bem-estar pode depender da harmonia em volta e de ter com quem dividir. A beleza acalma. Um desconforto dito com gentileza costuma preservar mais do que o silêncio.',
  'A emoção pode ser funda e reservada, com pouco espaço para o morno. Confiança é o que permite abrir. Soltar o que já passou também é um gesto de força.',
  'O ânimo pode se recompor com espaço, riso e a sensação de que há caminho. O otimismo ajuda. Ficar um pouco no que dói também ensina.',
  'Sentir pode pedir contenção primeiro e palavra depois. Ter algo sob responsabilidade dá chão. Pedir colo não desfaz a firmeza.',
  'A emoção pode ser observada de certa distância, como quem pensa sobre ela. Amizade e liberdade recompõem. Chegar mais perto do que se sente costuma aproximar das pessoas.',
  'O humor pode absorver o ambiente como água. Música, sonho e recolhimento recompõem. Um pouco de contorno ajuda a saber de quem é o sentimento.',
];

export const ASCENDENTE_NO_SIGNO: readonly string[] = [
  'A chegada pode ser franca e enérgica: quem encontra percebe disposição para começar. É um jeito de abrir portas que ganha com um instante de escuta.',
  'A chegada pode ser calma e presente: passa a impressão de firmeza, de quem não se deixa apressar. Vale mostrar também o que está em movimento por dentro.',
  'A chegada pode ser conversadora e atenta: perguntas, humor, gestos rápidos. A primeira impressão é de leveza, mesmo quando o assunto por dentro é sério.',
  'A chegada pode ser cuidadosa: primeiro sentir o ambiente, depois se aproximar. Quem passa essa primeira camada costuma encontrar muito afeto.',
  'A chegada pode ser calorosa e visível: a presença se nota. Há prazer em receber e ser recebido, e espaço para deixar o outro brilhar junto.',
  'A chegada pode ser discreta e observadora: atenção ao detalhe, vontade de ajudar. A primeira impressão de reserva muda quando há uma tarefa em comum.',
  'A chegada pode ser gentil e ponderada: procura o tom certo antes de entrar. A cortesia aproxima, e uma posição clara aproxima ainda mais.',
  'A chegada pode ser intensa e reservada: olha antes de falar. A impressão é de profundidade, e um sinal de abertura costuma ser bem recebido.',
  'A chegada pode ser expansiva e franca: entusiasmo, histórias, vontade de ir adiante. Vale conferir se o outro está no mesmo passo.',
  'A chegada pode ser séria e contida: passa a impressão de quem dá conta. Com o tempo aparece um humor seco e uma lealdade firme.',
  'A chegada pode ser original e amistosa, com um pé um pouco de fora. Desperta curiosidade, e a proximidade cresce com presença constante.',
  'A chegada pode ser suave e receptiva: adapta-se a quem está em volta. A gentileza abre caminho, e um contorno claro evita se perder no clima alheio.',
];

/** O que cada astro representa, no meio de uma frase. */
export const TEMA_DO_ASTRO: Record<AstroId, string> = {
  sol: 'identidade e vontade',
  lua: 'emoção e o que dá abrigo',
  mercurio: 'pensamento, fala e aprendizado',
  venus: 'afeto, gosto e o que agrada',
  marte: 'ação, desejo e defesa',
  jupiter: 'expansão, confiança e sentido',
  saturno: 'limite, responsabilidade e maturação',
  urano: 'mudança, invenção e liberdade',
  netuno: 'imaginação, ideal e entrega',
  plutao: 'intensidade, poder e transformação',
};

const MODO_DO_SIGNO: readonly string[] = [
  'com iniciativa e vontade de começar logo', 'com calma, constância e apego ao que é concreto', 'com curiosidade, palavra solta e variedade',
  'com cuidado, memória e proteção', 'com calor, criatividade e vontade de aparecer', 'com atenção ao detalhe e senso prático',
  'com diplomacia, medida e olhar para o outro', 'com profundidade, foco e reserva', 'com entusiasmo, franqueza e olhar distante',
  'com método, paciência e senso de dever', 'com independência, ideias próprias e olhar coletivo', 'com sensibilidade, fantasia e permeabilidade',
];

export const TEMA_DA_CASA: readonly string[] = [
  'o jeito de se apresentar e começar as coisas', 'o que você valoriza e o que te dá segurança', 'as conversas, os estudos e o entorno próximo',
  'a casa, a família e as raízes', 'a criação, o prazer e a brincadeira', 'a rotina, os afazeres e o cuidado com o que se repete',
  'as parcerias e o encontro de igual para igual', 'a intimidade, a confiança e as viradas', 'as viagens, as crenças e a busca de sentido',
  'a vocação, a imagem pública e o que se constrói', 'as amizades, os grupos e os planos em comum', 'o recolhimento, o silêncio e o que fica nos bastidores',
];

export const SOBRE_O_ASCENDENTE = 'O Ascendente é o ponto do zodíaco que nascia no horizonte leste. Costuma ser lido como o jeito de chegar e a primeira impressão.';
export const SOBRE_O_MEIO_DO_CEU = 'O Meio do Céu é o ponto mais alto do caminho do Sol naquele momento. Costuma ser lido como vocação e imagem pública.';

const NO_SIGNO: Record<AstroId, readonly string[]> = {
  sol: SOL_NO_SIGNO, lua: LUA_NO_SIGNO, mercurio: MERCURIO_NO_SIGNO, venus: VENUS_NO_SIGNO, marte: MARTE_NO_SIGNO,
  jupiter: JUPITER_NO_SIGNO, saturno: SATURNO_NO_SIGNO, urano: URANO_NO_SIGNO, netuno: NETUNO_NO_SIGNO, plutao: PLUTAO_NO_SIGNO,
};
export const textoDoAstroNoSigno = (astro: AstroId, signo: number): string => NO_SIGNO[astro][signo];

/** No céu de hoje o astro está só de passagem: nada de ler como se fosse o nascimento de alguém. */
export const textoDoAstroNoCeu = (astro: AstroId, signo: number, nomeDoAstro: string, nomeDoSigno: string): string =>
  `Com ${nomeDoAstro} em ${nomeDoSigno}, o tema de ${TEMA_DO_ASTRO[astro]} pode aparecer ${MODO_DO_SIGNO[signo]}.`;

export const textoDoAscendente = (signo: number): string => ASCENDENTE_NO_SIGNO[signo];

export const textoDoMeioDoCeu = (nomeDoSigno: string, signo: number): string =>
  `Em ${nomeDoSigno}, a vocação pode se mostrar ${MODO_DO_SIGNO[signo]}.`;

export const textoDoAstroNaCasa = (astro: AstroId, casa: number): string => ASTRO_NA_CASA[astro][casa - 1];

export const textoDaCasa = (casa: number): string => `A casa ${casa} reúne ${TEMA_DA_CASA[casa - 1]}.`;

/** O céu de passagem não é o mapa de ninguém: a frase do retrógrado é outra. */
export const TEXTO_RETROGRADO_NO_CEU = 'Retrógrado é quando, visto da Terra, o astro parece andar para trás. Enquanto dura, o tema costuma ser lido como tempo de revisar, retomar e olhar de novo.';
/** O texto próprio do retrógrado no signo; nulo para quem não tem (Sol, Lua, Nodos). */
export const textoDoRetrogrado = (corpo: string, signo: number): string | null => RETROGRADO_NO_SIGNO[corpo as CorpoRetrogrado]?.[signo] ?? null;
export const TEXTO_RETROGRADO = 'Retrógrado é quando, visto da Terra, o astro parece andar para trás. No mapa, o tema pode ser vivido primeiro por dentro.';

const RELACAO: Record<TipoDeAspecto, string> = {
  conjuncao: 'andam juntos e podem se misturar, um reforçando o outro',
  sextil: 'podem se ajudar quando há um gesto para aproximá-los',
  quadratura: 'podem se atritar e pedir ajuste, o que também move',
  trigono: 'tendem a conversar com facilidade, às vezes sem que se perceba',
  oposicao: 'podem puxar para lados contrários e pedir equilíbrio',
};

const temaDoCorpo = (corpo: CorpoComAspecto): string =>
  corpo === 'quiron' ? 'um ponto sensível e o jeito de cuidar' : corpo === 'lilith' ? 'o que não se deixa domar' : TEMA_DO_ASTRO[corpo];

export const textoDoAspecto = (a: CorpoComAspecto, b: CorpoComAspecto, tipo: TipoDeAspecto): string =>
  textoProprioDoAspecto(a, b, tipo) ?? `Dois temas se encontram: ${temaDoCorpo(a)}, de um lado, e ${temaDoCorpo(b)}, do outro. Eles ${RELACAO[tipo]}.`;

/* ---------- Trânsitos (fase 2) ---------- */
export const temaDoPonto = (ponto: PontoNatal): string =>
  ponto === 'ascendente' ? 'o jeito de chegar' : ponto === 'meioDoCeu' ? 'vocação e imagem pública' : temaDoCorpo(ponto);

const ENCONTRO_EM_TRANSITO: Record<TipoDeAspecto, [string, string]> = {
  conjuncao: ['os dois temas se sobrepõem, e pode ser um tempo de olhar para eles bem de perto', 'O que por aqui pede a sua atenção?'],
  sextil: ['os dois temas se aproximam, a favor de quem faz um gesto', 'Que passo pequeno juntaria os dois?'],
  quadratura: ['os dois temas se atritam, e o que estava acomodado pode pedir ajuste', 'O que dá para ajustar, sem pressa de resolver tudo?'],
  trigono: ['os dois temas correm no mesmo sentido, e pode haver facilidade para quem repara nela', 'O que já está fluindo e vale aproveitar?'],
  oposicao: ['os dois temas ficam frente a frente, e pode ser hora de pesar os dois lados', 'Que lado tem recebido menos atenção?'],
};

export function textoDoTransito(astro: CorpoComAspecto, nomeDoAstro: string, ponto: PontoNatal, tipo: TipoDeAspecto): string[] {
  const [encontro, pergunta] = ENCONTRO_EM_TRANSITO[tipo];
  const transitante = astro === 'lua' ? null : astro;
  const encontroGenerico = `Nesse período, ${encontro}.`;
  let miolo: string[] = [encontroGenerico];
  if (transitante) {
    const tom = TOM_DO_TRANSITO[transitante];
    if (ponto === 'ascendente' || ponto === 'meioDoCeu') miolo = [TRANSITO_SOBRE_O_ANGULO[transitante][ponto], encontroGenerico];
    else {
      const proprio = astro === ponto ? TRANSITO_SOBRE_O_MESMO[transitante][tipo] : textoProprioDoAspecto(astro, ponto, tipo);
      if (proprio) miolo = [proprio, tom];
    }
  }
  return [
    `${nomeDoAstro} fala de ${temaDoCorpo(astro)}. Neste trânsito, toca um ponto do seu nascimento ligado a ${temaDoPonto(ponto)}.`,
    ...miolo,
    `Para refletir: ${pergunta}`,
  ];
}

export const TEXTO_DAS_PASSAGENS = 'Visto da Terra, o astro anda para trás no meio do caminho e volta ao mesmo ponto. As passagens contam como um trânsito só.';

/* ---------- Relações (fase 3) ---------- */
const ENCONTRO_ENTRE_DOIS: Record<TipoDeAspecto, [string, string]> = {
  conjuncao: ['se encontram no mesmo lugar e podem se intensificar', 'Onde isso soma e onde um ocupa o espaço do outro?'],
  sextil: ['podem se apoiar quando alguém dá o primeiro passo', 'O que vocês poderiam fazer juntos com isso?'],
  quadratura: ['podem se atritar, e o atrito também ensina a combinar', 'Que combinado ajudaria os dois lados?'],
  trigono: ['tendem a se entender com facilidade', 'O que já funciona e merece ser reconhecido?'],
  oposicao: ['ficam em lados opostos, e podem tanto atrair quanto pedir conversa', 'O que um enxerga que o outro não vê?'],
};

export function textoDaLigacao(meu: PontoNatal, dele: PontoNatal, tipo: TipoDeAspecto, apelido: string): string[] {
  const [encontro, pergunta] = ENCONTRO_ENTRE_DOIS[tipo];
  return [
    `Do seu lado, ${temaDoPonto(meu)}. Do lado de ${apelido}, ${temaDoPonto(dele)}.`,
    textoProprioDaLigacao(meu, dele, tipo) ?? `Entre vocês, os dois temas ${encontro}.`,
    `Para conversar: ${pergunta}`,
  ];
}

export const textoDaChegada = (casa: number): string => `Essa presença pode se fazer notar no que envolve ${TEMA_DA_CASA[casa - 1]}.`;

/* ---------- Ciclos (fase 4) ---------- */
export const TEXTO_DA_REVOLUCAO: readonly string[] = [
  'A revolução solar é o instante em que o Sol volta ao ponto exato do zodíaco em que estava no seu nascimento. Costuma ser lida como o clima do ano que começa a cada aniversário.',
  'Nesse instante, o céu fica como uma fotografia do tema do ano. Ela não prevê nada: serve de pretexto para olhar para o que vem.',
  'Para refletir: o que você quer levar de um aniversário para o outro?',
];
export const TEXTO_SEM_HORA_DA_REVOLUCAO = 'Sem a hora de nascimento, o Sol de referência é o do meio-dia, e o instante pode variar até 12 horas.';

export const TEXTO_DO_RETORNO: Record<AstroDeRetorno, readonly string[]> = {
  quiron: [
    'O retorno de Quíron acontece quando Quíron volta ao ponto em que estava no seu nascimento, por volta dos 50 anos. Costuma ser lido como um tempo de rever o que doeu e reconhecer o que isso ensinou a oferecer aos outros.',
    'Para refletir: o que você já sabe cuidar por ter passado por isso?',
  ],
  saturno: [
    'O retorno de Saturno acontece quando Saturno volta ao ponto em que estava no seu nascimento, por volta dos 29, dos 58 e dos 87 anos. Costuma ser lido como um tempo de balanço sobre responsabilidade, limites e o que foi construído.',
    'Para refletir: o que já está firme na sua vida, e o que você carrega por obrigação e não por escolha?',
  ],
  jupiter: [
    'O retorno de Júpiter acontece quando Júpiter volta ao ponto em que estava no seu nascimento, a cada 12 anos mais ou menos. Costuma ser lido como um tempo de renovar a confiança e rever aonde se quer crescer.',
    'Para refletir: o que merece mais espaço no próximo ciclo de 12 anos?',
  ],
};
export const TEXTO_DAS_PASSAGENS_DO_RETORNO = 'Visto da Terra, o astro anda para trás no meio do caminho e passa pelo ponto até três vezes. As passagens contam como um retorno só.';

/* ---------- Outros pontos do mapa ---------- */
const SOBRE_O_PONTO: Record<PontoExtraId, [string, string]> = {
  quiron: [
    'Quíron é um pequeno corpo que gira entre Saturno e Urano. Costuma ser lido como um ponto sensível que, olhado com cuidado, vira um jeito de ajudar os outros.',
    'esse ponto sensível pode aparecer',
  ],
  nodoNorte: [
    'O Nodo Norte é um dos dois pontos onde a órbita da Lua cruza a eclíptica. Costuma ser lido como uma direção de crescimento: o que pede prática e ainda parece pouco familiar.',
    'o passo que pede coragem pode se mostrar',
  ],
  nodoSul: [
    'O Nodo Sul é o ponto oposto ao Nodo Norte. Costuma ser lido como o terreno conhecido: o que já se faz com facilidade e pode virar acomodação.',
    'o hábito antigo pode aparecer',
  ],
  lilith: [
    'Lilith, ou Lua Negra, é o ponto da órbita da Lua mais distante da Terra. Costuma ser lida como o que não se deixa domar: desejos e recusas que pedem um lugar.',
    'o que não quer se calar pode aparecer',
  ],
  fortuna: [
    'A Parte da Fortuna é um ponto calculado a partir do Ascendente, do Sol e da Lua. Costuma ser lida como onde as coisas tendem a fluir com mais naturalidade.',
    'o bem-estar pode vir',
  ],
};

export function textoDoPontoExtra(ponto: PontoExtraId, signo: number, nomeDoSigno: string, casa: number | null): string[] {
  const [sobre, frase] = SOBRE_O_PONTO[ponto];
  if (temTextoProprio(ponto)) return [sobre, PONTO_NO_SIGNO[ponto][signo], ...(casa ? [PONTO_NA_CASA[ponto][casa - 1]] : [])];
  return [
    sobre,
    `Em ${nomeDoSigno}, ${frase} ${MODO_DO_SIGNO[signo]}.`,
    ...(casa ? [`Na casa ${casa}, isso costuma aparecer no que envolve ${TEMA_DA_CASA[casa - 1]}.`] : []),
  ];
}

export const textoDaCasaNoSigno = (casa: number, signo: number, nomeDoSigno: string): string =>
  `Começando em ${nomeDoSigno}, o que envolve ${TEMA_DA_CASA[casa - 1]} pode ser vivido ${MODO_DO_SIGNO[signo]}.`;

/* ---------- A jornada dos Nodos ---------- */
export const SOBRE_A_JORNADA = 'Os dois Nodos são lidos como uma jornada de vida: o Sul é de onde se parte, com o que já vem fácil, e o Norte é para onde se cresce, com o que pede prática. A ideia não é largar um pelo outro, e sim levar na bagagem o que se sabe para onde ainda se está aprendendo.';

/** O que costuma vir fácil quando o Nodo Sul está em cada signo, e o que pode acomodar. */
export const BAGAGEM_DO_NODO_SUL: readonly string[] = [
  'Agir por conta própria, decidir rápido e abrir caminho. O risco é fazer tudo sozinho e brigar antes de ouvir.',
  'Construir com calma, guardar e sustentar. O risco é se prender ao conforto e resistir a qualquer mudança.',
  'Conversar, aprender um pouco de tudo e se adaptar. O risco é ficar na superfície e adiar a escolha.',
  'Cuidar, sentir o clima e proteger os seus. O risco é se fechar na concha e esperar que adivinhem.',
  'Criar, liderar com o coração e se mostrar. O risco é precisar de aplauso para continuar.',
  'Organizar, analisar e ser útil. O risco é se perder no detalhe e na autocrítica.',
  'Mediar, agradar e formar parcerias. O risco é sumir no desejo do outro.',
  'Ir fundo, atravessar crises e guardar segredo. O risco é controlar e viver em alerta.',
  'Acreditar, explorar e ensinar. O risco é ter resposta pronta e prometer além da conta.',
  'Assumir responsabilidade e persistir até chegar. O risco é endurecer e medir o próprio valor pelo resultado.',
  'Pensar em grupo, ver de longe e inovar. O risco é se manter distante do que se sente.',
  'Imaginar, ter compaixão e deixar fluir. O risco é se dissolver e fugir do concreto.',
];

/** O que pede prática quando o Nodo Norte está em cada signo. */
export const DESTINO_DO_NODO_NORTE: readonly string[] = [
  'Aprender a escolher por si, começar sem pedir licença e sustentar o que quer.',
  'Aprender a ir devagar, cuidar do corpo e dos recursos e confiar no que é estável.',
  'Aprender a perguntar, escutar o entorno e trocar antes de concluir.',
  'Aprender a acolher, mostrar o que sente e criar um lugar de pertencimento.',
  'Aprender a aparecer, criar com gosto e assumir o centro quando for a sua vez.',
  'Aprender a dar forma ao dia, cuidar do que se repete e servir com os pés no chão.',
  'Aprender a fazer junto, ouvir o outro lado e negociar.',
  'Aprender a confiar, dividir o que é íntimo e deixar que as coisas se transformem.',
  'Aprender a buscar sentido, ir mais longe e apostar numa direção.',
  'Aprender a se comprometer, construir passo a passo e responder pelo que faz.',
  'Aprender a somar com o coletivo, pensar adiante e abrir mão do controle da própria imagem.',
  'Aprender a soltar, confiar na intuição e ter compaixão pelo imperfeito.',
];

export const textoDasCasasDosNodos = (casaSul: number, casaNorte: number): string =>
  `Pelas casas, o ponto de partida toca ${TEMA_DA_CASA[casaSul - 1]}. O convite ao crescimento toca ${TEMA_DA_CASA[casaNorte - 1]}.`;
export const IDADES_DO_RETORNO_DOS_NODOS = 'Os Nodos levam cerca de 18 anos e meio para dar uma volta. Muitas leituras olham com atenção para os retornos, por volta dos 19, 37, 56 e 74 anos, como tempos de rever o rumo.';
export { ASTRO_NA_CASA, JUPITER_NO_SIGNO, MARTE_NO_SIGNO, MERCURIO_NO_SIGNO, NETUNO_NO_SIGNO, PLUTAO_NO_SIGNO, SATURNO_NO_SIGNO, URANO_NO_SIGNO, VENUS_NO_SIGNO };
export { RETROGRADO_NO_SIGNO };
export { ASPECTO_ENTRE_PESSOAIS } from './textos-aspectos';
export { ASPECTO_COM_LENTOS } from './textos-aspectos-lentos';
export { ASPECTO_ENTRE_LENTOS } from './textos-aspectos-geracionais';
export { ASPECTO_DOS_PONTOS } from './textos-aspectos-pontos';
export { QUIRON_NO_SIGNO, QUIRON_NA_CASA, LILITH_NO_SIGNO, LILITH_NA_CASA, FORTUNA_NO_SIGNO, FORTUNA_NA_CASA } from './textos-pontos-extras';
export { TOM_DO_TRANSITO, TRANSITO_SOBRE_O_ANGULO, TRANSITO_SOBRE_O_MESMO } from './textos-transitos';
export { LIGACAO_ENTRE_DOIS } from './textos-relacoes';
export { LIGACAO_DOS_PESSOAIS } from './textos-ligacoes-pessoais';
export { LIGACAO_DOS_PONTOS } from './textos-ligacoes-pontos';
export { LIGACAO_DOS_LENTOS } from './textos-ligacoes-lentos';
export { LIGACAO_DOS_ANGULOS } from './textos-ligacoes-angulos';
export { textoProprioDaLigacao } from './textos-relacoes';
