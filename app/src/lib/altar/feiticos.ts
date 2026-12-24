/**
 * O livro de feitiços (ADR-031, seção 15). Um feitiço é uma receita de passos, como o ritual, com materiais e um para quê. Os prontos
 * são textos do app, inspirados em costumes comuns; não falam por nenhuma tradição. Regras: nada para beber ou comer, nada que
 * queime além de vela e incenso, nada sobre a vontade de outra pessoa, nenhuma promessa de efeito, e sempre um gesto na vida real. Puro.
 */
import type { Modelo } from './modelos';
import type { Passo, Ritual, TipoDePasso } from './tipos';

export type ParaQue = 'protecao' | 'coragem' | 'amor-proprio' | 'fartura' | 'sono' | 'limpeza' | 'caminhos' | 'soltar';
export const PARA_QUE: readonly { id: ParaQue; nome: string }[] = [
  { id: 'protecao', nome: 'Proteção' }, { id: 'coragem', nome: 'Coragem' }, { id: 'amor-proprio', nome: 'Amor-próprio' }, { id: 'fartura', nome: 'Fartura' },
  { id: 'sono', nome: 'Sono' }, { id: 'limpeza', nome: 'Limpeza' }, { id: 'caminhos', nome: 'Abrir caminhos' }, { id: 'soltar', nome: 'Soltar' },
];
export interface Feitico extends Omit<Modelo, 'intencao'> { paraQue: ParaQue; materiais: readonly string[]; /** Um bom momento, nunca uma exigência. */ quando?: string; aviso?: string }

const p = (tipo: TipoDePasso, texto: string, extra: Partial<Passo> = {}): Omit<Passo, 'id'> => ({ tipo, texto, ...extra });
const VELA = 'Vela longe de tecido, criança e bicho, e nunca acesa sem você por perto.';

