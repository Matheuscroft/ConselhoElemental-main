/** Fichas longas de Bruxaria e paganismo (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Em rascunho até Matheus revisar. */
import type { TextoLongo } from './tipos';

export const BRUXARIA: Readonly<Record<string, TextoLongo>> = {
  paganismo: {
    historia: 'O paganismo de hoje é um movimento moderno. Ele retoma, reconstrói e reimagina religiões da Europa, do norte da África e do oeste da Ásia que foram sufocadas há muito tempo. Quase nenhum grupo pode dizer que recebeu a tradição sem interrupção desde a Antiguidade: são pessoas de hoje criando algo novo a partir do que restou. Uns buscam ser fiéis às fontes antigas, outros misturam caminhos.',
    crencas: 'Não há livro sagrado nem doutrina comum. É frequente crer em muitos deuses, em espíritos na natureza ou no divino presente em tudo. Há também pagãos ateus, que veem os deuses como símbolos. Quase todos celebram o ciclo do ano, com solstícios, plantio e colheita, e respeitam os mortos. Muitos creem em magia, mas não todos.',
  },
  'paganismo-celta': {
    historia: 'Reúne movimentos modernos inspirados na antiga religião dos povos celtas. O ramo reconstrucionista se apoia em arqueologia, manuscritos e comparação entre religiões, e costuma estudar um povo celta de cada vez. Outros ramos misturam o mundo celta com a Wicca, com o druidismo moderno ou com práticas xamânicas.',
    crencas: 'Honra deuses, antepassados e espíritos do lugar com oferendas. Não há texto sagrado, por isso o estudo pessoal conta muito. Aprender e manter vivas as línguas celtas faz parte do caminho, e pequenos ritos entram na vida de todo dia.',
  },
  'paganismo-romano': {
    historia: 'É a retomada moderna da religião da Roma antiga, também chamada de cultus deorum, o cultivo dos deuses. Existe em várias organizações pouco ligadas entre si. Na Itália, muitos praticantes se dizem gentili, os gentios, em sinal de ligação com a tradição dos antepassados.',
    crencas: 'O que importa é fazer o rito do jeito certo, mais do que crer numa doutrina. Como não há escritura nem credo, cada pessoa entende os mitos e os deuses à sua maneira, desde que cumpra bem o rito. É parente do helenismo, com deuses e costumes parecidos, mas os dois são caminhos separados.',
  },
  wicca: {
    historia: 'Nasceu na Inglaterra, na primeira metade do século XX, e chegou ao público em 1954 por Gerald Gardner, funcionário público aposentado. Doreen Valiente entrou nos anos 1950 e ajudou a dar forma aos textos e ritos. Gardner juntou magia cerimonial, folclore e a ideia, hoje descartada pelos historiadores, de que as bruxas perseguidas seguiam uma religião pagã secreta. Nos anos 1960, a Wicca cresceu nos Estados Unidos e se dividiu em muitas linhas.',
    crencas: 'Em geral honra uma Deusa e um Deus, vistos como a Deusa Tríplice e o Deus Cornífero. Há quem os entenda como seres reais, como faces de uma força única ou como símbolos. Os esbás seguem a Lua, e os sabás, as oito festas do ano. Os ritos acontecem num círculo, com os quatro elementos nos pontos cardeais. A Rede Wiccana é o conselho moral mais conhecido, sobretudo sobre o uso da magia.',
  },
  'bruxaria-tradicional': {
    historia: 'O nome reúne grupos modernos que não se veem como Wicca. Eles se inspiram na magia popular de antes dela, sobretudo a dos curandeiros britânicos conhecidos como cunning folk, que desfaziam feitiços e atendiam a vizinhança. Estudiosos costumam pôr esses grupos na mesma família da Wicca, e muitos deles não aceitam.',
    crencas: 'O centro é o lugar onde se vive: os espíritos da terra, os antepassados e os costumes de cada região. A magia é prática e caseira, com palavras faladas, nós, velas e objetos de proteção. As crenças mudam de grupo para grupo, sem uma doutrina comum.',
  },
  'bruxaria-verde': {
    historia: 'O nome é moderno. A inspiração vem dos curandeiros e herbalistas das aldeias europeias, que colhiam plantas para remédio, proteção e rito.',
    crencas: 'A natureza é mestra e parceira. Cada planta tem um sentido, e cultivar, colher na época certa e agradecer já fazem parte do rito. A prática segue as estações e acontece na horta, no jardim ou no mato.',
  },
  'bruxaria-de-cozinha': {
    historia: 'É um rótulo moderno para um gesto antigo: cuidar da casa e das pessoas pela comida. A inspiração são as mulheres e os homens que curavam em casa, com pães, sopas, conservas e bênçãos junto ao fogo.',
    crencas: 'A cozinha é o centro da casa e também o altar. O que se sente e se deseja enquanto se cozinha passa para o prato. Usar o que é da estação liga a mesa ao ciclo do ano.',
  },
  'bruxaria-lunar': {
    historia: 'Contar o tempo pela Lua é muito antigo. A Mesopotâmia já tinha calendários de rito, e templos gregos e romanos seguiam as fases. O nome "bruxaria lunar", porém, é de hoje.',
    crencas: 'Cada fase favorece um gesto. Na Lua nova, começar e pôr intenções. Na cheia, celebrar e agradecer. Na minguante, soltar o que já não serve. Muita gente honra também deuses e deusas ligados à Lua.',
  },
  'bruxaria-do-mar': {
    historia: 'O nome é moderno, mas gente do litoral sempre teve ritos próprios. Na Escandinávia, nas ilhas britânicas, na Grécia e no Mediterrâneo houve magia para proteger marinheiros, nós para chamar ou segurar o vento e oferendas aos deuses do mar.',
    crencas: 'O mar tem força e vontade próprias. A maré marca a hora do rito. Conchas e água salgada servem para limpar e proteger, e há respeito pelos espíritos da costa.',
  },
  'bruxaria-de-cristais': {
    historia: 'Usar pedras como proteção é antigo: há amuletos egípcios, talismãs gregos e costumes populares com âmbar, quartzo e azeviche. Fazer disso um tipo de bruxaria é ideia moderna.',
    crencas: 'Cada pedra ajudaria numa intenção, como proteger, acalmar ou dar coragem. Não há base científica para cura por pedras. A mineração também pode causar dano a pessoas e à natureza, e por isso há quem prefira pedras de segunda mão.',
  },
  'bruxaria-hedge-da-cerca': {
    historia: 'Em partes da Grã-Bretanha e do norte da Europa, a cerca viva marcava o fim da aldeia e o começo do desconhecido. A bruxaria da cerca toma daí a sua imagem. O nome é moderno, e a inspiração são curandeiros e pessoas que diziam atravessar esse limite em sonho ou transe.',
    crencas: 'Existe um limiar entre este mundo e o outro, e dá para se aproximar dele com meditação, sonho e silêncio. Antepassados e espíritos podem aconselhar. É um caminho em geral solitário, com gosto por encruzilhadas, ervas e beiras de caminho.',
  },
  'bruxaria-ecletica': {
    historia: 'É a forma mais livre do paganismo moderno, comum na América do Norte e nas ilhas britânicas. Faz o contrário do reconstrucionismo: em vez de seguir com rigor um povo ou uma época, reúne ideias de vários.',
    crencas: 'Cada pessoa monta o próprio caminho, com crenças, ritos e regras seus. Costumam ficar em comum o respeito aos deuses antigos, a visão mágica do mundo e o cuidado com a Terra.',
  },
  'magia-elemental': {
    historia: 'O nome é de hoje. As peças são antigas: as quatro raízes de Empédocles, as qualidades de Aristóteles, os seres de Paracelso e os objetos da magia cerimonial. No século XX, a Wicca levou tudo isso para o círculo, e livros simples de magia natural, como os de Scott Cunningham, para a cozinha e o quintal.',
    crencas: 'Fogo, água, ar e terra estão na natureza e em cada pessoa. Praticar é se aproximar de cada um com vela, banho, respiração ou plantio, e buscar equilíbrio entre eles. Muita gente conta um quinto, que une os outros. Não há iniciação nem uma lista única de regras.',
  },
  stregheria: {
    historia: 'Tem raízes italianas e ítalo-americanas. Raven Grimassi ensinou a sua versão, a tradição Aradiana, a partir de 1980. Ela se inspira em Aradia, ou o Evangelho das Bruxas, livro que Charles Leland publicou em 1899. Leland dizia ter encontrado um culto de bruxas que vinha da Toscana medieval, ideia que os historiadores rejeitam. Há estudiosos que veem a Stregheria como um ramo da Wicca, e muitos praticantes discordam.',
    crencas: 'Honra uma Deusa da Lua e um Deus Cornífero, de modo parecido com a Wicca. O nome de Aradia, figura do livro de Leland, batiza a linha de Grimassi.',
  },
  'druidismo-moderno': {
    historia: 'Surgiu na Grã-Bretanha do século XVIII, quando o Romantismo idealizou os antigos celtas. Os primeiros grupos eram fraternidades, parecidas com a maçonaria, como a Antiga Ordem dos Druidas, de 1781. O lado religioso veio depois. Não descende dos druidas da Idade do Ferro, de quem se sabe pouco. Por volta de 2020 estava em 34 países.',
    crencas: 'A natureza é sagrada e viva. Não há dogma: numa pesquisa de 2018 a 2020, a maioria se disse animista, e havia também politeístas, panteístas, monoteístas e ateus. São comuns a meditação, a oração, o tempo a sós na natureza e o cuidado ativo com ela. As árvores têm sentidos próprios, muitas vezes ligados ao alfabeto ogham. Muitos celebram as oito festas do ano.',
  },
  'paganismo-nordico-heathenry-asatru': {
    historia: 'Toma forma na Europa do começo do século XX, a partir do Romantismo que exaltava os povos germânicos. Os primeiros grupos, na Alemanha e na Áustria, quase sumiram depois da Segunda Guerra. Nos anos 1970, novos grupos nasceram na Islândia, no Reino Unido e na América do Norte. Existe uma divisão séria: há grupos racistas, que querem a religião só para brancos, e outros abertos a qualquer pessoa, que rejeitam isso.',
    crencas: 'Honra deuses como Odin, Thor, Frigg e Freyja, além de antepassados e espíritos da natureza. O mundo é um de nove, unidos pela árvore Yggdrasil, e as Nornas tecem o destino. Valem a honra, a coragem, a hospitalidade e a palavra cumprida: "somos os nossos atos". O blót é a oferenda, e o symbel, o brinde ritual.',
  },
  helenismo: {
    historia: 'Reconstrói a religião da Grécia antiga. A retomada é do século XX, e os grupos organizados apareceram na Grécia nos anos 1990. Muitos praticantes falam em continuação, e a maioria dos historiadores, em reconstrução moderna. Em 2017, a Grécia reconheceu o helenismo como religião, com direito a templos e a celebrar casamentos.',
    crencas: 'Cultua os deuses gregos com oração, oferenda, ritos em casa e festas do ano. Três valores guiam a vida: eusebeia, a piedade; arete, a virtude; e xenia, a hospitalidade. Cabem nele visões diferentes sobre os deuses e várias escolas da filosofia antiga.',
  },
  kemetismo: {
    historia: 'Retoma a religião do Egito antigo e surgiu nos anos 1970. Há grupos que reconstroem os ritos dos templos, há a Ortodoxia Kemética, mais próxima de um deus único, e há muita gente que pratica só.',
    crencas: 'Cada pessoa costuma criar um laço com um ou mais deuses egípcios. O culto acontece no altar de casa, com uma imagem do deus, prece e oferenda.',
  },
  feiticaria: {
    historia: 'Encantamento é a fórmula falada, cantada ou recitada para causar um efeito mágico. Aparece em ritos, contos e folclore de muitos povos. Boa parte dos registros antigos se perdeu quando as grandes religiões monoteístas passaram a condenar a prática.',
    crencas: 'A palavra dita do jeito certo teria força: contam o tom, o ritmo, a rima e a ordem. Não é uma religião. Quem pratica pode ter qualquer fé, ou nenhuma.',
  },
  'wicca-dianica-feri-e-reclaiming': {
    historia: 'São três linhas dos Estados Unidos. A Feri nasceu entre os anos 1950 e 1960, com Victor e Cora Anderson. A diânica mais conhecida foi fundada por Zsuzsanna Budapest nos anos 1970. A Reclaiming surgiu em 1979, na região de São Francisco, com Starhawk e Diane Baker, e bebeu das outras duas.',
    crencas: 'A diânica honra só a Deusa, que reúne todas as deusas, e é voltada à experiência das mulheres. A Feri busca o êxtase e a percepção dos sentidos. A Reclaiming une o rito ao ativismo: autoridade pessoal, inclusão e justiça social e ambiental fazem parte da fé.',
  },
  'fe-nativa-eslava-e-romuva': {
    historia: 'A fé nativa eslava, ou Rodnovery, tem raízes no Romantismo dos séculos XVIII e XIX, grupos na Polônia e na Ucrânia nos anos 1930 e 1940 e grande expansão depois do fim da União Soviética. A Romuva retoma a religião da Lituânia de antes do cristianismo, que virou oficial em 1387, e foi reconhecida pelo Estado em 2024.',
    crencas: 'As duas honram muitos deuses, os antepassados e a natureza. Na Romuva, o fogo do altar recebe comida, flores e canções tradicionais, as dainos. Na Rodnovery, há quem creia num deus supremo acima dos outros. Muitos grupos eslavos ligam a fé à etnia, e isso com frequência vira nacionalismo e racismo.',
  },
  'povos-fino-balticos': {
    historia: 'Era a religião de finlandeses, estonianos, carélios e povos vizinhos antes do cristianismo, que chegou por volta do século XII. Os costumes foram se perdendo, e a magia popular e a tradição oral se apagaram no começo do século XX. Hoje, o movimento Suomenusko tenta reconstruir a parte finlandesa.',
    crencas: 'Havia muitos deuses, quase todos ligados à natureza. Ukko cuidava do tempo e do trovão, Ahti, das águas, e Tapio, da floresta. Os mortos eram honrados. O tietäjä, "aquele que sabe", fazia a ponte com os espíritos.',
  },
  discordianismo: {
    historia: 'Começou nos Estados Unidos, nos anos 1960, com o Principia Discordia, livro de Greg Hill e Kerry Thornley, que assinavam com nomes inventados. Fez parte da contracultura da época. Estudiosos discutem se é religião, paródia ou as duas coisas. Um deles o chamou de primeira religião virtual.',
    crencas: 'A figura central é Éris, a deusa grega da discórdia. O caos seria mais fundo do que a ordem, e rir das certezas é um jeito de ver isso. O símbolo é a maçã de ouro "para a mais bela", que Éris jogou numa festa para a qual não foi convidada. Dá para ser discordiano e ter outra religião ao mesmo tempo.',
  },
};
