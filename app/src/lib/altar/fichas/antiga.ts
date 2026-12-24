/** Fichas longas de Antiga (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Em rascunho até Matheus revisar. */
import type { TextoLongo } from './tipos';

export const ANTIGA: Readonly<Record<string, TextoLongo>> = {
  'egipcia-heka': {
    historia: 'Heka é a palavra egípcia para magia e também o nome de um deus. Aparece já nos Textos das Pirâmides, dos mais antigos escritos religiosos que existem. Magia e medicina andavam juntas, sem separação da religião.',
    crencas: 'Heka é a força que os deuses possuem e que existia antes de o mundo se dividir em dois. O rito usa essa força para proteger, curar e manter a ordem. Heka também acompanha e defende a barca do Sol.',
  },
  mesopotamica: {
    historia: 'Vem dos povos da Suméria e da Babilônia, com registros de milhares de anos antes de Cristo. A adivinhação era assunto sério, inclusive para reis. O estudo moderno desses textos começou por volta de 1870.',
    crencas: 'Os deuses deixam sinais nas estrelas, no tempo, nos animais e nos objetos. Quem sabia ler esses sinais conhecia o destino. Se ele fosse ruim, a magia servia para afastá-lo.',
  },
  'greco-romana': {
    historia: 'Era a magia feita por pessoas comuns, longe dos cultos oficiais da Grécia e de Roma. Havia trocas com egípcios, judeus e cristãos. Chegaram até nós amuletos, pedras gravadas, papiros e placas de maldição.',
    crencas: 'Deuses, espíritos e palavras podiam mudar a sorte. O amuleto protegia de doença, de maldição e do mau-olhado. A placa de chumbo era usada para prejudicar rivais, e aqui fica só como história.',
  },
  'papiros-magicos-gregos': {
    historia: 'São textos do Egito sob domínio grego e romano, escritos entre o século II a.C. e o V d.C. A maioria está em grego. Reapareceram a partir do século XVIII, no comércio de antiguidades.',
    crencas: 'Misturam deuses e nomes gregos, egípcios e judaicos no mesmo rito. Trazem hinos, fórmulas e receitas para proteção, sonho, amor e contato com o divino.',
  },
  'sei-r': {
    historia: 'Era uma magia dos povos nórdicos, no fim da Idade do Ferro escandinava. Sumiu aos poucos com a chegada do cristianismo. O que se sabe vem das sagas e da arqueologia. No século XX, grupos pagãos criaram formas novas.',
    crencas: 'Servia para ver e para moldar o que está por vir. A deusa Freyja a teria ensinado aos deuses, e Odin também a praticava. As praticantes eram chamadas de völva.',
  },
  galdr: {
    historia: 'É a palavra germânica antiga para o canto mágico. O nome vem do verbo cantar ou gritar. Na Idade Média passou a querer dizer magia em geral. Era feito por mulheres e por homens.',
    crencas: 'O verso cantado do jeito certo teria poder: facilitar um parto, levantar tempestade ou decidir uma batalha. Costumava acompanhar outros ritos.',
  },
  'magia-runica': {
    historia: 'As runas são letras, e há sinais de uso mágico desde as inscrições mais antigas. A Edda fala de runas de vitória gravadas na espada. Os sistemas de adivinhação que se usam hoje são modernos. No começo do século XX, autores como Guido von List criaram versões próprias, algumas ligadas a ideias racistas.',
    crencas: 'Cada runa tem nome, som e sentido. Gravar ou desenhar a runa chamaria a sua força. Hoje muita gente as usa para refletir e tirar conselho.',
  },
  'bastoes-magicos-islandeses': {
    historia: 'São símbolos guardados em livros de magia da Islândia, como o Galdrabók, do século XVII em diante. Os mais conhecidos hoje são o Ægishjálmur e o Vegvísir. São bem mais recentes do que os vikings.',
    crencas: 'Cada desenho tinha um fim: proteger, achar o caminho, ter sorte. Era preciso traçar do jeito certo.',
  },
  necromancia: {
    historia: 'É a consulta aos mortos para saber o que está oculto. O relato literário mais antigo está na Odisseia, quando Ulisses vai ao mundo dos mortos. Com o tempo, a palavra passou a ser usada para magia temida em geral.',
    crencas: 'Os mortos saberiam o que os vivos não sabem. Hoje, o app não oferece essa prática. Quem sente falta de alguém pode usar a memória de quem veio antes, e procurar apoio se a dor pesar.',
  },
  'culto-aos-antepassados': {
    historia: 'Existe em quase todos os cantos do mundo, da Ásia à África, da Europa à Oceania. Aparece em sociedades de todos os tamanhos e segue vivo dentro de muitas religiões.',
    crencas: 'Nasce do amor e do respeito por quem partiu. Em muitos povos, os mortos seguem por perto e podem ajudar ou precisar de cuidado. Lembrar deles também une a família e passa adiante os seus valores.',
  },
  'romana-etrusca-e-celta-antigas': {
    historia: 'Os romanos ligavam o seu sucesso ao bom trato com os deuses, e tomaram muito dos gregos e dos etruscos. Os etruscos deixaram poucos textos. Dos celtas, quase tudo vem da arqueologia e de autores de fora, nem sempre justos.',
    crencas: 'As três tinham muitos deuses. Em Roma, o voo das aves mostrava a vontade divina, arte aprendida com os etruscos. Os celtas honravam bosques e fontes, e deixavam oferendas na água. Muitas das suas divindades eram triplas.',
  },
  'druidas-antigos': {
    historia: 'Eram os sábios dos celtas da Gália e da Grã-Bretanha: sacerdotes, professores e juízes. Não escreveram o que ensinavam. O que se conta vem de gregos e romanos, sobretudo de Júlio César, e muito é discutido.',
    crencas: 'Diziam que a alma não morre. Cuidavam dos ritos, das leis e da memória do povo. O druidismo de hoje se inspira neles, mas nasceu no século XVIII.',
    fontes: [{ nome: 'Druid', url: 'https://en.wikipedia.org/wiki/Druid' }],
  },
  merkabah: {
    historia: 'É uma das primeiras correntes da mística judaica, de cerca do ano 100 a.C. ao ano 1000. Os rabinos punham limites ao seu estudo, por achá-lo delicado.',
    crencas: 'Parte da visão do profeta Ezequiel, o carro de Deus. A pessoa subiria, em visão, pelos palácios do céu até o trono divino. A "ativação da merkaba" que circula hoje é outra coisa, bem recente.',
  },
};
