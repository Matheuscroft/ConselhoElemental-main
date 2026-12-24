/**
 * Os cinco elementos chineses por dentro (Matheus, 24/12/2026): as cinco fases (wuxing), como uma gera e contém a outra, o uso na vida real e
 * a comparação com os quatro elementos do app. História, ciclos e correspondências saem das fontes do fim do arquivo. Quando falta, quando
 * sobra, exemplos, perguntas e a comparação são do app, em rascunho. Não muda pontos. Puro.
 */
import type { ElementId } from '@/types';
import type { Guia, Sequencia, Situacao } from './tipos';

export const FICHA_DAS_FASES = 'yin-yang-e-cinco-fases-wuxing';
export type FaseId = 'madeira' | 'fogo' | 'terra' | 'metal' | 'agua';
export interface Fase {
  sinal: string; som: string; /** Canais de cor, para `rgb(var(--sefira))`. */ cor: string; /** Graus no desenho, no sentido do relógio, com Fogo no alto. */ angulo: number;
  gera: FaseId; comoGera: string; contem: FaseId; comoContem: string;
  estacao: string; corNaTradicao: string; direcao: string; sabor: string; planeta: string; dia: string; idade: string; virtude: string; emocao: string;
}
/** Na ordem em que uma gera a outra. No desenho, a volta é o ciclo que gera, e a estrela é o que contém. */
export const FASES: Readonly<Record<FaseId, Fase>> = {
  madeira: { sinal: '木', som: 'mù', cor: '134 196 140', angulo: 288, gera: 'fogo', comoGera: 'A madeira alimenta o fogo.', contem: 'terra', comoContem: 'As raízes seguram o solo.', estacao: 'primavera', corNaTradicao: 'verde-azulado', direcao: 'leste', sabor: 'azedo', planeta: 'Júpiter', dia: 'quinta-feira', idade: 'infância', virtude: 'bondade', emocao: 'raiva, que também é impulso' },
  fogo: { sinal: '火', som: 'huǒ', cor: '240 132 96', angulo: 0, gera: 'terra', comoGera: 'O fogo vira cinza, e a cinza vira terra.', contem: 'metal', comoContem: 'O fogo derrete e molda o metal.', estacao: 'verão', corNaTradicao: 'vermelho', direcao: 'sul', sabor: 'amargo', planeta: 'Marte', dia: 'terça-feira', idade: 'juventude', virtude: 'respeito', emocao: 'alegria e euforia' },
  terra: { sinal: '土', som: 'tǔ', cor: '226 188 104', angulo: 72, gera: 'metal', comoGera: 'A terra guarda os minérios.', contem: 'agua', comoContem: 'A margem e a barragem guiam a água.', estacao: 'fim do verão, ou a passagem entre as estações', corNaTradicao: 'amarelo', direcao: 'centro', sabor: 'doce', planeta: 'Saturno', dia: 'sábado', idade: 'vida adulta', virtude: 'lealdade', emocao: 'preocupação' },
  metal: { sinal: '金', som: 'jīn', cor: '212 220 232', angulo: 144, gera: 'agua', comoGera: 'No metal frio, o vapor vira água.', contem: 'madeira', comoContem: 'O machado corta e talha a madeira.', estacao: 'outono', corNaTradicao: 'branco', direcao: 'oeste', sabor: 'picante', planeta: 'Vênus', dia: 'sexta-feira', idade: 'maturidade', virtude: 'retidão', emocao: 'tristeza e compaixão' },
  agua: { sinal: '水', som: 'shuǐ', cor: '122 164 230', angulo: 216, gera: 'madeira', comoGera: 'A água faz a planta crescer.', contem: 'fogo', comoContem: 'A água controla o fogo.', estacao: 'inverno', corNaTradicao: 'preto', direcao: 'norte', sabor: 'salgado', planeta: 'Mercúrio', dia: 'quarta-feira', idade: 'velhice e concepção', virtude: 'sabedoria', emocao: 'medo e cautela' },
};
const IDS = Object.keys(FASES) as FaseId[];
export const quemGera = (id: FaseId) => IDS.find(outra => FASES[outra].gera === id)!;
export const quemContem = (id: FaseId) => IDS.find(outra => FASES[outra].contem === id)!;

