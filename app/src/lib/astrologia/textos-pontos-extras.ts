/**
 * Textos próprios de Quíron, Lilith e da Parte da Fortuna em cada signo e em cada casa (ADR-013): 6 listas de 12,
 * 72 textos. Os Nodos têm a sua própria área. Sem "você", porque também aparecem no mapa de outra pessoa.
 * Reflexão, sem previsão. Em revisão.
 */
import type { PontoExtraId } from './pontos';

export type PontoComTextoProprio = Extract<PontoExtraId, 'quiron' | 'lilith' | 'fortuna'>;

export const QUIRON_NO_SIGNO: readonly string[] = [
  'O ponto sensível pode estar em se afirmar: dúvida sobre ter direito de começar, de querer ou de se impor. Dessa delicadeza pode vir a coragem de ajudar quem hesita. Vale agir mesmo sem garantia de aprovação.',
  'O ponto sensível pode estar no merecimento e na segurança: o que se tem, o corpo e o conforto. Dessa delicadeza pode vir valor dado ao simples e a capacidade de oferecer estabilidade. Vale reconhecer o que já basta.',
  'O ponto sensível pode estar na palavra: ser entendido, ser ouvido, saber se expressar. Dessa delicadeza pode vir o jeito de ensinar e de escutar. Vale dar valor ao que se pensa, mesmo inacabado.',
  'O ponto sensível pode estar no pertencer: família, acolhimento, sentir-se em casa. Dessa delicadeza pode vir o talento de acolher quem está deslocado. Vale criar o abrigo que faltou.',
  'O ponto sensível pode estar em ser visto e valorizado: medo de não brilhar ou de ser demais. Dessa delicadeza pode vir a generosidade de reconhecer os outros. Vale se mostrar sem depender do aplauso.',
  'O ponto sensível pode estar na sensação de nunca fazer o bastante: autocrítica e cobrança com os detalhes. Dessa delicadeza pode vir o cuidado atento com o que é do outro. Vale aceitar o imperfeito.',
  'O ponto sensível pode estar nas relações: medo de rejeição, dúvida sobre ser escolhido ou sobre a justiça do que se recebe. Dessa delicadeza pode vir o talento de mediar. Vale equilibrar o que se dá e o que se recebe.',
  'O ponto sensível pode estar na confiança e na intimidade: medo de perder o controle, de trair ou de ser traído. Dessa delicadeza pode vir a profundidade e a coragem de atravessar crises ao lado de outros. Vale confiar aos poucos.',
  'O ponto sensível pode estar na fé e no sentido: dúvida sobre onde se encaixa e em que acreditar. Dessa delicadeza pode vir o talento de orientar e inspirar. Vale tratar as certezas com humildade.',
  'O ponto sensível pode estar na cobrança de ser forte: medo de falhar ou de não ser levado a sério. Dessa delicadeza pode vir uma responsabilidade amorosa. Vale pedir ajuda sem ver nisso um fracasso.',
  'O ponto sensível pode estar no não pertencer: sensação de ser diferente do grupo. Dessa delicadeza pode vir a lucidez de acolher quem foge ao padrão. Vale buscar grupos em que a diferença caiba.',
  'O ponto sensível pode estar nos limites e na dor alheia: absorver demais, querer salvar, escapar do que pesa. Dessa delicadeza pode vir uma compaixão ampla. Vale proteger a própria energia.',
];

export const QUIRON_NA_CASA: readonly string[] = [
  'O ponto sensível pode aparecer no modo de se apresentar: insegurança com a própria imagem ou com a primeira impressão. Vale se mostrar como se é, aos poucos.',
  'O ponto sensível pode aparecer nos valores e no merecimento: o que se vale, o que se tem, o que dá segurança. Vale separar o valor próprio do que se possui.',
  'O ponto sensível pode aparecer na fala, no estudo e no convívio próximo: medo de não ser entendido ou de parecer menos. Vale escrever, perguntar e compartilhar sem exigir perfeição.',
  'O ponto sensível pode aparecer na casa, na família e nas raízes: sensação de não pertencer ou de carregar dores antigas do lar. Vale construir um lugar que acolha.',
  'O ponto sensível pode aparecer na criação, no prazer e na alegria: receio de se expor ao criar ou de merecer diversão. Vale brincar sem plateia.',
  'O ponto sensível pode aparecer na rotina e no cuidado diário: cobrança excessiva e cansaço com o cotidiano. Vale organizar o dia com menos exigência e mais atenção a si.',
  'O ponto sensível pode aparecer nas parcerias: receio de se abrir, de depender ou de repetir dores antigas. Vale escolher quem escuta e dizer o que se precisa.',
  'O ponto sensível pode aparecer na intimidade e na confiança: medo de se entregar, de perdas e de viradas. Vale ir devagar e buscar quem sustente.',
  'O ponto sensível pode aparecer nas crenças, nas viagens e na busca de sentido: dúvida sobre no que acreditar ou sensação de estar deslocado. Vale buscar o sentido na prática, sem pressa de resposta.',
  'O ponto sensível pode aparecer na vocação e na imagem pública: medo de não estar à altura ou insegurança com o reconhecimento. Vale lembrar que o ofício também nasce do que se sentiu.',
  'O ponto sensível pode aparecer nas amizades e nos grupos: sensação de não pertencer ou de ser diferente. Vale buscar grupos pequenos em que a diferença seja bem-vinda.',
  'O ponto sensível pode aparecer no recolhimento e nos bastidores: dores guardadas e a sensação de carregar o que não se diz. Vale dar espaço ao silêncio e a um apoio de confiança.',
];

