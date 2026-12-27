/**
 * Jing, qi e shen, os três tesouros do corpo (Matheus, 27/12/2026; ADR-031, seção 65). São outros que os do capítulo 67 do Tao Te Ching, que ficam em `taoismo.ts`.
 * O que é da tradição sai das fontes do fim do arquivo, e onde elas discordam o texto diz. A lamparina, as perguntas, "Hoje" e os gestos são do app, em rascunho.
 * Nada é guardado, nada mede saúde e nada vale pontos. Puro.
 */
import type { Cena } from './tipos';

export type TesouroId = 'jing' | 'qi' | 'shen';
export interface TesouroDoCorpo extends Pick<Cena, 'nome' | 'observe' | 'gestos' | 'modelo'> { id: TesouroId; sinal: string; tema: string; linhas: readonly (readonly [string, string])[]; atalho: { rotulo: string; para: string } }

/** Do mais denso ao mais fino. */
export const TESOUROS_DO_CORPO: readonly TesouroDoCorpo[] = [
  { id: 'jing', nome: 'Jing', sinal: '精', tema: 'A essência: o que sustenta',
    linhas: [['A palavra', 'Tem o desenho do arroz. No começo falava do grão limpo e escolhido, e depois do melhor de qualquer coisa.'],
      ['O que é', 'A reserva do corpo, a semente. Uma parte vem dos pais. A outra se faz todo dia, com o que você come e bebe.'],
      ['Onde fica', 'Embaixo, no ventre. A medicina chinesa liga o jing aos rins.'],
      ['O que gasta', 'Na tradição, excesso: de esforço, de preocupação, de bebida e de sexo. Doença também gasta.'],
      ['Hoje', 'Lia vive de café e dorme cinco horas. O dia rende, mas ela está usando a poupança.']],
    observe: 'O que você está pagando com a reserva?', gestos: ['Dormir meia hora mais cedo', 'Fazer uma refeição quente, sentada', 'Tirar uma tarefa da lista de hoje'], atalho: { rotulo: 'Cuidar do Repouso', para: '/repouso' } },
  { id: 'qi', nome: 'Qi', sinal: '氣', tema: 'O sopro: o que move',
    linhas: [['A palavra', 'Quer dizer ar, vapor e sopro. A letra antiga mostra o vapor em cima do arroz.'],
      ['O que é', 'O movimento da vida: respirar, digerir, andar, ter ânimo.'],
      ['Onde fica', 'Muitos o põem no meio, no peito. A medicina chinesa fala também do estômago e do baço, porque o ânimo vem da comida.'],
      ['O que gasta', 'Ficar parado demais ou correr demais. O sopro gosta de circular.'],
      ['Hoje', 'Davi passou a tarde na cadeira e acha que está cansado. Dá uma volta no quarteirão e volta com vontade de cozinhar.']],
    observe: 'Você está cansado ou está parado?', gestos: ['Caminhar por dez minutos', 'Respirar pela barriga por dois minutos', 'Alongar os braços e as costas'], atalho: { rotulo: 'Respirar pela barriga, no Sopro', para: '/sopro?pratica=barriga' } },
  { id: 'shen', nome: 'Shen', sinal: '神', tema: 'O espírito: o que ilumina',
    linhas: [['A palavra', 'Serve para espírito, mente e também para deus. De um lado da letra há um altar. Do outro, um sinal que talvez tenha sido um raio.'],
      ['O que é', 'A presença: estar aqui, com a cabeça clara.'],
      ['Onde fica', 'Na medicina chinesa, mora no coração. Na alquimia interna, muitas vezes está no campo do alto, na testa.'],
      ['O que gasta', 'Agitação, susto, assunto demais ao mesmo tempo.'],
      ['Hoje', 'Ruth lê a mesma página três vezes. Deixa o celular na cozinha, senta dez minutos sem fazer nada, e a página entra.']],
    observe: 'Onde a sua cabeça está agora?', gestos: ['Ficar dez minutos sem tela', 'Olhar o céu à noite', 'Fazer uma coisa de cada vez por uma hora'], modelo: 'sentar-e-esquecer', atalho: { rotulo: 'Ficar em silêncio, no Sopro', para: '/sopro?pratica=silencio' } },
];
export const tesouroPorId = (id: TesouroId) => TESOUROS_DO_CORPO.find(item => item.id === id)!;

