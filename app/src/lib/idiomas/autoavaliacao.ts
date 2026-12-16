/**
 * Autoavaliação guiada de ouvir, ler, conversar, falar e escrever (ADR-012). Ouvir, falar e escrever não cabem em múltipla
 * escolha, então a pessoa marca o que reconhece em si e o app sugere o nível; a sugestão só vale se ela aceitar.
 *
 * As frases são próprias, escritas aqui em português com a mesma ideia dos níveis A1 a C2 do CEFR (Conselho da Europa), e
 * não a grade oficial: copiar o texto do Conselho pede a tradução oficial, a citação do direito e, para uso num aplicativo,
 * uma permissão que não está escrita na página da grade. Quem quiser comparar tem o link da grade oficial na tela.
 * As daqui valem para qualquer idioma de escala CEFR, porque falam do que a pessoa consegue fazer, e não da língua.
 * Japonês, coreano e chinês têm frases próprias nas escalas deles (`autoavaliacao-japones.ts` e os outros), que também
 * falam da escrita. Rascunho, sem revisão de quem ensina idiomas. Só funções puras e texto; nada aqui guarda dado nem dá pontos.
 */
import type { Habilidade } from './idiomas';
import { ESCALAS, type Escala } from './mapa';
import { FRASES_CHINES } from './autoavaliacao-chines';
import { FRASES_COREANO } from './autoavaliacao-coreano';
import { FRASES_JAPONES } from './autoavaliacao-japones';

/** Os níveis que a autoavaliação cobre. */
export const NIVEIS_DA_AUTOAVALIACAO = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
/** Frases por nível e por habilidade. */
export const FRASES_POR_NIVEL = 3;
/** O nível vale com duas das três frases marcadas. */
export const MARCAS_PARA_VALER = 2;

type Tres = readonly [string, string, string];
/** Um grupo de três frases por nível, na ordem da escala. */
export type FrasesDaHabilidade = readonly Tres[];
export type FrasesPorHabilidade = Record<Habilidade, FrasesDaHabilidade>;

/** Onde a grade oficial está, para quem quiser comparar. */
export const GRADE_OFICIAL = 'https://www.coe.int/en/web/portfolio/self-assessment-grid';