/** O que há de comum com os quatro elementos do app, e o que não há. `la` vazio: sem par direto. */
export const COMPARACAO: readonly { aqui: ElementId; la: readonly FaseId[]; selo: string; texto: string }[] = [
  { aqui: 'fogo', la: ['fogo'], selo: 'Parecidos', texto: 'Nos dois, é ação e entusiasmo. No app, pesa a realização; na China, também a alegria, o encontro e o verão.' },
  { aqui: 'terra', la: ['terra'], selo: 'Parecidos', texto: 'Nos dois, é base e sustento. No app, é o corpo e a estrutura; na China, é também o centro, que nutre e liga as outras.' },
  { aqui: 'agua', la: ['agua'], selo: 'Mesmo nome, outro foco', texto: 'No app, são os vínculos, as emoções e a espiritualidade. Na China, é o recolhimento, o descanso e a sabedoria do inverno.' },
  { aqui: 'ar', la: ['madeira', 'metal'], selo: 'Sem par direto', texto: 'O Ar do app é mente e conhecimento. Um pouco dele está em Metal, a clareza que separa, e um pouco em Madeira, o plano, que a tradição liga ao vento.' },
];

const f = (frase: string, cena: FaseId): Situacao => ({ frase, ficha: FICHA_DAS_FASES, cena });
export const SEQUENCIAS_DAS_FASES: Readonly<Record<string, Sequencia>> = { [FICHA_DAS_FASES]: {
  tipo: 'fases', nome: 'Os cinco elementos', uma: 'fase',
  abertura: 'Madeira, fogo, terra, metal e água. Cada um é um momento do ciclo: brotar, brilhar, sustentar, separar e recolher.',
  deOnde: 'Os ciclos e as correspondências são da tradição chinesa. Quando falta, quando sobra, os exemplos e as perguntas são do app.',
  // Na Ásia, terça a sábado levam o nome das fases. Domingo é do Sol, que é yang, e segunda é da Lua, que é yin: aqui, Fogo e Água, por escolha nossa.
  semana: ['fogo', 'agua', 'fogo', 'agua', 'madeira', 'metal', 'terra'],
  cenas: [
    { id: 'madeira', nome: 'Madeira', tema: 'Brotar e crescer', diz: 'É a primavera: a força que empurra a semente para fora. Traz o começo, o plano, a direção e a coragem de crescer.',
      falta: 'Você não começa nada, ou começa sem saber para onde vai.', sobra: 'Pressa, irritação e dez planos ao mesmo tempo.',
      exemplo: 'Uma ideia fica meses na cabeça. No dia em que você marca a primeira aula, ela vira caminho.', observe: 'O que em você quer crescer e está sem espaço?',
      gestos: ['Escrever o primeiro passo de uma ideia', 'Alongar o corpo por cinco minutos', 'Cuidar de uma planta'], atalho: { rotulo: 'Grandes Obras', para: '/grandes-obras' } },
    { id: 'fogo', nome: 'Fogo', tema: 'Brilhar e encontrar', diz: 'É o verão: o ponto mais alto. Traz o calor, a alegria, o encontro e a vontade de mostrar.',
      falta: 'Os dias ficam sem graça, e você se esconde.', sobra: 'Agitação, noites curtas e promessas demais.',
      exemplo: 'O projeto ficou pronto e só você viu. Mostrar a um amigo muda o tamanho dele.', observe: 'O que você fez de bom e ainda não mostrou a ninguém?',
      gestos: ['Mostrar a alguém algo que você fez', 'Chamar um amigo para conversar', 'Dizer um elogio sincero'], atalho: { rotulo: 'Laços', para: '/lacos' } },
    { id: 'terra', nome: 'Terra', tema: 'Sustentar e nutrir', diz: 'É o centro e a passagem entre as estações. Traz o alimento, o cuidado, a constância e o chão comum.',
      falta: 'Você pula refeições, e nada se firma.', sobra: 'Preocupação que dá voltas, e cuidar de todos menos de si.',
      exemplo: 'Na semana mais corrida, o que segura é o almoço na hora certa.', observe: 'O que sustenta você, e como você cuida disso?',
      gestos: ['Fazer uma refeição sentado e sem tela', 'Repetir hoje um hábito pequeno', 'Cozinhar algo simples para alguém'], atalho: { rotulo: 'Caldeirão', para: '/caldeirao' } },
    { id: 'metal', nome: 'Metal', tema: 'Separar e soltar', diz: 'É o outono: a colheita e a folha que cai. Traz o critério, a forma, o limite e a despedida.',
      falta: 'Tudo se acumula, e tudo parece igualmente importante.', sobra: 'Rigidez, crítica dura e distância.',
      exemplo: 'O armário está cheio, e você não acha nada. Tirar dez peças devolve o resto.', observe: 'O que já cumpriu o seu papel e pode ir embora?',
      gestos: ['Tirar cinco coisas de uma gaveta', 'Dizer um não com gentileza', 'Terminar uma tarefa pequena parada'], atalho: { rotulo: 'Morada', para: '/morada' },
      cuidado: 'Soltar não é apagar o que você sente. Um luto tem o seu tempo, e pode pedir companhia ou ajuda.' },
    { id: 'agua', nome: 'Água', tema: 'Recolher e guardar', diz: 'É o inverno: a semente dentro da terra. Traz o descanso, a escuta, a reserva e a sabedoria.',
      falta: 'Você vai no limite, sem reserva de sono, de dinheiro ou de calma.', sobra: 'Medo que paralisa, isolamento e adiar sem fim.',
      exemplo: 'Depois de um mês intenso, você quer decidir algo grande. Dormir duas noites antes é parte da decisão.', observe: 'Onde você precisa parar para poder continuar?',
      gestos: ['Dormir 30 minutos mais cedo', 'Ficar cinco minutos em silêncio', 'Guardar uma quantia pequena'], atalho: { rotulo: 'Repouso', para: '/repouso' },
      cuidado: 'Cansaço ou isolamento que não passa merece a conversa com um profissional de saúde.' },
  ],
} };

