/** Fichas longas de Popular e folclore (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Em rascunho até Matheus revisar. */
import type { TextoLongo } from './tipos';

export const POPULAR: Readonly<Record<string, TextoLongo>> = {
  benzimento: {
    historia: 'É parte da cultura popular do Brasil e nasceu do encontro de povos. Tem raiz nos pajés indígenas, elementos do cristianismo e influência africana. Foi forte sobretudo onde faltavam médicos e remédios. Quem benze é chamado também de rezador, rezadeira ou curador.',
    crencas: 'A prece, o gesto e a erva, juntos, ajudariam a afastar um mal do corpo ou do ânimo. O benzimento acompanha o cuidado de saúde e não toma o lugar dele.',
  },
  simpatias: {
    historia: 'São pequenos gestos do dia a dia, passados de boca em boca. A ideia por trás é antiga. James Frazer a descreveu no fim do século XIX, com o nome de magia simpática.',
    crencas: 'O parecido age sobre o parecido, e o que já esteve junto continua ligado. Por isso um objeto, uma cor ou uma imagem pode representar aquilo que se deseja.',
  },
  'sao-cipriano': {
    historia: 'O nome cobre vários livros de magia dos séculos XVII ao XIX, atribuídos a São Cipriano de Antioquia. A primeira edição conhecida em português é de 1846. No Brasil foi impresso por muitas editoras e virou um almanaque popular. Costuma ser associado às religiões afro-brasileiras, mas vem da Europa.',
    crencas: 'Diz a lenda que Cipriano foi um feiticeiro que se converteu ao cristianismo. Os livros reúnem orações, esconjuros e simpatias para muitos fins. Não confundir com o outro São Cipriano, bispo de Cartago.',
  },
  'mau-olhado-e-figa': {
    historia: 'A crença no mau-olhado existe em muitos povos, do Mediterrâneo à Ásia e à América Latina. Há amuletos contra ele com cerca de 5 mil anos. A figa, o punho fechado com o polegar entre os dedos, remonta aos etruscos. No Brasil, também aparece ligada às religiões afro-brasileiras.',
    crencas: 'Um olhar carregado de inveja poderia trazer azar ou mal-estar. O olho turco, a hamsá e a figa serviriam para desviar ou devolver esse olhar.',
  },
  carranca: {
    historia: 'São esculturas de madeira, com rosto de gente ou de bicho, que iam na proa dos barcos do Rio São Francisco. A origem é discutida, e autores apontam influências africanas, indígenas e do mundo antigo.',
    crencas: 'A carranca protegeria o barco e quem viaja nele. Conta-se que ela dá três gemidos para avisar o barqueiro de que a embarcação vai afundar.',
  },
  'promessa-e-ex-voto': {
    historia: 'O ex-voto cristão aparece no século IV, a partir de costumes mais antigos. Pode ser pintura, placa, bilhete, objeto do dia a dia ou uma peça de madeira ou cera, muitas vezes com a forma da parte do corpo que sarou.',
    crencas: 'A pessoa pede uma graça ao santo e promete algo em troca. Quando se sente atendida, leva o ex-voto como agradecimento e testemunho.',
  },
  'fitinha-cirio-e-lavagem': {
    historia: 'O Círio de Nazaré acontece em Belém desde 1793, no segundo domingo de outubro, e é patrimônio reconhecido pela UNESCO. A Lavagem do Bonfim, em Salvador, vem de 1773, quando pessoas escravizadas eram obrigadas a lavar a igreja para a festa. Mais tarde, o candomblé a ligou às Águas de Oxalá. A fitinha do Bonfim é o amuleto que nasceu dessa devoção.',
    crencas: 'Em todos, a fé se mostra com o corpo e em multidão: andar, lavar, amarrar, agradecer. Na Lavagem, católicos e gente de candomblé celebram lado a lado.',
  },
  'banho-de-ervas': {
    historia: 'No Brasil, o banho de ervas é muito ligado à umbanda, onde também se diz amassi, e é praticado por pessoas de várias religiões.',
    crencas: 'O banho limparia o corpo e a mente do que está pesado. Na umbanda, faz parte do preparo do médium. O uso é só na pele, com planta que se conheça bem.',
  },
  defumacao: {
    historia: 'Queimar ervas ou resinas em rito aparece em muitos povos, cada um com o seu sentido. Entre povos indígenas da América do Norte, os mais velhos guardam as regras da cerimônia. O uso comercial levou à colheita excessiva da sálvia branca, e esses povos criticam isso.',
    crencas: 'A fumaça limparia, abençoaria ou levaria a prece. Se você defuma, prefira plantas da sua região e da sua tradição, em lugar aberto.',
  },
  curandeirismo: {
    historia: 'O curandeiro da América Latina nasceu do encontro da medicina indígena com ritos católicos, na época da colonização. Une ervas, água e barro a rezas e gestos.',
    crencas: 'A doença pode ter causa no corpo, na emoção ou no espírito, e a cura cuida de tudo junto. Para muita gente, o dom de curar vem de Deus. Convive com a medicina, que segue sendo necessária.',
  },
  hoodoo: {
    historia: 'Foi criado por africanos escravizados e seus descendentes no sul dos Estados Unidos. Junta espiritualidades africanas, plantas conhecidas pelos povos indígenas e livros europeus. Quem pratica é chamado de rootworker ou conjure doctor.',
    crencas: 'Honra os antepassados, busca justiça e usa raízes e ervas para proteger e cuidar. Muita gente pratica junto com a fé cristã, e a própria Bíblia serve de talismã. É herança de um povo e pede respeito à sua história.',
  },
  braucherei: {
    historia: 'É a prática popular cristã dos descendentes de alemães da Pensilvânia, nos Estados Unidos, trazida por imigrantes nos séculos XVII e XVIII. Em inglês ganhou o nome de powwow, palavra indígena, embora a prática seja europeia.',
    crencas: 'Usa orações, gestos e palavras cristãs para pedir saúde e proteção para gente, bicho e plantação. Costuma andar junto com o uso de plantas.',
  },
  'cunning-folk': {
    historia: 'Eram curandeiros e adivinhos da Europa, da Idade Média ao século XX. O nome é britânico, mas hoje vale para figuras parecidas de outros países. Alguns foram acusados de bruxaria, mas eram a minoria dos acusados.',
    crencas: 'A magia servia para resolver problemas da vizinhança: curar, adivinhar e desfazer feitiço. O povo em geral sabia distinguir quem ajudava de quem fazia o mal.',
  },
  'tradicoes-ciganas-romani': {
    historia: 'Os povos romani têm origem na Índia e se espalharam pela Europa ao longo dos séculos. "Cigano" é um nome dado por outros. Não têm uma religião só: em geral seguem a do lugar, cristã ou muçulmana. Ler a mão foi por séculos um trabalho de mulheres, passado de mãe para filha.',
    crencas: 'Contos, mitos e costumes mudam de grupo para grupo. Muitos cristãos romani têm devoção a Santa Sara, festejada em Saintes-Maries-de-la-Mer, na França. A imagem da cigana mística é um estereótipo e já serviu para perseguir esses povos.',
  },
};
