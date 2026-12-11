/**
 * Mapa do alemão (ADR-012). RASCUNHO de 10/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Os níveis são aproximados. A gramática de A1 a C1 foi comparada com a lista de temas por curso do Centro de Línguas
 * da Universidade de Viena (que a marca como "prevista"). O C2, o vocabulário, a pronúncia e as situações são proposta
 * do app, sem essa comparação. Onde o app e a fonte divergem, `conferir` diz como.
 */
import type { MapaDeIdioma, NivelDe, Topico, Trilha } from './mapa';

type Nivel = NivelDe<'cefr'>;
type Linha = [id: string, nome: string, resumo: string, exemplo: string, conferir?: string];
const bloco = (trilha: Trilha, nivel: Nivel, linhas: Linha[]): Topico<'cefr'>[] =>
  linhas.map(([id, nome, resumo, exemplo, conferir]) => ({ id: `de-${id}`, trilha, nivel, nome, resumo, exemplo, ...(conferir ? { conferir } : {}) }));

export const MAPA_ALEMAO: MapaDeIdioma<'cefr'> = {
  idioma: 'de',
  nome: 'Alemão',
  escala: 'cefr',
  situacao: 'rascunho',
  topicos: [
    // Gramática
    ...bloco('gramatica', 'A1', [
      ['wortstellung', 'Satzbau und Fragen', 'O verbo em segundo lugar, e como perguntar', 'Heute lerne ich Deutsch.'],
      ['praesens', 'Präsens', 'Verbos regulares e irregulares no presente', 'Er fährt nach Berlin.'],
      ['sein-haben', 'Sein und haben', 'Os dois verbos de base, também no passado', 'Ich war müde und hatte Hunger.'],
      ['artikel', 'Artikel und Genus', 'Der, die, das: cada nome com seu artigo', 'der Tisch, die Tür, das Buch'],
      ['plural', 'Pluralformen', 'Os vários jeitos de fazer o plural', 'das Kind, die Kinder'],
      ['akkusativ', 'Nominativ und Akkusativ', 'Quem faz e o que sofre a ação', 'Ich habe einen Hund.'],
      ['dativ', 'Dativ', 'A quem se faz', 'Ich helfe dir.'],
      ['pronomen', 'Personalpronomen und Possessive', 'Eu, me, a mim, meu', 'Das ist mein Bruder. Kennst du ihn?'],
      ['negation', 'Nicht und kein', 'Os dois jeitos de negar', 'Ich habe kein Auto.'],
      ['trennbare-verben', 'Trennbare Verben', 'O prefixo que vai para o fim', 'Ich stehe um sieben auf.'],
      ['modalverben', 'Modalverben', 'Poder, dever, querer, com o outro verbo no fim', 'Kannst du mir helfen?'],
      ['imperativ', 'Imperativ', 'Pedidos e instruções', 'Komm bitte herein!'],
      ['perfekt', 'Perfekt', 'O passado da conversa, com haben ou sein', 'Ich bin nach Hause gegangen.'],
      ['praepositionen-basis', 'Präpositionen: Zeit und Ort', 'Quando e onde', 'Am Montag um acht im Büro.'],
    ]),
    ...bloco('gramatica', 'A2', [
      ['wechselpraepositionen', 'Wechselpräpositionen', 'Wo pede dativo, wohin pede acusativo', 'Ich gehe in die Küche.'],
      ['reflexive-verben', 'Reflexive Verben', 'O que se faz consigo', 'Ich freue mich.'],
      ['verben-praepositionen', 'Verben mit Präpositionen', 'A preposição que cada verbo pede', 'Ich warte auf den Bus.'],
      ['modal-praeteritum', 'Modalverben im Präteritum', 'Podia, devia, queria', 'Ich wollte kommen.'],
      ['nebensatz-weil-dass', 'Nebensätze: weil, dass, wenn', 'Na oração dependente o verbo vai para o fim', 'Ich bleibe, weil es regnet.'],
      ['indirekte-fragen', 'Indirekte Fragen und ob', 'Perguntar de forma indireta', 'Weißt du, ob er kommt?'],
      ['deshalb-trotzdem', 'Deshalb, trotzdem, dann', 'Consequência e contraste', 'Es regnet, trotzdem gehe ich.'],
      ['adjektivdeklination', 'Adjektivdeklination', 'O final do adjetivo antes do nome', 'ein kleiner Hund, der kleine Hund'],
      ['komparation', 'Komparativ und Superlativ', 'Mais e o mais', 'Berlin ist größer als Bonn.'],
      ['konjunktiv-hoeflich', 'Würde, könnte, hätte', 'Pedir e sugerir com educação', 'Könnten Sie mir helfen?'],
      ['genitiv-s', 'Genitiv mit -s', 'A posse de uma pessoa', 'Annas Fahrrad'],
      ['indefinitpronomen', 'Man, jemand, niemand, etwas', 'Alguém, ninguém, a gente', 'Hier darf man nicht rauchen.'],
    ]),
    ...bloco('gramatica', 'B1', [
      ['praeteritum', 'Präteritum', 'O passado das histórias e notícias', 'Er kam und ging wieder.'],
      ['plusquamperfekt', 'Plusquamperfekt', 'O passado antes do passado', 'Er hatte schon gegessen.'],
      ['futur', 'Futur I', 'Previsão e promessa', 'Ich werde anrufen.'],
      ['passiv', 'Passiv', 'Foco no que sofreu a ação', 'Das Haus wird gebaut.', 'Viena já traz a passiva no presente no A2.'],
      ['konjunktiv-2', 'Konjunktiv II: Irreales', 'O que seria ou teria sido', 'Wenn ich Zeit hätte, käme ich.'],
      ['relativsaetze', 'Relativsätze', 'Ligar duas frases, nos três casos', 'Der Mann, dem ich half.'],
      ['als-wenn', 'Als, wenn, während, bevor, nachdem', 'Os conectores de tempo', 'Als ich klein war, …'],
      ['um-zu', 'Um … zu, damit, ohne … zu', 'Finalidade e modo', 'Ich lerne, um dort zu arbeiten.'],
      ['obwohl-falls', 'Obwohl, falls, indem', 'Concessão, condição e meio', 'Obwohl er krank ist, arbeitet er.'],
      ['doppelkonnektoren', 'Zweiteilige Konnektoren', 'Nem… nem, tanto… quanto', 'weder heute noch morgen'],
      ['genitiv-praepositionen', 'Genitiv: wegen, trotz, während', 'Preposições que pedem genitivo', 'trotz des Regens'],
      ['nominalisierte-adjektive', 'Adjektive als Nomen', 'O adjetivo que vira substantivo', 'ein Bekannter, das Gute'],
    ]),
    ...bloco('gramatica', 'B2', [
      ['passiv-ersatz', 'Zustandspassiv und Passiversatz', 'Estar feito, e outras formas sem werden', 'Das lässt sich machen.'],
      ['konjunktiv-1', 'Konjunktiv I', 'Relatar a fala de outra pessoa', 'Er sagte, er sei krank.'],
      ['partizip-attribute', 'Partizipien als Attribut', 'O particípio antes do nome', 'die steigenden Preise'],
      ['nominalstil', 'Nominalisierung', 'Verbo que vira substantivo no texto formal', 'nach der Ankunft des Zuges'],
      ['nomen-verb', 'Nomen-Verb-Verbindungen', 'Expressões fixas de substantivo e verbo', 'eine Entscheidung treffen'],
      ['modalpartikeln', 'Modalpartikeln', 'As palavrinhas que dão o tom', 'Komm doch mal vorbei!'],
      ['vergleichssaetze', 'Je … desto, als ob', 'Comparar e supor', 'Je früher, desto besser.'],
      ['es', 'Die Funktionen von es', 'Quando o es é obrigatório ou some', 'Es wird heute viel gearbeitet.'],
      ['genitiv-konnektoren', 'Angesichts, infolge, anlässlich', 'Preposições formais com genitivo', 'angesichts der Lage'],
    ]),
    ...bloco('gramatica', 'C1', [
      ['subjektive-modalverben', 'Subjektive Modalverben', 'Soll, will, dürfte: grau de certeza', 'Er soll sehr reich sein.'],
      ['gerundivum', 'Gerundivum', 'O que precisa ser feito, antes do nome', 'die zu lösende Aufgabe'],
      ['infinitivsaetze', 'Infinitivsätze', 'Orações com zu em vez de dass', 'Er scheint zu schlafen.'],
      ['verbal-nominal', 'Verbal- und Nominalstil', 'Passar de um estilo ao outro', 'weil er fehlt → wegen seines Fehlens'],
      ['irreale-folge', 'Zu … um zu, als dass', 'Consequência que não acontece', 'zu schön, um wahr zu sein'],
      ['konnektoren-avanciert', 'Allerdings, vielmehr, insofern', 'Costurar um texto longo', 'Das stimmt allerdings nicht.'],
    ]),
    ...bloco('gramatica', 'C2', [
      ['stilistik', 'Stilistik und Satzklammer', 'Mexer na ordem para dar ênfase', 'Gelacht hat er nicht.'],
      ['registre', 'Register wechseln', 'A mesma ideia em tons diferentes', 'Ich bitte um Verständnis. / Sorry, ne?'],
    ]),
    // Vocabulário
    ...bloco('vocabulario', 'A1', [
      ['v-person', 'Angaben zur Person', 'Nome, idade, país, profissão', 'Vorname, ledig, Anschrift'],
      ['v-zahlen', 'Zahlen, Datum und Uhrzeit', 'Números, horas, dias e meses', 'Viertel nach neun'],
      ['v-familie', 'Familie', 'Família e pessoas', 'Geschwister, Enkel'],
      ['v-wohnen', 'Wohnen', 'Casa, cômodos e móveis', 'Küche, Regal, Miete'],
      ['v-essen', 'Essen und Trinken', 'Comida, bebida e refeições', 'Frühstück, Löffel, Durst'],
    ]),
    ...bloco('vocabulario', 'A2', [
      ['v-reisen', 'Reisen und Verkehr', 'Viagem e transporte', 'Fahrkarte, Gleis, umsteigen'],
      ['v-einkaufen', 'Einkaufen und Geld', 'Compras e pagamento', 'Quittung, Wechselgeld'],
      ['v-gesundheit', 'Körper und Gesundheit', 'Corpo, sintomas e remédios', 'Fieber, Rezept, Apotheke'],
      ['v-arbeit', 'Arbeit und Schule', 'Trabalho e estudo', 'Feierabend, Kollege, Prüfung'],
      ['v-komposita', 'Zusammengesetzte Wörter', 'Ler uma palavra grande por partes', 'Haustürschlüssel'],
    ]),
    ...bloco('vocabulario', 'B1', [
      ['v-gefuehle', 'Gefühle und Charakter', 'Emoções e jeito de ser', 'zuverlässig, enttäuscht'],
      ['v-behoerden', 'Behörden und Alltag', 'Repartições, contratos e formulários', 'Anmeldung, Versicherung'],
      ['v-medien', 'Medien und Technik', 'Notícias, aparelhos e redes', 'Nachrichten, herunterladen'],
      ['v-umwelt', 'Umwelt', 'Clima, lixo e energia', 'Mülltrennung, nachhaltig'],
      ['v-vorsilben', 'Vorsilben', 'Como o prefixo muda o verbo', 'verstehen, entstehen, bestehen'],
    ]),
    ...bloco('vocabulario', 'B2', [
      ['v-wirtschaft', 'Wirtschaft und Beruf', 'Negócios e carreira', 'Umsatz, Bewerbung, einstellen'],
      ['v-politik', 'Politik und Gesellschaft', 'Governo, leis e questões sociais', 'Wahlen, Gesetz, Rente'],
      ['v-wissenschaft', 'Wissenschaft', 'Ciência e pesquisa', 'Forschung, Nachweis'],
      ['v-redewendungen', 'Redewendungen', 'Expressões que todo mundo usa', 'Ich drücke dir die Daumen.'],
    ]),
    ...bloco('vocabulario', 'C1', [
      ['v-akademisch', 'Wissenschaftssprache', 'Artigos, relatórios e ensaios', 'darlegen, hinsichtlich'],
      ['v-umgangssprache', 'Umgangssprache', 'Conversa entre amigos e internet', 'krass, Bock haben'],
      ['v-nuancen', 'Nuancen', 'Palavras próximas com peso diferente', 'dünn, schlank, mager'],
      ['v-varietaeten', 'Deutsch in Österreich und der Schweiz', 'A mesma coisa com palavras diferentes', 'Jänner, Velo'],
    ]),
    ...bloco('vocabulario', 'C2', [
      ['v-sprichwoerter', 'Sprichwörter und Anspielungen', 'Provérbios e referências culturais', 'Da liegt der Hund begraben.'],
      ['v-wortspiele', 'Ironie und Wortspiele', 'Duplo sentido e humor', 'Kalauer, Galgenhumor'],
    ]),
    // Pronúncia, pensada para quem fala português do Brasil
    ...bloco('pronuncia', 'A1', [
      ['p-alphabet', 'Alphabet und Umlaute', 'Soletrar, com ä, ö, ü e ß', 'schön, über, Straße'],
      ['p-umlaute', 'Ö und Ü', 'Vogais que o português não tem', 'schon e schön'],
      ['p-ch', 'Ich-Laut und Ach-Laut', 'Os dois sons de ch', 'ich, Buch'],
      ['p-h-r', 'H und R', 'O h soprado e o r alemão', 'Haus, rot'],
      ['p-w-v-z', 'W, V und Z', 'Letras que soam diferente', 'Wasser, Vater, Zeit'],
    ]),
    ...bloco('pronuncia', 'A2', [
      ['p-vokallaenge', 'Lange und kurze Vokale', 'A duração muda a palavra', 'Staat e Stadt'],
      ['p-auslaut', 'Auslautverhärtung', 'No fim, b, d e g soam p, t e k', 'Hund, Tag'],
      ['p-sp-st', 'Sp und St', 'O chiado no começo da palavra', 'Sport, Stadt'],
      ['p-wortakzent', 'Wortakzent', 'A sílaba forte, também com prefixo', 'verSTEhen, AUFstehen'],
    ]),
    ...bloco('pronuncia', 'B1', [
      ['p-knacklaut', 'Knacklaut', 'Não emendar a vogal na palavra anterior', 'im Atelier, beobachten'],
      ['p-endungen', 'Endungen -e, -en, -er', 'Os finais fracos', 'machen, Lehrer'],
      ['p-satzmelodie', 'Satzmelodie', 'Perguntar, afirmar e pedir', 'Kommst du? Du kommst.'],
    ]),
    ...bloco('pronuncia', 'B2', [
      ['p-schnell', 'Schnelles Sprechen', 'O que some na fala solta', "Haste mal 'nen Stift?"],
      ['p-akzente', 'Regionale Akzente', 'Norte, sul, Áustria e Suíça', 'Servus, Grüezi'],
    ]),
    ...bloco('pronuncia', 'C1', [
      ['p-betonung', 'Betonung und Absicht', 'Mudar o sentido pela ênfase', 'DAS habe ich nicht gesagt.'],
    ]),
    // Situações
    ...bloco('situacoes', 'A1', [
      ['s-vorstellen', 'Me apresentar', 'Dizer quem é, de onde vem e o que faz', 'Hallo, ich heiße Leo.'],
      ['s-bestellen', 'Pedir comida e bebida', 'Café, restaurante e conta', 'Die Rechnung, bitte.'],
      ['s-wiederholen', 'Pedir para repetir', 'Dizer que não entendeu', 'Wie bitte?'],
      ['s-einkaufen', 'Comprar e perguntar o preço', 'Loja e mercado', 'Was kostet das?'],
    ]),
    ...bloco('situacoes', 'A2', [
      ['s-weg', 'Pedir e dar direções', 'Achar um lugar na cidade', 'Gehen Sie geradeaus.'],
      ['s-reise', 'Trem, aeroporto e hotel', 'Passagem, conexão e quarto', 'Ich habe reserviert.'],
      ['s-arzt', 'Explicar um sintoma', 'Médico e farmácia', 'Ich habe Halsschmerzen.'],
      ['s-verabreden', 'Combinar um programa', 'Convidar, aceitar e recusar', 'Hast du am Samstag Zeit?'],
    ]),
    ...bloco('situacoes', 'B1', [
      ['s-erzaehlen', 'Contar uma história', 'O que aconteceu, em ordem', 'Stell dir vor, …'],
      ['s-meinung', 'Dar opinião e discordar', 'Dizer o que pensa e por quê', 'Das sehe ich anders.'],
      ['s-telefon', 'Falar ao telefone', 'Sem ver quem está falando', 'Wer ist am Apparat?'],
      ['s-beschwerde', 'Reclamar e resolver', 'Produto com defeito, cobrança errada', 'Ich möchte das Geld zurück.'],
      ['s-email', 'E-mail formal', 'Pedir informação ou se candidatar', 'Sehr geehrte Damen und Herren, …'],
    ]),
    ...bloco('situacoes', 'B2', [
      ['s-bewerbung', 'Entrevista de emprego', 'Falar da experiência e responder na hora', 'In meiner letzten Stelle …'],
      ['s-besprechung', 'Reunião e apresentação', 'Apresentar, interromper e negociar', 'Darf ich kurz einhaken?'],
      ['s-eroerterung', 'Texto de opinião', 'Argumentos dos dois lados e conclusão', 'Abschließend lässt sich sagen …'],
      ['s-film', 'Ver filme sem legenda', 'Acompanhar a fala em velocidade normal', 'Was hat er gesagt?'],
    ]),
    ...bloco('situacoes', 'C1', [
      ['s-debatte', 'Debater um tema difícil', 'Defender, ceder e rebater', 'Zugegeben, aber …'],
      ['s-bericht', 'Escrever relatório ou artigo', 'Texto longo, claro e bem organizado', 'Die Daten legen nahe, dass …'],
      ['s-vortrag', 'Acompanhar aula ou palestra', 'Entender sem roteiro e tomar notas', 'Damit ist gemeint, dass …'],
    ]),
    ...bloco('situacoes', 'C2', [
      ['s-vermitteln', 'Resumir e mediar', 'Explicar a alguém o que outros disseram', 'Was sie meint, ist …'],
      ['s-literatur', 'Ler literatura no original', 'Estilo, ironia e o que fica nas entrelinhas', 'Der Erzähler ist unzuverlässig.'],
    ]),
  ],
};