export const GUIAS_DAS_FASES: Readonly<Record<string, Guia>> = { [FICHA_DAS_FASES]: {
  abertura: 'Tudo muda, e muda em ciclo. Os chineses antigos deram cinco nomes aos momentos dessa mudança.',
  situacoes: [
    f('Tenho uma ideia e não começo', 'madeira'), f('Estou agitado e não desligo', 'agua'), f('Tudo se acumula à minha volta', 'metal'), f('Cuido de todos e esqueço de mim', 'terra'), f('Fiz algo bom e escondo', 'fogo'),
    f('Começo tudo e não termino', 'metal'), f('Eu me preocupo com a mesma coisa o dia todo', 'madeira'), f('Os dias estão sem graça', 'fogo'), f('Estou duro demais comigo', 'fogo'), f('Minha rotina desandou', 'terra'), f('Preciso decidir algo grande', 'agua'),
  ],
  roteiro: { nome: 'O ciclo de um projeto', texto: 'Pense em algo que você está fazendo e responda uma pergunta por fase. A fase que travar mostra onde cuidar.', modelo: 'ciclo-das-fases' },
  ideias: [
    { nome: 'Elementos ou fases?', texto: 'São conhecidos como os cinco elementos chineses, mas xing quer dizer movimento. Eles não são os tijolos do mundo, como os quatro elementos gregos: são processos, que passam de um para o outro.' },
    { nome: 'O ciclo que gera', texto: 'Madeira alimenta Fogo, que vira Terra, que guarda Metal, que recolhe Água, que nutre Madeira. É a volta de fora do desenho. Se algo falta, cuide do que vem antes: descansar (Água) ajuda a começar (Madeira).' },
    { nome: 'O ciclo que contém', texto: 'Madeira segura Terra, Terra guia Água, Água controla Fogo, Fogo molda Metal, Metal talha Madeira. É a estrela de dentro. Se algo sobra, chame quem contém: muita agitação (Fogo) pede recolhimento (Água).' },
    { nome: 'Yin e yang', texto: 'Yang expande, aquece e aparece. Yin recolhe, esfria e guarda. Cada um traz a semente do outro. Madeira e Fogo sobem para o yang, Metal e Água descem para o yin, e Terra fica no meio.' },
    { nome: 'As estações daqui', texto: 'As fases acompanham as estações, e não o mês. No Sul, a primavera da Madeira começa em setembro, e o inverno da Água, em junho. As direções ficam como na China.' },
    { nome: 'De onde vem', texto: 'A ideia é antiga, e Zou Yan, no século III a.C., é visto como quem a organizou. Na dinastia Han ela virou um sistema, usado no governo, no calendário, na música, na medicina e no feng shui.' },
    { nome: 'E a saúde?', texto: 'A medicina tradicional chinesa liga cada fase a órgãos e emoções. Não há boa prova científica disso. Aqui as fases servem para pensar a vida, e não para achar nem tratar doença.' },
  ],
  legadoTitulo: 'Quem usa as cinco fases',
  legado: [
    { id: 'taoismo', texto: 'Vê nelas o Tao em movimento' }, { id: 'alquimia-interna-neidan', texto: 'Levou as fases para dentro do corpo' }, { id: 'qigong', texto: 'Algumas escolas têm um exercício por fase' }, { id: 'onmyodo', texto: 'No Japão, usou as fases para datas e direções' },
  ],
  fontes: [
    { nome: 'Wuxing, Internet Encyclopedia of Philosophy', url: 'https://iep.utm.edu/wuxing/' }, { nome: 'Dias da semana na Ásia', url: 'https://en.wikipedia.org/wiki/Names_of_the_days_of_the_week' }, { nome: 'Medicina tradicional chinesa', url: 'https://en.wikipedia.org/wiki/Traditional_Chinese_medicine' },
  ],
} };
