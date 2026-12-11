/**
 * Mapa do francês (ADR-012). RASCUNHO de 10/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Os níveis são aproximados. A gramática de A1 a B2 foi comparada com um resumo (digiSchool) do inventário de
 * conteúdos-chave do CIEP/Eaquals, e não com o inventário em si. O C1, o C2, o vocabulário, a pronúncia e as situações
 * são proposta do app, sem essa comparação. Onde o app e a fonte divergem, `conferir` diz como.
 */
import type { MapaDeIdioma, NivelDe, Topico, Trilha } from './mapa';

type Nivel = NivelDe<'cefr'>;
type Linha = [id: string, nome: string, resumo: string, exemplo: string, conferir?: string];
const bloco = (trilha: Trilha, nivel: Nivel, linhas: Linha[]): Topico<'cefr'>[] =>
  linhas.map(([id, nome, resumo, exemplo, conferir]) => ({ id: `fr-${id}`, trilha, nivel, nome, resumo, exemplo, ...(conferir ? { conferir } : {}) }));

export const MAPA_FRANCES: MapaDeIdioma<'cefr'> = {
  idioma: 'fr',
  nome: 'Francês',
  escala: 'cefr',
  situacao: 'rascunho',
  topicos: [
    // Gramática
    ...bloco('gramatica', 'A1', [
      ['pronoms-sujets', 'Pronoms sujets et toniques, tu et vous', 'Quem faz, e o tratamento formal', 'Moi, je suis brésilien. Et vous ?'],
      ['articles', 'Articles: définis, indéfinis, partitifs', 'O, um e o "um pouco de"', 'Je bois du café.'],
      ['genre-nombre', 'Genre, nombre et accord des adjectifs', 'Concordar, e onde fica o adjetivo', 'une petite maison blanche'],
      ['etre-avoir', 'Être et avoir', 'Os dois verbos de base', 'J’ai trente ans. Je suis ici.'],
      ['present', 'Présent', 'Rotina e fatos, regulares e comuns', 'Je travaille et je fais du sport.'],
      ['pronominaux', 'Verbes pronominaux', 'O que se faz consigo', 'Je me lève tôt.'],
      ['presentatifs', 'Il y a, c’est, voici, voilà', 'Apresentar e dizer que há', 'Il y a un café ici.'],
      ['negation', 'Négation: ne… pas, ne… jamais', 'Negar com as duas partes', 'Je ne fume pas.'],
      ['questions', 'La question', 'Os três jeitos de perguntar', 'Est-ce que tu viens ?'],
      ['possessifs-demonstratifs', 'Possessifs et démonstratifs', 'De quem é, e qual', 'Ce livre est à mon frère.'],
      ['prepositions', 'Prépositions de lieu et de temps', 'À, chez, en, au, depuis, dans, il y a', 'J’habite au Brésil depuis toujours.'],
      ['futur-proche', 'Futur proche et passé récent', 'Vai fazer e acabou de fazer', 'Je vais sortir. Je viens d’arriver.'],
      ['modaux', 'Pouvoir, vouloir, devoir, il faut', 'Possibilidade, vontade e obrigação', 'Je voudrais un café.'],
      ['imperatif', 'Impératif', 'Instruções e ordens', 'Tournez à gauche.'],
      ['passe-compose', 'Passé composé', 'O passado, com avoir ou être', 'Hier, j’ai travaillé.'],
    ]),
    ...bloco('gramatica', 'A2', [
      ['imparfait', 'Imparfait', 'Como era e o que se fazia sempre', 'Quand j’étais petit, je lisais.'],
      ['passe-imparfait', 'Passé composé ou imparfait', 'Fato pontual ou cenário', 'Je dormais quand tu as appelé.'],
      ['futur-simple', 'Futur simple', 'Previsão e promessa', 'Je t’appellerai.'],
      ['accord-participe-etre', 'Accord du participe avec être', 'Quando o particípio concorda', 'Elle est partie.'],
      ['comparaison', 'Comparatifs et superlatifs', 'Mais que, tão quanto, o mais', 'C’est le meilleur.'],
      ['cod-coi', 'Pronoms compléments: le, la, lui, leur', 'Trocar coisa e pessoa por pronome', 'Je lui ai parlé.'],
      ['en-y', 'Pronoms en et y', 'Dois pronomes que o português não tem', 'J’en veux deux. J’y vais.'],
      ['relatifs-simples', 'Relatifs: qui, que, où', 'Ligar duas frases', 'La ville où je suis né.'],
      ['negation-elargie', 'Plus, rien, personne', 'Não mais, nada, ninguém', 'Je n’ai rien vu.'],
      ['on', 'Les valeurs de on', 'A gente, alguém, as pessoas', 'On y va ?'],
      ['tout', 'Tout, toute, tous, toutes', 'Todo e tudo', 'Tous les jours.'],
      ['verbes-prepositions', 'Verbes avec à ou de', 'A preposição que cada verbo pede', 'J’ai arrêté de fumer.'],
      ['connecteurs-base', 'Parce que, donc, pour, mais', 'Causa, consequência, objetivo e contraste', 'Je reste parce qu’il pleut.'],
    ]),
    ...bloco('gramatica', 'B1', [
      ['conditionnel-present', 'Conditionnel présent', 'Desejo, conselho e hipótese', 'J’aimerais voyager.', 'A fonte já traz a fórmula de pedido educado no A1.'],
      ['subjonctif-present', 'Subjonctif présent', 'Obrigação e sentimento', 'Il faut que tu viennes.'],
      ['subjonctif-indicatif', 'Subjonctif ou indicatif', 'O que pede cada modo', 'Je crois qu’il vient. Je veux qu’il vienne.'],
      ['plus-que-parfait', 'Plus-que-parfait', 'O passado antes do passado', 'Il était déjà parti.'],
      ['si-hypotheses', 'Hypothèses avec si', 'Se isso, então aquilo, real ou imaginado', 'Si j’avais le temps, je viendrais.'],
      ['passif-gerondif', 'Passif et gérondif', 'Voz passiva e o "en + -ant"', 'Il chante en travaillant.'],
      ['discours-indirect-present', 'Discours indirect au présent', 'Contar o que dizem', 'Il demande si tu viens.'],
      ['double-pronominalisation', 'Deux pronoms ensemble', 'A ordem de dois pronomes', 'Je te le donne.'],
      ['dont-lequel', 'Dont et relatifs composés', 'De quem, no qual, sobre o qual', 'Le film dont je parle.'],
      ['ce-qui-ce-que', 'Ce qui, ce que, ce dont', 'O que, retomando a ideia', 'Ce que je veux, c’est dormir.'],
      ['accord-cod', 'Accord avec le COD placé avant', 'O particípio que concorda com o que veio antes', 'Les lettres que j’ai écrites.'],
      ['indefinis-restriction', 'Aucun, ne… que, ni… ni', 'Nenhum, só e nem um nem outro', 'Je n’ai que dix euros.'],
      ['nominalisation', 'Nominalisation', 'Virar verbo em substantivo', 'La hausse des prix.'],
      ['temps-recit', 'La veille, le lendemain, dès que', 'Marcar o tempo numa narrativa', 'Le lendemain, il est parti.'],
    ]),
    ...bloco('gramatica', 'B2', [
      ['futur-anterieur', 'Futur antérieur et infinitif passé', 'O que já terá acontecido', 'Après avoir mangé, il est sorti.'],
      ['conditionnel-passe', 'Conditionnel passé', 'Arrependimento e crítica', 'Tu aurais dû venir.'],
      ['si-irreel-passe', 'Si + plus-que-parfait', 'O que teria acontecido se', 'Si j’avais su, je serais venu.'],
      ['subjonctif-elargi', 'Subjonctif avec locutions', 'Bien que, à condition que, pourvu que', 'Bien qu’il pleuve, je sors.'],
      ['concordance', 'Discours indirect au passé', 'A mudança dos tempos ao contar', 'Il a dit qu’il viendrait.'],
      ['participe-present', 'Participe présent et adjectif verbal', 'Duas formas parecidas', 'une personne parlant français'],
      ['lequel', 'Interrogation avec lequel', 'Qual deles', 'Lequel tu préfères ?'],
      ['accords-particuliers', 'Accords particuliers du participe', 'Os casos que fogem da regra', 'Elles se sont parlé.'],
      ['connecteurs-argumentation', 'En revanche, faute de, en raison de', 'Argumentar com precisão', 'Faute de temps, j’ai renoncé.'],
    ]),
    ...bloco('gramatica', 'C1', [
      ['passe-simple', 'Passé simple', 'O passado dos livros', 'Il naquit à Lyon.'],
      ['subjonctif-passe', 'Subjonctif passé et nuances', 'Dúvida e sentimento sobre o que já houve', 'Je regrette qu’il soit parti.'],
      ['mise-en-relief', 'Mise en relief', 'Destacar uma parte da frase', 'C’est lui qui l’a dit.'],
      ['inversion-formelle', 'Inversion après peut-être, aussi, à peine', 'A ordem invertida do texto cuidado', 'Peut-être viendra-t-il.'],
      ['concession', 'Concession avancée', 'Quoi que, quelque… que, avoir beau', 'J’ai beau essayer, rien.'],
      ['conditionnel-rumeur', 'Conditionnel d’information', 'Noticiar o que não está confirmado', 'Le ministre aurait démissionné.'],
      ['connecteurs-texte', 'Articulateurs du discours', 'Costurar um texto longo', 'Or, par ailleurs, en somme.'],
    ]),
    ...bloco('gramatica', 'C2', [
      ['formes-litteraires', 'Formes littéraires', 'Subjuntivo imperfeito e ne expletivo', 'Avant qu’il ne parte.'],
      ['oral-familier', 'Grammaire de l’oral familier', 'O que some quando se fala solto', 'J’sais pas, y a quelqu’un.'],
      ['registre-controle', 'Changer de registre', 'A mesma ideia em tons diferentes', 'Je vous prie de m’excuser… / Désolé, hein.'],
    ]),
    // Vocabulário
    ...bloco('vocabulario', 'A1', [
      ['v-identite', 'Informations personnelles', 'Nome, idade, país, profissão', 'prénom, célibataire, adresse'],
      ['v-nombres', 'Nombres, dates et heures', 'Números, horas, dias e meses', 'soixante-dix, quatre-vingts'],
      ['v-famille', 'La famille et les gens', 'Família e aparência', 'neveu, grand, cheveux bouclés'],
      ['v-maison', 'La maison', 'Cômodos e móveis', 'cuisine, étagère, en haut'],
      ['v-nourriture', 'Nourriture et boissons', 'Comida, bebida e refeições', 'petit-déjeuner, cuillère, soif'],
      ['v-quotidien', 'La journée', 'O dia a dia', 'se réveiller, se coucher'],
    ]),
    ...bloco('vocabulario', 'A2', [
      ['v-voyages', 'Voyages et transports', 'Viagem, aeroporto e transporte', 'billet, quai, valise'],
      ['v-achats', 'Achats et argent', 'Compras, preço e pagamento', 'soldes, monnaie, ticket de caisse'],
      ['v-sante', 'Le corps et la santé', 'Corpo, sintomas e remédios', 'rhume, fièvre, ordonnance'],
      ['v-ville', 'La ville et le temps', 'A cidade, como chegar e o clima', 'carrefour, orage'],
      ['v-faux-amis', 'Faux amis', 'Parecem português e não são', 'entendre, attendre, assister, pourtant'],
    ]),
    ...bloco('vocabulario', 'B1', [
      ['v-sentiments', 'Sentiments et caractère', 'Emoções e jeito de ser', 'fâché, timide, sympa'],
      ['v-travail', 'Travail et études', 'Emprego, currículo e curso', 'stage, salaire, licence'],
      ['v-environnement', 'Environnement', 'Clima, poluição e energia', 'déchets, sécheresse, tri'],
      ['v-medias', 'Actualités, cinéma et séries', 'Notícias, filmes e séries', 'journal, intrigue, sous-titres'],
      ['v-numerique', 'Le numérique', 'Aparelhos, aplicativos e redes', 'ordinateur, télécharger, courriel'],
      ['v-collocations', 'Faire, prendre, mettre, tenir', 'Que verbo anda com que palavra', 'faire la queue, prendre une décision'],
    ]),
    ...bloco('vocabulario', 'B2', [
      ['v-economie', 'Économie et entreprise', 'Negócios, reuniões e carreira', 'chiffre d’affaires, embaucher'],
      ['v-societe', 'Société et politique', 'Governo, leis e questões sociais', 'grève, scrutin, chômage'],
      ['v-sciences', 'Sciences et recherche', 'Ciência e pesquisa', 'preuve, essai, découverte'],
      ['v-expressions', 'Expressions courantes', 'Expressões que todo mundo usa', 'avoir le cafard, poser un lapin'],
      ['v-formation', 'Préfixes et suffixes', 'Formar palavras a partir de outras', 'inutile, fillette, lisible'],
    ]),
    ...bloco('vocabulario', 'C1', [
      ['v-soutenu', 'Vocabulaire académique et soutenu', 'Artigos, relatórios e ensaios', 'enjeu, néanmoins, d’emblée'],
      ['v-familier', 'Français familier et verlan', 'Conversa entre amigos e internet', 'bosser, un truc, relou'],
      ['v-nuances', 'Nuances et connotation', 'Palavras próximas com peso diferente', 'mince, maigre, svelte'],
      ['v-francophonie', 'Variantes de la francophonie', 'Bélgica, Suíça, Quebec e África', 'septante, char'],
    ]),
    ...bloco('vocabulario', 'C2', [
      ['v-references', 'Références culturelles et proverbes', 'Alusões e ditados conhecidos', 'revenons à nos moutons'],
      ['v-humour', 'Humour, ironie et jeux de mots', 'Trocadilhos e duplo sentido', 'calembour, second degré'],
    ]),
    // Pronúncia, pensada para quem fala português do Brasil
    ...bloco('pronuncia', 'A1', [
      ['p-alphabet', 'Alphabet et accents', 'Soletrar, com os acentos', 'é, è, ê, ç'],
      ['p-u-ou', 'U et OU', 'O u com bico e o ou como "u"', 'tu et tout'],
      ['p-e', 'É, È et E muet', 'Os sons do e e o que não se pronuncia', 'été, mère, petite'],
      ['p-finales', 'Lettres finales muettes', 'O que se escreve e não se diz', 'petit, ils parlent'],
      ['p-r', 'Le R français', 'O r no fundo da garganta, inclusive no fim', 'rue, partir'],
    ]),
    ...bloco('pronuncia', 'A2', [
      ['p-nasales', 'Voyelles nasales', 'Os nasais que não são os do português', 'vin, vent, bon'],
      ['p-eu', 'Les sons EU', 'Aberto e fechado', 'deux, sœur'],
      ['p-liaison', 'La liaison', 'A consoante muda que aparece antes de vogal', 'les amis, vous avez'],
      ['p-d-t', 'D et T sans chuintement', 'Di e ti não viram "dji" e "tchi"', 'dire, petit'],
    ]),
    ...bloco('pronuncia', 'B1', [
      ['p-enchainement', 'Enchaînement et élision', 'Uma palavra emenda na outra', 'l’homme, elle arrive'],
      ['p-accent-final', 'Accent de fin de groupe', 'A força cai no fim do grupo, não de cada palavra', 'Je viens demain matin.'],
      ['p-semi-voyelles', 'Semi-voyelles', 'Três sons que correm juntos', 'oui, nuit, fille'],
    ]),
    ...bloco('pronuncia', 'B2', [
      ['p-oral-rapide', 'La parole rapide', 'O que some na fala solta', 'chais pas, t’as vu'],
      ['p-accents', 'Accents francophones', 'Sul da França, Quebec, África e Bélgica', 'demain, maintenant'],
    ]),
    ...bloco('pronuncia', 'C1', [
      ['p-intention', 'Intonation et intention', 'Mostrar ironia, dúvida ou surpresa', 'Ah bon ? Ah, bon.'],
    ]),
    // Situações
    ...bloco('situacoes', 'A1', [
      ['s-me-presenter', 'Me apresentar', 'Dizer quem é, de onde vem e o que faz', 'Bonjour, je m’appelle Léo.'],
      ['s-commander', 'Pedir comida e bebida', 'Café, restaurante e conta', 'L’addition, s’il vous plaît.'],
      ['s-repeter', 'Pedir para repetir', 'Dizer que não entendeu', 'Pardon, vous pouvez répéter ?'],
      ['s-acheter', 'Comprar e perguntar o preço', 'Loja e mercado', 'C’est combien ?'],
    ]),
    ...bloco('situacoes', 'A2', [
      ['s-itineraire', 'Pedir e dar direções', 'Achar um lugar na cidade', 'Allez tout droit.'],
      ['s-voyage', 'Aeroporto, trem e hotel', 'Embarque, passagem e quarto', 'J’ai une réservation.'],
      ['s-medecin', 'Explicar um sintoma', 'Médico e farmácia', 'J’ai mal à la gorge.'],
      ['s-sortie', 'Combinar um programa', 'Convidar, aceitar e recusar', 'Tu es libre samedi ?'],
    ]),
    ...bloco('situacoes', 'B1', [
      ['s-raconter', 'Contar uma história', 'O que aconteceu, em ordem', 'Tu ne devineras jamais.'],
      ['s-opinion', 'Dar opinião e discordar', 'Dizer o que pensa e por quê', 'Je comprends, mais à mon avis…'],
      ['s-telephone', 'Falar ao telefone', 'Sem ver quem está falando', 'C’est de la part de qui ?'],
      ['s-reclamer', 'Reclamar e resolver', 'Produto com defeito, cobrança errada', 'Je voudrais être remboursé.'],
      ['s-courriel', 'E-mail formal', 'Pedir informação ou se candidatar', 'Je me permets de vous écrire…'],
    ]),
    ...bloco('situacoes', 'B2', [
      ['s-entretien', 'Entrevista de emprego', 'Falar da experiência e responder na hora', 'Dans mon dernier poste…'],
      ['s-reunion', 'Reunião e apresentação', 'Apresentar, interromper e negociar', 'Si je peux me permettre…'],
      ['s-essai', 'Texto de opinião', 'Argumentos dos dois lados e conclusão', 'En définitive, il me semble que…'],
      ['s-film', 'Ver filme sem legenda', 'Acompanhar a fala em velocidade normal', 'Qu’est-ce qu’il a dit ?'],
    ]),
    ...bloco('situacoes', 'C1', [
      ['s-debat', 'Debater um tema difícil', 'Defender, ceder e rebater', 'Certes, il n’en reste pas moins que…'],
      ['s-synthese', 'Escrever síntese ou relatório', 'Texto longo, claro e bem organizado', 'Il ressort de ces données que…'],
      ['s-conference', 'Acompanhar aula ou palestra', 'Entender sem roteiro e tomar notas', 'L’orateur laisse entendre que…'],
    ]),
    ...bloco('situacoes', 'C2', [
      ['s-mediation', 'Resumir e mediar', 'Explicar a alguém o que outros disseram', 'Ce qu’elle veut dire, c’est…'],
      ['s-litterature', 'Ler literatura no original', 'Estilo, ironia e o que fica nas entrelinhas', 'Le narrateur n’est guère fiable.'],
    ]),
  ],
};
