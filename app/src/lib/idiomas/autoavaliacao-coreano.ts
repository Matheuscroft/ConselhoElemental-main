/**
 * Frases da autoavaliação guiada do coreano, do TOPIK 1 ao 6 (ADR-012). Próprias, escritas em português; não são
 * descrições oficiais da prova. Os degraus seguem a ideia geral dos seis níveis do exame. Rascunho, sem revisão de quem
 * ensina coreano.
 */
import type { FrasesPorHabilidade } from './autoavaliacao';

export const FRASES_COREANO: FrasesPorHabilidade = {
  ouvir: [
    ['Entendo cumprimentos e apresentações ditos devagar.', 'Pego preços, horas e datas quando falam com calma.', 'Entendo pedidos curtos, como sentar, esperar ou repetir.'],
    ['Entendo conversas curtas sobre compras, comida e transporte.', 'Acompanho um telefonema simples para marcar um encontro.', 'Entendo o essencial de avisos no metrô ou numa loja.'],
    ['Acompanho conversas sobre trabalho, estudo e vida social quando falam com clareza.', 'Entendo o enredo geral de um drama sobre o cotidiano.', 'Distingo quando falam de modo formal, educado ou íntimo.'],
    ['Entendo o ponto principal de noticiários sobre temas conhecidos.', 'Acompanho dramas e programas sem legenda, perdendo só alguns trechos.', 'Sigo uma reunião ou aula sobre um assunto da minha área.'],
    ['Entendo entrevistas, palestras e debates sobre temas sociais.', 'Percebo ironia, ênfase e a posição de quem fala.', 'Acompanho falas rápidas com expressões fixas e palavras de origem chinesa.'],
    ['Entendo discursos e discussões especializadas quase sem esforço.', 'Pego nuances de humor, provérbios e referências culturais.', 'Acompanho falantes de regiões diferentes e gírias recentes.'],
  ],
  ler: [
    ['Leio hangul sílaba por sílaba sem consultar a tabela.', 'Entendo palavras e frases curtas em placas e cardápios.', 'Leio uma mensagem muito simples de cumprimento ou aviso.'],
    ['Leio textos curtos sobre o cotidiano, como um convite ou um anúncio.', 'Acho preço, horário e local em um folheto.', 'Entendo mensagens de um amigo sobre planos do fim de semana.'],
    ['Leio textos sobre assuntos conhecidos e entendo a ideia principal.', 'Entendo e-mails e avisos comuns da escola ou do trabalho.', 'Leio um webtoon consultando palavras de vez em quando.'],
    ['Leio notícias e artigos de interesse geral com poucas consultas.', 'Entendo gráficos e textos que explicam dados.', 'Leio relatos e crônicas e percebo o sentimento de quem escreve.'],
    ['Leio artigos de opinião sobre economia e sociedade e acompanho o argumento.', 'Entendo textos da minha área com vocabulário especializado.', 'Leio um romance contemporâneo sem perder o fio.'],
    ['Leio ensaios, textos acadêmicos e literatura sem apoio.', 'Entendo o que um texto sugere sem dizer diretamente.', 'Leio documentos formais longos e localizo problemas neles.'],
  ],
  conversar: [
    ['Me apresento e faço perguntas básicas sobre nome e país.', 'Peço comida ou compro algo com frases curtas.', 'Digo que não entendi e peço para falarem devagar.'],
    ['Converso sobre rotina, família e gostos com frases simples.', 'Pergunto o caminho e entendo a resposta curta.', 'Combino, aceito e recuso um convite de forma educada.'],
    ['Mantenho uma conversa sobre experiências e planos sem muitas paradas.', 'Resolvo situações como uma ida ao médico ou uma troca na loja.', 'Uso o estilo de fala adequado com colegas e com pessoas mais velhas.'],
    ['Discuto temas do trabalho e de notícias dando e pedindo opiniões.', 'Negocio, reclamo e explico um problema sem perder a educação.', 'Converso com coreanos sem que precisem simplificar muito.'],
    ['Debato um tema social, concordando em parte e rebatendo.', 'Conduzo uma reunião simples ou uma entrevista na minha área.', 'Ajusto o tom com naturalidade entre situações formais e informais.'],
    ['Participo de qualquer discussão com fluência e precisão.', 'Lido com um assunto delicado usando a forma mais apropriada.', 'Brinco com palavras e respondo a provérbios na hora.'],
  ],
  falar: [
    ['Digo frases curtas sobre mim no estilo educado.', 'Falo números, datas e horas com os dois sistemas de contagem básicos.', 'Leio em voz alta frases simples de forma compreensível.'],
    ['Conto o que fiz ontem com frases ligadas por e, mas e então.', 'Descrevo minha casa, minha cidade e minha rotina.', 'Explico por que gosto ou não gosto de alguma coisa.'],
    ['Narro uma experiência em ordem, com detalhes e sentimentos.', 'Explico um plano e os motivos dele.', 'Faço uma fala curta e preparada sobre um tema conhecido.'],
    ['Apresento uma opinião sobre um tema atual com exemplos.', 'Comparo duas opções e digo qual prefiro e por quê.', 'Aplico as mudanças de som entre sílabas sem pensar muito.'],
    ['Faço uma apresentação estruturada sobre um assunto abstrato.', 'Resumo uma discussão e destaco os pontos em aberto.', 'Uso expressões fixas e vocabulário formal com segurança.'],
    ['Argumento de forma longa e coerente sem preparação.', 'Escolho palavras para soar mais suave ou mais firme conforme o caso.', 'Discurso em ocasião formal com ritmo e entonação naturais.'],
  ],
  escrever: [
    ['Escrevo em hangul palavras que ouço com frequência.', 'Preencho um cadastro com nome, país e data de nascimento.', 'Escrevo duas ou três frases simples me apresentando.'],
    ['Escrevo uma mensagem curta para combinar ou avisar algo.', 'Escrevo um pequeno texto sobre o meu dia.', 'Digito em teclado coreano sem procurar cada letra.'],
    ['Escrevo um parágrafo organizado sobre um assunto conhecido.', 'Escrevo um e-mail simples com cumprimento e despedida.', 'Acerto o espaçamento e as grafias mais comuns na maior parte das vezes.'],
    ['Descrevo um gráfico ou pesquisa no estilo escrito.', 'Escrevo um texto de opinião com introdução e conclusão.', 'Troco o estilo da fala pela forma escrita sem misturar os dois.'],
    ['Escrevo uma redação argumentativa longa e coesa sobre um tema social.', 'Uso vocabulário formal e conectivos variados com precisão.', 'Redijo relatórios e e-mails profissionais sem precisar de modelo.'],
    ['Escrevo textos acadêmicos ou editoriais em estilo apurado.', 'Reescrevo um texto para mudar o tom sem perder o sentido.', 'Reviso a ortografia e o estilo de outra pessoa com segurança.'],
  ],
};
