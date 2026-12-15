/**
 * Perguntas do nivelamento de francês (ADR-012). RASCUNHO de 15/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Seis blocos de doze perguntas, do A1 ao C2 (o teste sorteia seis de cada bloco, então refazer traz perguntas novas),
 * cada uma ligada a um tópico do mapa. Critério: uma só resposta correta em francês padrão, sem pegadinha de uso regional
 * (onde o uso varia, o enunciado diz qual vale), e as erradas são erros que quem fala português costuma cometer.
 * No C1 e no C2 o mapa tem poucos tópicos de gramática e vocabulário, então alguns aparecem mais de uma vez.
 */
import { montarBanco, type BlocosDePerguntas } from './nivelamento-banco';

const BLOCOS: BlocosDePerguntas = [
  ['A1', [
    ['etre-avoir', "Nous ___ français.", "sommes", ["sont", "êtes", "est"], "A primeira pessoa do plural de être é sommes: nous sommes."],
    ['articles', "Je bois ___ eau.", "de l'", ["du", "des", "un"], "Eau é feminino e começa com vogal, então o partitivo é de l'."],
    ['genre-nombre', "Elle est ___.", "petite", ["petit", "petits", "petites"], "O adjetivo concorda com elle, feminino singular: petite."],
    ['present', "Vous ___ le français ?", "parlez", ["parle", "parlons", "parlent"], "Com vous, o verbo em -er termina em -ez: vous parlez."],
    ['pronominaux', "Je ___ lève à sept heures.", "me", ["te", "se", "nous"], "Com je, o pronome reflexivo é me: je me lève."],
    ['negation', "Je ___ mange pas de viande.", "ne", ["n'", "non", "pas"], "A negação é ne ... pas. Antes de consoante, ne não perde o e."],
    ['questions', "___ habites-tu ? À Paris.", "Où", ["Qui", "Quand", "Comment"], "A resposta é um lugar (em Paris), então a pergunta usa où."],
    ['possessifs-demonstratifs', "___ livre est à moi.", "Ce", ["Cette", "Ces", "Cet"], "Livre é masculino singular, então o demonstrativo é ce."],
    ['prepositions', "Je vais ___ Paris.", "à", ["en", "de", "dans"], "Antes do nome de uma cidade, usa-se à: je vais à Paris."],
    ['futur-proche', "Demain, je ___ visiter le musée.", "vais", ["vas", "vont", "allons"], "O futuro próximo é aller + infinitivo, e com je é vais."],
    ['passe-compose', "Hier, nous ___ au cinéma.", "sommes allés", ["avons allé", "allons", "irons"], "Aller forma o passé composé com être: nous sommes allés."],
    ['v-famille', "Le frère de ma mère est mon ___.", "oncle", ["cousin", "grand-père", "neveu"], "Oncle é tio. Cousin é primo, grand-père é avô e neveu é sobrinho."],
  ]],
  ['A2', [
    ['imparfait', "Quand j'étais petit, je ___ souvent chez mes grands-parents.", "allais", ["suis allé", "vais", "irai"], "O hábito do passado pede o imparfait: j'allais."],
    ['passe-imparfait', "Il ___ quand le téléphone a sonné.", "dormait", ["a dormi", "dort", "dormira"], "A ação em andamento, interrompida por outra, usa o imparfait: il dormait."],
    ['futur-simple', "Demain, il ___ beau.", "fera", ["ferait", "faisait", "a fait"], "Demain pede o futuro simples: il fera beau."],
    ['accord-participe-etre', "Marie est ___ hier.", "partie", ["parti", "partis", "parties"], "Com être, o particípio concorda com o sujeito, Marie, feminino singular: partie."],
    ['comparaison', "Cette voiture est ___ rapide que l'autre ; elle va moins vite.", "moins", ["plus", "aussi", "très"], "A segunda parte diz que vai menos rápido, então moins ... que."],
    ['cod-coi', "Tu vois Marie ? Oui, je ___ vois.", "la", ["lui", "le", "leur"], "Marie é o objeto direto, feminino singular: la."],
    ['en-y', "Tu as des frères ? Oui, j'___ ai deux.", "en", ["y", "les", "le"], "En retoma a quantidade de um conjunto: j'en ai deux."],
    ['relatifs-simples', "La ville ___ j'habite est petite.", "où", ["que", "qui", "dont"], "Para lugar, usa-se où: la ville où j'habite."],
    ['negation-elargie', "Il n'y a ___ dans le frigo.", "rien", ["personne", "jamais", "aucun"], "Rien é o negativo de nada: il n'y a rien. Personne é para pessoas."],
    ['on', "En France, ___ mange du pain à chaque repas.", "on", ["ils", "nous", "tu"], "On é o sujeito impessoal, que leva o verbo na terceira pessoa: on mange."],
    ['v-faux-amis', "En français, «salir» veut dire ___.", "rendre sale", ["partir", "entrer", "nettoyer"], "Salir é sujar, não sair. Sair é sortir."],
    ['v-voyages', "On attend le train sur le ___.", "quai", ["billet", "bagage", "retard"], "Quai é a plataforma da estação."],
  ]],
  ['B1', [
    ['conditionnel-present', "Si j'avais de l'argent, je ___ le tour du monde.", "ferais", ["fais", "ferai", "ai fait"], "Si + imparfait pede o condicional presente: je ferais."],
    ['subjonctif-present', "Il faut que tu ___ à l'heure.", "sois", ["es", "seras", "étais"], "Il faut que pede o subjuntivo, e o de être é sois."],
    ['subjonctif-indicatif', "Je pense qu'il ___ raison.", "a", ["ait", "eût", "ayant"], "Penser que, na afirmação, usa indicativo: il a raison."],
    ['plus-que-parfait', "Quand je suis arrivé, le film ___ déjà commencé.", "avait", ["a", "aura", "ont"], "A ação anterior a outra no passado usa o plus-que-parfait: avait commencé."],
    ['si-hypotheses', "S'il pleut demain, nous ___ à la maison.", "resterons", ["resterions", "restions", "sommes restés"], "Na hipótese real, si + presente leva ao futuro: nous resterons."],
    ['passif-gerondif', "Ce livre a été écrit ___ un auteur célèbre.", "par", ["de", "avec", "pour"], "O agente da passiva é introduzido por par."],
    ['discours-indirect-present', "Il demande : « Où vas-tu ? » → Il demande où tu ___.", "vas", ["vais", "va", "ailles"], "Na fala indireta, o sujeito vira tu e o verbo concorda: où tu vas."],
    ['double-pronominalisation', "Tu donnes le livre à Paul ? Oui, je le ___ donne.", "lui", ["leur", "y", "en"], "Os dois pronomes ficam juntos: le (livro) e lui (Paul): je le lui donne."],
    ['dont-lequel', "Le livre ___ je parle est ici.", "dont", ["que", "qui", "où"], "Parler de pede dont: le livre dont je parle."],
    ['ce-qui-ce-que', "Je ne comprends pas ___ tu dis.", "ce que", ["ce qui", "ce dont", "ce à quoi"], "Tu dis tem um objeto direto, então o relativo é ce que."],
    ['v-collocations', "Il faut ___ une décision rapidement.", "prendre", ["faire", "mettre", "tenir"], "A combinação é prendre une décision."],
    ['temps-recit', "Il a dit : « Je pars demain. » Il a dit qu'il partait ___.", "le lendemain", ["demain", "hier", "la veille"], "Na fala indireta no passado, demain vira le lendemain."],
  ]],
  ['B2', [
    ['futur-anterieur', "Quand tu ___ fini, appelle-moi.", "auras", ["avais", "aies", "eus"], "Uma ação que estará concluída antes de outra no futuro usa o futur antérieur: quand tu auras fini."],
    ['conditionnel-passe', "Si j'avais su, je ne ___ pas venu.", "serais", ["suis", "étais", "serai"], "O resultado irreal do passado usa o condicional passado: je ne serais pas venu."],
    ['si-irreel-passe', "Si tu m'___ prévenu, je serais venu.", "avais", ["aurais", "as", "avais eu"], "Na hipótese irreal do passado, si vem com o plus-que-parfait: si tu m'avais prévenu."],
    ['subjonctif-elargi', "Bien qu'il ___ fatigué, il travaille.", "soit", ["est", "sera", "serait"], "Bien que exige o subjuntivo: soit."],
    ['participe-present', "___ la rue, j'ai vu un accident.", "En traversant", ["Traverser", "Traversé", "Traverse"], "Para ações simultâneas com o mesmo sujeito, usa-se o gerúndio: en traversant."],
    ['lequel', "Il y a deux solutions : ___ préférez-vous ?", "Lesquelles", ["Laquelle", "Lequel", "Quel"], "Lequel concorda com solutions, feminino plural: lesquelles."],
    ['accords-particuliers', "Les fleurs que j'ai ___ sont belles.", "achetées", ["acheté", "achetés", "achetée"], "Com avoir, o particípio concorda com o objeto direto colocado antes: les fleurs, feminino plural."],
    ['connecteurs-argumentation', "Il est riche ; ___, il n'est pas heureux.", "en revanche", ["car", "donc", "parce que"], "En revanche marca contraste. Car, donc e parce que dão causa ou consequência."],
    ['v-economie', "Une entreprise qui gagne plus qu'elle ne dépense fait un ___.", "bénéfice", ["déficit", "prêt", "impôt"], "Bénéfice é lucro. Déficit é o contrário."],
    ['v-expressions', "«Avoir le cafard» veut dire ___.", "être déprimé", ["avoir faim", "être en colère", "être pressé"], "Avoir le cafard é estar deprimido, na fossa."],
    ['v-formation', "Le contraire de «possible» est ___.", "impossible", ["inpossible", "dépossible", "malpossible"], "Antes de p, o prefixo de negação in- vira im-: impossible."],
    ['v-societe', "Quand les citoyens choisissent leurs représentants, ils ___.", "votent", ["grèvent", "taxent", "jugent"], "Voter é votar. Faire grève é entrar em greve."],
  ]],
  ['C1', [
    ['passe-simple', "Passé simple : «Il ___ la porte et sortit.»", "ferma", ["fermait", "fermera", "fermerait"], "No passé simple, a terceira pessoa de fermer é ferma, como sortit."],
    ['subjonctif-passe', "Je regrette qu'il ne ___ pas venu hier.", "soit", ["est", "serait", "sera"], "Regretter que pede o subjuntivo, e o passado é composto: soit venu."],
    ['mise-en-relief', "___ Marie qui a appelé.", "C'est", ["Il est", "Ce sont", "Elle est"], "Na ênfase, usa-se c'est + o que se destaca + qui: c'est Marie qui a appelé."],
    ['inversion-formelle', "À peine ___-il sorti qu'il s'est mis à pleuvoir.", "était", ["serait", "sera", "soit"], "Depois de à peine, o sujeito se inverte. Com o verbo antes de outra ação passada, o auxiliar fica no imparfait: était-il sorti."],
    ['concession', "Quelque intelligent qu'il ___, il se trompe.", "soit", ["est", "serait", "sera"], "Quelque ... que, de concessão, pede o subjuntivo: soit."],
    ['conditionnel-rumeur', "Informação não confirmada: «Selon la presse, le ministre ___ démissionner.»", "voudrait", ["veut", "voulait", "voudra"], "O condicional dá a notícia como não confirmada: le ministre voudrait démissionner."],
    ['connecteurs-texte', "Le projet est coûteux ; ___, il est nécessaire.", "néanmoins", ["donc", "ainsi", "en effet"], "Néanmoins marca contraste. Donc e ainsi dão consequência, e en effet confirma."],
    ['passe-simple', "Passé simple : «Nous ___ très tard.»", "arrivâmes", ["arrivons", "arrivions", "arriverons"], "A primeira pessoa do plural do passé simple dos verbos em -er termina em -âmes."],
    ['v-soutenu', "Les résultats ___ l'hypothèse de départ.", "confirment", ["cachent", "chantent", "vendent"], "Confirmar a hipótese é o que um resultado costuma fazer; as outras opções não cabem no registro acadêmico."],
    ['v-familier', "En français familier, «bouquin» veut dire ___.", "livre", ["voiture", "travail", "argent"], "Bouquin é a gíria para livro. Voiture é bagnole, travail é boulot e argent é fric."],
    ['v-nuances', "Quel mot a le sens le plus négatif pour parler d'un produit pas cher ?", "camelote", ["abordable", "économique", "raisonnable"], "Camelote é pejorativo (porcaria, de má qualidade). As outras são neutras ou elogiosas."],
    ['v-francophonie', "Au Québec, «le dîner» désigne ___.", "le repas du midi", ["le repas du soir", "le petit-déjeuner", "le goûter"], "No Quebec, déjeuner é o café da manhã, dîner é o almoço e souper é o jantar."],
  ]],
  ['C2', [
    ['formes-litteraires', "En style littéraire, avec l'imparfait du subjonctif : «Il fallait qu'il ___ à l'heure.»", "arrivât", ["arrive", "arrivera", "arrivait"], "O imparfait do subjuntivo é da língua literária: arrivât. Na fala, usa-se arrive."],
    ['formes-litteraires', "Passé antérieur : «Dès qu'il ___ fini, il partit.»", "eut", ["avait", "a", "aura"], "O passé antérieur usa o passé simple do auxiliar, em textos literários: dès qu'il eut fini."],
    ['formes-litteraires', "«Ainsi soit-il» est une formule qui conclut ___.", "une prière", ["un contrat", "une lettre d'amour", "une recette"], "Ainsi soit-il é o amém, que encerra uma oração."],
    ['oral-familier', "À l'oral familier, «Je ne sais pas» devient souvent ___.", "Chais pas", ["Je ne sais point", "Nous l'ignorons", "Il m'échappe"], "Chais pas é a forma falada e reduzida. Je ne sais point é literário."],
    ['oral-familier', "Dans « T'as vu ? », le «t'» remplace ___.", "tu", ["te", "toi", "ton"], "T'as é a redução oral de tu as."],
    ['oral-familier', "À l'oral, on supprime souvent le ___ de la négation.", "ne", ["pas", "jamais", "plus"], "Na fala, o ne cai: je sais pas."],
    ['registre-controle', "Quelle est la formule la plus formelle ?", "Je vous prie de bien vouloir m'envoyer le document.", ["Envoie-moi le document.", "Tu peux m'envoyer le document ?", "Hé, le document !"], "Je vous prie de bien vouloir é o pedido formal e educado. As outras são diretas ou coloquiais."],
    ['registre-controle', "On termine une lettre formelle par ___.", "Veuillez agréer, Madame, mes salutations distinguées.", ["Bises !", "À plus !", "Ciao !"], "Veuillez agréer é o fecho formal. As outras são informais."],
    ['v-references', "«Petit à petit, l'oiseau fait son ___».", "nid", ["vol", "chant", "lit"], "O provérbio é pouco a pouco o passarinho faz seu ninho, sobre a paciência."],
    ['v-references', "«Qui sème le vent récolte la ___.»", "tempête", ["pluie", "moisson", "neige"], "O provérbio é quem semeia vento colhe tempestade."],
    ['v-humour', "Si on dit «Quel beau temps !» sous la pluie, on fait ___.", "de l'ironie", ["une rime", "une onomatopée", "une question"], "Dizer o contrário do que se pensa é ironia."],
    ['v-humour', "Un jeu de mots joue souvent sur ___.", "des mots qui se prononcent pareil ou ont plusieurs sens", ["des chiffres romains", "des noms de villes", "des verbes irréguliers"], "Os jogos de palavras costumam usar palavras de som igual ou com mais de um sentido."],
  ]],
];

export const PERGUNTAS_DE_NIVEL_FRANCES = montarBanco('fr', BLOCOS);
