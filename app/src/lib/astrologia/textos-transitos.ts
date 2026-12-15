/**
 * Textos próprios dos trânsitos (ADR-013). O aspecto entre dois astros já tem texto próprio; aqui ficam o que faltava
 * para fechar a moldura: o tom de cada astro que transita (11), o trânsito sobre o Ascendente e sobre o Meio do Céu
 * (22) e o trânsito de um astro sobre o próprio ponto do nascimento (52, só os aspectos que acontecem numa vida).
 * Reflexão, sem previsão. Em revisão.
 */
import type { AstroId } from './astros';
import type { TipoDeAspecto } from './aspectos';

export type AstroTransitante = Exclude<AstroId, 'lua'> | 'quiron' | 'lilith';

/** O jeito de cada astro que transita costumar agir, no tema que ele toca. */
export const TOM_DO_TRANSITO: Readonly<Record<AstroTransitante, string>> = {
  sol: 'O Sol passa depressa e costuma só iluminar o tema por alguns dias, como um holofote.',
  mercurio: 'Mercúrio passa depressa e costuma mexer com conversas, notícias e ideias sobre o tema.',
  venus: 'Vênus costuma suavizar e aproximar: convites, afeto e vontade de harmonia ao redor do tema.',
  marte: 'Marte costuma aquecer e agitar: energia, pressa e vontade de agir ou de reagir no tema, por algumas semanas.',
  jupiter: 'Júpiter costuma ampliar: confiança, oportunidades e vontade de crescer no tema, por algumas semanas ou meses.',
  saturno: 'Saturno costuma pedir maturidade: estrutura, limites e esforço no tema, por um período longo, de meses.',
  urano: 'Urano costuma sacudir: novidades, vontade de liberdade e viradas no tema, por um período longo.',
  netuno: 'Netuno costuma dissolver contornos: sensibilidade, idealização e dúvida no tema, por um período longo, de meses ou anos.',
  plutao: 'Plutão costuma aprofundar: intensidade, revisão e transformação no tema, por um período muito longo.',
  quiron: 'Quíron costuma tocar pontos sensíveis: memória, cuidado e empatia no tema, por um período longo.',
  lilith: 'Lilith costuma trazer à tona o que foi calado: desejo, recusa e sombra no tema, por um período médio.',
};

