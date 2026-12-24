/** Fichas longas de Afro-brasileira e diáspora (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Tradições vivas: em rascunho até Matheus e alguém de cada casa revisarem. */
import type { TextoLongo } from './tipos';

export const AFRO: Readonly<Record<string, TextoLongo>> = {
  candomble: {
    historia: 'Formou-se no Brasil no século XIX, sobretudo na Bahia, a partir das religiões de povos africanos trazidos à força, como iorubás, fons e bantos. Sofreu perseguição e foi tratado como crime. Cada terreiro é autônomo e pertence a uma nação, como queto, jeje ou banto.',
    crencas: 'Há um criador, chamado Olorum na nação queto, e os orixás, inquices ou voduns, ligados à natureza e à vida de cada pessoa. O axé é a força sagrada que move tudo. Entra-se por iniciação, com quem dirige a casa: babalorixá ou ialorixá.',
  },
  umbanda: {
    historia: 'Religião brasileira do começo do século XX. Uma narrativa conta que nasceu em 1908, com o médium Zélio de Moraes. Pesquisadores veem um processo maior, que juntou tradições afro-brasileiras, espiritismo, catolicismo popular e saberes indígenas nas cidades.',
    crencas: 'Existe um criador supremo, e os espíritos podem se comunicar pela mediunidade. Trabalham caboclos, pretos-velhos, crianças, exus e pombagiras, ao lado dos orixás. A caridade é central. Cada casa tem o seu jeito.',
  },
  quimbanda: {
    historia: 'Tem raízes bantas, e a sua definição ainda é discutida. Para uns é uma religião própria. Para outros é uma linha de trabalho dentro da umbanda, chamada de esquerda.',
    crencas: 'Trabalha com exus e pombagiras, o Povo da Rua, vistos como mensageiros e guardiões das encruzilhadas, das matas e dos cemitérios. Exu não é o Diabo: essa ideia veio do preconceito religioso.',
  },
  batuque: {
    historia: 'É o nome das religiões de culto aos orixás do Rio Grande do Sul, que chegaram também ao Uruguai e à Argentina. Vem de povos da Guiné, do Benim e da Nigéria. Entre os seus lados e nações estão Oyó, Ijexá, Cabinda e Jeje.',
    crencas: 'O culto é feito só aos orixás. Bará, o da comunicação, é sempre o primeiro a ser saudado. A comida ritual, os cantos e o jogo de búzios fazem parte da vida da casa.',
  },
  'tambor-de-mina': {
    historia: 'É praticado no Maranhão, no Piauí, no Pará e na Amazônia. O Maranhão recebeu muitos africanos escravizados entre 1750 e 1850. O nome lembra São Jorge da Mina, em Gana.',
    crencas: 'Cultua voduns e outras entidades, que se manifestam no transe. Há também caboclos próprios, inclusive famílias de mouros e seres das águas. É conhecida por ser discreta: parte do que se faz fica só para a casa.',
  },
  tereco: {
    historia: 'É a religião afro-brasileira de Codó e de outras cidades do Maranhão, presente também em Teresina. Tem mais ligação com a cultura banto, e a língua do rito é o português. Também é chamado de Tambor da Mata.',
    crencas: 'Trabalha com os encantados da linha da mata. Caminha junto do Tambor de Mina e da umbanda, com trocas entre eles.',
  },
  'xango-do-nordeste': {
    historia: 'É o nome dado em Pernambuco, na Paraíba, em Alagoas e em Sergipe a uma religião de matriz iorubá. O Sítio de Pai Adão, terreiro histórico do Recife, é patrimônio protegido pelo estado de Pernambuco.',
    crencas: 'Cultua os orixás, como o candomblé, com história e costumes próprios do lugar. Xangô, que dá nome à religião, é um dos orixás.',
  },
  encantaria: {
    historia: 'É uma forma de espiritualidade afro-ameríndia, presente sobretudo no Maranhão, no Pará, no Piauí e na Bahia. Aparece junto da pajelança, do Terecô e do Tambor de Mina.',
    crencas: 'Os encantados não morreram: sumiram de modo misterioso, ficaram invisíveis ou viraram bicho, planta, pedra ou ser das águas. Têm nome, família e história para contar. Encantaria é também o lugar onde eles vivem.',
  },
  'catimbo-e-jurema-sagrada': {
    historia: 'Vem dos povos indígenas do Nordeste, que já usavam a jurema e o tabaco em rito antes da colonização. Com o tempo recebeu influências do catolicismo popular, de religiões africanas e da magia europeia. Não há um modelo único: as famílias e as casas têm os seus costumes.',
    crencas: 'A jurema é árvore sagrada e porta para o mundo encantado. Os mestres e os caboclos vêm aconselhar e ajudar. O que se bebe e se faz pertence à casa e a quem a conduz.',
  },
  ifa: {
    historia: 'É o sistema de consulta do povo iorubá, na África Ocidental. Espalhou-se por povos vizinhos e chegou às Américas com africanos escravizados. Sobreviveu com força em Cuba.',
    crencas: 'Orunmilá é o orixá que teria dado esse saber à humanidade. A resposta vem de 256 signos, os odus, cada um com seus versos e histórias. Quem consulta é uma pessoa iniciada, o babalaô ou a iyanifá, com o opelê ou os coquinhos de dendê.',
  },
  'santeria-lucumi': {
    historia: 'Formou-se em Cuba no fim do século XIX, com a religião iorubá, o catolicismo e o espiritismo. Também se chama Regla de Ocha ou Lucumí. Não há autoridade central.',
    crencas: 'Olodumare é o criador, e os orichas cuidam do mundo, muitas vezes associados a santos católicos. Cada pessoa tem ligação com um deles. No toque de santo, o tambor e a dança chamam os orichas. A entrada é por iniciação.',
  },
  palo: {
    historia: 'Nasceu em Cuba, entre o fim do século XIX e o começo do XX. A base é a religião do Congo, na África Central, com influência do catolicismo e do espiritismo. Organiza-se em casas pequenas e autônomas.',
    crencas: 'Reconhece um criador distante, Nsambi, e trabalha sobretudo com os espíritos dos mortos. O centro do culto é a nganga, um recipiente consagrado. Entra-se por iniciação, e muita coisa é reservada aos iniciados.',
  },
  'vodu-haitiano': {
    historia: 'Formou-se no Haiti entre os séculos XVI e XIX, com religiões da África Ocidental e Central e o catolicismo. Não há autoridade central. A imagem de terror do cinema não tem a ver com a religião.',
    crencas: 'Bondye é o criador, distante. Os lwa são os espíritos que acompanham a vida, muitas vezes associados a santos. O culto é dirigido por um oungan ou uma manbo, e honra também os mortos.',
  },
  'vodum-da-africa-ocidental': {
    historia: 'É a religião tradicional dos povos aja, ewe e fon, no Benim, no Togo, em Gana e na Nigéria. É mais antiga que os registros escritos. Com o tráfico de escravizados, ajudou a formar o vodu haitiano e o candomblé jeje.',
    crencas: 'Há um criador supremo e muitos voduns, ligados a lugares e a forças da natureza. Eles se fazem presentes nos santuários, onde recebem oferendas. Para saber o que querem, consulta-se o Fá.',
  },
  'voodoo-da-louisiana': {
    historia: 'Existiu na Louisiana, nos Estados Unidos, do século XVIII ao começo do XX. Formou-se com africanos escravizados, com o catolicismo e com gente vinda do Haiti. A sacerdotisa mais lembrada é Marie Laveau, do século XIX. Parte dos costumes continuou no hoodoo.',
    crencas: 'Honrava divindades de origem africana, como Blanc Dani, e os espíritos dos mortos. O que se sabe vem de registros incompletos, muitas vezes escritos por gente de fora.',
  },
  umbandaime: {
    historia: 'O nome surgiu entre os anos 1980 e 1990, quando a mãe de santo Baixinha, do Rio de Janeiro, se aproximou do Santo Daime.',
    crencas: 'Une as entidades e os cantos da umbanda ao uso religioso do daime, a ayahuasca. A bebida só faz sentido no rito, com quem conduz, e tem riscos sérios junto de alguns remédios.',
  },
  rastafari: {
    historia: 'Nasceu na Jamaica dos anos 1930, entre comunidades negras pobres, em reação à dominação colonial britânica. As ideias de Marcus Garvey e a coroação de Haile Selassie, na Etiópia, marcaram o começo. Não há autoridade central.',
    crencas: 'Deus é chamado de Jah e vive também dentro de cada pessoa. Haile Selassie tem lugar especial. A África é Sião, a terra prometida, e a sociedade opressora é a Babilônia. O jeito de viver, livity, inclui alimentação natural e, para muitos, os dreadlocks.',
  },
  'ioruba-e-outras-religioes-africanas': {
    historia: 'A religião iorubá vem do sudoeste da Nigéria, do Benim e do Togo, e é a base de várias religiões das Américas. A África tem muitas outras tradições, bem diferentes entre si, passadas sobretudo pela palavra, pelo canto e pela festa.',
    crencas: 'Entre os iorubás, o axé é a força de vida presente em tudo, e os orixás se ligam a ela. Em muitas tradições africanas há um ser supremo, espíritos e respeito aos antepassados. O ser humano ajuda a manter a harmonia entre a natureza e o que está além dela.',
  },
  'akan-gana-e-costa-do-marfim': {
    historia: 'É a religião tradicional do povo akan, de Gana e do leste da Costa do Marfim, com muitos subgrupos, como os ashanti. A maioria hoje é cristã, e parte junta as duas coisas.',
    crencas: 'Nyame é o criador, e Asase Yaa, a Mãe Terra, vem logo depois. Os abosom são as divindades próximas da vida, e os antepassados são honrados. Anansi, a aranha esperta, ensina nas histórias.',
  },
  'curadores-do-sul-da-africa': {
    historia: 'São parte da vida dos povos nguni, sotho e tsonga. Convivem com a medicina dos hospitais: estima-se que a maior parte da população sul-africana os procure, em geral junto com o médico.',
    crencas: 'O sangoma adivinha e fala com os antepassados, e o inyanga cuida com ervas. A doença pode vir de um desequilíbrio com os antepassados ou com o que está em volta. Cuidam também de nascimento, morte e memória do povo.',
  },
  'obeah-winti-e-orisha-de-trinidad': {
    historia: 'São três tradições do Caribe e do Suriname, nascidas entre africanos escravizados. Obeah é um nome amplo das antigas colônias britânicas, que muita gente evita por ter virado ofensa. Winti é do Suriname. A Orisha de Trinidad vem dos iorubás.',
    crencas: 'Na Winti, Anana criou o universo, e há muitos espíritos e respeito aos antepassados. Na Orisha de Trinidad, Olodumare é o supremo, e o canto e o tambor chamam os orixás. No Obeah, a pessoa procura um especialista para cura, justiça ou proteção.',
  },
  'maria-lionza': {
    historia: 'É um culto da Venezuela, que tomou forma no século XX com elementos africanos, indígenas e católicos. Todo mês de outubro há uma peregrinação à montanha de Sorte.',
    crencas: 'María Lionza é honrada como deusa da natureza, do amor e da paz. Faz parte das Três Potências, com o líder indígena Guaicaipuro e Negro Felipe. Santos católicos e outros espíritos também são chamados.',
  },
  'espiritismo-latino-e-caribenho': {
    historia: 'Nasceu das ideias de Allan Kardec, que ganharam força na América Latina. Ali se misturaram a religiões locais e formaram ramos próprios, sobretudo em Cuba e Porto Rico.',
    crencas: 'Espíritos mais e menos evoluídos influenciam a saúde e a sorte. As pessoas se reúnem em torno da mesa branca para ouvi-los. Alguns ramos são mais próximos de Kardec, e outros, das tradições africanas.',
  },
};
