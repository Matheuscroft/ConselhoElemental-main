/**
 * As tiragens prontas da fase 1 (ADR-014). As perguntas são de reflexão: nenhuma posição promete o que vem.
 * A leitura guarda uma cópia das posições (`leitura.ts`), então mudar um texto aqui não altera leituras antigas.
 */
export interface Posicao { id: string; nome: string; pergunta: string }
export interface VersaoDaTiragem { id: string; nome: string; posicoes: readonly Posicao[] }
export interface Tiragem { id: string; nome: string; descricao: string; /** A primeira é a padrão; quase todas têm uma só. */ versoes: readonly VersaoDaTiragem[] }

type Itens = ReadonlyArray<readonly [string, string, string]>;
const posicoes = (itens: Itens): readonly Posicao[] => itens.map(([id, nome, pergunta]) => ({ id, nome, pergunta }));
const unica = (itens: Itens): readonly VersaoDaTiragem[] => [{ id: 'padrao', nome: 'Padrão', posicoes: posicoes(itens) }];

export const TIRAGENS: readonly Tiragem[] = [
  {
    id: 'uma-carta', nome: 'Uma carta', descricao: 'Um ponto de partida para pensar no dia ou numa pergunta só.',
    versoes: unica([['carta', 'A carta', 'O que merece a minha atenção agora?']]),
  },
  {
    id: 'tres-cartas', nome: 'Três cartas', descricao: 'Curta e direta, boa para uma questão concreta.',
    versoes: [
      {
        id: 'situacao', nome: 'Situação, obstáculo e conselho', posicoes: posicoes([
          ['situacao', 'Situação', 'O que está acontecendo?'],
          ['obstaculo', 'Obstáculo', 'O que dificulta, por dentro ou por fora?'],
          ['conselho', 'Conselho', 'Que atitude pode ajudar?'],
        ]),
      },
      {
        id: 'tempo', nome: 'Passado, presente e futuro', posicoes: posicoes([
          ['passado', 'Passado', 'O que trouxe a questão até aqui?'],
          ['presente', 'Presente', 'O que pede atenção hoje?'],
          ['futuro', 'Futuro', 'Para onde isso parece se mover, se nada mudar?'],
        ]),
      },
    ],
  },
  {
    id: 'dois-caminhos', nome: 'Dois caminhos', descricao: 'Para comparar duas opções antes de escolher.',
    versoes: unica([
      ['ponto-de-partida', 'Onde estou', 'De que lugar eu faço essa escolha?'],
      ['a-oferece', 'Caminho A: oferece', 'O que esse caminho tem a oferecer?'],
      ['a-pede', 'Caminho A: pede', 'O que esse caminho pede de mim?'],
      ['b-oferece', 'Caminho B: oferece', 'O que esse caminho tem a oferecer?'],
      ['b-pede', 'Caminho B: pede', 'O que esse caminho pede de mim?'],
    ]),
  },
  {
    id: 'quatro-elementos', nome: 'Quatro Elementos', descricao: 'A tiragem do Domínio do Mago: uma carta para cada elemento.',
    versoes: unica([
      ['fogo', 'Fogo, Agir', 'O que pede a minha ação?'],
      ['ar', 'Ar, Saber', 'O que preciso entender ou dizer?'],
      ['agua', 'Água, Fluir', 'O que preciso sentir e deixar passar?'],
      ['terra', 'Terra, Sustentar', 'O que preciso cuidar e manter?'],
    ]),
  },
  {
    id: 'ferradura', nome: 'Ferradura', descricao: 'Sete cartas em arco, para olhar uma questão por vários lados.',
    versoes: unica([
      ['passado', 'Passado', 'O que ainda pesa ou ajuda, vindo de antes?'],
      ['presente', 'Presente', 'Como a questão está hoje?'],
      ['oculto', 'O que não se vê', 'O que eu não estou percebendo?'],
      ['obstaculo', 'Obstáculo', 'O que dificulta o próximo passo?'],
      ['em-volta', 'Em volta', 'Como as pessoas e o ambiente participam disso?'],
      ['conselho', 'Conselho', 'Que atitude pode ajudar?'],
      ['direcao', 'Direção', 'Para onde isso parece se mover, se nada mudar?'],
    ]),
  },
  {
    id: 'cruz-celta', nome: 'Cruz celta', descricao: 'Dez cartas, para uma questão grande e com tempo para ler com calma.',
    versoes: unica([
      ['centro', 'O centro', 'Qual é o coração da questão?'],
      ['cruzamento', 'O que atravessa', 'O que se opõe ou complica?'],
      ['acima', 'Acima', 'O que eu busco ou tenho como ideal aqui?'],
      ['abaixo', 'Abaixo', 'Que raiz sustenta essa situação?'],
      ['atras', 'Atrás', 'O que está ficando para trás?'],
      ['a-frente', 'À frente', 'O que começa a se aproximar?'],
      ['eu', 'Eu', 'Como estou me colocando nisso?'],
      ['em-volta', 'Em volta', 'Como as pessoas e o ambiente participam?'],
      ['esperancas-e-receios', 'Esperanças e receios', 'O que eu desejo e temo ao mesmo tempo?'],
      ['sintese', 'Síntese', 'O que o conjunto me convida a considerar?'],
    ]),
  },
];

export const tiragemPorId = (id: string): Tiragem | undefined => TIRAGENS.find(tiragem => tiragem.id === id);
