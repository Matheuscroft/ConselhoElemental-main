/**
 * Textos próprios das ligações entre duas pessoas (ADR-013), para os pares que mais pesam numa comparação: os
 * mesmos astros de cada um (Sol, Lua, Mercúrio, Vênus e Marte) e os pares Sol-Lua, Vênus-Marte, Sol-Vênus,
 * Lua-Vênus, Sol-Marte e Lua-Marte. São 11 pares, 5 aspectos cada, 55 textos. A chave é "astro-astro", em qualquer
 * ordem: "o de um" e "o do outro" não dizem de quem é cada um, porque o aspecto vale nos dois sentidos.
 * Reflexão, sem previsão. Em revisão.
 */
import type { TipoDeAspecto } from './aspectos';
import { LIGACAO_DOS_ANGULOS } from './textos-ligacoes-angulos';
import { LIGACAO_DOS_LENTOS } from './textos-ligacoes-lentos';
import { LIGACAO_DOS_PESSOAIS, type GrupoDeLigacao, type TextosDaLigacao } from './textos-ligacoes-pessoais';
import { LIGACAO_DOS_PONTOS } from './textos-ligacoes-pontos';

export const LIGACAO_ENTRE_DOIS: Readonly<Record<string, Record<TipoDeAspecto, string>>> = {
  'sol-sol': {
    conjuncao: 'Os dois Sóis no mesmo ponto: jeitos de ser parecidos e vontades que se reconhecem. Pode haver afinidade grande e também disputa pelo mesmo espaço. Vale cada um ter o seu lugar.',
    sextil: 'Os dois Sóis se apoiam quando há um gesto: afinidade de propósito e incentivo mútuo. Vale reconhecer o que o outro traz de bom.',
    quadratura: 'Os dois Sóis se atritam: vontades que se esbarram e jeitos de ser que se desafiam. O atrito ensina a combinar. Vale conversar sobre quem decide o quê.',
    trigono: 'Os dois Sóis se entendem: respeito natural pelo jeito de ser um do outro. Vale cultivar a facilidade sem tomá-la por garantida.',
    oposicao: 'Os dois Sóis ficam em lados opostos: jeitos de ser complementares, que podem tanto atrair quanto se opor. Vale ver no outro o que falta, sem competir.',
  },
  'lua-lua': {
    conjuncao: 'As duas Luas no mesmo ponto: necessidades emocionais parecidas e entendimento com poucas palavras. Pode faltar quem equilibre os humores. Vale nomear o que cada um sente.',
    sextil: 'As duas Luas se apoiam quando há um gesto: acolhimento mútuo, se há conversa. Vale oferecer escuta com regularidade.',
    quadratura: 'As duas Luas se atritam: modos diferentes de lidar com as emoções e de se sentir seguro. Vale combinar o que cada um precisa quando está abalado.',
    trigono: 'As duas Luas se entendem: conforto, ritmo e jeito de cuidar parecidos. Vale lembrar de falar também do que é difícil.',
    oposicao: 'As duas Luas ficam em lados opostos: o que acalma um pode inquietar o outro, e cada um pode ver no outro o que falta em si. Vale respeitar os ritmos.',
  },
  'mercurio-mercurio': {
    conjuncao: 'Os dois Mercúrios no mesmo ponto: pensamentos e jeitos de falar parecidos, com conversa que flui. Vale ouvir também o que é diferente.',
    sextil: 'Os dois Mercúrios se apoiam: conversa estimulante e troca de ideias. Vale usar a troca para aprender juntos.',
    quadratura: 'Os dois Mercúrios se atritam: estilos de comunicar que se estranham, com risco de mal-entendidos. Vale perguntar o que o outro quis dizer.',
    trigono: 'Os dois Mercúrios se entendem: conversa fácil e humor parecido. Vale aprofundar os assuntos além do fácil.',
    oposicao: 'Os dois Mercúrios ficam em lados opostos: visões que se complementam ou se contradizem. Vale tratar as diferenças como pontos de vista, e não como erros.',
  },
  'venus-venus': {
    conjuncao: 'As duas Vênus no mesmo ponto: gostos e jeitos de amar parecidos. Vale perceber o que cada um precisa para se sentir querido.',
    sextil: 'As duas Vênus se apoiam: afinidade de gostos e carinho que se reconhece. Vale cultivar pequenos gestos.',
    quadratura: 'As duas Vênus se atritam: valores e modos de demonstrar afeto diferentes. Vale dizer como cada um gosta de ser amado.',
    trigono: 'As duas Vênus se entendem: harmonia, gosto compartilhado e bem-estar a dois. Vale cuidar do afeto mesmo quando está fácil.',
    oposicao: 'As duas Vênus ficam em lados opostos: gostos que se complementam e podem atrair. Vale negociar o que é diferente com leveza.',
  },
  'marte-marte': {
    conjuncao: 'Os dois Martes no mesmo ponto: energia e jeito de agir parecidos, com sintonia e também disputa. Vale combinar quem lidera em cada situação.',
    sextil: 'Os dois Martes se apoiam: ação em conjunto e estímulo mútuo. Vale escolher um projeto em comum.',
    quadratura: 'Os dois Martes se atritam: impulsos que se chocam, com discussões e competição. Vale fazer pausas e combinar como discordar com respeito.',
    trigono: 'Os dois Martes se entendem: ritmo parecido e cooperação na ação. Vale usar a energia juntos em algo que importe.',
    oposicao: 'Os dois Martes ficam em lados opostos: energias que se enfrentam ou se completam. Vale transformar a disputa em parceria.',
  },
  'sol-lua': {
    conjuncao: 'O Sol de um e a Lua do outro no mesmo ponto: sensação de ser compreendido, com a vontade de um encontrando o acolhimento do outro. Vale cuidar para um não ocupar o lugar do outro.',
    sextil: 'O Sol de um e a Lua do outro se apoiam: o que um é, o outro entende e acolhe. Vale demonstrar o apreço em palavras.',
    quadratura: 'O Sol de um e a Lua do outro se atritam: o que um quer pode ferir o que o outro sente. Vale conversar sobre as necessidades de cada um.',
    trigono: 'O Sol de um e a Lua do outro se entendem: acolhimento natural, numa combinação clássica de afinidade. Vale cuidar do que é fácil.',
    oposicao: 'O Sol de um e a Lua do outro ficam em lados opostos: atração forte e polaridade, em que um mostra e o outro sente. Vale equilibrar vontade e acolhimento.',
  },
  'venus-marte': {
    conjuncao: 'A Vênus de um e o Marte do outro no mesmo ponto: atração intensa, em que afeto e desejo se acendem. Vale combinar a atração com cuidado e conversa.',
    sextil: 'A Vênus de um e o Marte do outro se apoiam: atração com leveza e estímulo mútuo. Vale tomar a iniciativa de se aproximar.',
    quadratura: 'A Vênus de um e o Marte do outro se atritam: atração misturada a tensão ou impaciência. Vale dizer o que se quer com clareza e respeito.',
    trigono: 'A Vênus de um e o Marte do outro se entendem: a atração flui com facilidade. Vale cultivar o vínculo além da atração.',
    oposicao: 'A Vênus de um e o Marte do outro ficam em lados opostos: atração magnética, às vezes com disputa. Vale combinar o ritmo de cada um.',
  },
  'sol-venus': {
    conjuncao: 'O Sol de um e a Vênus do outro no mesmo ponto: carinho e admiração, com o outro valorizando o que o primeiro é. Vale expressar o apreço.',
    sextil: 'O Sol de um e a Vênus do outro se apoiam: simpatia e boa disposição. Vale cultivar pequenos gestos.',
    quadratura: 'O Sol de um e a Vênus do outro se atritam: afeto e vontade que nem sempre combinam. Vale dizer o que cada um espera.',
    trigono: 'O Sol de um e a Vênus do outro se entendem: harmonia e apreço. Vale agradecer.',
    oposicao: 'O Sol de um e a Vênus do outro ficam em lados opostos: atração e polaridade. Vale equilibrar a vontade de um com o afeto do outro.',
  },
  'lua-venus': {
    conjuncao: 'A Lua de um e a Vênus do outro no mesmo ponto: ternura e acolhimento, com conforto mútuo. Vale cuidar para o conforto não evitar conversas difíceis.',
    sextil: 'A Lua de um e a Vênus do outro se apoiam: o carinho chega com facilidade. Vale oferecer gestos pequenos.',
    quadratura: 'A Lua de um e a Vênus do outro se atritam: o que acalma um e o que agrada o outro divergem. Vale combinar as formas de carinho.',
    trigono: 'A Lua de um e a Vênus do outro se entendem: ternura e bem-estar. Vale cultivar o hábito do carinho.',
    oposicao: 'A Lua de um e a Vênus do outro ficam em lados opostos: afeto e necessidade emocional se complementam. Vale respeitar o ritmo de cada um.',
  },
  'sol-marte': {
    conjuncao: 'O Sol de um e o Marte do outro no mesmo ponto: estímulo e energia, com o outro movendo o que o primeiro quer. Pode haver também competição. Vale combinar o jogo.',
    sextil: 'O Sol de um e o Marte do outro se apoiam: incentivo e iniciativa a favor. Vale agir juntos.',
    quadratura: 'O Sol de um e o Marte do outro se atritam: provocação e disputa, com um se sentindo desafiado. Vale conversar sobre limites.',
    trigono: 'O Sol de um e o Marte do outro se entendem: parceria na ação. Vale usar a energia em projetos comuns.',
    oposicao: 'O Sol de um e o Marte do outro ficam em lados opostos: tensão que pode atrair ou provocar. Vale transformar o confronto em parceria.',
  },
  'lua-marte': {
    conjuncao: 'A Lua de um e o Marte do outro no mesmo ponto: emoções que se acendem, com um despertando reações no outro. Vale respeitar a sensibilidade e o ímpeto.',
    sextil: 'A Lua de um e o Marte do outro se apoiam: cuidado e energia se complementam. Vale agir pelo que o outro precisa.',
    quadratura: 'A Lua de um e o Marte do outro se atritam: o ímpeto de um pode machucar a sensibilidade do outro. Vale falar com delicadeza.',
    trigono: 'A Lua de um e o Marte do outro se entendem: proteção e disposição andam juntas. Vale equilibrar força e cuidado.',
    oposicao: 'A Lua de um e o Marte do outro ficam em lados opostos: sensibilidade e impulso em polos. Vale combinar o tempo da emoção e o da ação.',
  },
};

