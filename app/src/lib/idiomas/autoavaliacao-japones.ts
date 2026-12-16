/**
 * Frases da autoavaliação guiada do japonês, de N5 a N1 (ADR-012). Próprias, escritas em português; não são descrições
 * oficiais da prova. O JLPT só mede leitura e escuta, então as frases de conversar, falar e escrever são uma proposta do
 * app para os mesmos degraus. Rascunho, sem revisão de quem ensina japonês.
 */
import type { FrasesPorHabilidade } from './autoavaliacao';

export const FRASES_JAPONES: FrasesPorHabilidade = {
  ouvir: [
    ['Entendo cumprimentos e frases de sala de aula quando falam devagar.', 'Pego números, horas e preços ditos com calma.', 'Entendo perguntas curtas sobre mim, como nome, país e o que gosto.'],
    ['Entendo conversas curtas do dia a dia faladas um pouco devagar.', 'Sigo um pedido simples, como onde deixar algo ou que horas voltar.', 'Entendo o essencial de um aviso curto numa loja ou estação.'],
    ['Acompanho conversas em velocidade quase normal sobre assuntos do cotidiano.', 'Percebo a relação entre quem fala, pelo jeito educado ou informal.', 'Entendo o enredo geral de um episódio de anime ou série sobre a vida comum.'],
    ['Entendo conversas e notícias em velocidade natural na maior parte do tempo.', 'Acompanho uma explicação no trabalho ou na escola e pego os pontos principais.', 'Entendo séries sem legenda, perdendo só gírias e algumas expressões.'],
    ['Acompanho palestras, debates e noticiários sobre temas variados sem esforço.', 'Pego a intenção e o que fica implícito em conversas cheias de rodeios.', 'Entendo falas rápidas com linguagem respeitosa, dialetos leves e gírias.'],
  ],
  ler: [
    ['Leio hiragana e katakana sem precisar consultar a tabela.', 'Leio frases curtas com os kanji mais básicos, como os de números e dias.', 'Entendo placas e cardápios simples escritos com pouca coisa de kanji.'],
    ['Leio textos curtos sobre o cotidiano, com furigana em parte dos kanji.', 'Entendo uma mensagem curta de um amigo marcando um encontro.', 'Acho a informação que procuro em um horário, anúncio ou folheto.'],
    ['Leio textos do dia a dia e e-mails simples sem consultar a cada linha.', 'Entendo o assunto de uma notícia pelos títulos e primeiros parágrafos.', 'Leio mangá voltado ao público geral, consultando de vez em quando.'],
    ['Leio artigos e reportagens sobre temas conhecidos e entendo a opinião do autor.', 'Leio instruções, contratos simples e avisos do trabalho sem me perder.', 'Leio um romance contemporâneo com ajuda só de vez em quando.'],
    ['Leio editoriais e ensaios complexos e acompanho a argumentação.', 'Entendo textos com expressões literárias e kanji pouco comuns.', 'Leio depressa textos longos da minha área e separo o que importa.'],
  ],
  conversar: [
    ['Me apresento e respondo a perguntas básicas com frases decoradas.', 'Faço um pedido simples numa loja ou restaurante.', 'Peço para repetir ou falar devagar quando não entendo.'],
    ['Troco informações sobre rotina, família e planos com frases curtas.', 'Peço e entendo direções simples para chegar a um lugar.', 'Convido, aceito e recuso um programa de forma simples e educada.'],
    ['Mantenho uma conversa sobre o que fiz e o que penso, com pausas.', 'Alterno entre a forma educada e a informal conforme a pessoa.', 'Resolvo um imprevisto em viagem, como um trem perdido ou uma reserva errada.'],
    ['Converso com japoneses sobre muitos assuntos sem que precisem simplificar.', 'Discordo com delicadeza e justifico meu ponto de vista.', 'Uso linguagem respeitosa em situações de trabalho comuns, sem travar muito.'],
    ['Participo de reuniões e discussões complexas, ajustando o grau de formalidade.', 'Negocio um assunto delicado usando rodeios adequados.', 'Acompanho brincadeiras e respondo no mesmo tom, sem perder o fio.'],
  ],
  falar: [
    ['Digo quem sou, de onde venho e o que gosto em poucas frases.', 'Descrevo minha rotina com verbos simples na forma educada.', 'Leio em voz alta frases em kana com pronúncia compreensível.'],
    ['Conto o que fiz no fim de semana com frases encadeadas e simples.', 'Explico o que quero fazer e por que, em poucas frases.', 'Descrevo uma pessoa, um lugar ou um objeto do meu cotidiano.'],
    ['Narro uma experiência em ordem, usando conectivos variados.', 'Explico uma opinião com um motivo e um exemplo.', 'Faço uma apresentação curta e preparada sobre um tema que conheço.'],
    ['Falo vários minutos sobre um tema atual com começo, meio e fim.', 'Explico vantagens e desvantagens de uma proposta com clareza.', 'Me corrijo e reformulo sozinho quando falta uma palavra.'],
    ['Apresento um assunto técnico ou abstrato com precisão e fluência.', 'Escolho expressões conforme o público, do casual ao cerimonioso.', 'Improviso um discurso curto em uma ocasião formal.'],
  ],
  escrever: [
    ['Escrevo hiragana e katakana de memória ou digitando, sem consultar.', 'Preencho um formulário com nome, país, endereço e data.', 'Escrevo frases curtas sobre mim com os kanji mais básicos.'],
    ['Escrevo uma mensagem curta para agradecer, avisar ou combinar algo.', 'Escrevo um pequeno diário sobre o meu dia com frases simples.', 'Escolho o kanji certo ao digitar as palavras mais comuns.'],
    ['Escrevo um texto corrido de um parágrafo ou dois sobre uma experiência.', 'Escrevo um e-mail simples com a abertura e o fecho adequados.', 'Mantenho o mesmo estilo, educado ou simples, ao longo do texto.'],
    ['Escrevo um texto de opinião organizado, com argumentos e conclusão.', 'Escrevo e-mails de trabalho com linguagem respeitosa adequada.', 'Resumo com minhas palavras um artigo que li em japonês.'],
    ['Redijo relatórios ou ensaios longos em estilo escrito, coesos e precisos.', 'Ajusto o registro de um texto para um público formal ou próximo.', 'Reviso o texto de outra pessoa e explico o que soaria mais natural.'],
  ],
};
