/**
 * A escada das coisas, no Hermetismo (Matheus, 26/12/2026): da pedra a Deus, em seis degraus. A ordem e o que se dizia de cada um saem da fonte; "Em você" e a
 * pergunta são do app. É um mapa antigo: nenhum degrau vira nível, nota nem valor de ninguém. Puro.
 */
export interface Degrau { id: string; nome: string; tema: string; diziam: string; emVoce: string; observe: string; atalho?: { rotulo: string; para: string } }

/** De cima para baixo, como a escada se lê. */
export const DEGRAUS: readonly Degrau[] = [
  { id: 'deus', nome: 'Deus', tema: 'A fonte', diziam: 'Fica no alto, acima dos anjos. Tudo o que existe vem dele, degrau por degrau.', emVoce: 'O que você chama de sagrado, se chama.', observe: 'O que, para você, está acima de tudo?' },
  { id: 'anjos', nome: 'Anjos', tema: 'Mente sem corpo', diziam: 'São nove ordens, dos serafins aos arcanjos e anjos. A lista é de um autor que assinava Dionísio, entre os séculos V e VI.', emVoce: 'As horas em que você serve a algo maior do que você.', observe: 'A quem você ajudou sem ninguém ver?', atalho: { rotulo: 'As nove ordens, em Anjos', para: '/altar?compendio=anjos' } },
  { id: 'gente', nome: 'Gente', tema: 'O degrau do meio', diziam: 'Abaixo dos anjos e acima dos bichos: um pé no corpo e outro na mente.', emVoce: 'Pensar, escolher, contar histórias.', observe: 'Que escolha é sua hoje, e de mais ninguém?' },
  { id: 'bichos', nome: 'Bichos', tema: 'O que sente e anda', diziam: 'Eles se movem e sentem, o que as plantas não fariam.', emVoce: 'Ter fome, susto, sono e apego.', observe: 'O que o seu corpo está pedindo agora?' },
  { id: 'plantas', nome: 'Plantas', tema: 'O que cresce', diziam: 'Crescem e dão semente, mas não saem do lugar.', emVoce: 'Comer, crescer, sarar.', observe: 'O que em você cresce devagar, sem barulho?' },
  { id: 'pedras', nome: 'Pedras e metais', tema: 'O que fica', diziam: 'Não andam, não sentem e não crescem. O diamante era o rei das pedras. A alquimia se apoiava na escada para pensar que o chumbo podia chegar a ouro.', emVoce: 'Os ossos, o sal, o ferro do sangue.', observe: 'O que em você continua firme quando tudo muda?', atalho: { rotulo: 'Os metais, na Alquimia', para: '/altar?alquimia=metais' } },
];

export const TEXTOS_DA_ESCADA = {
  abertura: 'Da pedra a Deus, em seis degraus. É como muita gente na Europa imaginou o mundo por séculos. Toque num degrau.',
  origem: 'A ideia junta Platão, Aristóteles e, mais tarde, Plotino e Proclo. Cresceu na Idade Média e ficou completa no começo da era moderna.',
  cuidado: 'Ela também serviu para defender que reis mandassem e que cada um ficasse no seu lugar. A ciência a deixou no começo do século XX. Aqui é um mapa antigo: estar mais alto não é valer mais.',
  fora: 'Santo e "super-homem" não são degraus dela. O santo é gente, e o super-homem é uma ideia do filósofo Nietzsche, do século XIX.',
  deOnde: '"Em você" e as perguntas são do app.',
  fonte: { nome: 'A grande cadeia do ser', url: 'https://en.wikipedia.org/wiki/Great_chain_of_being' },
} as const;