/** Qualquer aspecto de um astro com o Ascendente ou com o Meio do Céu: o texto é o mesmo para os cinco. */
export const TRANSITO_SOBRE_O_ANGULO: Readonly<Record<AstroTransitante, { ascendente: string; meioDoCeu: string }>> = {
  sol: {
    ascendente: 'O Sol toca o Ascendente: a presença fica em foco, com mais energia para se apresentar e ser visto como se é.',
    meioDoCeu: 'O Sol toca o Meio do Céu: vocação e imagem pública em destaque. Bom tempo para olhar para o que se constrói.',
  },
  mercurio: {
    ascendente: 'Mercúrio toca o Ascendente: a fala e o jeito de se apresentar ganham movimento, com conversas e novos contatos.',
    meioDoCeu: 'Mercúrio toca o Meio do Céu: ideias, reuniões e comunicação sobre o trabalho e a imagem pública.',
  },
  venus: {
    ascendente: 'Vênus toca o Ascendente: o jeito de chegar fica mais suave e atrai simpatia e afeto.',
    meioDoCeu: 'Vênus toca o Meio do Céu: a imagem pública ganha charme, e as relações de trabalho podem se harmonizar.',
  },
  marte: {
    ascendente: 'Marte toca o Ascendente: a presença fica mais direta e enérgica, com vontade de agir. Vale cuidar do tom.',
    meioDoCeu: 'Marte toca o Meio do Céu: ambição e iniciativa no trabalho. Vale cuidar para a pressa não gerar atrito.',
  },
  jupiter: {
    ascendente: 'Júpiter toca o Ascendente: confiança na apresentação e abertura a novas experiências. Vale medir o exagero.',
    meioDoCeu: 'Júpiter toca o Meio do Céu: horizontes que se ampliam na vocação e na visibilidade. Vale escolher onde crescer.',
  },
  saturno: {
    ascendente: 'Saturno toca o Ascendente: amadurecimento do jeito de se apresentar, com seriedade e revisão da imagem. Pode pesar, e também firmar.',
    meioDoCeu: 'Saturno toca o Meio do Céu: balanço de responsabilidades e de rumo profissional. Tempo de construir com paciência.',
  },
  urano: {
    ascendente: 'Urano toca o Ascendente: vontade de mudar o jeito de se apresentar, com novidade e autenticidade.',
    meioDoCeu: 'Urano toca o Meio do Céu: vontade de mudar de rumo ou de imagem, com surpresas na vocação.',
  },
  netuno: {
    ascendente: 'Netuno toca o Ascendente: os contornos da imagem pessoal se suavizam, entre sensibilidade e dúvida sobre quem se mostra.',
    meioDoCeu: 'Netuno toca o Meio do Céu: dúvida sobre vocação e imagem, e vontade de um trabalho com sentido. Vale conferir os fatos.',
  },
  plutao: {
    ascendente: 'Plutão toca o Ascendente: renovação profunda da imagem e do jeito de chegar, num processo intenso e gradual.',
    meioDoCeu: 'Plutão toca o Meio do Céu: transformação do rumo e do papel público. Pede paciência e honestidade.',
  },
  quiron: {
    ascendente: 'Quíron toca o Ascendente: sensibilidade sobre a própria imagem. Tempo de acolher inseguranças ao se apresentar.',
    meioDoCeu: 'Quíron toca o Meio do Céu: pontos sensíveis na vocação ou na imagem. Tempo de reconhecer o que se aprendeu pela experiência.',
  },
  lilith: {
    ascendente: 'Lilith toca o Ascendente: recusa a moldes e vontade de se mostrar sem máscara.',
    meioDoCeu: 'Lilith toca o Meio do Céu: desafio a papéis esperados e vontade de um trabalho que caiba em quem se é.',
  },
};

