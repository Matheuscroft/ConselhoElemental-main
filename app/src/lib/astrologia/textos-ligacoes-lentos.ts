/**
 * Textos próprios das ligações entre duas pessoas (ADR-013) entre os planetas lentos: Júpiter, Saturno, Urano,
 * Netuno e Plutão entre si e com eles mesmos (15 pares). Aspectos que duram anos: o de um astro com ele mesmo costuma
 * dizer que as duas pessoas são da mesma geração. Três textos por par: afinidade (sextil e trígono), encontro
 * (conjunção) e tensão (quadratura e oposição). Reflexão, sem previsão. Em revisão.
 */
import type { TextosDaLigacao } from './textos-ligacoes-pessoais';

export const LIGACAO_DOS_LENTOS: Readonly<Record<string, TextosDaLigacao>> = {
  'jupiter-jupiter': {
    afinidade: 'Os dois Júpiteres se entendem: otimismo e visão de mundo compatíveis. Vale partilhar o que cada um acredita.',
    encontro: 'Os dois Júpiteres no mesmo ponto: crenças e confiança parecidas, o que costuma indicar a mesma fase da vida. Vale conversar sobre onde cada um quer crescer.',
    tensao: 'Os dois Júpiteres se atritam: ideias diferentes do que é crescer e no que acreditar. Vale respeitar o que cada um acredita.',
  },
  'saturno-saturno': {
    afinidade: 'Os dois Saturnos se entendem: noção parecida de responsabilidade e de limite. Vale deixar espaço para a leveza.',
    encontro: 'Os dois Saturnos no mesmo ponto: a mesma fase de amadurecimento e de cobrança, comum a quem tem idades próximas. Vale se apoiar nas responsabilidades.',
    tensao: 'Os dois Saturnos se atritam: ideias diferentes de dever e de limite. Vale combinar o que cada um espera.',
  },
  'urano-urano': {
    afinidade: 'Os dois Uranos se entendem: apreço parecido pela liberdade e pela novidade, comum a quem é da mesma geração. Vale experimentar juntos.',
    encontro: 'Os dois Uranos no mesmo ponto: mesma geração, com ideias de mudança parecidas. Vale cuidar para que a afinidade não vire só rebeldia.',
    tensao: 'Os dois Uranos se atritam: visões diferentes de liberdade e de mudança. Vale ouvir o que o outro chama de novo.',
  },
  'netuno-netuno': {
    afinidade: 'Os dois Netunos se entendem: sonhos e ideais parecidos, comuns à mesma geração. Vale dar forma ao que se imagina.',
    encontro: 'Os dois Netunos no mesmo ponto: mesma geração, com sensibilidade e ideais parecidos. Vale conferir a realidade juntos.',
    tensao: 'Os dois Netunos se atritam: ideais diferentes, de gerações vizinhas. Vale conversar sobre o que cada um sonha.',
  },
  'plutao-plutao': {
    afinidade: 'Os dois Plutões se entendem: ideias parecidas de poder e transformação, comuns à mesma geração. Vale usar a força para reconstruir.',
    encontro: 'Os dois Plutões no mesmo ponto: mesma geração, com marcas coletivas parecidas. Vale lembrar que o que é pessoal também conta.',
    tensao: 'Os dois Plutões se atritam: visões diferentes de poder e de transformação. Vale conversar sobre o que cada um teme perder.',
  },
  'jupiter-saturno': {
    afinidade: 'O Júpiter de um e o Saturno do outro se entendem: otimismo que encontra estrutura. Vale somar fé e método.',
    encontro: 'O Júpiter de um e o Saturno do outro no mesmo ponto: expansão e limite se misturam. Vale equilibrar o sonho e o plano.',
    tensao: 'O Júpiter de um e o Saturno do outro se atritam: um quer ampliar e o outro quer conter. Vale combinar o que se arrisca e o que se protege.',
  },
  'jupiter-urano': {
    afinidade: 'O Júpiter de um e o Urano do outro se entendem: abertura ao novo e confiança na mudança. Vale experimentar juntos.',
    encontro: 'O Júpiter de um e o Urano do outro no mesmo ponto: entusiasmo e novidade se somam. Vale dar continuidade ao que começa bem.',
    tensao: 'O Júpiter de um e o Urano do outro se atritam: pressa em mudar e exagero nos planos. Vale testar antes de largar o que existe.',
  },
  'jupiter-netuno': {
    afinidade: 'O Júpiter de um e o Netuno do outro se entendem: fé e imaginação, com generosidade. Vale ancorar o ideal em ações possíveis.',
    encontro: 'O Júpiter de um e o Netuno do outro no mesmo ponto: idealismo e compaixão ampliados. Vale conferir a realidade.',
    tensao: 'O Júpiter de um e o Netuno do outro se atritam: promessas vagas e expectativas infladas. Vale escolher metas com contorno claro.',
  },
  'jupiter-plutao': {
    afinidade: 'O Júpiter de um e o Plutão do outro se entendem: ambição e profundidade em direção parecida. Vale usar a influência com responsabilidade.',
    encontro: 'O Júpiter de um e o Plutão do outro no mesmo ponto: ambição e poder se somam. Vale reconhecer o limite do que é possível.',
    tensao: 'O Júpiter de um e o Plutão do outro se atritam: disputa por influência e por espaço. Vale dividir e reconhecer o valor do outro.',
  },
  'saturno-urano': {
    afinidade: 'O Saturno de um e o Urano do outro se entendem: ordem e novidade em equilíbrio. Vale inovar com base firme.',
    encontro: 'O Saturno de um e o Urano do outro no mesmo ponto: estrutura e ruptura se misturam. Vale construir o novo sem destruir o que é útil.',
    tensao: 'O Saturno de um e o Urano do outro se atritam: tradição contra mudança. Vale conversar sobre o que preservar e o que renovar.',
  },
  'saturno-netuno': {
    afinidade: 'O Saturno de um e o Netuno do outro se entendem: estrutura que dá forma ao sonho. Vale manter o contato com o que não se mede.',
    encontro: 'O Saturno de um e o Netuno do outro no mesmo ponto: realidade e ideal se encontram. Vale construir devagar o que se imagina.',
    tensao: 'O Saturno de um e o Netuno do outro se atritam: o prático e o sonhado divergem. Vale testar o sonho em passos pequenos.',
  },
  'saturno-plutao': {
    afinidade: 'O Saturno de um e o Plutão do outro se entendem: resistência e foco em conjunto. Vale usar a força sem rigidez.',
    encontro: 'O Saturno de um e o Plutão do outro no mesmo ponto: seriedade e intensidade se juntam. Vale não endurecer demais para suportar.',
    tensao: 'O Saturno de um e o Plutão do outro se atritam: pressão, controle e peso. Vale distribuir responsabilidade e pedir apoio.',
  },
  'urano-netuno': {
    afinidade: 'O Urano de um e o Netuno do outro se entendem: inovação e intuição que se alimentam. Vale transformar a visão em obra.',
    encontro: 'O Urano de um e o Netuno do outro no mesmo ponto: ideias novas e sensibilidade se misturam. Vale ancorar a intuição em algo verificável.',
    tensao: 'O Urano de um e o Netuno do outro se atritam: ruptura e névoa. Vale esclarecer o que se quer antes de abandonar o que existe.',
  },
  'urano-plutao': {
    afinidade: 'O Urano de um e o Plutão do outro se entendem: coragem de mudar e de se reinventar. Vale dar direção à força de mudança.',
    encontro: 'O Urano de um e o Plutão do outro no mesmo ponto: renovação e transformação se somam. Vale conduzir a mudança com cuidado pelos outros.',
    tensao: 'O Urano de um e o Plutão do outro se atritam: mudança e controle em choque. Vale ouvir os dois lados antes de agir.',
  },
  'netuno-plutao': {
    afinidade: 'O Netuno de um e o Plutão do outro se entendem: sensibilidade e profundidade que se completam. Vale usar a profundidade com ternura.',
    encontro: 'O Netuno de um e o Plutão do outro no mesmo ponto: processos profundos e coletivos se misturam. Vale sustentar a presença no cotidiano.',
    tensao: 'O Netuno de um e o Plutão do outro se atritam: confusão de limites e vontade de controle. Vale buscar clareza e apoio confiável.',
  },
};
