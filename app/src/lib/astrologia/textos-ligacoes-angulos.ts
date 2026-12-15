/**
 * Textos próprios das ligações entre duas pessoas (ADR-013) que envolvem o Ascendente ou o Meio do Céu: cada um com
 * os doze astros e entre si (27 pares). O mesmo texto vale para os cinco aspectos, como nos trânsitos sobre os ângulos.
 * O Ascendente é o jeito de chegar e a primeira impressão; o Meio do Céu é a vocação e a imagem pública. Reflexão, sem
 * previsão. Em revisão.
 */
export const LIGACAO_DOS_ANGULOS: Readonly<Record<string, string>> = {
  'ascendente-sol': 'O Ascendente de um toca o Sol do outro: o primeiro enxerga e reflete quem o outro é, e a primeira impressão costuma ser forte. Vale dizer o que se admira.',
  'ascendente-lua': 'O Ascendente de um toca a Lua do outro: sensação de acolhimento e de familiaridade logo no começo. Vale cuidar para a intimidade não ir mais depressa que a confiança.',
  'ascendente-mercurio': 'O Ascendente de um toca o Mercúrio do outro: conversa fácil desde o início, com a sensação de se entender ao falar. Vale também escutar o que fica fora das palavras.',
  'ascendente-venus': 'O Ascendente de um toca a Vênus do outro: simpatia e atração logo no começo, porque o jeito de chegar agrada. Vale conhecer a pessoa além da boa impressão.',
  'ascendente-marte': 'O Ascendente de um toca o Marte do outro: o jeito de chegar de um desperta a energia do outro, com estímulo e, às vezes, provocação. Vale medir o tom.',
  'ascendente-jupiter': 'O Ascendente de um toca o Júpiter do outro: o jeito de chegar anima o outro, com generosidade e confiança. Vale agradecer o incentivo.',
  'ascendente-saturno': 'O Ascendente de um toca o Saturno do outro: seriedade e cautela no começo, e o outro pode soar exigente ou firme. Vale ir com calma.',
  'ascendente-urano': 'O Ascendente de um toca o Urano do outro: o outro sacode o jeito de chegar do primeiro, com novidade e surpresa. Vale combinar espaço e presença.',
  'ascendente-netuno': 'O Ascendente de um toca o Netuno do outro: encanto e idealização logo no começo. Vale conferir quem é a pessoa por trás da imagem.',
  'ascendente-plutao': 'O Ascendente de um toca o Plutão do outro: impressão forte e magnética, com intensidade desde o começo. Vale ir no ritmo que os dois suportam.',
  'ascendente-quiron': 'O Ascendente de um toca o Quíron do outro: o jeito de chegar de um alcança um ponto sensível do outro, com empatia e cuidado. Vale ir com delicadeza.',
  'ascendente-lilith': 'O Ascendente de um toca a Lilith do outro: o jeito de chegar de um desperta o que o outro não deixa domar, com atração e desafio. Vale respeitar as diferenças.',
  'meioDoCeu-sol': 'O Meio do Céu de um toca o Sol do outro: o outro reconhece e valoriza a vocação e a imagem pública do primeiro. Vale usar esse apoio para construir.',
  'meioDoCeu-lua': 'O Meio do Céu de um toca a Lua do outro: sensação de apoio emocional à vida pública e ao trabalho do primeiro. Vale cuidar para o trabalho não ocupar todo o vínculo.',
  'meioDoCeu-mercurio': 'O Meio do Céu de um toca o Mercúrio do outro: conversas sobre trabalho e projetos fluem, com troca de ideias. Vale registrar o que se combina.',
  'meioDoCeu-venus': 'O Meio do Céu de um toca a Vênus do outro: o outro admira e apoia o que o primeiro constrói, com relações de trabalho agradáveis. Vale reconhecer o apoio.',
  'meioDoCeu-marte': 'O Meio do Céu de um toca o Marte do outro: o outro move o primeiro em direção às metas, com estímulo e competição. Vale combinar o jogo.',
  'meioDoCeu-jupiter': 'O Meio do Céu de um toca o Júpiter do outro: incentivo e oportunidades, com o outro ampliando os horizontes do primeiro. Vale medir o exagero.',
  'meioDoCeu-saturno': 'O Meio do Céu de um toca o Saturno do outro: cobrança e estrutura em torno das metas, e o outro pode ser mentor ou freio. Vale conversar sobre as expectativas.',
  'meioDoCeu-urano': 'O Meio do Céu de um toca o Urano do outro: o outro agita o rumo do primeiro, com novas ideias e mudanças de direção. Vale testar antes de largar o que existe.',
  'meioDoCeu-netuno': 'O Meio do Céu de um toca o Netuno do outro: inspiração, com risco de dúvida sobre rumo e papéis. Vale conferir os fatos.',
  'meioDoCeu-plutao': 'O Meio do Céu de um toca o Plutão do outro: o outro mexe fundo na vocação do primeiro, com influência forte sobre os rumos. Vale escolher com consciência.',
  'meioDoCeu-quiron': 'O Meio do Céu de um toca o Quíron do outro: o outro alcança pontos sensíveis da vocação, com apoio ou crítica que marcam. Vale dizer com cuidado.',
  'meioDoCeu-lilith': 'O Meio do Céu de um toca a Lilith do outro: o outro desafia o papel público do primeiro, num estímulo a uma carreira autêntica. Vale distinguir o que é desafio do que é pressão.',
  'ascendente-ascendente': 'Os dois Ascendentes se tocam: jeitos de chegar que se reconhecem ou se estranham logo no começo. Vale observar a primeira impressão com curiosidade.',
  'ascendente-meioDoCeu': 'O Ascendente de um e o Meio do Céu do outro se tocam: o jeito de chegar de um conversa com a vocação do outro. Vale observar como um apoia o caminho do outro.',
  'meioDoCeu-meioDoCeu': 'Os dois Meios do Céu se tocam: vocações e metas que se cruzam, com cooperação ou competição. Vale combinar o espaço de cada um.',
};
