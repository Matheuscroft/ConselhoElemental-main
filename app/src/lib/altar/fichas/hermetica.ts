/** Fichas longas de Hermética e cerimonial (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Em rascunho até Matheus revisar. */
import type { TextoLongo } from './tipos';

export const HERMETICA: Readonly<Record<string, TextoLongo>> = {
  hermetismo: {
    historia: 'Reúne ensinamentos atribuídos a Hermes Trismegisto, figura lendária que junta o Hermes grego e o Tote egípcio. Os textos foram escritos ao longo de muitos séculos, e os mais conhecidos nasceram no Egito, entre os anos 100 e 300. No século XV, as traduções para o latim espalharam essas ideias pela Europa do Renascimento, e a alquimia passou a ser chamada de "arte hermética".',
    crencas: 'Tudo está ligado, e o que acontece num plano tem relação com o outro. A pessoa pode se aproximar do divino pelo conhecimento de si, do mundo e de Deus. O nome cobre ideias bem diferentes entre si, da filosofia religiosa à astrologia e à magia.',
  },
  'corpus-hermeticum': {
    historia: 'É uma coleção de 17 escritos gregos, de cerca do ano 100 ao 300, reunida por editores bizantinos na Idade Média. Marsilio Ficino e Ludovico Lazzarelli a traduziram para o latim no século XV. Como se acreditava que Hermes era antiquíssimo, o livro ganhou enorme prestígio no Renascimento.',
    crencas: 'Os renascentistas viram nele sinal de uma sabedoria única, dada por Deus à humanidade num passado remoto e presente em todas as religiões. Hoje se sabe que os textos são da época romana, e que são só uma parte dos escritos herméticos que existem.',
  },
  'tabua-de-esmeralda': {
    historia: 'É um texto curto e enigmático atribuído a Hermes Trismegisto. As versões mais antigas que se conhecem estão em árabe, em livros dos séculos VIII a X. Uma lenda contava que a tábua fora achada no túmulo de Hermes. O texto chegou à Europa em latim no século XII, e até Isaac Newton fez a sua tradução.',
    crencas: 'Dele vem a máxima "assim em cima como embaixo". Para os alquimistas medievais, a Tábua escondia o caminho da pedra filosofal. Mais tarde passou a ser lida também como símbolo de transformação interior.',
  },
  caibalion: {
    historia: 'Foi publicado em 1908 e assinado por "Três Iniciados". Costuma ser atribuído a William Walker Atkinson, autor do movimento Novo Pensamento. O livro se apresenta como ensinamento de Hermes, mas deve mais ao ocultismo moderno do que aos textos antigos.',
    crencas: 'Propõe sete princípios: mentalismo, correspondência, vibração, polaridade, ritmo, causa e efeito, e gênero. O primeiro diz que tudo é mente. Quem os entende aprenderia a mudar o próprio estado mental, a chamada transmutação mental.',
  },
  'alquimia-ocidental': {
    historia: 'Aparece em textos do Egito greco-romano, nos primeiros séculos da nossa era. Alquimistas do mundo islâmico e da Europa criaram técnicas de laboratório que ajudaram a formar a química. No século XII, traduções do árabe para o latim deram impulso à alquimia europeia. Os textos usavam cifras e símbolos para guardar segredo.',
    crencas: 'A matéria, feita de quatro elementos, pode ser purificada e levada à perfeição. Buscavam transformar metal comum em ouro, um elixir da imortalidade e um remédio para todos os males. A Magnum Opus, a Grande Obra, era também o aperfeiçoamento do corpo e da alma.',
  },
  paracelsismo: {
    historia: 'Movimento médico nascido das ideias de Paracelso, morto em 1541. Ganhou força na segunda metade do século XVI e perdeu espaço no fim do XVII, com o avanço da ciência. Deixou como marca o uso de minerais nos remédios.',
    crencas: 'O ser humano é um pequeno universo, em harmonia com o grande. Toda substância teria três princípios: enxofre, mercúrio e sal. Separar e reunir esses princípios tiraria o que é nocivo e guardaria o que cura. É história da medicina, e não tratamento para hoje.',
  },
  'magia-natural': {
    historia: 'No Renascimento, estudiosos quiseram separar duas magias: a que chama espíritos e a que só usa as forças da natureza. Pico della Mirandola escreveu isso em 1486. Marsílio Ficino, Agrippa e Giambattista della Porta juntaram ervas, pedras, ímãs, cheiros, música e astros em livros famosos. Boa parte virou botânica, física e química. No século XX, o nome voltou em livros simples de prática em casa, como os de Scott Cunningham.',
    crencas: 'Cada coisa da natureza teria uma força própria, e umas atrairiam ou afastariam as outras. O mago não manda na natureza: prepara o terreno, como o lavrador, e ela faz o resto. Não é religião e não pede iniciação. Hoje, para uns é símbolo, para outros é energia, e para muitos é um jeito de olhar a natureza com atenção.',
  },
  teurgia: {
    historia: 'A palavra é grega e fala de obra divina. No Ocidente, a teurgia vem dos últimos filósofos neoplatônicos, sobretudo Jâmblico. Séculos depois, foi retomada por grupos esotéricos, como a Golden Dawn.',
    crencas: 'O universo flui de uma fonte única, o Uno. Os ritos chamam a presença divina para que a pessoa se aperfeiçoe e volte a se unir a essa fonte. O propósito é a união, e não o ganho prático.',
  },
  'magia-cerimonial': {
    historia: 'É a magia de ritos longos, com muitos objetos e preparo. Junta livros de magia, cabala hermética e magia enoquiana, e ficou popular com a Golden Dawn. Aleister Crowley retomou a grafia antiga "magick" para separá-la da mágica de palco.',
    crencas: 'O rito bem feito ajuda a vontade a produzir mudança. Para Crowley, isso vale também para atos comuns do dia, e a magia serve para a pessoa se entender e viver a sua verdadeira vontade.',
  },
  'magia-salomonica': {
    historia: 'Vem de livros atribuídos ao rei Salomão, mas escritos muito depois dele. O mais conhecido, a Chave de Salomão, provavelmente é da Itália dos séculos XIV ou XV. Tem influência da cabala judaica, de magos muçulmanos e da magia greco-romana do fim da Antiguidade.',
    crencas: 'Deus teria dado a Salomão autoridade sobre os espíritos. Quem pratica se prepara com pureza e oração, traça o círculo e usa selos e nomes divinos.',
  },
  goetia: {
    historia: 'A palavra vem do grego e queria dizer encanto ou feitiçaria. Hoje lembra sobretudo a Ars Goetia, primeira parte da Chave Menor de Salomão, reunida no século XVII com material mais antigo. Na Europa medieval e renascentista, a goétia era vista como má e herética.',
    crencas: 'O livro descreve 72 espíritos, cada um com seu selo, que o mago chamaria de dentro de um círculo. Em edições posteriores, cada um ganhou um anjo correspondente, para proteger e controlar. O app só conta a história.',
  },
  abramelin: {
    historia: 'O livro narra a viagem de Abraão de Worms ao Egito, onde um velho mago lhe entrega dois manuscritos. Os exemplares mais antigos são alemães, de cerca de 1608, e não se sabe ao certo quem o escreveu. Voltou a ser lido depois da tradução de Samuel Mathers, em 1897.',
    crencas: 'O centro é um longo período de pureza e oração, para chegar ao contato com o Santo Anjo Guardião. O livro traz também quadrados mágicos de letras.',
  },
  'magia-enoquiana': {
    historia: 'Nasceu na Inglaterra dos anos 1580, do trabalho de John Dee, estudioso da corte, com o vidente Edward Kelley. Dee anotou em diários uma língua e um alfabeto que dizia receber de anjos. A Golden Dawn retomou o sistema três séculos depois, com mudanças que ainda são discutidas.',
    crencas: 'Os anjos teriam revelado a sua própria língua. Com ela, com letras e tabelas, a pessoa chamaria seres espirituais em busca de sabedoria.',
  },
  'magia-planetaria': {
    historia: 'A ideia de que cada dia e cada hora têm um planeta regente vem da astrologia do mundo grego, com possíveis raízes na Babilônia. É dela que saem os nomes dos dias da semana em inglês e em muitas outras línguas.',
    crencas: 'Sol, Lua, Marte, Mercúrio, Júpiter, Vênus e Saturno se revezam na regência. Escolher o dia e a hora do planeta certo ajudaria a intenção.',
  },
  'cabala-hermetica': {
    historia: 'Surgiu da cabala cristã do Renascimento, que por sua vez vinha da cabala judaica. Juntou astrologia, alquimia, tarô, neoplatonismo e religiões antigas. Tornou-se a base de ordens como a Golden Dawn. É um caminho diferente da cabala judaica, que pertence ao judaísmo.',
    crencas: 'O divino se manifesta em dez esferas, as sefirot, ligadas por 22 caminhos na Árvore da Vida. Cada caminho corresponde a uma letra hebraica e a um arcano maior do tarô. A Árvore serve de mapa para estudar o mundo e a si.',
  },
  'golden-dawn': {
    historia: 'A Ordem Hermética da Aurora Dourada funcionou na Grã-Bretanha no fim do século XIX e começo do XX. Foi fundada por três maçons, William Woodman, William Westcott e Samuel Mathers. Aceitava mulheres em pé de igualdade com os homens. Influenciou a Wicca, a Thelema e boa parte da magia de hoje.',
    crencas: 'O crescimento é por graus e iniciação. Primeiro vinham a cabala hermética, os quatro elementos, a astrologia, o tarô e a geomancia. Na segunda ordem, a magia propriamente dita, com alquimia, vidência e viagem astral.',
  },
  thelema: {
    historia: 'Foi fundada no começo do século XX pelo inglês Aleister Crowley. Ele dizia que o Livro da Lei lhe fora ditado por um ser chamado Aiwass. A palavra "thelema" vem do grego e quer dizer vontade.',
    crencas: 'Cada pessoa tem uma Verdadeira Vontade, um propósito próprio, mais fundo que os desejos do momento. Descobri-la e segui-la é a Grande Obra. O lema é "Faze o que tu queres há de ser tudo da Lei", junto de "Amor é a lei, amor sob vontade". Os seus deuses se inspiram no Egito antigo: Nuit, Hadit e Ra-Hoor-Khuit.',
  },
  rosacruz: {
    historia: 'Começou com três textos anônimos, publicados na Alemanha entre 1614 e 1616. Eles falavam de uma irmandade secreta e do seu fundador lendário, Christian Rosenkreuz. No início, os rosa-cruzes eram personagens de papel. Os primeiros grupos de verdade só aparecem no século XVIII.',
    crencas: 'Junta cristianismo esotérico e hermetismo. Haveria um saber antigo, escondido da maioria, capaz de reformar a humanidade e de mostrar a ligação entre a natureza e o espírito. O símbolo é a rosa sobre a cruz.',
  },
  martinismo: {
    historia: 'Nasceu na França, por volta de 1740, com Martinez de Pasqually, dentro de um sistema maçônico. Dois discípulos seguiram caminhos próprios: Louis Claude de Saint-Martin e Jean-Baptiste Willermoz. A Ordem Martinista que existe hoje foi organizada no fim do século XIX por Papus e Augustin Chaboseau.',
    crencas: 'É uma mística cristã. O ser humano teria caído e perdido a sua fonte divina, e pode voltar a ela, no que chamam de reintegração. Saint-Martin ensinava o caminho do coração, em silêncio e recolhimento.',
  },
  teosofia: {
    historia: 'A Sociedade Teosófica foi criada em Nova York em 1875, por Helena Blavatsky, Henry Olcott e William Judge. Nos anos 1880, a sede passou para a Índia. As ideias juntam filosofia antiga da Europa com hinduísmo e budismo.',
    crencas: 'Existiria uma sabedoria antiga, comum a todas as religiões, guardada por Mestres. A alma reencarna e aprende segundo o carma, até se libertar. A fraternidade universal é princípio. Autores teosóficos também ensinaram os sete raios.',
  },
  'caminhos-da-mao-esquerda-e-direita': {
    historia: 'Os nomes vêm do tantra indiano. Lá, a mão direita segue as regras da sociedade, e a esquerda quebra tabus de propósito. Helena Blavatsky trouxe os termos para o Ocidente no século XIX, e o sentido mudou.',
    crencas: 'Não é uma religião, e sim um modo de classificar. Há quem use as palavras como bem e mal. Outros veem dois jeitos de trabalhar: a direita busca a união com o divino, e a esquerda, tornar divina a própria pessoa.',
  },
  'satanismo-de-lavey': {
    historia: 'Anton LaVey fundou a Igreja de Satã em São Francisco, em 1966, e reuniu as suas ideias na Bíblia Satânica. Os ritos chamativos atraíram a imprensa da época.',
    crencas: 'Não crê num Satã de verdade. Ele é símbolo do orgulho, dos instintos e da recusa a religiões que os reprimem. A filosofia é individualista, contrária à igualdade, e vê o ser humano como um animal num universo sem moral própria.',
  },
  luciferianismo: {
    historia: 'O nome Lúcifer quer dizer portador da luz e era ligado ao planeta Vênus, a estrela da manhã. O luciferianismo reúne grupos e pessoas que veneram essa figura, sem uma organização central.',
    crencas: 'Lúcifer é visto como guardião, libertador ou guia, e não como o Diabo. Para uns é um ser à parte de Satã, e para outros os dois nomes falam do mesmo. A busca de luz e conhecimento é o tema central.',
  },
  'satanismo-teista': {
    historia: 'É um nome geral para grupos quase todos recentes, pequenos e independentes entre si. Eles se separam do satanismo de LaVey por levarem Satã como um ser real.',
    crencas: 'Satã é tratado como divindade digna de respeito ou culto. As visões mudam muito de grupo para grupo, com ideias tomadas do gnosticismo, do hermetismo e do paganismo moderno. A magia costuma ter lugar importante.',
  },
  'picatrix-e-magia-astral': {
    historia: 'O Picatrix é um livro árabe de magia e astrologia, em geral datado do século XI. Foi traduzido para o espanhol e depois para o latim no século XIII. Junta textos mais antigos do Oriente Próximo e marcou o Renascimento europeu, inclusive nas artes.',
    crencas: 'A força dos astros pode ser atraída para imagens e talismãs feitos na hora certa. A passagem da Lua por 28 casas do céu diz quando fazer cada um.',
  },
  geomancia: {
    historia: 'Nasceu entre árabes e povos do norte da África, com o nome de ciência da areia. Chegou à Europa no século XII, em traduções para o latim, e foi muito usada até o século XVII. A Golden Dawn a retomou numa versão curta.',
    crencas: 'Quem pergunta risca pontos sem contar. De cada linha sobra um ponto ou dois, e quatro linhas formam uma de dezesseis figuras, ligadas a planetas e elementos. De quatro figuras nasce o escudo, com a resposta na ponta.',
  },
  'franz-bardon': {
    historia: 'Franz Bardon foi um ocultista tcheco, estudioso e professor de hermetismo, que viveu de 1909 a 1958. Escreveu também sobre a evocação de seres ligados aos planetas e à Terra.',
    crencas: 'O livro Iniciação ao Hermetismo propõe dez etapas. Em cada uma, a pessoa treina espírito, alma e corpo ao mesmo tempo, para crescer com equilíbrio.',
  },
  maconaria: {
    historia: 'É uma fraternidade que liga a sua origem às corporações medievais de pedreiros. A Grande Loja da Inglaterra é de 1717. Não existe um comando mundial: cada país ou corrente tem as suas lojas. Há ramos só de homens, só de mulheres e mistos.',
    crencas: 'Os princípios são amor fraterno, auxílio e verdade. O ensino usa alegorias e ferramentas de pedreiro, como o esquadro e o compasso. A corrente regular pede fé num ser supremo, qualquer que seja a religião, e proíbe discutir política e religião em loja.',
  },
  gnosticismo: {
    historia: 'É um nome moderno para grupos variados que se formaram até meados do século II, sobretudo entre os primeiros cristãos do Mediterrâneo. Muitos foram tratados como hereges pela Igreja que se organizava.',
    crencas: 'Um Deus supremo e oculto estaria acima do criador deste mundo falho, o demiurgo. Dentro da pessoa há uma origem divina esquecida. O que salva é a gnose, o conhecimento direto dessa origem, e o problema humano é mais a ignorância do que o pecado.',
  },
  'gnose-de-samael-aun-weor': {
    historia: 'Samael Aun Weor, nome adotado pelo colombiano Víctor Manuel Gómez Rodríguez, viveu de 1917 a 1977. Mudou-se para o México em 1956 e escreveu mais de sessenta livros. O seu movimento deu origem a muitos grupos na América Latina.',
    crencas: 'Promete despertar a consciência por uma prática sexual sem orgasmo, só entre homem e mulher, que ele via como único caminho. Os seus textos condenam a homossexualidade, visão que o app não apoia. Muito vem de Gurdjieff, sem crédito.',
  },
  'quarto-caminho': {
    historia: 'É o ensino de George Gurdjieff, formado em viagens pelo Oriente entre cerca de 1890 e 1912. O aluno P. D. Ouspensky o tornou conhecido em livros. Os alunos costumam chamá-lo de "o Trabalho".',
    crencas: 'A maioria das pessoas viveria numa espécie de sono, no automático. Com atenção e esforço, dá para despertar. O trabalho sobre si acontece no meio da vida comum.',
  },
  antroposofia: {
    historia: 'Foi criada por Rudolf Steiner, que deixou a Sociedade Teosófica e fundou a Sociedade Antroposófica em 1912. As suas ideias deram origem às escolas Waldorf, à agricultura biodinâmica e à medicina antroposófica. Muitas delas são consideradas pseudociência.',
    crencas: 'Existiria um mundo espiritual que o pensamento humano pode conhecer com treino e método. Steiner dizia que o crescimento espiritual só vem depois do crescimento moral.',
  },
};