/** O astro que transita sobre o mesmo astro do nascimento. Faltam só os aspectos que nunca acontecem numa vida. */
export const TRANSITO_SOBRE_O_MESMO: Readonly<Record<AstroTransitante, Partial<Record<TipoDeAspecto, string>>>> = {
  sol: {
    conjuncao: 'O Sol volta ao ponto em que estava no nascimento: é o aniversário solar, um recomeço simbólico do ciclo pessoal. Vale pensar no que se quer levar para o próximo ano.',
    sextil: 'O Sol faz sextil com o próprio ponto do nascimento: um leve incentivo para expressar quem se é. Vale um pequeno gesto de afirmação.',
    quadratura: 'O Sol faz quadratura com o próprio ponto do nascimento: tensão entre o que se é e o que o momento pede. Vale ajustar o rumo sem pressa.',
    trigono: 'O Sol faz trígono com o próprio ponto do nascimento: sensação de estar mais alinhado ao que se é. Vale aproveitar a fluidez.',
    oposicao: 'O Sol fica oposto ao próprio ponto do nascimento: o meio do ciclo, em que se vê o que foi construído desde o aniversário. Vale pesar o que se quer manter.',
  },
  mercurio: {
    conjuncao: 'Mercúrio volta ao ponto em que estava no nascimento: a mente se reencontra com o próprio jeito de pensar. Vale registrar o que ocupa a cabeça.',
    sextil: 'Mercúrio faz sextil com o próprio ponto do nascimento: a conversa e a escrita fluem com pouco esforço. Vale começar aquela conversa.',
    quadratura: 'Mercúrio faz quadratura com o próprio ponto do nascimento: ideias que se atropelam e pressa em concluir. Vale reler antes de responder.',
    trigono: 'Mercúrio faz trígono com o próprio ponto do nascimento: clareza e boa comunicação. Vale aproveitar para decidir e explicar.',
    oposicao: 'Mercúrio fica oposto ao próprio ponto do nascimento: a visão do outro pode contrastar com a própria. Vale ouvir antes de rebater.',
  },
  venus: {
    conjuncao: 'Vênus volta ao ponto em que estava no nascimento: o gosto e o afeto se reencontram com a própria essência. Vale cuidar do que dá prazer.',
    sextil: 'Vênus faz sextil com o próprio ponto do nascimento: afeto e prazer chegam com facilidade. Vale aceitar convites e oferecer carinho.',
    quadratura: 'Vênus faz quadratura com o próprio ponto do nascimento: desejo e valores em atrito, com vontade de agradar ou de ceder. Vale dizer o que se quer.',
    trigono: 'Vênus faz trígono com o próprio ponto do nascimento: harmonia e bem-estar nos vínculos. Vale aproveitar para aproximar.',
    oposicao: 'Vênus fica oposta ao próprio ponto do nascimento: o afeto aparece nas relações, em contraste com o que se quer. Vale combinar o que cada um precisa.',
  },
  marte: {
    conjuncao: 'Marte volta ao ponto em que estava no nascimento: reinício do ciclo de energia e iniciativa. Vale escolher uma meta para a força.',
    sextil: 'Marte faz sextil com o próprio ponto do nascimento: disposição para agir com firmeza e sem atrito. Vale dar o primeiro passo.',
    quadratura: 'Marte faz quadratura com o próprio ponto do nascimento: irritação e pressa, com vontade de forçar. Vale dar vazão à energia pelo corpo e esperar antes de responder.',
    trigono: 'Marte faz trígono com o próprio ponto do nascimento: a energia flui a favor da vontade. Vale usar o impulso para concluir.',
    oposicao: 'Marte fica oposto ao próprio ponto do nascimento: disputas e confrontos, com vontade de agir contra algo. Vale negociar antes de enfrentar.',
  },
  jupiter: {
    conjuncao: 'Júpiter volta ao ponto em que estava no nascimento, a cada 12 anos mais ou menos: renova a confiança e a vontade de crescer. Vale escolher onde ampliar.',
    sextil: 'Júpiter faz sextil com o próprio ponto do nascimento: oportunidades discretas, a favor de quem se abre. Vale aceitar o convite.',
    quadratura: 'Júpiter faz quadratura com o próprio ponto do nascimento: vontade de mais do que cabe, com risco de excesso. Vale medir as promessas.',
    trigono: 'Júpiter faz trígono com o próprio ponto do nascimento: confiança e generosidade em alta. Vale agradecer e aproveitar com medida.',
    oposicao: 'Júpiter fica oposto ao próprio ponto do nascimento: o entusiasmo contrasta com o que já se tem, e crescimento e limite se pesam. Vale buscar equilíbrio.',
  },
  saturno: {
    conjuncao: 'Saturno volta ao ponto em que estava no nascimento, por volta dos 29, dos 58 e dos 87 anos: balanço de responsabilidades e do que foi construído. Vale firmar o que importa.',
    sextil: 'Saturno faz sextil com o próprio ponto do nascimento: ajuda para organizar e firmar compromissos. Vale um passo concreto de estrutura.',
    quadratura: 'Saturno faz quadratura com o próprio ponto do nascimento: cobrança e sensação de peso, com convite a revisar compromissos. Vale simplificar e pedir apoio.',
    trigono: 'Saturno faz trígono com o próprio ponto do nascimento: solidez e constância. Vale usar a estabilidade para construir.',
    oposicao: 'Saturno fica oposto ao próprio ponto do nascimento: o meio do ciclo de Saturno, com balanço do que já foi construído. Vale rever responsabilidades e escolhas.',
  },
  urano: {
    conjuncao: 'Urano volta ao ponto em que estava no nascimento, por volta dos 84 anos: um ciclo completo de mudança e liberdade. Vale olhar para o que sempre se quis fazer diferente.',
    sextil: 'Urano faz sextil com o próprio ponto do nascimento: abertura a novidades em pequenos gestos. Vale testar algo diferente.',
    quadratura: 'Urano faz quadratura com o próprio ponto do nascimento: inquietude e vontade de romper. Vale mudar com consciência, sem romper por reação.',
    trigono: 'Urano faz trígono com o próprio ponto do nascimento: renovação com leveza. Vale aproveitar a flexibilidade.',
    oposicao: 'Urano fica oposto ao próprio ponto do nascimento, por volta dos 40 anos: tempo de revisão e de vontade de mudar o que não faz mais sentido. Vale mudar por escolha, e não por impulso.',
  },
  netuno: {
    sextil: 'Netuno faz sextil com o próprio ponto do nascimento: sensibilidade e inspiração se abrem de leve. Vale dar forma ao que se intui.',
    quadratura: 'Netuno faz quadratura com o próprio ponto do nascimento: dúvida, dispersão e idealização. Vale conferir os fatos e simplificar.',
    trigono: 'Netuno faz trígono com o próprio ponto do nascimento: imaginação e compaixão fluem. Vale criar ou servir com o que se sente.',
    oposicao: 'Netuno fica oposto ao próprio ponto do nascimento: o ideal e o real se medem. Vale ver o que realmente sustenta.',
  },
  plutao: {
    sextil: 'Plutão faz sextil com o próprio ponto do nascimento: transformação discreta, que pede um gesto de entrega. Vale olhar para o que já cumpriu seu papel.',
    quadratura: 'Plutão faz quadratura com o próprio ponto do nascimento: crises e revisões profundas do que se é. Vale ir por etapas e pedir apoio.',
    trigono: 'Plutão faz trígono com o próprio ponto do nascimento: renovação profunda e fluida. Vale usar a força para reconstruir.',
  },
  quiron: {
    conjuncao: 'Quíron volta ao ponto em que estava no nascimento, por volta dos 50 anos: tempo de rever o que doeu e o que isso ensinou a oferecer. Vale cuidar do que ainda pede atenção.',
    sextil: 'Quíron faz sextil com o próprio ponto do nascimento: o ponto sensível se mostra com suavidade. Vale conversar sobre o que se sente.',
    quadratura: 'Quíron faz quadratura com o próprio ponto do nascimento: antigos pontos sensíveis se agitam. Vale tratar a si com paciência e buscar apoio.',
    trigono: 'Quíron faz trígono com o próprio ponto do nascimento: facilidade em acolher a si e aos outros. Vale oferecer o que se aprendeu.',
    oposicao: 'Quíron fica oposto ao próprio ponto do nascimento: a sensibilidade aparece nas relações. Vale reconhecer o que é próprio antes de apontar.',
  },
  lilith: {
    conjuncao: 'Lilith volta ao ponto em que estava no nascimento, num ciclo de cerca de 9 anos: o que não se deixa domar pede espaço. Vale reconhecer o que se quer dizer e fazer.',
    sextil: 'Lilith faz sextil com o próprio ponto do nascimento: abertura para assumir um desejo ou uma recusa. Vale dizer não com serenidade.',
    quadratura: 'Lilith faz quadratura com o próprio ponto do nascimento: rebeldia e incômodo com limites. Vale separar a recusa legítima da simples reação.',
    trigono: 'Lilith faz trígono com o próprio ponto do nascimento: a autenticidade flui. Vale se expressar sem se justificar.',
    oposicao: 'Lilith fica oposta ao próprio ponto do nascimento: o que se reprime aparece nas relações. Vale reconhecer em si o que se nota no outro.',
  },
};