const GRUPO_DO_ASPECTO: Record<TipoDeAspecto, GrupoDeLigacao> = {
  conjuncao: 'encontro', sextil: 'afinidade', trigono: 'afinidade', quadratura: 'tensao', oposicao: 'tensao',
};

const POR_GRUPO: readonly Readonly<Record<string, TextosDaLigacao>>[] = [LIGACAO_DOS_PESSOAIS, LIGACAO_DOS_PONTOS, LIGACAO_DOS_LENTOS];

/** O texto próprio do par, em qualquer ordem. Com o Ascendente ou o Meio do Céu o texto vale para os cinco aspectos. */
export function textoProprioDaLigacao(a: string, b: string, tipo: TipoDeAspecto): string | null {
  const dosCinco = LIGACAO_ENTRE_DOIS[`${a}-${b}`]?.[tipo] ?? LIGACAO_ENTRE_DOIS[`${b}-${a}`]?.[tipo];
  if (dosCinco) return dosCinco;
  const grupo = GRUPO_DO_ASPECTO[tipo];
  for (const tabela of POR_GRUPO) {
    const texto = tabela[`${a}-${b}`]?.[grupo] ?? tabela[`${b}-${a}`]?.[grupo];
    if (texto) return texto;
  }
  return LIGACAO_DOS_ANGULOS[`${a}-${b}`] ?? LIGACAO_DOS_ANGULOS[`${b}-${a}`] ?? null;
}