/** Pouco, médio ou bem. */
export type Nivel = 0 | 1 | 2;
export const NIVEIS_DA_LAMPARINA: readonly { nivel: Nivel; nome: string }[] = [{ nivel: 0, nome: 'Pouco' }, { nivel: 1, nome: 'Médio' }, { nivel: 2, nome: 'Bem' }];
export const PERGUNTAS_DA_LAMPARINA: readonly { id: TesouroId; parte: string; pergunta: string }[] = [
  { id: 'jing', parte: 'O óleo', pergunta: 'Descansei e comi bem?' },
  { id: 'qi', parte: 'A chama', pergunta: 'Tenho ânimo para me mexer?' },
  { id: 'shen', parte: 'A luz', pergunta: 'Minha cabeça está clara?' },
];
export type Lamparina = Partial<Record<TesouroId, Nivel>>;
/** O mais baixo pede cuidado primeiro. No empate, vale a ordem da lamparina: antes o óleo, depois a chama, depois a luz. Só responde com as três respostas. */
export function oQueCuidar(lamparina: Lamparina): TesouroId | 'acesa' | undefined {
  const notas = PERGUNTAS_DA_LAMPARINA.map(({ id }) => ({ id, nivel: lamparina[id] }));
  if (notas.some(item => item.nivel === undefined)) return undefined;
  const menor = Math.min(...notas.map(item => item.nivel!));
  return menor === 2 ? 'acesa' : notas.find(item => item.nivel === menor)!.id;
}
export const RESPOSTAS_DA_LAMPARINA: Readonly<Record<TesouroId | 'acesa', { frase: string; texto: string }>> = {
  jing: { frase: 'Comece pelo óleo.', texto: 'Com o óleo baixo, não adianta soprar a chama. Descanso e comida vêm antes de força de vontade.' },
  qi: { frase: 'Cuide da chama.', texto: 'O óleo dá conta. Falta ar e um pouco de movimento, sem exagero.' },
  shen: { frase: 'Deixe a luz clarear.', texto: 'O corpo está bem, e a cabeça está cheia. Menos assunto e um pouco de silêncio ajudam.' },
  acesa: { frase: 'Está bem acesa.', texto: 'Use a luz com gosto. E ponha óleo antes de acabar.' },
};

/** A alquimia interna, em quatro passos. */
export const CAMINHO_DE_VOLTA: readonly { id: string; nome: string; sinal: string; som: string; texto: string; naVida: string }[] = [
  { id: 'alicerce', nome: 'Preparar o alicerce', sinal: '築基', som: 'zhuji', texto: 'Antes de tudo, repor o que se gastou. Algumas escolas contam só os três passos seguintes.', naVida: 'Ninguém reforma a casa com o telhado pingando.' },
  { id: 'essencia', nome: 'Da essência ao sopro', sinal: '鍊精化氣', som: 'lianjing huaqi', texto: 'No campo de baixo, o denso fica leve, como água que vira vapor. Os textos comparam com o começo de uma gravidez: a de uma criança imortal, por dentro.', naVida: 'A comida e o sono de ontem viram a vontade de hoje.' },
  { id: 'sopro', nome: 'Do sopro ao espírito', sinal: '鍊氣化神', som: 'lianqi huashen', texto: 'O sopro se aquieta e vira clareza. É a gestação da criança.', naVida: 'Depois da caminhada, o problema parece mais simples.' },
  { id: 'vazio', nome: 'Do espírito ao vazio', sinal: '鍊神還虛', som: 'lianshen huanxu', texto: 'A criança nasce, e já não há dentro e fora. É a volta ao Tao, de onde tudo saiu.', naVida: 'Aquele minuto diante do mar em que você se esquece de você.' },
];