export const FRASES: FrasesPorHabilidade = {
  ouvir: [
    ["Entendo cumprimentos, números e palavras do dia a dia quando a pessoa fala bem devagar.", "Respondo a perguntas simples sobre mim, como nome e de onde sou, se repetirem quando peço.", "Entendo avisos muito curtos e claros, como o número de uma plataforma anunciado no alto-falante."],
    ["Pego o essencial de conversas curtas sobre compras, comida, família ou trabalho, quando falam com clareza.", "Sigo indicações de caminho e instruções simples, como virar na segunda rua.", "Entendo a ideia principal de um recado de voz ou de um anúncio curto."],
    ["Acompanho o assunto de uma conversa normal sobre temas que conheço, mesmo perdendo algumas palavras.", "Entendo o ponto principal de notícias e vídeos curtos sobre assuntos do meu interesse, se a fala é clara.", "Acompanho uma explicação ou aula sobre algo familiar sem me perder."],
    ["Acompanho conversas rápidas entre falantes nativos, mesmo com sotaques diferentes.", "Entendo a maior parte de filmes, séries e podcasts sem legenda, mesmo com algumas gírias.", "Sigo uma palestra ou discussão longa sobre um tema complexo e percebo os argumentos."],
    ["Entendo falas longas e pouco organizadas, em que as ideias não vêm bem marcadas.", "Percebo o que fica nas entrelinhas: ironia, tom, ponto de vista e intenção.", "Entendo programas, debates e filmes com gírias e expressões regionais sem esforço."],
    ["Entendo qualquer fala, em qualquer velocidade, inclusive ao vivo, como entenderia na minha língua.", "Não perco o fio em conversas sobrepostas, com ruído ou com sotaques bem marcados.", "Percebo jogos de palavras, humor e referências culturais no que ouço."],
  ],
  ler: [
    ["Reconheço nomes, palavras e frases muito simples em cartazes, cardápios e avisos.", "Entendo cartões e mensagens de uma ou duas linhas, como um parabéns ou um recado.", "Leio e preencho um formulário simples com os meus dados."],
    ["Entendo textos curtos e simples do dia a dia, como anúncios, folhetos e horários.", "Pego o essencial de cartas e e-mails curtos sobre temas conhecidos.", "Acho uma informação específica numa lista, como num cardápio ou numa tabela de horários."],
    ["Leio textos sobre assuntos que conheço e entendo o que dizem sem consultar o dicionário a cada frase.", "Entendo, numa carta pessoal, o relato de acontecimentos, sentimentos e planos.", "Acompanho o enredo de um conto ou de um livro simples."],
    ["Leio artigos e reportagens sobre questões atuais e percebo o ponto de vista de quem escreveu.", "Leio um romance contemporâneo com algum apoio do dicionário.", "Busco o que preciso em várias fontes e ajusto o ritmo ao tipo de texto."],
    ["Entendo textos longos e difíceis, literários ou técnicos, e percebo o estilo.", "Leio documentos especializados da minha área sem muita dificuldade.", "Percebo o que o texto sugere sem dizer, como o tom e as intenções."],
    ["Leio com facilidade qualquer tipo de texto, inclusive abstratos, de estrutura complexa ou muito coloquiais.", "Entendo obras literárias e artigos especializados e aprecio as sutilezas de estilo.", "Percebo ironia, jogos de palavras e referências culturais escritos."],
  ],
  conversar: [
    ["Me apresento e faço perguntas básicas, como nome, idade e onde moro, se a pessoa fala devagar.", "Peço e entrego coisas com frases curtas, ajudado por gestos.", "Respondo a perguntas simples sobre assuntos imediatos e faço algumas."],
    ["Resolvo situações simples, como comprar algo, pedir comida ou perguntar o caminho.", "Mantenho uma conversa curta sobre o dia a dia, mesmo sem conseguir levá-la adiante sozinho.", "Convido, aceito, recuso e combino algo com frases simples."],
    ["Me viro na maior parte das situações numa viagem a um lugar onde se fala o idioma.", "Entro numa conversa sobre temas conhecidos sem preparar nada e dou a minha opinião.", "Troco informações sobre o cotidiano e explico quando não entendi."],
    ["Converso com falantes nativos com fluência e espontaneidade, sem que nenhum dos dois se canse.", "Participo de discussões, defendo minhas ideias e respondo aos argumentos.", "Me expresso com clareza, mesmo que de vez em quando procure uma palavra."],
    ["Me expresso com fluência e naturalidade, quase sem procurar palavras.", "Uso o idioma com flexibilidade em conversas sociais e profissionais.", "Retomo uma conversa que desandou, com tato, sem que se note a dificuldade."],
    ["Participo de qualquer conversa ou debate com facilidade, inclusive com gírias e expressões idiomáticas.", "Expresso nuances de significado com precisão.", "Contorno uma dificuldade com tanta naturalidade que quase ninguém percebe."],
  ],
  falar: [
    ["Digo onde moro e falo das pessoas que conheço, com frases simples e soltas.", "Falo de mim e do que faço, em poucas frases.", "Leio em voz alta uma frase curta que preparei, de forma compreensível."],
    ["Descrevo a minha família, a rotina e o trabalho ou o estudo numa sequência de frases simples.", "Conto algo que fiz no fim de semana ou numa viagem, de forma básica.", "Digo o que gosto e o que não gosto, com o motivo em poucas palavras."],
    ["Conto uma história ou o enredo de um filme ou livro e digo o que achei.", "Descrevo experiências, sonhos e planos, com razões e explicações breves.", "Faço uma apresentação curta e preparada sobre um assunto de que gosto."],
    ["Faço descrições claras e detalhadas sobre vários assuntos do meu interesse.", "Explico um ponto de vista e mostro vantagens e desvantagens de cada opção.", "Faço uma apresentação com argumentos e exemplos e respondo a perguntas."],
    ["Faço apresentações longas e bem organizadas, em que os tópicos se completam.", "Desenvolvo ideias complexas e destaco o que é mais importante.", "Termino uma exposição com uma conclusão que fecha bem."],
    ["Faço uma apresentação clara e fluida, com uma estrutura lógica que ajuda o público a acompanhar.", "Uso ênfases e nuances e adapto o estilo a quem me ouve.", "Falo de temas abstratos ou técnicos como falaria na minha língua."],
  ],
  escrever: [
    ["Escrevo um cartão-postal ou uma mensagem de poucas linhas.", "Preencho um formulário com os meus dados.", "Escrevo frases soltas sobre mim, como nome, idade e onde moro."],
    ["Escrevo bilhetes e mensagens curtas sobre necessidades imediatas.", "Escrevo uma carta ou e-mail simples, como um agradecimento.", "Conto por escrito o que fiz, em frases simples ligadas por e, mas e porque."],
    ["Escrevo textos simples e ligados entre si sobre assuntos que conheço ou que me interessam.", "Escrevo cartas pessoais contando experiências e impressões.", "Escrevo o relato de um acontecimento, com começo, meio e fim."],
    ["Escrevo textos claros e detalhados sobre vários assuntos do meu interesse.", "Escrevo uma redação ou um relatório defendendo ou criticando um ponto de vista.", "Escrevo cartas que destacam o que é importante para mim nos fatos."],
    ["Escrevo textos claros e bem estruturados sobre temas complexos, destacando os pontos importantes.", "Escolho o estilo certo para o leitor, em cartas, relatórios e resumos.", "Escrevo resumos e resenhas de obras ou de artigos."],
    ["Escrevo textos fluidos e elegantes, com uma estrutura lógica que ajuda o leitor.", "Escrevo cartas, relatórios e artigos complexos, num estilo adequado e sem erros que atrapalhem.", "Escrevo resumos e resenhas de obras literárias ou profissionais."],
  ],
};

