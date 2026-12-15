/**
 * Perguntas do nivelamento de italiano (ADR-012). RASCUNHO de 15/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Seis blocos de doze perguntas, do A1 ao C2 (o teste sorteia seis de cada bloco, então refazer traz perguntas novas),
 * cada uma ligada a um tópico do mapa. Critério: uma só resposta correta em italiano padrão, sem pegadinha de uso regional
 * (onde o uso varia, o enunciado diz qual vale), e as erradas são erros que quem fala português costuma cometer.
 * No C1 e no C2 o mapa tem poucos tópicos de gramática e vocabulário, então alguns aparecem mais de uma vez.
 */
import { montarBanco, type BlocosDePerguntas } from './nivelamento-banco';

const BLOCOS: BlocosDePerguntas = [
  ['A1', [
    ['essere-avere', "Io ___ stanco oggi.", "sono", ["ho", "sei", "è"], "Com stanco usa-se essere, e a primeira pessoa é sono. Avere não combina com estar cansado."],
    ['articoli', "___ studente è simpatico.", "Lo", ["Il", "La", "Gli"], "Antes de s + consoante usa-se lo: lo studente. Il é para a maioria dos outros masculinos."],
    ['nomi', "I ___ sono belli.", "libri", ["libro", "libre", "libra"], "O artigo i pede o masculino plural: libri."],
    ['aggettivi', "Le ragazze sono ___.", "simpatiche", ["simpatici", "simpatica", "simpatico"], "O adjetivo concorda com ragazze, feminino plural: simpatiche."],
    ['presente-regolare', "Noi ___ la pizza al ristorante.", "mangiamo", ["mangiate", "mangiano", "mangio"], "Com noi, o verbo em -are termina em -iamo: mangiamo."],
    ['presente-irregolare', "Voi ___ al cinema stasera?", "andate", ["andiamo", "vanno", "va"], "A segunda pessoa do plural de andare é andate."],
    ['modali', "Io non ___ venire domani: ho un esame.", "posso", ["può", "puoi", "possono"], "A primeira pessoa de potere é posso."],
    ['riflessivi', "Io mi ___ alle sette.", "alzo", ["alza", "alzi", "alzare"], "Com mi (eu), o verbo reflexivo vai para a primeira pessoa: mi alzo."],
    ['piacere', "Mi ___ i gatti.", "piacciono", ["piace", "piaci", "piacete"], "O verbo concorda com o que agrada, i gatti (plural): piacciono."],
    ['c-e', "In città ___ due musei.", "ci sono", ["c'è", "è", "sono"], "Para dizer que existem dois museus, usa-se ci sono. C'è é para um só."],
    ['v-famiglia', "Il figlio di mio zio è mio ___.", "cugino", ["nonno", "fratello", "padre"], "Cugino é primo. Nonno é avô, fratello é irmão e padre é pai."],
    ['v-numeri', "Dopo il lunedì viene il ___.", "martedì", ["domenica", "mercoledì", "venerdì"], "Martedì é terça-feira, o dia depois de segunda."],
  ]],
  ['A2', [
    ['passato-prossimo', "Ieri Maria ___ andata al mercato.", "è", ["ha", "sono", "hai"], "Andare forma o passato prossimo com essere, e Maria pede a terceira pessoa: è andata."],
    ['participi', "Ho ___ un libro interessante.", "letto", ["leggiuto", "leggito", "lettato"], "O particípio irregular de leggere é letto."],
    ['imperfetto', "Da bambino ___ sempre al mare in estate.", "andavo", ["sono andato", "vado", "andrò"], "O hábito do passado pede o imperfeito: andavo."],
    ['passato-imperfetto', "Mentre io ___, è suonato il telefono.", "cucinavo", ["ho cucinato", "cucino", "cucinerò"], "A ação em andamento, interrompida por outra, usa o imperfeito: cucinavo."],
    ['preposizioni-articolate', "Vado ___ stazione a piedi.", "alla", ["a la", "della", "sulla"], "A + la forma a preposição articulada alla: vado alla stazione."],
    ['pronomi-diretti', "Vedi Marco? No, non ___ vedo.", "lo", ["gli", "li", "la"], "Marco é o objeto direto, masculino singular: lo."],
    ['ci-vuole', "Per fare questa torta ___ tre uova.", "ci vogliono", ["ci vuole", "vuole", "vogliono"], "Ci vuole e ci vogliono dizem o que é preciso, e concordam com o que se precisa: tre uova, plural."],
    ['possessivi', "Questa è ___ madre.", "mia", ["la mia", "mio", "miei"], "Com um parente no singular, o possessivo vem sem artigo: mia madre."],
    ['avverbi-tempo', "Prima faccio colazione, ___ vado al lavoro.", "poi", ["mentre", "perché", "anche"], "Prima e poi marcam a ordem das ações: primeiro faço o café, depois vou trabalhar."],
    ['v-falsi-amici', "In italiano «burro» è ___.", "un alimento fatto con il latte", ["un animale da fattoria", "un tipo di pane", "un frutto"], "Burro é manteiga, não o animal. O animal é asino."],
    ['v-salute', "Il dentista cura i ___.", "denti", ["occhi", "piedi", "capelli"], "Denti são os dentes, que o dentista cura."],
    ['v-viaggi', "Il biglietto del treno si compra in ___.", "stazione", ["farmacia", "banca", "scuola"], "O bilhete de trem compra-se na estação (in stazione)."],
  ]],
  ['B1', [
    ['pronomi-indiretti', "Ho scritto a Luca e ___ ho mandato una foto.", "gli", ["lo", "li", "ne"], "A Luca é o complemento indireto, masculino singular: gli."],
    ['ne', "Quante mele vuoi? ___ voglio due.", "Ne", ["Le", "Li", "Ci"], "Ne retoma a quantidade de um conjunto: quero duas delas."],
    ['futuro', "Domani ___ a Milano per lavoro.", "andrò", ["andai", "andavo", "sono andato"], "Domani pede o futuro: andrò."],
    ['futuro-anteriore', "Quando ___ finito, ti chiamo.", "avrò", ["avevo", "ebbi", "avessi"], "Uma ação que estará concluída antes de outra no futuro usa o futuro anterior: avrò finito."],
    ['periodo-ipotetico-1', "Se domani ___ bel tempo, andiamo al mare.", "c'è", ["ci sarebbe", "ci fosse", "ci sia"], "Na hipótese real, se vem com o presente do indicativo: se c'è bel tempo."],
    ['condizionale-presente', "Se potessi, ___ in Italia.", "vivrei", ["vivo", "vivrò", "vivevo"], "Se + imperfeito do subjuntivo pede o condicional: vivrei."],
    ['condizionale-passato', "Mi hai detto che ___ venuto.", "saresti", ["sei", "eri", "sarai"], "O futuro visto do passado usa o condicional composto: saresti venuto."],
    ['imperativo', "Marco, ___ qui!", "vieni", ["venire", "vengo", "viene"], "O imperativo de tu de venire é vieni."],
    ['si-impersonale', "In Italia ___ mangia molta pasta.", "si", ["ci", "ne", "lo"], "O si impessoal: em Itália se come muita massa."],
    ['comparativi', "Roma è ___ grande di Firenze.", "più", ["tanto", "molto", "così"], "A comparação de superioridade é più + adjetivo + di."],
    ['relativi', "Il ragazzo ___ ho parlato è mio fratello.", "con cui", ["che", "chi", "quale"], "Com preposição, o relativo é cui: con cui ho parlato."],
    ['v-collocazioni', "Devo ___ una decisione.", "prendere", ["fare", "dare", "mettere"], "A combinação é prendere una decisione."],
  ]],
  ['B2', [
    ['trapassato-prossimo', "Quando sono arrivato, il film ___ già iniziato.", "era", ["è", "ha", "fu"], "A ação anterior a outra no passado usa o trapassato prossimo: era già iniziato."],
    ['congiuntivo-presente-passato', "È possibile che lui ___ ragione.", "abbia", ["ha", "aveva", "avrà"], "Depois de è possibile che, usa-se o subjuntivo: abbia."],
    ['congiuntivo-imperfetto', "Se io ___ più tempo, viaggerei di più.", "avessi", ["ho", "avrò", "avevo"], "Na hipótese irreal, se pede o imperfeito do subjuntivo: avessi."],
    ['indicativo-congiuntivo', "So che lui ___ in ritardo.", "è", ["sia", "fosse", "sarebbe"], "Depois de sapere che, que afirma um fato, usa-se indicativo: è."],
    ['periodo-ipotetico-2', "Se avessi i soldi, ___ una casa.", "comprerei", ["comprerò", "comprai", "comprato"], "Na hipótese irreal do presente, o resultado vai para o condicional: comprerei."],
    ['pronomi-combinati', "Il libro? ___ ho dato ieri.", "Glielo", ["Lo gli", "Gli lo", "Le lo"], "Gli + lo vira glielo, numa palavra só: glielo ho dato."],
    ['discorso-indiretto', "Ieri Marco ha chiesto se ___ pronti.", "eravamo", ["saremo", "siate", "saremmo"], "Na fala indireta no passado, o verbo recua para o imperfeito: eravamo."],
    ['passivo', "La città ___ distrutta dalla guerra.", "è stata", ["ha", "era stato", "fu stata"], "A cidade recebe a ação: passivo com essere, é stata distrutta."],
    ['gerundio', "___ la strada, ho incontrato Paolo.", "Attraversando", ["Attraversare", "Attraversato", "Attraversa"], "Duas ações ao mesmo tempo com o mesmo sujeito: gerúndio, attraversando."],
    ['congiunzioni', "Esco ___ piova.", "sebbene", ["quando", "mentre", "poiché"], "Sebbene exige o subjuntivo, como em piova. As outras pedem indicativo."],
    ['v-modi-di-dire', "«In bocca al lupo!» si dice a chi ___.", "deve affrontare una prova", ["compie gli anni", "ha fame", "è malato"], "In bocca al lupo é boa sorte, dita a quem vai enfrentar um desafio."],
    ['v-economia', "Un'azienda che guadagna più di quanto spende ha un ___.", "utile", ["debito", "deficit", "costo"], "Utile é lucro. Debito e deficit dizem o contrário."],
  ]],
  ['C1', [
    ['periodo-ipotetico-3', "Se ___ studiato, avrei superato l'esame.", "avessi", ["ho", "avrei", "avrò"], "Na hipótese irreal do passado, se pede o trapassato do subjuntivo: avessi studiato."],
    ['periodo-ipotetico-3', "Se avessi studiato di più, ora ___ un lavoro migliore.", "avrei", ["avessi", "ho avuto", "ebbi"], "No período misto, a condição é do passado e o resultado do presente: ora avrei."],
    ['passato-remoto', "Passato remoto: «Dante ___ la Divina Commedia nel Trecento».", "scrisse", ["scriveva", "scriverà", "scriverebbe"], "Um fato concluído e distante pede o passato remoto: scrisse."],
    ['passivo-venire-andare', "Com valor de obrigação: «Il documento ___ firmato entro venerdì».", "va", ["viene", "è", "sta"], "Andare + particípio expressa obrigação: va firmato quer dizer deve ser assinado."],
    ['frasi-scisse', "___ Maria che ha chiamato.", "È", ["Ha", "Fa", "Va"], "Na frase escindida, é + o que se destaca + che: è Maria che ha chiamato."],
    ['pronominali', "Non ti preoccupare, ___ cavo io.", "me la", ["mi", "lo", "ne"], "Cavarsela é um verbo pronominal, e com io fica me la cavo."],
    ['connettivi', "Il risultato è buono; ___, si può migliorare.", "tuttavia", ["quindi", "infatti", "cioè"], "Tuttavia marca contraste. Quindi marca consequência, infatti confirma e cioè reformula."],
    ['nominalizzazione', "Il fatto che lui sia partito diventa «la sua ___».", "partenza", ["partito", "partire", "partiva"], "O substantivo de partire é partenza."],
    ['v-accademico', "Lo studio ___ l'ipotesi iniziale.", "conferma", ["nasconde", "canta", "vende"], "Confirmar a hipótese é o que um estudo costuma fazer; as outras opções não cabem no registro acadêmico."],
    ['v-colloquiale', "In italiano colloquiale «figo» significa ___.", "bello", ["brutto", "noioso", "caro"], "Figo é gíria para legal, bonito, bacana."],
    ['v-sfumature', "Quale parola ha un senso più negativo per dire «economico»?", "scadente", ["conveniente", "accessibile", "modico"], "Scadente é pejorativo (de má qualidade). As outras são neutras ou elogiosas."],
    ['v-gesti', "«Allora» all'inizio di una frase parlata serve soprattutto a ___.", "introdurre un nuovo argomento", ["indicare il passato", "negare qualcosa", "chiedere il prezzo"], "No falado, allora abre ou muda de assunto, além de seu sentido de então."],
  ]],
  ['C2', [
    ['forme-letterarie', "«Il sottoscritto» in un documento ufficiale indica ___.", "chi scrive", ["il destinatario", "il testimone", "il direttore"], "Il sottoscritto é a pessoa que assina o documento, quem escreve."],
    ['forme-letterarie', "Nella poesia, «core» è la forma letteraria di ___.", "cuore", ["corpo", "cuoio", "coro"], "Core é a forma poética de cuore, coração."],
    ['forme-letterarie', "Nei testi letterari, «ei» sta per ___.", "egli", ["essi", "ella", "lei"], "Ei é a forma literária de egli, ele."],
    ['variazione', "In molte zone del Nord, il passato prossimo si usa nel parlato al posto del ___.", "passato remoto", ["imperfetto", "futuro", "condizionale"], "No Norte, o passato remoto quase não se fala, e o passato prossimo o substitui."],
    ['variazione', "In Toscana e in molte zone del Centro, per «papà» si dice spesso ___.", "babbo", ["tata", "genitore", "signore"], "Babbo é a forma toscana, usada também em outras regiões do Centro."],
    ['variazione', "Quale di queste forme è tipica del parlato e non dello scritto formale?", "a me mi piace", ["a me piace", "mi piace", "piace a me"], "A me mi piace repete o pronome, e é do falado. Nos textos formais evita-se."],
    ['registro-control', "Qual è la forma più formale?", "La prego di inviarmi il documento.", ["Mandami il documento.", "Mi passi il documento?", "Ehi, il documento."], "La prego di é o pedido educado e formal. As outras são diretas ou coloquiais."],
    ['registro-control', "Per iniziare una lettera formale a un direttore si scrive ___.", "Gentile Direttore", ["Ciao Direttore", "Caro amico", "Ehi Direttore"], "Gentile Direttore é a abertura formal. As outras são informais."],
    ['v-riferimenti', "«Chi dorme non piglia pesci» invita a ___.", "darsi da fare", ["dormire di più", "pescare", "stare zitti"], "O provérbio diz que quem não age não consegue nada: dar-se ao trabalho."],
    ['v-riferimenti', "«Nel mezzo del cammin di nostra vita» è l'inizio di ___.", "Divina Commedia", ["Promessi sposi", "Decameron", "Orlando furioso"], "É o primeiro verso do Inferno, da Divina Commedia, de Dante."],
    ['v-umorismo', "Se piove e qualcuno dice «Che bella giornata!», sta usando ___.", "ironia", ["rima", "onomatopea", "domanda"], "Dizer o contrário do que se pensa é ironia."],
    ['v-umorismo', "Un gioco di parole sfrutta spesso ___.", "parole con più di un significato", ["parole molto lunghe", "numeri romani", "nomi di città"], "Os jogos de palavras costumam usar palavras com mais de um sentido."],
  ]],
];

export const PERGUNTAS_DE_NIVEL_ITALIANO = montarBanco('it', BLOCOS);