export const LILITH_NO_SIGNO: readonly string[] = [
  'O que não se deixa domar pode ser a vontade crua: recusa a pedir licença e impulso de enfrentar o que limita. Vale canalizar a força para o que importa, sem brigar por reflexo.',
  'O que não se deixa domar pode ser o desejo do corpo e do prazer: recusa a abrir mão do que se quer ou a ser usado. Vale reconhecer o desejo sem culpa e sem apego.',
  'O que não se deixa domar pode ser a curiosidade e a fala sem filtro: recusa a calar ou a ter uma só versão. Vale escolher o momento, sem perder a verdade.',
  'O que não se deixa domar pode ser a necessidade de acolher e de ser acolhido do próprio jeito: recusa a papéis de cuidado impostos. Vale pedir cuidado sem tantas condições.',
  'O que não se deixa domar pode ser o orgulho e o desejo de brilhar sem pedir licença: recusa a se diminuir. Vale ocupar espaço sem exigir aplauso.',
  'O que não se deixa domar pode ser a recusa a ser perfeito ou útil por obrigação: rebeldia contra a cobrança de se encaixar. Vale permitir o imperfeito.',
  'O que não se deixa domar pode ser a recusa a agradar sempre: desejo de relações em que a verdade caiba, sem máscara. Vale dizer o que se quer em vez de ceder para evitar conflito.',
  'O que não se deixa domar pode ser a intensidade e o desejo sem disfarce: recusa à superficialidade, magnetismo e sombra. Vale usar a profundidade sem controlar nem se esconder.',
  'O que não se deixa domar pode ser a liberdade de crer e de ir: recusa a dogmas e a ser cercado. Vale manter a liberdade sem desprezar quem pensa diferente.',
  'O que não se deixa domar pode ser a recusa a obedecer sem sentido: desafio à autoridade e vontade de definir as próprias regras. Vale construir o próprio caminho com responsabilidade.',
  'O que não se deixa domar pode ser a independência radical: recusa a rótulos e a pertencer sem ser quem se é. Vale se aproximar sem se anular.',
  'O que não se deixa domar pode ser o mundo interior e o desejo difuso: recusa a limites rígidos e atração pelo que escapa à forma. Vale dar forma ao que se sente, para não se perder.',
];

export const LILITH_NA_CASA: readonly string[] = [
  'O que não se deixa domar pode aparecer na presença: um jeito que desafia expectativas e dificulta caber em moldes. Vale assumir a própria imagem sem pedir desculpa.',
  'O que não se deixa domar pode aparecer nos valores e no desejo de ter: recusa a depender ou a trocar o que se é por segurança. Vale reconhecer o que se quer ter e o que basta.',
  'O que não se deixa domar pode aparecer na fala e nas ideias: recusa a calar, humor cortante e ideias fora do padrão. Vale escolher onde e como dizer.',
  'O que não se deixa domar pode aparecer no lar e na família: recusa a papéis herdados ou conflito com o que se espera de quem é de casa. Vale definir o que é próprio e o que é herdado.',
  'O que não se deixa domar pode aparecer na criação e no desejo: expressão crua e prazer sem plateia. Vale criar sem pedir aprovação.',
  'O que não se deixa domar pode aparecer na rotina: recusa à obediência cega e a ser sobrecarregado. Vale organizar o dia segundo o próprio ritmo.',
  'O que não se deixa domar pode aparecer nas parcerias: recusa a ser dono ou propriedade e desejo de relações em que a verdade caiba. Vale combinar liberdade e acordo.',
  'O que não se deixa domar pode aparecer na intimidade: desejo intenso, sombra e confronto com o que se evita. Vale falar do que se deseja e do que se teme.',
  'O que não se deixa domar pode aparecer nas crenças e nas viagens: recusa a dogmas e a respostas prontas. Vale buscar o sentido por conta própria.',
  'O que não se deixa domar pode aparecer na vocação e na imagem pública: recusa a se encaixar em papéis esperados e desafio à autoridade. Vale construir um trabalho que caiba em quem se é.',
  'O que não se deixa domar pode aparecer nos grupos: recusa a seguir a maioria e incômodo com o que prende. Vale buscar grupos em que a diferença seja bem-vinda.',
  'O que não se deixa domar pode aparecer no íntimo e nos bastidores: desejos e raivas guardados que pedem escuta. Vale dar espaço ao silêncio e ao que se esconde, com um apoio de confiança.',
];

