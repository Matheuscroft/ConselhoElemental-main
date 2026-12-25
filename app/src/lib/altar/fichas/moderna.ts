/** Fichas longas de Moderna, caos e tecnológica (ADR-031, fase 8). Escritas em 24/12/2026 a partir das páginas citadas em cada ficha. Em rascunho até Matheus revisar. */
import type { TextoLongo } from './tipos';

export const MODERNA: Readonly<Record<string, TextoLongo>> = {
  'magia-do-caos': {
    historia: 'Surgiu na Inglaterra nos anos 1970, inspirada no artista Austin Osman Spare, de décadas antes. Os seus criadores achavam que as outras tradições tinham ficado religiosas demais. Tiraram enfeites, dogmas e hierarquia para ficar com as técnicas. Entre os grupos conhecidos está o dos Illuminates of Thanateros.',
    crencas: 'A crença é uma ferramenta, que se veste e se tira. Mudando o que se crê, mudaria a forma de perceber o mundo. Cada pessoa monta o próprio sistema e pode misturar fontes muito diferentes.',
  },
  sigilos: {
    historia: 'A palavra vem do latim sigillum, selo. Na magia medieval, o sigilo era o sinal de um anjo ou de um demônio. O uso mais comum hoje vem da magia do caos.',
    crencas: 'O desenho representa um desejo ou uma intenção. Transformar a frase em símbolo ajudaria a guardar a intenção fora das palavras.',
  },
  servidores: {
    historia: 'É uma ideia da magia do caos, que cresceu com textos trocados pela internet. O autor Frater U∴D∴ ajudou a dar base em 1991, ao dizer que o mago pode trabalhar com vários modelos: espíritos, energia ou a própria mente.',
    crencas: 'O servidor é uma figura criada pela pessoa, com nome, imagem e uma tarefa. Para uns é uma entidade, e para outros, um modo de dar forma a uma parte da mente.',
  },
  tulpa: {
    historia: 'A palavra vem do tibetano e tem sentidos ligados a aparição. A ideia que circula no Ocidente foi criada por exploradores e teosofistas europeus, por conta própria, e pouco tem a ver com o uso antigo no Tibete.',
    crencas: 'Uma presença poderia nascer da concentração prolongada. Quem pratica hoje costuma vê-la como algo psicológico, um companheiro imaginado que parece ter vontade própria.',
  },
  egregora: {
    historia: 'O nome vem do grego "desperto" ou "vigilante". O sentido atual, de entidade coletiva, costuma ser ligado ao ocultista francês Éliphas Lévi, no século XIX.',
    crencas: 'Os pensamentos e as emoções de um grupo formariam uma presença própria, não física. Quanto mais o grupo se reúne em torno dela, mais forte ela seria.',
  },
  'tecnomagia-e-tecnopaganismo': {
    historia: 'Reúne práticas ligadas ao paganismo de hoje, à cultura popular e ao mundo digital. Ganhou atenção nos anos 1990, com a chegada da web. Em 1995, a revista Wired contou a história do tecnopagão Mark Pesce.',
    crencas: 'O mundo digital também pode ter espírito e sentido, como a floresta tem para o animismo. A internet pode ser lugar de rito, de encontro e de símbolo.',
  },
  'novo-pensamento': {
    historia: 'Movimento religioso que se formou nos Estados Unidos no século XIX. As suas origens costumam ser ligadas a Phineas Quimby. Dele saíram igrejas, livros de autoajuda e a ideia da lei da atração.',
    crencas: 'O pensamento influencia a vida e a saúde. Muitos grupos falam de uma força divina presente em tudo e usam pensamento positivo e visualização. Isso não substitui tratamento de saúde.',
  },
  'lei-da-atracao': {
    historia: 'É uma crença do Novo Pensamento, conhecida por vários nomes ao longo do tempo. Não há prova científica dela, e costuma ser apontada como pseudociência.',
    crencas: 'Pensamentos seriam energia, e o semelhante atrairia o semelhante. Por isso se usam afirmações e imagens, com a sensação de que o desejo já aconteceu. Vale lembrar que ninguém atrai doença ou tragédia por pensar mal.',
  },
  'visualizacao-criativa': {
    historia: 'É criar imagens na mente de propósito, de olhos abertos ou fechados. Aparece no cuidado com a dor e a ansiedade e também em caminhos espirituais.',
    crencas: 'Imaginar com detalhe mudaria a emoção ligada à cena e prepararia a pessoa para agir. No lado místico, a imagem também ajudaria a trazer o que se deseja.',
  },
  'psiquica-e-intuitiva': {
    historia: 'Fala de pessoas que dizem perceber o que os sentidos comuns não alcançam. O tema foi estudado por mais de um século. Em 1988, a Academia de Ciências dos Estados Unidos concluiu que não havia base científica para esses fenômenos.',
    crencas: 'Haveria telepatia, clarividência e outros dons, que uns teriam naturalmente e outros treinariam. Se alguém cobra caro para tirar um mal que só essa pessoa vê, desconfie.',
  },
  'nova-era': {
    historia: 'Cresceu no Ocidente a partir dos anos 1970. Bebeu do esoterismo dos séculos XVIII e XIX, do espiritualismo, do Novo Pensamento, da teosofia e da contracultura dos anos 1960. Muita gente que segue essas ideias não usa o nome.',
    crencas: 'Não tem doutrina única. Costuma unir mente, corpo e espírito e buscar o crescimento pessoal. Cada um combina as práticas que fazem sentido para si.',
  },
  'projecao-astral': {
    historia: 'A ideia de sair do corpo é antiga e aparece em várias culturas. O nome "projeção astral" foi criado por teosofistas no século XIX. Não há prova científica de que a consciência deixe o corpo.',
    crencas: 'Existiria um corpo sutil, o corpo astral, que pode viajar enquanto o físico descansa. Alguns ligam a experiência ao sonho e à meditação.',
  },
  conscienciologia: {
    historia: 'Foi criada pelo médico e médium brasileiro Waldo Vieira, que se afastou do espiritismo. Cresceu a partir da projeciologia, o estudo da experiência fora do corpo. Apresenta-se como ciência, mas é considerada pseudociência.',
    crencas: 'A consciência existiria além do corpo e passaria por muitas vidas. A pessoa é convidada a experimentar por si, em vez de só acreditar. O movimento criou um vocabulário próprio.',
  },
  eckankar: {
    historia: 'Foi fundado nos Estados Unidos por Paul Twitchell, em 1965. O templo principal fica em Minnesota. Alguns estudiosos veem influência do movimento indiano Radha Soami.',
    crencas: 'A luz e o som de Deus podem ser percebidos em exercícios espirituais. O mais conhecido é cantar "HU", chamado de canção de amor a Deus. A comunidade segue um líder, o Mestre ECK Vivo.',
  },
  'unitario-universalismo': {
    historia: 'Vem de duas correntes cristãs: a unitária e a universalista. Hoje reúne gente de origens muito diferentes, inclusive cristãos, budistas, pagãos, agnósticos e ateus.',
    crencas: 'Não exige um credo. As comunidades se unem por compromissos em comum, com o amor no centro, mais liberdade de pensamento, inclusão e justiça social.',
  },
  'mestres-ascensos-e-chama-violeta': {
    historia: 'A ideia nasce da teosofia. O nome "mestre ascenso" aparece em livro de Baird Spalding, em 1924, e foi popularizado por Guy Ballard, que assinava Godfré Ray King.',
    crencas: 'Os mestres teriam sido pessoas comuns em outras vidas, que cresceram até um estado elevado e hoje ajudam a humanidade. A chama violeta é usada em oração e visualização, com a ideia de transformar o que pesa.',
  },
  'registros-akashicos': {
    historia: 'O nome vem do sânscrito akasha, que fala de éter ou céu. A ideia ganhou forma na teosofia e na antroposofia. Não há evidência de que os registros existam.',
    crencas: 'Tudo o que já foi vivido, pensado e sentido estaria guardado num plano não físico, e algumas pessoas poderiam consultá-lo.',
  },
  apometria: {
    historia: 'Nasceu com o farmacêutico porto-riquenho Luiz Rodrigues, que vivia no Rio de Janeiro. Nos anos 1960, o médico José Lacerda de Azevedo a organizou no Hospital Espírita de Porto Alegre. É considerada pseudociência.',
    crencas: 'O corpo astral da pessoa seria levado a hospitais do mundo espiritual, onde espíritos cuidariam dela. Não substitui consulta nem tratamento.',
  },
  radionica: {
    historia: 'Começou com o médico americano Albert Abrams, por volta de 1909, que enriqueceu alugando aparelhos criados por ele. Estudos mostram que não funciona melhor do que placebo.',
    crencas: 'A doença mudaria uma frequência do corpo, e um aparelho poderia ler e equilibrar essa frequência. Não serve para descobrir nem tratar doença.',
  },
  'constelacao-familiar': {
    historia: 'Foi criada pelo alemão Bert Hellinger, com elementos da terapia familiar, da filosofia e do que ele viu entre os zulus. É um método sem comprovação, considerado pseudociência e bem diferente da psicoterapia.',
    crencas: 'Dores de gerações passadas, como mortes, guerras e separações, continuariam agindo em quem veio depois. Numa sessão, pessoas representam a família para que esse nó apareça. Pode mexer muito com quem participa.',
  },
  'florais-e-aromaterapia': {
    historia: 'Os florais foram criados pelo médico inglês Edward Bach, nas primeiras décadas do século XX. O uso de óleos perfumados é bem mais antigo: Dioscórides já escrevia sobre eles no século I.',
    crencas: 'Nos florais, a flor passaria à água uma qualidade que ajuda a emoção. Na aromaterapia, o cheiro favoreceria o bem-estar. Estudos não mostram efeito dos florais além do placebo. Óleo essencial não se bebe.',
  },
};
