/**
 * Quimbanda (ADR-031, seção 51; Matheus, 26/12/2026): os três Exus, de onde veio a confusão com o diabo, o povo da rua e a fama.
 * É religião viva, e tem dono: as casas. O app conta e não ensina trabalho, assentamento, ponto riscado nem oferenda. Amor não se amarra, e quem
 * vende isso está dando golpe. As perguntas e os gestos são do app, em rascunho, até alguém de dentro ler. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';
import type { PassoDoDesenho, Resposta } from './umbanda';

// ---------- a encruzilhada ----------

export const TRES_EXUS: readonly PassoDoDesenho[] = [
  { id: 'encruza-0', nome: 'No escuro', texto: 'Uma encruzilhada de noite. O que não se vê dá medo. Acenda uma luz de cada vez.' },
  { id: 'encruza-1', nome: 'O orixá', texto: 'O primeiro Exu vem dos iorubás. É o orixá que abre os caminhos e leva os recados. No Candomblé, é saudado antes de todos.' },
  { id: 'encruza-2', nome: 'O guia', texto: 'Na Umbanda, os exus são gente que já viveu. Guardam a porta, protegem e aconselham.' },
  { id: 'encruza-3', nome: 'O povo da rua', texto: 'Na Quimbanda, eles estão no centro, com nome e história. Ao lado deles está a Pombagira. Repare: em nenhuma das três luzes aparece o diabo.' },
];

// ---------- os caminhos ----------

export const CAMINHOS: SalaDeCenas = {
  id: 'caminhos', nome: 'Seis caminhos', curto: 'Os caminhos', lugar: 'A encruzilhada', x: 50, y: 50, uma: 'parte', tema: 'Da África até hoje', abertura: 'Como um mensageiro virou diabo na boca dos outros, e como o povo dele ficou com o próprio nome.',
  deOnde: 'Até hoje se discute o que é Quimbanda. Para uns, é religião própria. Para outros, é o lado esquerdo da Umbanda.',
  cenas: [
    { id: 'mensageiro', nome: 'O mal-entendido', tema: 'Missionários na África', linhas: [['O que houve', 'Missionários cristãos procuraram o diabo na religião dos iorubás. Escolheram Exu, porque ele prega peças e gosta de rua.'], ['O que ficou', 'Nenhum mito iorubá o trata como diabo. O erro veio para o Brasil e pegou.']], observe: 'Que fama você ganhou que não é sua?', gestos: ['Desfazer um mal-entendido hoje', 'Conferir uma história antes de passar adiante'] },
    { id: 'espelho', nome: 'O espelho', tema: 'Rio de Janeiro, primeira metade do século 20', linhas: [['O que houve', 'Parte da Umbanda queria ser aceita. Tudo o que parecia africano ou perigoso demais ganhou o nome de quimbanda.'], ['O que ficou', 'A palavra nasceu quase como xingamento. Com o tempo, muita gente a tomou para si, com orgulho.']], observe: 'O que você critica nos outros porque também é seu?', gestos: ['Admitir um erro sem me justificar', 'Escrever um defeito meu que também me ajuda'] },
    { id: 'rua', nome: 'O povo da rua', tema: 'Tranca-Ruas, Caveira, Veludo, Sete Encruzilhadas', linhas: [['Quem são', 'Contam que viveram na margem: gente da noite, do jogo, do trabalho pesado. São muitos, em famílias com nome.'], ['O que fazem', 'Conhecem o perigo por dentro. Por isso guardam a porta e o caminho.']], observe: 'Quem te protege sem você notar?', gestos: ['Agradecer a quem trabalha enquanto eu durmo', 'Avisar alguém ao chegar em casa de noite'] },
    { id: 'pombagira', nome: 'Pombagira', tema: 'O leque, a rosa e a gargalhada', linhas: [['Quem é', 'Mulher dona de si, que ri alto e não pede licença. Maria Padilha é das mais conhecidas.'], ['O nome', 'Talvez venha de Bombogira, dos povos bantos. Não há certeza.']], observe: 'Onde você pede licença sem precisar?', gestos: ['Vestir algo de que gosto, sem ocasião', 'Dizer o que eu quero sem pedir desculpa'], cuidado: 'Reduzir a Pombagira a prostituta diz mais de quem fala. E ela não é serviço de amarração.' },
    { id: 'sul', nome: 'No Sul', tema: 'Rio Grande do Sul, dos anos 1950 em diante', linhas: [['O que houve', 'Muitas casas gaúchas cultuam o Batuque, a Umbanda e o povo da rua, cada um no seu dia. Isso se chama linha cruzada.'], ['O que ficou', 'Dali a Quimbanda ganhou casa, festa e rito próprios. É o estado com a maior parte de gente dessas religiões, 3,2% no Censo de 2022.']], observe: 'Que coisas diferentes convivem bem em você?', gestos: ['Reservar um dia para cada assunto da semana', 'Separar um tempo só para a casa'] },
    { id: 'hoje', nome: 'Hoje', tema: 'Nas cidades', linhas: [['O que houve', 'A Quimbanda vive sobretudo nas cidades grandes, e já chegou à América do Norte.'], ['Quem dirige', 'Em muitas casas, quem conduz se chama tata ou iaiá. Entra-se por iniciação.']], observe: 'O que você deixaria à mostra se não houvesse julgamento?', gestos: ['Contar a alguém uma coisa em que acredito', 'Ouvir uma crença diferente sem corrigir'] },
  ],
};
export const caminhoDaQuimbanda = (id: string | null | undefined) => CAMINHOS.cenas.find(item => item.id === id);

// ---------- a fama ----------

export const FAMA: readonly Resposta[] = [
  { id: 'diabo', nome: 'É culto ao diabo', marca: 'Invenção', texto: 'O diabo é da história cristã. Algumas casas até usam essa imagem, como provocação ou por costume, mas Exu é outra figura.' },
  { id: 'ma', nome: 'É o lado mau da Umbanda', marca: 'Invenção', texto: 'Esquerda é o nome de um lugar de trabalho: a porta, a rua, a proteção. Não é o contrário do bem.' },
  { id: 'trabalho', nome: 'Faz trabalho contra os outros', marca: 'Às vezes', texto: 'Há quem peça, e há quem faça. Muitas casas recusam. O app não ensina e não indica ninguém.' },
  { id: 'amarracao', nome: 'Traz a pessoa amada', marca: 'Golpe', texto: 'Amor não se amarra. Quem promete isso com prazo e preço está vendendo o seu medo. Insistir com quem disse não é perseguição, e é crime.' },
  { id: 'bebida', nome: 'Tem bebida e charuto', marca: 'Verdade', texto: 'Em muitas casas, sim, dentro do rito. Fora dele, não é convite para beber nem fumar.' },
];

export const TEXTOS_DA_QUIMBANDA = {
  abertura: 'A religião dos exus e das pombagiras, os guardas da rua. É das mais faladas e das menos ouvidas.',
  exus: 'O mesmo nome serve para três figuras.',
  fama: 'Toque numa frase que você já ouviu.',
  medo: 'Pediram mais dinheiro para desfazer um trabalho? Ameaçaram você ou a sua família? Isso é golpe. Pare de pagar, guarde as conversas e procure a polícia. Se o medo não deixa dormir, o 188 atende de graça, a qualquer hora.',
  limite: 'O app conta, e quem ensina é a casa. Aqui não há trabalho, oferenda nem ponto riscado. Entidade nenhuma troca médico, remédio ou terapia.',
  deOnde: 'As perguntas e os gestos são do app, em rascunho. Falta a leitura de alguém da religião. Ler aqui não vale pontos.',
  fontes: [
    { nome: 'Exu, de mensageiro a diabo (Reginaldo Prandi, USP)', url: 'https://revistas.usp.br/revusp/article/view/35275' },
    { nome: 'O enigma da Quimbanda no Rio Grande do Sul (Revista de Antropologia, USP)', url: 'https://revistas.usp.br/ra/article/view/186652' },
    { nome: 'Quimbanda (Wikipédia, em inglês)', url: 'https://en.wikipedia.org/wiki/Quimbanda' },
    { nome: 'Pombagira (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/Pombagira' },
    { nome: 'Censo 2022 (Agência Brasil)', url: 'https://agenciabrasil.ebc.com.br/geral/noticia/2025-06/crescimento-de-umbanda-e-candomble-reflete-combate-intolerancia' },
  ],
} as const;
