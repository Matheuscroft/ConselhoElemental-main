/**
 * As tiragens prontas (ADR-014): seis da fase 1 e, da fase 2, as da Lua e a do ano. As perguntas são de reflexão: nenhuma posição promete o que vem.
 * A leitura guarda uma cópia das posições (`leitura.ts`), então mudar um texto aqui não altera leituras antigas.
 */
export interface Posicao { id: string; nome: string; pergunta: string }
export interface VersaoDaTiragem { id: string; nome: string; posicoes: readonly Posicao[] }
export interface Tiragem { id: string; nome: string; descricao: string; /** A primeira é a padrão; quase todas têm uma só. */ versoes: readonly VersaoDaTiragem[] }

type Itens = ReadonlyArray<readonly [string, string, string]>;
/** Os ids das posições dos meses, sem acento, para a mesa. */
export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const;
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
  {
    id: 'lua-nova', nome: 'Lua nova', descricao: 'Cinco cartas para começar um ciclo: o que plantar e como cuidar.',
    versoes: unica([
      ['semente', 'Semente', 'O que quero plantar neste ciclo?'],
      ['solo', 'Solo', 'O que já existe e pode sustentar isso?'],
      ['cuidado', 'Cuidado', 'O que pede cuidado enquanto cresce?'],
      ['obstaculo', 'Obstáculo', 'O que pode atrapalhar, por dentro ou por fora?'],
      ['primeiro-passo', 'Primeiro passo', 'Qual é um passo possível ainda nesta semana?'],
    ]),
  },
  {
    id: 'lua-cheia', nome: 'Lua cheia', descricao: 'Cinco cartas para o meio do ciclo: o que ficou claro e o que soltar.',
    versoes: unica([
      ['luz', 'O que a luz mostra', 'O que ficou claro desde a lua nova?'],
      ['colheita', 'Colheita', 'O que floresceu, mesmo que pequeno?'],
      ['soltar', 'Soltar', 'O que posso deixar ir?'],
      ['gratidao', 'Gratidão', 'O que quero reconhecer e agradecer?'],
      ['seguir', 'Seguir', 'O que levo para a próxima lua nova?'],
    ]),
  },
  {
    id: 'ano', nome: 'O ano', descricao: 'Treze cartas para abrir um ano: um tema no centro e doze em volta.',
    versoes: [
      {
        id: 'casas', nome: 'As doze casas', posicoes: posicoes([
          ['tema', 'Tema do ano', 'O que atravessa o ano inteiro?'],
          ['casa-1', 'Casa 1, eu', 'Como quero me mostrar e começar?'],
          ['casa-2', 'Casa 2, recursos', 'O que me sustenta e o que eu valorizo?'],
          ['casa-3', 'Casa 3, conversa', 'O que preciso aprender, dizer ou escutar?'],
          ['casa-4', 'Casa 4, raízes', 'O que pede cuidado em casa e na família?'],
          ['casa-5', 'Casa 5, criar', 'Onde está a minha alegria e o que quero criar?'],
          ['casa-6', 'Casa 6, rotina', 'Que hábito ou cuidado com o corpo pede atenção?'],
          ['casa-7', 'Casa 7, os outros', 'O que as minhas parcerias me pedem?'],
          ['casa-8', 'Casa 8, mudança', 'O que está pronto para se transformar?'],
          ['casa-9', 'Casa 9, horizonte', 'Que ideia, estudo ou viagem me chama?'],
          ['casa-10', 'Casa 10, caminho', 'O que quero construir no trabalho e no mundo?'],
          ['casa-11', 'Casa 11, grupos', 'Com quem quero caminhar e o que sonhamos juntos?'],
          ['casa-12', 'Casa 12, recolhimento', 'O que pede silêncio, descanso ou fechamento?'],
        ]),
      },
      {
        id: 'meses', nome: 'Os doze meses', posicoes: posicoes([
          ['tema', 'Tema do ano', 'O que atravessa o ano inteiro?'],
          ...['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
            .map((mes, i) => [MESES[i], mes[0].toUpperCase() + mes.slice(1), `Em ${mes}, em que posso pôr a minha atenção?`] as const),
        ]),
      },
    ],
  },
];

export const tiragemPorId = (id: string): Tiragem | undefined => TIRAGENS.find(tiragem => tiragem.id === id);
