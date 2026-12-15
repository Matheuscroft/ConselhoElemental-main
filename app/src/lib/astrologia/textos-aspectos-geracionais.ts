/**
 * Textos próprios dos aspectos entre os planetas lentos (Júpiter, Saturno, Urano, Netuno e Plutão): 10 pares,
 * 5 aspectos cada, 50 textos (ADR-013). Esses aspectos duram anos e marcam gerações; por isso falam do tema e de
 * como ele se mostra em cada pessoa. Sem "você", porque também aparecem no mapa de outra pessoa. Em revisão.
 */
import type { TipoDeAspecto } from './aspectos';

export const ASPECTO_ENTRE_LENTOS: Readonly<Record<string, Record<TipoDeAspecto, string>>> = {
  'jupiter-saturno': {
    conjuncao: 'Expansão e limite se juntam: ambição realista, crescimento por etapas e senso de oportunidade com responsabilidade. Vale deixar o plano amadurecer sem abrir mão da fé.',
    sextil: 'Confiança e prudência colaboram quando há um gesto: planejar com metas viáveis, construir aos poucos. Vale somar otimismo e método.',
    quadratura: 'A vontade de crescer e a necessidade de cautela se atritam: ora o excesso de projetos, ora o freio por medo. Vale dosar o passo e escolher onde aplicar a energia.',
    trigono: 'Crescimento e estrutura fluem: confiança com pé no chão, bom senso para planejar e persistir. Vale arriscar de vez em quando, para a prudência não virar acomodação.',
    oposicao: 'Otimismo e cautela ficam em polos opostos: ora tudo parece possível, ora tudo parece pesado. Vale buscar o meio, em que o sonho tem ponte.',
  },
  'jupiter-urano': {
    conjuncao: 'Expansão e novidade se juntam: ideias amplas, vontade de liberdade e abertura ao inesperado. Vale transformar o entusiasmo em algo que se sustente.',
    sextil: 'A abertura ao novo ganha apoio com um gesto: experimentar, viajar, aprender algo fora do hábito. Vale aproveitar as oportunidades que surgem de lados inesperados.',
    quadratura: 'Otimismo e inquietude se atritam: mudanças demais, promessas de liberdade, saltos sem preparo. Vale testar antes de largar o que existe.',
    trigono: 'Confiança e originalidade fluem: visão ampla, boa recepção ao diferente e oportunidades inesperadas. Vale dar continuidade ao que começa bem.',
    oposicao: 'O desejo de crescer dentro do conhecido e o de romper com ele ficam em polos opostos. Vale ouvir quem pensa diferente e rever convicções.',
  },
  'jupiter-netuno': {
    conjuncao: 'Fé e imaginação se fundem: idealismo, compaixão e sensibilidade ao que é maior. Vale conferir a realidade, para o ideal não virar ilusão.',
    sextil: 'A inspiração ganha apoio com um gesto: arte, serviço ao outro, prática espiritual. Vale dar forma concreta ao que se sonha.',
    quadratura: 'Fé e ilusão se atritam: expectativas infladas, idealização, promessas vagas. Vale checar fatos e escolher metas com contorno claro.',
    trigono: 'Esperança e sensibilidade fluem: generosidade, imaginação e confiança no que é sutil. Vale ancorar a inspiração em ações possíveis.',
    oposicao: 'O ideal e a realidade ficam em polos opostos, e pode haver desencanto ou entusiasmo por causas e pessoas. Vale distinguir o que inspira do que só promete.',
  },
  'jupiter-plutao': {
    conjuncao: 'Expansão e profundidade se juntam: ambição grande, vontade de influenciar e de transformar o que está ao alcance. Vale usar a influência com responsabilidade.',
    sextil: 'O desejo de crescer e a capacidade de se transformar colaboram quando há um gesto: aprofundar um estudo, assumir um papel. Vale escolher onde pôr a força.',
    quadratura: 'Ambição e poder se atritam: vontade de ter ou de controlar mais do que cabe. Vale reconhecer o limite do que é possível sem impor.',
    trigono: 'Crescimento e transformação fluem: resiliência, visão estratégica e senso de propósito. Vale colocar o poder pessoal a serviço de algo maior.',
    oposicao: 'Crescer e dominar ficam em polos opostos, e as relações trazem disputas de influência. Vale dividir espaço e reconhecer o valor do outro.',
  },
  'saturno-urano': {
    conjuncao: 'Estrutura e ruptura se juntam: tensão entre o que se mantém e o que precisa mudar, e vontade de renovar com método. Vale construir o novo sem destruir o que é útil.',
    sextil: 'Ordem e novidade colaboram quando há um gesto: reformar aos poucos, testar dentro de um plano. Vale inovar com base firme.',
    quadratura: 'Tradição e mudança se atritam: resistência ao novo, ou rompimentos bruscos contra regras. A tensão pede reforma. Vale ajustar o que não funciona, sem arrasar tudo.',
    trigono: 'Estrutura e originalidade fluem: inovação sustentável, mudanças planejadas e liberdade com responsabilidade. Vale não se acomodar no que deu certo.',
    oposicao: 'O conhecido e o inédito ficam em polos opostos, e disputas entre segurança e liberdade aparecem à volta. Vale conversar sobre o que preservar e o que renovar.',
  },
  'saturno-netuno': {
    conjuncao: 'Estrutura e sonho se juntam: vontade de dar forma ao ideal, e também o risco de dúvida ou desânimo. Vale construir devagar o que se imagina.',
    sextil: 'A disciplina serve à imaginação quando há um gesto: dar forma, criar uma rotina de prática. Vale tornar concreto o que se intui.',
    quadratura: 'Realidade e ideal se atritam: sensação de que o sonho esbarra em limites, ou de que a estrutura sufoca. Vale testar o sonho em pequenos passos.',
    trigono: 'Estrutura e sensibilidade fluem: criatividade com método, compaixão com limites. Vale manter o contato com o que não se mede.',
    oposicao: 'O prático e o sonhado ficam em polos opostos, e podem surgir desilusão ou idealização de quem representa ordem. Vale enxergar as pessoas e as regras como são.',
  },
  'saturno-plutao': {
    conjuncao: 'Estrutura e poder se fundem: seriedade, resistência e confronto com o que é duro. Há capacidade de reconstruir. Vale não endurecer demais para suportar.',
    sextil: 'A disciplina e a profundidade colaboram quando há um gesto: reformar com paciência, encerrar o que já cumpriu o seu papel. Vale persistir sem pressa.',
    quadratura: 'Limite e poder se atritam: pressão, controle e sensação de peso nas estruturas. A tensão fortalece, mas custa. Vale distribuir responsabilidade e pedir apoio.',
    trigono: 'Estrutura e transformação fluem: resistência, foco e capacidade de reconstruir com solidez. Vale usar essa força sem rigidez.',
    oposicao: 'Ordem e poder ficam em polos opostos, e conflitos com autoridades ou regras podem aparecer à volta. Vale negociar limites, e não apenas resistir.',
  },
  'urano-netuno': {
    conjuncao: 'Novidade e sensibilidade se juntam: imaginação que rompe padrões, visão do que ainda não existe e inquietude espiritual. Vale ancorar as intuições em algo verificável.',
    sextil: 'A intuição e a inovação colaboram com um gesto: criar, experimentar linguagens novas. Vale compartilhar o que se imagina.',
    quadratura: 'Ruptura e névoa se atritam: ideias confusas, ideais instáveis e mudanças sem rumo. Vale esclarecer o que se quer antes de abandonar o que existe.',
    trigono: 'Originalidade e intuição fluem: criatividade, abertura ao sutil e sensibilidade à mudança coletiva. Vale transformar a visão em obra.',
    oposicao: 'O novo e o ideal ficam em polos opostos, e pode haver atração por causas, grupos ou promessas de renovação. Vale examinar com calma antes de aderir.',
  },
  'urano-plutao': {
    conjuncao: 'Ruptura e transformação se juntam: mudanças profundas, desejo de reinventar estruturas e sensibilidade a viradas coletivas. Vale conduzir a mudança com cuidado pelos outros.',
    sextil: 'A vontade de renovar ganha apoio com um gesto: aderir a uma mudança necessária e agir nela. Vale escolher onde a mudança é urgente.',
    quadratura: 'Ruptura e poder se atritam: viradas bruscas, tensões coletivas e vontade de derrubar o que está posto. Vale distinguir o que precisa cair do que só incomoda.',
    trigono: 'Renovação e profundidade fluem: capacidade de mudar com coragem e de se reinventar. Vale dar direção à força de mudança.',
    oposicao: 'Liberdade e controle ficam em polos opostos, e as tensões aparecem em disputas entre mudar e impor. Vale ouvir os dois lados antes de agir.',
  },
  'netuno-plutao': {
    conjuncao: 'Sensibilidade e transformação se fundem: processos profundos e ligação com o que é coletivo e invisível. Vale sustentar a presença no cotidiano, para não se perder no que é grande.',
    sextil: 'A intuição e a profundidade colaboram com um gesto: terapia, arte, estudo do que está oculto. Vale dar nome ao que emerge.',
    quadratura: 'Ideal e poder se atritam: confusão de limites, ilusões coletivas e vontade de absorver ou ser absorvido. Vale buscar clareza e apoio confiável.',
    trigono: 'Sensibilidade e transformação fluem: empatia, intuição e capacidade de renovar o que é íntimo. Vale usar a profundidade com ternura.',
    oposicao: 'Dissolver e dominar ficam em polos opostos, e processos coletivos podem pesar. Vale cuidar da própria clareza em meio ao que é grande.',
  },
};
