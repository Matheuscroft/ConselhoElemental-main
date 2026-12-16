/**
 * Textos próprios das ligações entre duas pessoas (ADR-013) de Quíron e de Lilith: cada um com os dez astros, e os
 * dois entre si e com eles mesmos (23 pares). Três textos por par: afinidade (sextil e trígono), encontro (conjunção)
 * e tensão (quadratura e oposição). Reflexão, sem previsão. Em revisão.
 */
import type { TextosDaLigacao } from './textos-ligacoes-pessoais';

export const LIGACAO_DOS_PONTOS: Readonly<Record<string, TextosDaLigacao>> = {
  'quiron-sol': {
    afinidade: 'O Quíron de um e o Sol do outro se entendem: o outro acolhe o que há de sensível no primeiro, com respeito. Vale agradecer o cuidado.',
    encontro: 'O Quíron de um e o Sol do outro no mesmo ponto: o outro toca um ponto sensível do primeiro, com potencial de acolher e de ferir. Vale ir com delicadeza.',
    tensao: 'O Quíron de um e o Sol do outro se atritam: o jeito de ser de um pode tocar uma dor do outro. Vale conversar sobre o que machuca.',
  },
  'quiron-lua': {
    afinidade: 'O Quíron de um e a Lua do outro se entendem: acolhimento e empatia, com espaço para falar do que dói. Vale oferecer escuta.',
    encontro: 'O Quíron de um e a Lua do outro no mesmo ponto: vínculo emocional que toca pontos sensíveis, com cuidado ou gatilho. Vale falar do que cada um sente.',
    tensao: 'O Quíron de um e a Lua do outro se atritam: as emoções de um reabrem sensibilidades do outro. Vale pedir cuidado e dar tempo.',
  },
  'quiron-mercurio': {
    afinidade: 'O Quíron de um e o Mercúrio do outro se entendem: conversas que consolam e ajudam a entender o que dói. Vale usar a palavra com cuidado.',
    encontro: 'O Quíron de um e o Mercúrio do outro no mesmo ponto: palavras que tocam pontos sensíveis, para acolher ou ferir. Vale escolher o que dizer e como.',
    tensao: 'O Quíron de um e o Mercúrio do outro se atritam: comentários que machucam, às vezes sem querer. Vale perguntar antes de supor.',
  },
  'quiron-venus': {
    afinidade: 'O Quíron de um e a Vênus do outro se entendem: ternura que acolhe e carinho que sustenta. Vale receber o afeto sem desconfiar.',
    encontro: 'O Quíron de um e a Vênus do outro no mesmo ponto: afeto que toca pontos sensíveis, com intimidade e vulnerabilidade. Vale ir devagar.',
    tensao: 'O Quíron de um e a Vênus do outro se atritam: o afeto reabre inseguranças, com medo de não ser querido. Vale dizer o que se precisa.',
  },
  'quiron-marte': {
    afinidade: 'O Quíron de um e o Marte do outro se entendem: o outro protege e age pelo que importa ao primeiro. Vale agradecer e deixar-se ajudar.',
    encontro: 'O Quíron de um e o Marte do outro no mesmo ponto: a energia de um toca uma sensibilidade do outro. Vale agir com firmeza e delicadeza.',
    tensao: 'O Quíron de um e o Marte do outro se atritam: o impulso de um pode machucar o outro. Vale desacelerar quando o outro recuar.',
  },
  'quiron-jupiter': {
    afinidade: 'O Quíron de um e o Júpiter do outro se entendem: confiança que anima e ajuda a olhar para a própria dor com esperança. Vale partilhar o que se aprendeu.',
    encontro: 'O Quíron de um e o Júpiter do outro no mesmo ponto: otimismo que amplia a sensibilidade, com acolhimento e conselhos. Vale ouvir antes de aconselhar.',
    tensao: 'O Quíron de um e o Júpiter do outro se atritam: conselhos que soam como minimizar a dor. Vale acolher antes de animar.',
  },
  'quiron-saturno': {
    afinidade: 'O Quíron de um e o Saturno do outro se entendem: apoio firme, que sustenta o ponto sensível. Vale mostrar também a ternura.',
    encontro: 'O Quíron de um e o Saturno do outro no mesmo ponto: cobrança ou estrutura que tocam um ponto sensível. Vale equilibrar firmeza e acolhimento.',
    tensao: 'O Quíron de um e o Saturno do outro se atritam: sensação de crítica e de insuficiência. Vale falar das expectativas com delicadeza.',
  },
  'quiron-urano': {
    afinidade: 'O Quíron de um e o Urano do outro se entendem: aceitação do que é diferente e jeitos novos de acolher. Vale experimentar sem pressa.',
    encontro: 'O Quíron de um e o Urano do outro no mesmo ponto: mudanças que tocam pontos sensíveis. Vale mudar com cuidado.',
    tensao: 'O Quíron de um e o Urano do outro se atritam: rupturas e imprevistos que reabrem a sensação de não pertencer. Vale avisar antes de mudar.',
  },
  'quiron-netuno': {
    afinidade: 'O Quíron de um e o Netuno do outro se entendem: compaixão ampla e sensibilidade partilhada. Vale proteger a energia de cada um.',
    encontro: 'O Quíron de um e o Netuno do outro no mesmo ponto: empatia profunda, com dificuldade de separar a dor de um da do outro. Vale preservar limites.',
    tensao: 'O Quíron de um e o Netuno do outro se atritam: idealização do cuidado e decepção. Vale ajudar sem se perder e aceitar ajuda sem se anular.',
  },
  'quiron-plutao': {
    afinidade: 'O Quíron de um e o Plutão do outro se entendem: vínculo que transforma, com coragem de olhar para o que dói. Vale ir por etapas.',
    encontro: 'O Quíron de um e o Plutão do outro no mesmo ponto: intensidade que toca fundo em pontos sensíveis. Vale pedir apoio quando pesar.',
    tensao: 'O Quíron de um e o Plutão do outro se atritam: poder e controle que tocam dores antigas. Vale reconhecer o medo e evitar apontar culpados.',
  },
  'lilith-sol': {
    afinidade: 'A Lilith de um e o Sol do outro se entendem: o outro admira a autenticidade do primeiro. Vale se mostrar sem máscara.',
    encontro: 'A Lilith de um e o Sol do outro no mesmo ponto: atração forte, com a liberdade de um despertando a identidade do outro. Vale respeitar as diferenças.',
    tensao: 'A Lilith de um e o Sol do outro se atritam: a recusa de um desafia a vontade do outro. Vale conversar sobre limites sem disputa.',
  },
  'lilith-lua': {
    afinidade: 'A Lilith de um e a Lua do outro se entendem: aceitação do que é cru e profundo nas emoções. Vale dar voz ao que costuma ficar guardado.',
    encontro: 'A Lilith de um e a Lua do outro no mesmo ponto: o que não se diz vem à tona, com intensidade emocional. Vale acolher sem julgar.',
    tensao: 'A Lilith de um e a Lua do outro se atritam: a recusa de um incomoda a necessidade de acolhimento do outro. Vale falar antes de se afastar.',
  },
  'lilith-mercurio': {
    afinidade: 'A Lilith de um e o Mercúrio do outro se entendem: conversa franca, sem filtro e sem medo de dizer. Vale ouvir com a mesma abertura.',
    encontro: 'A Lilith de um e o Mercúrio do outro no mesmo ponto: palavras que dizem o que se cala, com franqueza forte. Vale escolher o momento.',
    tensao: 'A Lilith de um e o Mercúrio do outro se atritam: ironia e palavras duras. Vale medir o impacto sem calar o que importa.',
  },
  'lilith-venus': {
    afinidade: 'A Lilith de um e a Vênus do outro se entendem: atração livre e afeto sem máscara. Vale combinar liberdade com cuidado.',
    encontro: 'A Lilith de um e a Vênus do outro no mesmo ponto: magnetismo e desejo, com recusa a papéis prontos. Vale conversar sobre o que cada um quer.',
    tensao: 'A Lilith de um e a Vênus do outro se atritam: atração e receio de se prender, com ciúme ou rejeição. Vale dizer o que se quer antes de reagir.',
  },
  'lilith-marte': {
    afinidade: 'A Lilith de um e o Marte do outro se entendem: coragem e desejo que se estimulam, com espontaneidade. Vale dar direção à força.',
    encontro: 'A Lilith de um e o Marte do outro no mesmo ponto: energia crua e intensa, com desafio e atração. Vale esperar um instante entre o impulso e o ato.',
    tensao: 'A Lilith de um e o Marte do outro se atritam: raiva e rebeldia, com desafio a limites. Vale negociar, em vez de apenas se opor.',
  },
  'lilith-jupiter': {
    afinidade: 'A Lilith de um e o Júpiter do outro se entendem: liberdade que se expande e generosidade com o que é diferente. Vale incluir o outro nessa abertura.',
    encontro: 'A Lilith de um e o Júpiter do outro no mesmo ponto: vontade de viver sem amarras, com exagero. Vale medir o que a liberdade exige.',
    tensao: 'A Lilith de um e o Júpiter do outro se atritam: excesso e desafio às regras. Vale ouvir o que o outro vê.',
  },
  'lilith-saturno': {
    afinidade: 'A Lilith de um e o Saturno do outro se entendem: o outro dá estrutura ao desejo do primeiro, sem sufocar. Vale manter abertura ao inesperado.',
    encontro: 'A Lilith de um e o Saturno do outro no mesmo ponto: tensão entre desejo e limite. Vale conversar sobre as regras que fazem sentido.',
    tensao: 'A Lilith de um e o Saturno do outro se atritam: sensação de repressão e de rebeldia. Vale rever quais regras são próprias e quais foram herdadas.',
  },
  'lilith-urano': {
    afinidade: 'A Lilith de um e o Urano do outro se entendem: independência e originalidade que se reconhecem. Vale manter os laços escolhidos.',
    encontro: 'A Lilith de um e o Urano do outro no mesmo ponto: rebeldia criativa e atração pelo diferente. Vale transformar a ruptura em construção.',
    tensao: 'A Lilith de um e o Urano do outro se atritam: reações súbitas e desafio a tudo que prende. Vale distinguir o que é preciso romper do que só incomoda.',
  },
  'lilith-netuno': {
    afinidade: 'A Lilith de um e o Netuno do outro se entendem: sensualidade sutil e abertura ao mistério. Vale manter os pés no chão.',
    encontro: 'A Lilith de um e o Netuno do outro no mesmo ponto: desejo difuso e fantasia, com projeções. Vale olhar o outro como ele é.',
    tensao: 'A Lilith de um e o Netuno do outro se atritam: idealização do proibido e confusão entre desejo e ilusão. Vale conferir o que se quer de fato.',
  },
  'lilith-plutao': {
    afinidade: 'A Lilith de um e o Plutão do outro se entendem: intensidade e magnetismo que transformam. Vale agir com consciência do alcance da força.',
    encontro: 'A Lilith de um e o Plutão do outro no mesmo ponto: atração forte e poder bruto, com a sombra à mostra. Vale usar a intensidade sem dominar nem se anular.',
    tensao: 'A Lilith de um e o Plutão do outro se atritam: disputas intensas, obsessão e controle. Vale reconhecer o que se projeta antes de reagir.',
  },
  'quiron-lilith': {
    afinidade: 'O Quíron de um e a Lilith do outro se entendem: a sensibilidade de um acolhe a liberdade do outro. Vale dar espaço ao que pede voz.',
    encontro: 'O Quíron de um e a Lilith do outro no mesmo ponto: o que dói e o que se recusa se encontram, com intensidade. Vale reconhecer o que dói sem ataque nem retirada.',
    tensao: 'O Quíron de um e a Lilith do outro se atritam: a recusa de um toca a sensibilidade do outro. Vale transformar a mágoa em limite claro.',
  },
  'quiron-quiron': {
    afinidade: 'Os dois Quírons se entendem: reconhecimento das dores um do outro e jeito de cuidar parecido. Vale se apoiar sem ficar só nas dores.',
    encontro: 'Os dois Quírons no mesmo ponto: sensibilidades parecidas, com muita empatia e risco de reabrir as mesmas dores. Vale cuidar de si ao cuidar do outro.',
    tensao: 'Os dois Quírons se atritam: pontos sensíveis diferentes que se tocam sem querer. Vale perguntar o que machuca.',
  },
  'lilith-lilith': {
    afinidade: 'As duas Liliths se entendem: recusas e desejos que se reconhecem, com liberdade partilhada. Vale celebrar o que cada um não abre mão.',
    encontro: 'As duas Liliths no mesmo ponto: independência parecida, com cumplicidade e também choque. Vale combinar espaço.',
    tensao: 'As duas Liliths se atritam: recusas que se chocam e desejos de espaço diferentes. Vale conversar sobre o que cada um não negocia.',
  },
};
