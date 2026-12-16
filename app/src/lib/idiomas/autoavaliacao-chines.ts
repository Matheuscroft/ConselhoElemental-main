/**
 * Frases da autoavaliação guiada do chinês, do HSK 1 ao 7–9 (ADR-012). Próprias, escritas em português; não são
 * descrições oficiais da prova. Os degraus seguem a ideia geral dos níveis do exame, com 7 a 9 juntos. Rascunho, sem
 * revisão de quem ensina chinês.
 */
import type { FrasesPorHabilidade } from './autoavaliacao';

export const FRASES_CHINES: FrasesPorHabilidade = {
  ouvir: [
    ['Entendo cumprimentos e nomes ditos devagar, com os tons claros.', 'Pego números, preços e horas quando repetem.', 'Entendo perguntas muito curtas sobre mim.'],
    ['Entendo frases curtas sobre compras, comida e família.', 'Sigo orientações simples, como virar, esperar ou pagar.', 'Entendo o assunto de um diálogo curto e lento.'],
    ['Acompanho conversas do dia a dia quando falam com clareza.', 'Entendo avisos comuns em estações e lojas.', 'Pego o essencial de um recado de voz sobre um compromisso.'],
    ['Entendo conversas em velocidade quase normal sobre temas variados.', 'Acompanho o enredo de uma série sobre o cotidiano com apoio de legenda em chinês.', 'Percebo a atitude de quem fala pelas partículas e pelo tom.'],
    ['Entendo programas, entrevistas e notícias sobre temas conhecidos.', 'Acompanho uma aula ou reunião e anoto os pontos principais.', 'Sigo falantes com sotaques diferentes na maior parte do tempo.'],
    ['Entendo palestras e debates longos sobre temas sociais e técnicos.', 'Pego expressões de quatro caracteres e o que elas sugerem.', 'Acompanho filmes sem legenda com poucas perdas.'],
    ['Entendo discussões especializadas e discursos formais sem esforço.', 'Percebo alusões clássicas, ironia e jogos de sons.', 'Acompanho fala rápida e regional mesmo com ruído.'],
  ],
  ler: [
    ['Leio pinyin com os tons sem dificuldade.', 'Reconheço caracteres básicos, como os de números, pessoas e datas.', 'Entendo frases de poucas palavras em caracteres.'],
    ['Leio frases curtas sobre o cotidiano em caracteres, com pouco pinyin.', 'Reconheço placas e itens de cardápio comuns.', 'Entendo uma mensagem curta de um amigo.'],
    ['Leio textos curtos sobre assuntos familiares sem pinyin.', 'Acho informação em anúncios, horários e avisos.', 'Deduzo o sentido de algumas palavras novas pelos caracteres.'],
    ['Leio artigos curtos de interesse geral e entendo a ideia principal.', 'Entendo e-mails de trabalho ou estudo sem traduzir tudo.', 'Leio em um ritmo confortável, consultando só de vez em quando.'],
    ['Leio notícias e textos de opinião e acompanho o argumento.', 'Leio depressa para achar o que importa em um texto longo.', 'Leio um romance contemporâneo simples sem perder a história.'],
    ['Leio artigos complexos sobre economia, cultura e ciência.', 'Entendo expressões idiomáticas e traços de linguagem escrita.', 'Comparo dois textos e percebo a diferença de posição.'],
    ['Leio literatura, textos acadêmicos e documentos oficiais sem apoio.', 'Entendo trechos com elementos de chinês clássico.', 'Leio caracteres tradicionais nas situações mais comuns.'],
  ],
  conversar: [
    ['Cumprimento, me apresento e agradeço em chinês.', 'Peço algo pelo nome ou apontando, com frases curtas.', 'Digo que não entendi e peço para repetir.'],
    ['Pergunto e respondo sobre preço, horário e lugar.', 'Converso um pouco sobre família e gostos.', 'Combino um encontro simples, dizendo dia e hora.'],
    ['Resolvo situações de viagem, como hotel, transporte e restaurante.', 'Converso sobre o trabalho ou o estudo com frases ligadas.', 'Explico um problema simples de saúde ou de compra.'],
    ['Converso sobre assuntos variados dando minha opinião.', 'Negocio um preço ou uma mudança de planos.', 'Mantenho a conversa mesmo quando falta uma palavra, contornando.'],
    ['Discuto temas de notícias, concordando e discordando com motivos.', 'Participo de uma reunião da minha área.', 'Ajusto o tom entre amigos, colegas e superiores.'],
    ['Debato um assunto complexo com fluência e exemplos.', 'Conduzo uma negociação ou entrevista com cortesia adequada.', 'Uso expressões idiomáticas no momento certo.'],
    ['Converso sobre qualquer tema com a precisão que teria em português.', 'Lido com situações delicadas usando insinuação e polidez.', 'Improviso respostas espirituosas com referências culturais.'],
  ],
  falar: [
    ['Pronuncio os quatro tons de forma reconhecível em palavras isoladas.', 'Digo meu nome, país e idade em frases curtas.', 'Conto e digo preços sem parar para pensar muito.'],
    ['Descrevo minha rotina com frases simples.', 'Conto o que quero fazer no fim de semana.', 'Mantenho os tons compreensíveis em frases inteiras.'],
    ['Narro algo que aconteceu, em ordem e com frases curtas.', 'Descrevo uma pessoa ou um lugar com alguns detalhes.', 'Explico um motivo usando porque e então.'],
    ['Falo alguns minutos sobre um tema conhecido sem roteiro.', 'Comparo duas coisas usando estruturas variadas.', 'Apresento vantagens e desvantagens de uma escolha.'],
    ['Faço uma apresentação organizada sobre um tema atual.', 'Explico um processo ou uma ideia abstrata com clareza.', 'Falo com ritmo natural e poucos erros de tom.'],
    ['Defendo uma tese com argumentos encadeados e exemplos.', 'Resumo e comento o que outra pessoa apresentou.', 'Alterno com segurança entre a fala e o registro escrito formal.'],
    ['Faço um discurso formal longo com estilo e ênfase.', 'Traduzo de cabeça uma explicação complexa para o chinês.', 'Escolho entre sinônimos conforme a nuance que quero passar.'],
  ],
  escrever: [
    ['Escrevo pinyin com os tons das palavras que conheço.', 'Digito caracteres básicos por pinyin e escolho o certo.', 'Escrevo à mão números e poucos caracteres simples.'],
    ['Escrevo frases curtas sobre mim digitando em chinês.', 'Escrevo uma mensagem simples para combinar algo.', 'Reconheço os radicais mais comuns e uso isso para lembrar caracteres.'],
    ['Escrevo um parágrafo curto sobre o meu dia ou uma viagem.', 'Uso corretamente a pontuação própria do chinês na maior parte das vezes.', 'Escrevo um e-mail bem simples pedindo ou avisando algo.'],
    ['Escrevo um texto de vários parágrafos sobre um tema conhecido.', 'Escrevo uma carta ou e-mail com abertura e fecho adequados.', 'Ligo as frases com conectivos sem repetir sempre os mesmos.'],
    ['Escrevo um texto de opinião organizado, com introdução e conclusão.', 'Resumo em chinês um artigo ou reunião.', 'Escolho palavras de registro escrito em vez das da fala.'],
    ['Redijo relatórios longos e coesos da minha área.', 'Emprego expressões de quatro caracteres sem forçar.', 'Reviso meu texto e troco o que soa traduzido.'],
    ['Escrevo ensaios ou artigos com estilo próprio e argumentação fina.', 'Redijo documentos formais no padrão esperado.', 'Ajusto um texto para leitores de regiões e formações diferentes.'],
  ],
};