export const TEXTOS_DOS_TESOUROS_DO_CORPO = {
  abertura: 'Também se chamam três tesouros, mas são outros: a essência, o sopro e o espírito. Três jeitos da mesma vida, do mais denso ao mais fino.',
  lamparina: 'Imagine uma lamparina: o óleo é o jing, a chama é o qi, e a luz é o shen. Como está a sua hoje?',
  imagem: 'A lamparina e as perguntas são ideia do app. Os textos antigos preferem o caldeirão, o fogo e o vapor. Nada fica guardado.',
  cuidado: 'Isto não mede saúde. Cansaço que dura semanas pede uma consulta. Se a tristeza pesa, o CVV atende de graça no 188, a qualquer hora.',
  caminho: 'A alquimia interna, neidan, quer fazer ao contrário o caminho de "Do vazio a tudo": das dez mil coisas de volta ao um.',
  mestre: 'O app conta o caminho, mas não ensina a prática. Ela se aprende com alguém, e aos poucos.',
  duvidas: [
    { nome: 'É a mesma coisa que os três tesouros de cima?', texto: 'Não. Os do capítulo 67 são jeitos de viver. O nome passou a servir também para jing, qi e shen mais tarde. No Budismo, há ainda outros três.' },
    { nome: 'Os lugares do corpo são certos?', texto: 'Mudam de livro para livro. Há texto antigo que põe a essência e o espírito juntos, no ventre. São pontos de atenção, e não órgãos que aparecem num exame.' },
    { nome: 'Existe prova?', texto: 'Nenhum aparelho mediu jing, qi ou shen. É um jeito antigo de falar do corpo e da presença. Não serve para achar nem para tratar doença.' },
    { nome: 'Sexo gasta a vida?', texto: 'Alguns textos dizem que sim e mandam guardar o jing. É crença da tradição, sem prova. Aqui ninguém precisa ter medo nem culpa por isso.' },
    { nome: 'Jing é o jin do tai chi?', texto: 'Não. Jin é a força treinada, de "Avanço, cedo ou escuto?". Jing é a essência. Só o som é parecido.' },
  ],
  historia: [
    { nome: 'Século IV a.C.', texto: 'O "Treino interior", um capítulo do Guanzi, já fala do jing como essência da vida.' },
    { nome: 'Século II a.C.', texto: 'O Huainanzi põe lado a lado o corpo, o sopro e o espírito.' },
    { nome: 'Século VIII', texto: 'Aparecem os primeiros textos de alquimia interna.' },
    { nome: 'Séculos XII e XIII', texto: 'É a data provável da "Escritura do Selo da Mente", um texto sobre os três.' },
  ],
  fontes: [
    { nome: 'Os três tesouros na medicina chinesa', url: 'https://en.wikipedia.org/wiki/Three_Treasures_(traditional_Chinese_medicine)' },
    { nome: 'Jing', url: 'https://en.wikipedia.org/wiki/Jing_(Chinese_medicine)' }, { nome: 'O qi', url: 'https://en.wikipedia.org/wiki/Qi' },
    { nome: 'Shen', url: 'https://en.wikipedia.org/wiki/Shen_(Chinese_folk_religion)' }, { nome: 'Dantian', url: 'https://en.wikipedia.org/wiki/Dantian' },
    { nome: 'A letra 精', url: 'https://www.dong-chinese.com/wiki/%E7%B2%BE' }, { nome: 'Neidan', url: 'https://en.wikipedia.org/wiki/Neidan' },
    { nome: 'Os quatro passos (Wang Mu)', url: 'https://www.goldenelixir.com/jindan/wm_stages.html' }, { nome: 'Introdução ao neidan (Fabrizio Pregadio)', url: 'https://www.goldenelixir.com/jindan/jindan_intro_3.html' },
  ],
  deOnde: 'Os nomes, os sentidos e os passos vêm das fontes. "Hoje", a lamparina, as perguntas e os gestos são do app. Falta a leitura de quem pratica.',
} as const;