export const FEITICOS: readonly Feitico[] = [
  { id: 'pote-da-casa', nome: 'Pote da casa', resumo: 'Sal e alecrim guardando a porta de entrada.', paraQue: 'protecao', materiais: ['pote', 'sal', 'alecrim', 'papel', 'fita'], quando: 'Lua cheia, ou no dia em que você se mudou', aviso: 'Escreva "não comer" no pote e deixe fora do alcance de criança e bicho.', passos: [
    p('escrita', 'Escreva o nome de quem mora na casa e o que você deseja para todos.'),
    p('gesto', 'Ponha uma camada de sal no pote. Pense no que fica do lado de fora.'),
    p('gesto', 'Ponha o alecrim. Sinta o cheiro e pense no que é bem-vindo.'),
    p('gesto', 'Dobre o papel, guarde no pote e feche. Dê três voltas com a fita e um nó.'),
    p('palavra', 'Com o pote nas mãos, leia a frase, ou diga o que ela diz.'),
    p('gesto', 'Deixe o pote perto da entrada. Aproveite e confira a fechadura e as janelas.'),
  ] },
  { id: 'no-de-protecao', nome: 'Sete nós', resumo: 'Uma fita que lembra quem está com você.', paraQue: 'protecao', materiais: ['fita'], quando: 'Antes de uma viagem ou de um dia difícil', passos: [
    p('gesto', 'Corte um pedaço de fita do tamanho do seu antebraço.'),
    p('palavra', 'Dê um nó e diga o nome de alguém ou de algo que te protege. Repita até sete.', { vezes: 7 }),
    p('silencio', 'Segure a fita e lembre de cada nome.', { minutos: 1 }),
    p('gesto', 'Leve a fita no bolso ou na bolsa. Mande uma mensagem a uma das pessoas dos nós.'),
  ] },
  { id: 'vela-da-coragem', nome: 'Vela da coragem', resumo: 'Olhar o medo, olhar a chama e dar um passo.', paraQue: 'coragem', materiais: ['vela', 'papel'], quando: 'Terça, dia de Marte', aviso: VELA, passos: [
    p('escrita', 'Escreva do que você tem medo, em uma frase.'),
    p('gesto', 'Acenda a vela num lugar firme, longe de tecido.'),
    p('visualizacao', 'Olhe a chama. Imagine que ela já está dentro do peito, pequena e firme.', { elemento: 'fogo', minutos: 2 }),
    p('palavra', 'Diga: "eu vou, mesmo com medo". Ou do seu jeito.', { vezes: 3 }),
    p('escrita', 'Escreva o menor passo que dá para dar hoje.'),
    p('gesto', 'Apague a vela e dê esse passo.'),
  ] },
  { id: 'pedra-no-bolso', nome: 'Pedra no bolso', resumo: 'Guardar uma calma na mão, para usar depois.', paraQue: 'coragem', materiais: ['olho-de-tigre'], quando: 'De manhã, antes de sair', passos: [
    p('gesto', 'Escolha uma pedra que caiba na mão. Se não tiver a do livro, serve uma do chão.', { elemento: 'terra' }),
    p('visualizacao', 'Lembre de um dia em que você foi forte. Vale imagem, som, sensação ou palavra.', { minutos: 2 }),
    p('gesto', 'Aperte a pedra enquanto lembra. Solte, respire e aperte de novo.', { vezes: 3 }),
    p('gesto', 'Leve no bolso. Quando precisar, aperte.'),
  ] },
  { id: 'espelho-gentil', nome: 'Espelho gentil', resumo: 'Dizer a si o que você diria a quem ama.', paraQue: 'amor-proprio', materiais: ['espelho', 'quartzo-rosa', 'flores'], quando: 'Sexta, dia de Vênus', passos: [
    p('gesto', 'Ponha a flor e a pedra na frente do espelho.'),
    p('silencio', 'Olhe nos seus olhos. Se for demais, olhe a flor.', { minutos: 1 }),
    p('palavra', 'Diga três coisas boas que você fez nesta semana, mesmo pequenas.', { vezes: 3 }),
    p('escrita', 'Escreva uma frase gentil, como se fosse para alguém de quem você gosta.'),
    p('gesto', 'Deixe a frase num lugar que você vê todo dia. Faça hoje uma coisa só por gosto.'),
  ] },
  { id: 'moeda-semeada', nome: 'Moeda semeada', resumo: 'Plantar uma intenção de fartura e cuidar dela.', paraQue: 'fartura', materiais: ['moeda', 'terra', 'manjericao'], quando: 'Lua nova ou crescente', aviso: 'Lave as mãos depois de mexer na terra.', passos: [
    p('escrita', 'Escreva o que fartura quer dizer para você neste mês.'),
    p('gesto', 'Ponha a moeda no fundo do vaso e cubra com terra. Sinta a terra na mão.', { elemento: 'terra', minutos: 1 }),
    p('gesto', 'Plante o manjericão por cima e regue.'),
    p('palavra', 'Agradeça por três coisas que você já tem.', { vezes: 3 }),
    p('gesto', 'Escolha um cuidado com o seu dinheiro para esta semana. Lembre dele cada vez que regar.'),
  ] },
  { id: 'folha-do-pedido', nome: 'Folha do pedido', resumo: 'Um pedido escrito numa folha de louro.', paraQue: 'fartura', materiais: ['louro', 'papel'], quando: 'Quinta, dia de Júpiter', passos: [
    p('silencio', 'Pense num pedido que dependa também de você.', { minutos: 1 }),
    p('escrita', 'Escreva o pedido em uma palavra, na folha, com caneta.'),
    p('palavra', 'Diga o que você vai fazer para ajudar esse pedido.'),
    p('gesto', 'Embrulhe a folha no papel e guarde na carteira até a próxima Lua nova. Depois, devolva à terra.'),
  ] },
  { id: 'saquinho-do-sono', nome: 'Saquinho do sono', resumo: 'Lavanda perto da cama e o dia do lado de fora.', paraQue: 'sono', materiais: ['saquinho', 'lavanda', 'ametista', 'papel'], quando: 'À noite, uma hora antes de dormir', aviso: 'Deixe perto da cama, não debaixo do travesseiro, e longe de criança e bicho.', passos: [
    p('escrita', 'Escreva o que ainda está na cabeça. Amanhã você olha.'),
    p('gesto', 'Deixe o papel fora do quarto.'),
    p('gesto', 'Ponha a lavanda e a pedra no saquinho e feche.'),
    p('respiracao', 'Sinta o cheiro de leve e solte o ar devagar.', { elemento: 'ar', minutos: 3 }),
    p('silencio', 'Apague a luz e deixe o celular longe da cama.'),
  ] },
  { id: 'sal-na-porta', nome: 'Sal na porta', resumo: 'Limpar a casa e o clima depois de um dia pesado.', paraQue: 'limpeza', materiais: ['sal', 'agua', 'incenso'], quando: 'Depois de uma visita difícil ou de uma briga', aviso: 'Sal faz mal a bicho: deixe onde ele não alcança. Incenso em lugar aberto e longe de tecido.', passos: [
    p('gesto', 'Abra as janelas e deixe o ar andar.', { elemento: 'ar' }),
    p('gesto', 'Ponha uma pitada de sal na água e passe um pano na soleira da porta.', { elemento: 'agua' }),
    p('movimento', 'Passe pelos cômodos com o incenso, ou só com as mãos.'),
    p('palavra', 'Diga o que já pode ir embora.'),
    p('gesto', 'Jogue a água no ralo e lave as mãos.'),
  ] },
  { id: 'chave-nova', nome: 'Chave nova', resumo: 'Para começar: um trabalho, um estudo, uma casa.', paraQue: 'caminhos', materiais: ['chave', 'fita', 'papel'], quando: 'Lua nova, ou na véspera do começo', passos: [
    p('escrita', 'Escreva a porta que você quer abrir.'),
    p('gesto', 'Passe a fita pela chave e dê um nó para cada coisa que você já sabe fazer.', { vezes: 3 }),
    p('visualizacao', 'Imagine a porta. O que tem do outro lado?', { minutos: 1 }),
    p('gesto', 'Gire a chave no ar, como quem abre.'),
    p('escrita', 'Escreva a primeira coisa a fazer, com dia e hora.'),
  ] },
  { id: 'agua-da-lua', nome: 'Água da Lua', resumo: 'Um copo de água, uma noite e um agradecimento.', paraQue: 'caminhos', materiais: ['agua', 'selenita'], quando: 'Lua cheia', aviso: 'Não é para beber. A selenita se desfaz na água: deixe ao lado, nunca dentro.', passos: [
    p('gesto', 'Encha o copo e deixe perto da janela, com a pedra ao lado.', { elemento: 'agua' }),
    p('gesto', 'Procure a Lua. Se não der para ver, imagine onde ela está.'),
    p('palavra', 'Agradeça pelo que cresceu neste mês e diga o que quer ver crescer.'),
    p('gesto', 'De manhã, regue uma planta com essa água.'),
  ] },
  { id: 'carta-na-agua', nome: 'Carta na água', resumo: 'Escrever o que pesa e ver a tinta se desfazer.', paraQue: 'soltar', materiais: ['papel', 'agua'], quando: 'Lua minguante', aviso: 'Se doer demais, pare e procure alguém de confiança. Você não precisa soltar tudo hoje.', passos: [
    p('escrita', 'Escreva o que você quer soltar. Ninguém vai ler.'),
    p('palavra', 'Leia em voz baixa, uma vez só.'),
    p('gesto', 'Rasgue o papel em pedaços pequenos e ponha na água.', { elemento: 'agua', minutos: 1 }),
    p('silencio', 'Olhe a tinta se desfazer e solte o ar devagar.', { minutos: 2 }),
    p('gesto', 'Coe, jogue o papel no lixo e a água no ralo. Lave o rosto.'),
  ] },
];
export const feiticoPorId = (id: string | null | undefined) => FEITICOS.find(item => item.id === id);
export const nomeDoParaQue = (id: ParaQue) => PARA_QUE.find(item => item.id === id)!.nome;
/** O pronto no formato que a tela do ritual abre. Fazer um pronto não o copia para a lista da pessoa. */
export const comoRitual = (feitico: Feitico): Ritual => ({ id: `feitico:${feitico.id}`, kind: 'ritual', feitico: true, nome: feitico.nome, intencao: nomeDoParaQue(feitico.paraQue), materiais: [...feitico.materiais], modelo: feitico.id, passos: feitico.passos.map((passo, i) => ({ ...passo, id: `${feitico.id}-${i}` })), cadastro: '' });