/** O identificador de uma frase marcada, para guardar as marcas num conjunto. */
export const idDaFrase = (habilidade: Habilidade, nivel: string, posicao: number) => `${habilidade}-${nivel}-${posicao}`;

/** Quantas frases do nível a pessoa marcou. */
export const marcadasNoNivel = (habilidade: Habilidade, nivel: string, marcadas: ReadonlySet<string>): number =>
  [0, 1, 2].filter(posicao => marcadas.has(idDaFrase(habilidade, nivel, posicao))).length;

/**
 * O nível sugerido: o último em que a pessoa marcou ao menos duas das três frases, contando da base e sem pular nenhum. Se
 * faltar um nível no meio, a sugestão para nele, e o que veio depois não conta. `null` quer dizer que nem o primeiro nível valeu.
 */
export function sugerirNivel(habilidade: Habilidade, marcadas: ReadonlySet<string>, niveis: readonly string[] = NIVEIS_DA_AUTOAVALIACAO): string | null {
  let nivel: string | null = null;
  for (const atual of niveis) {
    if (marcadasNoNivel(habilidade, atual, marcadas) < MARCAS_PARA_VALER) break;
    nivel = atual;
  }
  return nivel;
}

/** As frases e os níveis de cada escala: CEFR usa as frases comuns; as outras têm as suas. */
export function frasesDaEscala(escala: Escala): { niveis: readonly string[]; frases: FrasesPorHabilidade } {
  return { niveis: ESCALAS[escala], frases: { cefr: FRASES, jlpt: FRASES_JAPONES, topik: FRASES_COREANO, hsk: FRASES_CHINES }[escala] };
}
