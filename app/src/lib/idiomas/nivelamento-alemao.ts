/**
 * Perguntas do nivelamento de alemão (ADR-012). RASCUNHO de 15/12/2026, ainda sem revisão de quem domina o idioma.
 *
 * Seis blocos de doze perguntas, do A1 ao C2 (o teste sorteia seis de cada bloco, então refazer traz perguntas novas),
 * cada uma ligada a um tópico do mapa. Critério: uma só resposta correta em alemão padrão, sem pegadinha de uso regional
 * (onde o uso varia, o enunciado diz qual vale), e as erradas são erros que quem fala português costuma cometer.
 * No C2 o mapa tem só quatro tópicos de gramática e vocabulário, então cada um aparece três vezes; no C1, alguns duas.
 */
import { montarBanco, type BlocosDePerguntas } from './nivelamento-banco';

const BLOCOS: BlocosDePerguntas = [
  ['A1', [
    ['sein-haben', "Ich ___ müde.", "bin", ["habe", "ist", "bist"], "Com müde (cansado) usa-se sein, e na primeira pessoa é bin."],
    ['artikel', "___ Tisch ist neu.", "Der", ["Die", "Das", "Den"], "Tisch é masculino, então o artigo no nominativo é der."],
    ['plural', "Das Kind → die ___.", "Kinder", ["Kinde", "Kindes", "Kinden"], "O plural de Kind é Kinder."],
    ['akkusativ', "Ich sehe ___ Mann.", "den", ["der", "dem", "des"], "Sehen pede o acusativo, e o masculino vira den."],
    ['dativ', "Ich gebe ___ Frau das Buch.", "der", ["die", "den", "dem"], "Geben pede dativo para quem recebe, e o feminino no dativo é der."],
    ['negation', "Ich habe ___ Auto.", "kein", ["nicht", "keine", "keinen"], "Para negar um substantivo com artigo indefinido, usa-se kein. Auto é neutro no acusativo: kein."],
    ['trennbare-verben', "Ich stehe um sieben Uhr ___.", "auf", ["aufstehe", "ab", "zu"], "Aufstehen é separável: o prefixo vai para o fim da frase, ich stehe ... auf."],
    ['modalverben', "Ich ___ gut schwimmen.", "kann", ["kannst", "können", "könnt"], "Com ich, o verbo modal können é kann."],
    ['wortstellung', "Welcher Satz ist richtig?", "Heute gehe ich ins Kino.", ["Heute ich gehe ins Kino.", "Heute gehe ins Kino ich.", "Ich heute gehe ins Kino."], "O verbo fica sempre na segunda posição. Se a frase começa com heute, o sujeito vem depois do verbo."],
    ['praesens', "Du ___ sehr gut Deutsch.", "sprichst", ["spricht", "sprechst", "sprecht"], "Sprechen muda o e para i na segunda pessoa: du sprichst."],
    ['perfekt', "Gestern ___ ich Fußball gespielt.", "habe", ["bin", "werde", "wurde"], "O Perfekt de spielen usa haben: ich habe gespielt."],
    ['praepositionen-basis', "Ich wohne ___ Berlin.", "in", ["nach", "zu", "aus"], "Para dizer onde se mora, usa-se in: ich wohne in Berlin."],
  ]],
  ['A2', [
    ['wechselpraepositionen', "Das Buch liegt auf ___ Tisch.", "dem", ["den", "der", "das"], "Liegen indica lugar (onde), então a preposição de duas vias pede dativo: auf dem Tisch."],
    ['reflexive-verben', "Ich freue ___ auf das Wochenende.", "mich", ["mir", "dich", "sich"], "Com ich, o pronome reflexivo é mich: ich freue mich."],
    ['verben-praepositionen', "Ich warte ___ den Bus.", "auf", ["für", "an", "über"], "Warten pede a preposição auf: warten auf + acusativo."],
    ['modal-praeteritum', "Als Kind ___ ich nicht schwimmen.", "konnte", ["kann", "gekonnt", "können"], "No passado, o modal usa o Präteritum: ich konnte."],
    ['nebensatz-weil-dass', "Welcher Satz ist richtig?", "Ich bleibe zu Hause, weil ich krank bin.", ["Ich bleibe zu Hause, weil ich bin krank.", "Ich bleibe zu Hause, weil bin ich krank.", "Ich bleibe zu Hause, weil ich krank ich bin."], "Em oração subordinada com weil, o verbo conjugado vai para o fim."],
    ['indirekte-fragen', "Ich frage mich, ___ er kommt.", "ob", ["dass", "wenn", "weil"], "Em pergunta indireta sem palavra interrogativa, usa-se ob (se)."],
    ['adjektivdeklination', "Ich habe einen ___ Hund.", "großen", ["groß", "großer", "große"], "Depois de einen (acusativo masculino), o adjetivo termina em -en: großen."],
    ['komparation', "Berlin ist ___ als Hamburg.", "größer", ["großer", "mehr groß", "am größten"], "O comparativo de groß é größer, com trema."],
    ['konjunktiv-hoeflich', "Ich ___ gern ein Glas Wasser.", "möchte", ["will", "muss", "soll"], "Möchte é a forma educada de pedir algo. Will soa direto demais."],
    ['genitiv-s', "Das ist ___ Auto.", "Annas", ["Anna", "Anna's", "Annes"], "O genitivo de nomes próprios leva só -s, sem apóstrofo: Annas Auto."],
    ['v-komposita', "Das Zimmer, in dem man schläft, heißt ___.", "Schlafzimmer", ["Schlafenzimmer", "Zimmerschlaf", "Schlaf Zimmer"], "Em palavras compostas, o último elemento dá o gênero e o sentido: Schlaf + Zimmer, escrito junto."],
    ['v-reisen', "Mein Zug fährt von ___ 5 ab.", "Gleis", ["Flug", "Straße", "Zimmer"], "A plataforma do trem é Gleis (ou Bahnsteig)."],
  ]],
  ['B1', [
    ['praeteritum', "Gestern ___ es den ganzen Tag.", "regnete", ["regnet", "geregnet", "regnen"], "O Präteritum de regnen é regnete."],
    ['plusquamperfekt', "Nachdem er gegessen ___, ging er schlafen.", "hatte", ["hat", "war", "wurde"], "A ação anterior a outra no passado usa o Plusquamperfekt: hatte gegessen."],
    ['passiv', "Das Haus ___ 1990 gebaut.", "wurde", ["wird", "ist", "hat"], "O passivo no passado usa wurde + particípio: wurde gebaut."],
    ['konjunktiv-2', "Wenn ich Zeit ___, würde ich kommen.", "hätte", ["habe", "hatte", "hat"], "A condição irreal usa o Konjunktiv II de haben: hätte."],
    ['relativsaetze', "Das ist der Mann, ___ ich gestern gesehen habe.", "den", ["der", "dem", "dessen"], "O homem é o objeto direto (acusativo, masculino), então o relativo é den."],
    ['als-wenn', "___ ich ein Kind war, wohnte ich in Wien.", "Als", ["Wenn", "Wann", "Ob"], "Para um fato único no passado, usa-se als. Wenn é para repetição ou futuro."],
    ['um-zu', "Ich lerne Deutsch, ___ in Wien zu arbeiten.", "um", ["damit", "dass", "weil"], "Para a finalidade com o mesmo sujeito, usa-se um ... zu + infinitivo."],
    ['obwohl-falls', "Er geht zur Arbeit, ___ er Fieber hat.", "obwohl", ["falls", "damit", "indem"], "Obwohl marca concessão: embora ele tenha febre."],
    ['doppelkonnektoren', "Er spricht nicht nur Deutsch, ___ auch Englisch.", "sondern", ["aber", "und", "oder"], "A estrutura é nicht nur ..., sondern auch ..."],
    ['genitiv-praepositionen', "___ des Regens bleiben wir zu Hause.", "Wegen", ["Seit", "Mit", "Von"], "Wegen é uma preposição de causa e pede o genitivo: wegen des Regens."],
    ['v-behoerden', "Wenn man umzieht, muss man sich beim ___ anmelden.", "Einwohnermeldeamt", ["Zahnarzt", "Bäcker", "Fußballverein"], "O registro de residência é feito no Einwohnermeldeamt."],
    ['v-vorsilben', "Das Gegenteil von «möglich» ist ___.", "unmöglich", ["nichtmöglich", "amöglich", "ohnemöglich"], "O prefixo de negação é un-: unmöglich."],
  ]],
  ['B2', [
    ['passiv-ersatz', "Wie sagt man «Das Problem kann gelöst werden» mit Passiversatz?", "Das Problem lässt sich lösen.", ["Das Problem lässt lösen sich.", "Das Problem löst sich lassen.", "Das Problem lässt gelöst."], "A construção sich lassen + infinitivo substitui o passivo com können."],
    ['konjunktiv-1', "Er sagte, er ___ krank.", "sei", ["war", "wird", "habe"], "Na fala indireta, usa-se o Konjunktiv I: er sei krank."],
    ['partizip-attribute', "Die ___ Kinder spielen im Garten.", "lachenden", ["lachende", "lachend", "gelachten"], "O particípio presente usado como adjetivo recebe a terminação: die lachenden Kinder."],
    ['nominalstil', "Wie nominalisiert man «Weil die Preise steigen»?", "Wegen des Preisanstiegs", ["Wegen der Preise steigen", "Weil des Preisanstiegs", "Trotz des Preisanstiegs"], "Wegen + genitivo transforma a causa em substantivo, e trotz inverteria o sentido."],
    ['nomen-verb', "Wir müssen eine Entscheidung ___.", "treffen", ["machen", "geben", "haben"], "A combinação fixa é eine Entscheidung treffen. Machen é o erro comum para quem pensa em português."],
    ['modalpartikeln', "Komm ___ her!", "mal", ["ob", "dass", "weil"], "Mal é uma partícula que suaviza o pedido: komm mal her."],
    ['vergleichssaetze', "___ mehr er lernt, desto besser wird er.", "Je", ["Wenn", "Als", "Wie"], "A estrutura é je + comparativo ..., desto + comparativo."],
    ['es', "Ich finde ___ schön, dass du da bist.", "es", ["ihn", "ihm", "sich"], "Es é o pronome provisório que anuncia a oração com dass."],
    ['genitiv-konnektoren', "___ der hohen Kosten wurde das Projekt gestoppt.", "Angesichts", ["Gegenüber", "Zwischen", "Neben"], "Angesichts + genitivo introduz uma razão, em registro formal."],
    ['v-wirtschaft', "Eine Firma, die mehr Geld einnimmt als ausgibt, macht ___.", "Gewinn", ["Verlust", "Steuer", "Kredit"], "Gewinn é lucro. Verlust é o contrário."],
    ['v-politik', "Bürger wählen ihre Vertreter bei der ___.", "Wahl", ["Strafe", "Steuer", "Miete"], "Os cidadãos escolhem os representantes na Wahl, a eleição."],
    ['v-wissenschaft', "Eine wissenschaftliche Vermutung, die man prüfen will, heißt ___.", "Hypothese", ["Ergebnis", "Quelle", "Zitat"], "Hypothese é a suposição a ser testada."],
  ]],
  ['C1', [
    ['subjektive-modalverben', "Er soll sehr reich ___.", "sein", ["ist", "worden", "wurde"], "Sollen + infinitivo diz o que se afirma dos outros (dizem que ele é rico): soll reich sein."],
    ['subjektive-modalverben', "Was bedeutet «Er muss den Zug verpasst haben»?", "Ich bin fast sicher, dass er den Zug verpasst hat.", ["Er ist verpflichtet, den Zug zu verpassen.", "Er darf den Zug nicht verpassen.", "Er will den Zug verpassen."], "Müssen com infinitivo perfeito expressa uma conclusão quase certa, não obrigação."],
    ['gerundivum', "Das ist eine nicht zu ___ Chance.", "unterschätzende", ["unterschätzte", "unterschätzend", "unterschätzen"], "O gerundivo é zu + particípio presente, declinado como adjetivo: eine nicht zu unterschätzende Chance."],
    ['infinitivsaetze', "Er behauptet, das Geld nie ___ zu haben.", "gesehen", ["sehen", "gesehe", "sah"], "O infinitivo perfeito é particípio + zu haben: gesehen zu haben."],
    ['verbal-nominal', "Verbalstil: «Nach seiner Ankunft rief er an» → «Nachdem er ___, rief er an.»", "angekommen war", ["Ankunft war", "kommt an", "ankommen"], "Para trocar o substantivo por uma oração, usa-se o Plusquamperfekt: nachdem er angekommen war."],
    ['irreale-folge', "Er ist zu müde, als dass er noch arbeiten ___.", "könnte", ["kann", "konnte", "wird"], "Zu ..., als dass pede o Konjunktiv II: könnte."],
    ['konnektoren-avanciert', "Das Hotel ist schön, ___ etwas teuer.", "allerdings", ["deshalb", "außerdem", "nämlich"], "Allerdings introduz uma restrição: é bonito, mas um pouco caro."],
    ['konnektoren-avanciert', "Das gilt nur ___, als der Vertrag unterschrieben ist.", "insofern", ["indem", "obwohl", "sodass"], "Insofern ... als limita a validade: só na medida em que o contrato estiver assinado."],
    ['v-akademisch', "Ein kurzer Überblick am Anfang eines wissenschaftlichen Textes heißt ___.", "Abstract", ["Abschnitt", "Anhang", "Impressum"], "Abstract (ou Zusammenfassung) é o resumo no início de um artigo científico."],
    ['v-umgangssprache', "Was bedeutet «Ich habe keinen Bock»?", "Ich habe keine Lust.", ["Ich habe keinen Hunger.", "Ich habe keine Zeit.", "Ich habe kein Geld."], "Keinen Bock haben é gíria para não ter vontade."],
    ['v-nuancen', "Welches Wort klingt abwertend für «preiswert»?", "billig", ["günstig", "preiswert", "erschwinglich"], "Billig pode sugerir má qualidade. As outras são neutras ou positivas."],
    ['v-varietaeten', "In Österreich sagt man für «Tomaten» oft ___.", "Paradeiser", ["Tomatler", "Tomatschen", "Rotäpfel"], "Paradeiser é a palavra austríaca para tomate."],
  ]],
  ['C2', [
    ['stilistik', "Welcher Satz zeigt eine korrekte Satzklammer?", "Er hat gestern dem Freund das Buch gegeben.", ["Er hat gegeben gestern dem Freund das Buch.", "Er gegeben hat gestern dem Freund das Buch.", "Gestern er hat dem Freund das Buch gegeben."], "O auxiliar e o particípio abraçam o resto da frase: hat ... gegeben."],
    ['stilistik', "Nominalstil ist typisch für ___.", "amtliche und wissenschaftliche Texte", ["Chats unter Freunden", "Kinderlieder", "Witze"], "O estilo nominal, com muitos substantivos, é próprio de textos oficiais e científicos."],
    ['stilistik', "Warum steht in «Den Film habe ich schon gesehen» das Objekt am Anfang?", "Es wird hervorgehoben.", ["Es ist ein Fehler.", "Es ist Passiv.", "Es ist Konjunktiv."], "Colocar o objeto na primeira posição dá ênfase a ele."],
    ['registre', "Welche Anrede ist am formellsten?", "Sehr geehrte Frau Dr. Meier,", ["Hallo Frau Meier,", "Hi Anna,", "Servus Frau Meier,"], "Sehr geehrte é a abertura formal para quem não se conhece bem. As outras são informais."],
    ['registre', "Welcher Satz passt in einen Brief an eine Behörde?", "Hiermit beantrage ich eine Verlängerung.", ["Ich will mal eine Verlängerung.", "Gib mir eine Verlängerung.", "Ich hätte gern mal ne Verlängerung."], "Hiermit beantrage ich é a fórmula formal para pedir algo a um órgão oficial."],
    ['registre', "Wie schließt man einen formellen Brief?", "Mit freundlichen Grüßen", ["Tschüss und bis dann", "LG", "Mach's gut"], "Mit freundlichen Grüßen é o fecho formal padrão."],
    ['v-sprichwoerter', "«Morgenstund hat ___ im Mund.»", "Gold", ["Brot", "Wasser", "Salz"], "O provérbio diz que madrugar vale ouro: Morgenstund hat Gold im Mund."],
    ['v-sprichwoerter', "«Wer anderen eine Grube gräbt, ___.»", "fällt selbst hinein", ["wird reich", "bekommt Hilfe", "schläft gut"], "Quem cava uma cova para outro cai nela."],
    ['v-sprichwoerter', "Was bedeutet «Ich verstehe nur Bahnhof»?", "Ich verstehe gar nichts.", ["Ich bin am Bahnhof.", "Ich suche den Zug.", "Ich verstehe alles."], "A expressão significa não entender nada."],
    ['v-wortspiele', "Sagt jemand bei Regen «Schönes Wetter heute!», ist das ___.", "Ironie", ["ein Reim", "eine Frage", "ein Befehl"], "Dizer o contrário do que se pensa é ironia."],
    ['v-wortspiele', "Ein Wortspiel nutzt oft ___.", "Wörter mit mehreren Bedeutungen", ["lange Zahlen", "römische Ziffern", "Städtenamen"], "Os jogos de palavras costumam usar palavras com mais de um sentido."],
    ['v-wortspiele', "Das Wort «Schloss» hat zwei Bedeutungen. Welche?", "Gebäude und Türverschluss", ["Fisch und Vogel", "Straße und Fluss", "Hund und Katze"], "Schloss é castelo e também fechadura, um exemplo de palavra com dois sentidos."],
  ]],
];

export const PERGUNTAS_DE_NIVEL_ALEMAO = montarBanco('de', BLOCOS);