export const FORTUNA_NO_SIGNO: readonly string[] = [
  'As coisas tendem a fluir quando há iniciativa: começar, agir, abrir caminho. O bem-estar pode vir do movimento. Vale não confundir ímpeto com pressa.',
  'As coisas tendem a fluir com calma e prazer sensorial: corpo, natureza, boa comida, tempo sem pressa. O bem-estar pode vir do que é simples e firme. Vale cuidar para o conforto não virar acomodação.',
  'As coisas tendem a fluir na troca, no aprendizado e na conversa: variedade, curiosidade, muitos assuntos. O bem-estar pode vir de estar em contato. Vale escolher o que merece mais profundidade.',
  'As coisas tendem a fluir no acolhimento e no pertencer: casa, família escolhida, cuidar e ser cuidado. O bem-estar pode vir de um abrigo. Vale abrir a porta também para o novo.',
  'As coisas tendem a fluir na expressão e na alegria: criar, brincar, ser visto com generosidade. O bem-estar pode vir de se mostrar. Vale celebrar sem depender do palco.',
  'As coisas tendem a fluir no cuidado com os detalhes e na utilidade: rotina bem ajustada, trabalho bem feito. O bem-estar pode vir de servir com capricho. Vale deixar espaço para o descanso.',
  'As coisas tendem a fluir na harmonia, na parceria e no belo: conversa justa, ambientes agradáveis. O bem-estar pode vir do equilíbrio. Vale não abrir mão do que se quer para manter a paz.',
  'As coisas tendem a fluir na profundidade e na entrega: vínculos verdadeiros, processos de transformação, foco. O bem-estar pode vir de ir ao fundo. Vale confiar aos poucos.',
  'As coisas tendem a fluir na aventura e no sentido: viagens, estudos, fé, horizonte amplo. O bem-estar pode vir de acreditar em algo maior. Vale somar o entusiasmo ao compromisso.',
  'As coisas tendem a fluir no esforço e na construção: metas claras, persistência, marcos conquistados. O bem-estar pode vir de ver a obra crescer. Vale celebrar o caminho, e não só o resultado.',
  'As coisas tendem a fluir na amizade e na originalidade: grupos, causas, ideias novas. O bem-estar pode vir de pertencer sem se igualar. Vale incluir o afeto próximo entre os grandes planos.',
  'As coisas tendem a fluir na sensibilidade e na imaginação: arte, silêncio, compaixão. O bem-estar pode vir de se entregar ao que é sutil. Vale ancorar o sonho em algo concreto.',
];

export const FORTUNA_NA_CASA: readonly string[] = [
  'O bem-estar tende a vir pelo jeito de ser e de se apresentar: presença, iniciativa, autenticidade. Vale se mostrar sem se esconder.',
  'O bem-estar tende a vir pelo que se valoriza e se constrói com as próprias mãos: recursos, talentos, estabilidade. Vale reconhecer o que já se tem.',
  'O bem-estar tende a vir pelas conversas, pelos estudos e pela vizinhança: trocas, escrita, convívio próximo. Vale manter a curiosidade viva.',
  'O bem-estar tende a vir pela casa e pela família: raízes, abrigo, quem acolhe. Vale cuidar do lar como lugar de descanso.',
  'O bem-estar tende a vir pela criação e pelo prazer: arte, jogo, afeto e alegria. Vale reservar tempo para o que diverte.',
  'O bem-estar tende a vir pela rotina e pelo cuidado: hábitos bem ajustados e trabalho em que há sentido. Vale preservar as pausas.',
  'O bem-estar tende a vir pelas parcerias: relações de igual para igual, cooperação e conversa. Vale escolher bem com quem se caminha.',
  'O bem-estar tende a vir pela intimidade e pela confiança: vínculos fundos, partilha e renovação. Vale ir no ritmo do que é possível.',
  'O bem-estar tende a vir pelas viagens, pelos estudos e pelas crenças: horizontes amplos, sentido, aprendizado. Vale manter a abertura ao diferente.',
  'O bem-estar tende a vir pela vocação e pela imagem pública: obra, reconhecimento e trabalho com propósito. Vale lembrar que o ofício não é a pessoa inteira.',
  'O bem-estar tende a vir pelas amizades e pelos grupos: causas, planos em comum e gente que combina. Vale cultivar poucos vínculos, mas verdadeiros.',
  'O bem-estar tende a vir pelo recolhimento e pelos bastidores: silêncio, arte e o que se faz longe do olhar. Vale proteger espaços de descanso.',
];

export const PONTO_NO_SIGNO: Readonly<Record<PontoComTextoProprio, readonly string[]>> = {
  quiron: QUIRON_NO_SIGNO,
  lilith: LILITH_NO_SIGNO,
  fortuna: FORTUNA_NO_SIGNO,
};

export const PONTO_NA_CASA: Readonly<Record<PontoComTextoProprio, readonly string[]>> = {
  quiron: QUIRON_NA_CASA,
  lilith: LILITH_NA_CASA,
  fortuna: FORTUNA_NA_CASA,
};

export const temTextoProprio = (ponto: PontoExtraId): ponto is PontoComTextoProprio =>
  ponto === 'quiron' || ponto === 'lilith' || ponto === 'fortuna';
