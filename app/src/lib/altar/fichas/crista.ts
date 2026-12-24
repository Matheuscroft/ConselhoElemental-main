/** Fichas longas de Cristã, espírita, judaica e islâmica (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Tradições vivas: em rascunho até Matheus revisar. */
import type { TextoLongo } from './tipos';

export const CRISTA: Readonly<Record<string, TextoLongo>> = {
  cristianismo: {
    historia: 'Nasceu no século I, na Judeia, em torno de Jesus de Nazaré. Deixou de ser perseguido no Império Romano em 313. Hoje é a maior religião do mundo, com ramos do Ocidente e do Oriente e muitas igrejas.',
    crencas: 'Há um só Deus. Jesus é o Filho de Deus, que morreu na cruz e ressuscitou para salvar a humanidade. A Bíblia é o livro sagrado. O amor a Deus e ao próximo é o centro da vida cristã.',
  },
  judaismo: {
    historia: 'É a religião e a cultura do povo judeu, uma das mais antigas a crer num só Deus. Dela nasceram ideias que seguiram no cristianismo e no islã.',
    crencas: 'Deus fez uma aliança com o povo judeu, e viver segundo ela é o centro. A Torá é o ensino maior, e estudá-la também é um modo de encontrar Deus. O descanso do Shabat, as festas, a oração e os atos de bondade marcam a vida.',
  },
  isla: {
    historia: 'Nasceu na Arábia, no século VII, com o profeta Maomé. É a segunda maior religião do mundo, com cerca de 2 bilhões de pessoas.',
    crencas: 'Há um só Deus, Alá. O Alcorão é a sua palavra, revelada a Maomé, o último profeta depois de Adão, Noé, Abraão, Moisés e Jesus. Os cinco pilares são a declaração de fé, as cinco orações do dia, a caridade, o jejum do Ramadã e a peregrinação a Meca.',
  },
  'fe-baha-i': {
    historia: 'Surgiu no Irã, no século XIX. O Báb anunciou a chegada de um novo profeta e foi executado. Bahá’u’lláh, em 1863, disse ser esse profeta e viveu preso e exilado. A comunidade ainda sofre perseguição no Irã.',
    crencas: 'Todas as religiões têm valor, e a humanidade é uma só. Deus se revela aos poucos, por mensageiros de cada época. A comunidade não tem sacerdotes e escolhe por voto quem a organiza.',
  },
  'catolica-popular': {
    historia: 'É a fé vivida em casa, na rua e nas festas, com terço, novena e santo de devoção. A novena se inspira nos nove dias em que os apóstolos e Maria esperaram o Espírito Santo.',
    crencas: 'Os santos e Nossa Senhora pedem a Deus pela pessoa. Rezar o terço é contar as ave-marias e pensar na vida de Jesus e de Maria. Fazer junto, em família ou na vizinhança, faz parte da força.',
  },
  sacramentais: {
    historia: 'São sinais sagrados criados pela Igreja Católica, como a água benta, as medalhas e as bênçãos. O Catecismo trata deles depois dos sete sacramentos. Algumas bênçãos leigos podem dar, e outras são reservadas ao clero.',
    crencas: 'O sacramental não tem força por si. Pela oração da Igreja, ele prepara a pessoa para receber a graça e ajuda a tornar santo o dia a dia.',
  },
  'uncao-dos-enfermos': {
    historia: 'Ungir doentes com óleo é costume antigo, conhecido de gregos e judeus. Várias igrejas cristãs mantiveram o gesto. Para católicos e ortodoxos é sacramento.',
    crencas: 'A oração e o óleo dão força, paz e consolo a quem está doente, e entregam a pessoa ao cuidado de Deus. Só um ministro da Igreja a celebra, no catolicismo. Anda junto com o tratamento médico.',
  },
  'imposicao-das-maos': {
    historia: 'Pousar as mãos sobre alguém para abençoar, curar ou dar uma missão aparece em muitas religiões. No judaísmo tem o nome de semichá. No cristianismo está em bênçãos, na ordenação e na oração por doentes.',
    crencas: 'O toque torna visível o que se pede: bênção, cura, apoio ou a presença do Espírito Santo. Só se faz com a permissão de quem recebe.',
  },
  jejum: {
    historia: 'Ficar sem comer por motivo religioso é comum a muitas tradições. No islã, o jejum do Ramadã vai do amanhecer ao pôr do sol. No cristianismo, a Quaresma é o tempo mais conhecido.',
    crencas: 'O jejum abre espaço para a oração, o domínio de si e a caridade. Quem é criança, está doente ou não tem condição física é dispensado. O app não conta horas de jejum nem sugere fazê-lo.',
  },
  hesicasmo: {
    historia: 'Vem dos primeiros monges cristãos do Oriente e tomou a forma atual no século XIV, no Monte Atos, na Grécia. É parte viva da Igreja Ortodoxa.',
    crencas: 'Busca-se a quietude pela Oração de Jesus, repetida com atenção até descer ao coração. O caminho passa por purificação e iluminação, até a união com Deus, que é graça e não conquista. Costuma ter a guia de alguém experiente.',
  },
  'mistica-e-oracao-contemplativa': {
    historia: 'Acompanha o cristianismo desde os primeiros séculos, quando se chamava contemplação. A lectio divina vem dos mosteiros, e o exame de consciência ganhou forma com Inácio de Loyola.',
    crencas: 'Deus pode ser encontrado no silêncio. Na lectio divina, a pessoa lê, medita, reza e contempla. No exame, começa por agradecer e depois revê o dia, com sinceridade e sem se castigar.',
  },
  'via-sacra-adoracao-romaria': {
    historia: 'A via-sacra refaz o caminho de Jesus até o Calvário. A adoração é a oração diante da Eucaristia. A romaria é mais antiga que o cristianismo: egípcios, gregos e muitos outros povos já viajavam a lugares sagrados.',
    crencas: 'Caminhar, parar e olhar também são oração. Na adoração, os católicos creem estar diante do próprio Cristo. Quem peregrina espera voltar mudado para a vida de sempre.',
  },
  'pentecostal-e-carismatica': {
    historia: 'O pentecostalismo é um movimento de igrejas evangélicas, forte no Brasil desde o começo do século XX, sem comando central. A Renovação Carismática levou parte dessa experiência à Igreja Católica, nos Estados Unidos dos anos 1960.',
    crencas: 'O Espírito Santo age hoje como em Pentecostes. A pessoa pode ter uma experiência direta com Deus, e receber dons como falar em línguas, profecia e cura. O louvor é vivo e em comunidade.',
  },
  'cabala-crista': {
    historia: 'Surgiu no Renascimento, quando estudiosos cristãos como Pico della Mirandola e Johann Reuchlin leram a cabala judaica à luz da sua fé. Às vezes foi usada para tentar converter judeus.',
    crencas: 'Procura sinais da Trindade e de Jesus nos textos e nas sefirot da cabala. Influenciou o esoterismo que veio depois, inclusive a cabala hermética.',
  },
  espiritismo: {
    historia: 'Foi organizado na França por Allan Kardec, a partir de 1857, com O Livro dos Espíritos. São cinco obras básicas. No Brasil ganhou uma força que não teve em outro lugar.',
    crencas: 'O espírito sobrevive à morte, reencarna e evolui. Vivos e mortos podem se comunicar pela mediunidade. O lema é "Fora da caridade não há salvação": bondade com todos, paciência com as falhas e perdão.',
  },
  'passe-espirita': {
    historia: 'É a imposição de mãos do espiritismo, muito comum nos centros. A umbanda também adotou a prática.',
    crencas: 'O passista doaria energia a quem recebe, com prece e boa vontade. Para os espíritas, o passe é um auxílio, e não a cura em si. Não troca o tratamento de saúde.',
  },
  'mediunidade-e-psicografia': {
    historia: 'A crença em falar com os mortos aparece em muitas sociedades. No século XIX ela foi muito estudada, e várias fraudes vieram à tona. Não há comprovação científica.',
    crencas: 'O médium receberia mensagens pela fala, pela visão ou pela escrita, que é a psicografia. No espiritismo, isso se estuda e se pratica em grupo. Ouvir vozes que assustam ou mandam pede ajuda de saúde.',
  },
  'racionalismo-cristao': {
    historia: 'Foi fundado em Santos, em 1910, por Luiz de Mattos e Luiz Thomaz, com o nome de Espiritismo Racional e Científico Cristão.',
    crencas: 'O universo é feito de força e matéria, sob uma Inteligência Universal. O espírito evolui, e a pessoa ajuda essa evolução com razão, vontade e boa conduta.',
  },
  'cultura-racional': {
    historia: 'Foi fundada no Rio de Janeiro em 1935, pelo médium Manuel Jacinto Coelho, a partir da umbanda. Os seus livros se chamam Universo em Desencanto. Ficou famosa nos anos 1970, quando Tim Maia gravou os discos Racional. Ele deixou o grupo depois.',
    crencas: 'A humanidade teria vindo de um mundo puro, o da Energia Racional, e poderia voltar a ele. A leitura dos livros é o caminho. Fala também de outros planos e de discos voadores.',
  },
  'vale-do-amanhecer': {
    historia: 'Foi criado por Neiva Zelaya, a Tia Neiva, sergipana que trabalhou na construção de Brasília e foi caminhoneira. O templo principal fica em Planaltina, no Distrito Federal, e há centenas de outros.',
    crencas: 'Une cristianismo, espiritismo, umbanda e a memória de povos antigos, como egípcios e incas. O guia espiritual é o Pai Seta Branca. Os membros preferem dizer "doutrina" em vez de religião.',
  },
  'cabala-judaica': {
    historia: 'É a mística do judaísmo. Cresceu na Idade Média, no sul da Europa, e o seu livro mais conhecido é o Zohar. Nasce dentro da vida judaica e do estudo da Torá.',
    crencas: 'Busca o sentido interior da Torá e dos mandamentos. O Deus infinito se dá a conhecer por dez emanações, as sefirot. Costuma ser estudada com quem já conhece bem a tradição.',
  },
  'cabala-pratica': {
    historia: 'É um ramo pequeno da mística judaica, com raízes em costumes da época do Talmude. A maioria dos cabalistas ensinou que ela não deve ser usada, e preferiu a cabala do estudo e da contemplação.',
    crencas: 'Nomes de Deus e de anjos teriam força em amuletos e fórmulas. Só pessoas muito preparadas poderiam lidar com isso, e com intenção pura. O app registra a história e não ensina a fazer.',
  },
  dhikr: {
    historia: 'A palavra árabe quer dizer lembrança. É um ato de adoração do islã e tem lugar central no sufismo, onde cada ordem tem o seu modo.',
    crencas: 'Repetir os nomes de Deus ou frases do Alcorão mantém o coração voltado para Ele. Pode ser a sós ou em grupo, contando nos dedos ou num cordão de contas. Entre sufis, há também postura, respiração e movimento.',
  },
  ruqyah: {
    historia: 'É a oração de proteção e cura do islã. A crença em jinn, seres invisíveis, é parte da fé e da vida em muitas sociedades muçulmanas.',
    crencas: 'Recita-se o Alcorão e se busca refúgio em Deus. A cura vem de Deus, e não de quem recita. Não substitui médico nem cuidado com a saúde mental, e ninguém deve ser ferido ou preso em nome dela.',
  },
  'marabuto-e-zar': {
    historia: 'O marabuto é um mestre religioso muçulmano do norte e do oeste da África, muitas vezes ligado a ordens sufis. O zār é um rito do Chifre da África e de países vizinhos, vivido sobretudo por mulheres.',
    crencas: 'O marabuto ensina o Alcorão e orienta a comunidade. No zār, um espírito acompanha a pessoa, e o rito busca a paz com ele, sem expulsá-lo, com música, comida e dança por várias noites.',
  },
  zoroastrismo: {
    historia: 'É uma das religiões mais antigas ainda vivas, nascida no antigo Irã com o profeta Zaratustra. Os seus textos sagrados formam o Avesta.',
    crencas: 'Ahura Mazda, o Senhor da Sabedoria, é o Deus supremo e bom. A pessoa é livre para escolher o bem, com bons pensamentos, boas palavras e boas ações. O fogo está no centro do culto, e a água, a terra e o ar também são protegidos.',
  },
  'samaritanos-drusos-iazidis-e-mandeus': {
    historia: 'São quatro povos do Oriente Médio, cada um com a sua religião. Os samaritanos têm o monte Gerizim como lugar santo. Os drusos vieram do islã xiita. Os iazidis falam curdo e foram perseguidos por séculos, chamados por engano de adoradores do diabo. Os mandeus falam uma forma de aramaico.',
    crencas: 'Todos creem num só Deus. Os samaritanos seguem a fé de Moisés. Os drusos creem em reencarnação e guardam em segredo parte do ensino. Os iazidis honram sete anjos, com Tawûsî Melek à frente. Os mandeus têm João Batista como grande profeta e se batizam muitas vezes.',
  },
  'santos-dos-ultimos-dias-mormons': {
    historia: 'A igreja foi fundada por Joseph Smith em 1830, no estado de Nova York. Depois da morte dele, a maior parte seguiu para Utah, onde fica a sede até hoje.',
    crencas: 'Creem em Jesus Cristo como salvador e numa igreja restaurada. Além da Bíblia, usam o Livro de Mórmon e outros dois livros. Nos templos fazem convênios com Deus, como o casamento para a eternidade.',
  },
  'santa-muerte': {
    historia: 'É uma devoção popular do México, que cresceu muito a partir do ano 2000. A Igreja Católica e igrejas evangélicas a condenam.',
    crencas: 'A morte, em forma de esqueleto com manto, é vista como santa que cura, protege e acompanha na passagem. Acolhe quem se sente fora de outros lugares, inclusive pessoas LGBTQIA+.',
  },
  'amuleto-escrito-islamico-ta-wiz': {
    historia: 'Amuletos com texto são antigos no mundo muçulmano e mudam conforme a região. Podem ser um papel dobrado, guardado num estojo de metal ou couro. Há muçulmanos que não aceitam o uso.',
    crencas: 'Trazem versos do Alcorão, orações e o nome de Deus, para afastar o mal. Para quem usa, a proteção vem de Deus, e o objeto a recorda.',
  },
};
