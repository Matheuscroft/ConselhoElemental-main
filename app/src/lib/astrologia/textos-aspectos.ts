/**
 * Textos próprios dos aspectos entre Sol, Lua, Mercúrio, Vênus e Marte (ADR-013). Só os que existem no céu:
 * Mercúrio e Vênus nunca se afastam do Sol o bastante para sextil, quadratura, trígono ou oposição com ele, e
 * Mercúrio e Vênus entre si só chegam à conjunção e ao sextil. Sem "você", porque também aparecem no mapa de outra
 * pessoa. Em revisão.
 */
import type { TipoDeAspecto } from './aspectos';
import { ASPECTO_ENTRE_LENTOS } from './textos-aspectos-geracionais';
import { ASPECTO_DOS_PONTOS } from './textos-aspectos-pontos';
import { ASPECTO_COM_LENTOS } from './textos-aspectos-lentos';

export const ASPECTO_ENTRE_PESSOAIS: Readonly<Record<string, Partial<Record<TipoDeAspecto, string>>>> = {
  'sol-lua': {
    conjuncao: 'Vontade e emoção apontam para o mesmo lado. Há uma inteireza no jeito de ser, com menos conflito entre o que se quer e o que se sente. Vale lembrar que o outro nem sempre sente na mesma direção.',
    sextil: 'Vontade e emoção se entendem quando há um pequeno gesto para aproximá-las. O que se sente ajuda o que se quer. Vale dar nome ao sentimento antes de decidir.',
    quadratura: 'Vontade e emoção pedem coisas diferentes e se atritam. O que se quer nem sempre é o que acalma. Esse conflito move: vale ouvir os dois antes de escolher.',
    trigono: 'Vontade e emoção cooperam sem esforço. O que se é e o que se sente tendem a andar juntos, e isso dá estabilidade. Vale não deixar a facilidade virar acomodação.',
    oposicao: 'Vontade e emoção ficam em lados opostos, como numa gangorra: ora uma pesa, ora a outra. Com o contraste à vista, há mais consciência dele. Vale buscar o meio, e não alternar entre os extremos.',
  },
  'sol-mercurio': {
    conjuncao: 'O pensamento fica muito colado à identidade: o que se pensa e o que se é quase não se separam. Isso dá clareza de propósito. Vale ouvir ideias que não confirmam o que já se acredita.',
  },
  'sol-venus': {
    conjuncao: 'Identidade e afeto andam juntos: ser quem se é passa por gostar e ser querido. Há charme e vontade de harmonia. Vale não adaptar a própria vontade só para agradar.',
  },
  'sol-marte': {
    conjuncao: 'Vontade e ação se juntam: iniciativa forte, coragem e pouca paciência com a espera. A energia é abundante. Vale dosar a pressa e perceber quando a força atropela.',
    sextil: 'A ação sustenta a vontade quando há um pequeno impulso. Dá para agir com decisão sem brigar. Vale aproveitar a disposição para começar o que importa.',
    quadratura: 'Vontade e impulso podem se atropelar: irritação, competição, pressa. A tensão dá motor. Vale canalizá-la em movimento antes que vire briga.',
    trigono: 'A ação flui a serviço da vontade: coragem natural, disposição para começar e resistência. Vale usar essa energia com um propósito, e não só por hábito.',
    oposicao: 'Vontade e ação se enfrentam, e o conflito tende a aparecer nas relações, em quem desafia ou é desafiado. Vale reconhecer a própria combatividade, em vez de só vê-la no outro.',
  },
  'lua-mercurio': {
    conjuncao: 'Pensar e sentir se misturam: as ideias vêm carregadas de emoção, e a emoção procura palavras. A sensibilidade ao tom é grande. Vale separar o que foi pensado do que foi sentido.',
    sextil: 'Emoção e pensamento se ajudam quando há um gesto: nomear o que se sente, escrever, conversar. A escuta é um recurso. Vale usar essa ponte quando o humor oscilar.',
    quadratura: 'Cabeça e coração falam línguas diferentes. O que se pensa nem sempre combina com o que se sente, e a conversa pode sair carregada. Vale esperar a emoção baixar antes de explicar.',
    trigono: 'Pensar e sentir se entendem: fica fácil explicar o que se sente e perceber o que os outros sentem. A memória e a expressão colaboram. Vale usar esse dom para escutar também.',
    oposicao: 'Razão e emoção ficam em polos opostos, e uma costuma silenciar a outra. Há consciência da divisão. Vale dar voz às duas, em vez de escolher uma só.',
  },
  'lua-venus': {
    conjuncao: 'Emoção e afeto se fundem: carinho, gosto pelo conforto e sensibilidade para o que agrada. A ternura é visível. Vale cuidar para não buscar conforto onde cabe uma conversa franca.',
    sextil: 'Afeto e emoção se favorecem com pouco esforço: gentileza, bom gosto, jeito de acolher. Vale oferecer o carinho, em vez de esperar que venha.',
    quadratura: 'O que acalma e o que agrada podem divergir: desejo de afeto junto com receio de pedir ou de se prender. Vale dizer o que se precisa, em vez de esperar adivinhação.',
    trigono: 'Sentir e amar fluem juntos: delicadeza, capacidade de receber e de dar afeto, ambientes que harmonizam. Vale lembrar que o conforto também pode adiar conversas difíceis.',
    oposicao: 'A necessidade de segurança e o desejo de afeto puxam para lados diferentes, o que pode aparecer nas relações. Vale perceber o que pede o corpo e o que pede o coração, e conversar sobre os dois.',
  },
  'lua-marte': {
    conjuncao: 'Emoção e ação se acendem juntas: reações rápidas, vontade de agir pelo que se sente. A intensidade é grande. Vale dar um instante entre o sentimento e o gesto.',
    sextil: 'A emoção encontra caminho para a ação com pouco esforço: dá para agir pelo que se sente sem exagerar. Vale usar esse impulso para cuidar do que importa.',
    quadratura: 'Emoção e impulso se atritam: irritação, sensibilidade a críticas, reações maiores que o motivo. Vale mexer o corpo e falar do que incomodou antes que acumule.',
    trigono: 'Sentir e agir andam juntos, com coragem para defender o que importa e quem se ama. Vale lembrar que nem todo sentimento pede uma ação.',
    oposicao: 'A necessidade de acolhimento e a vontade de agir ficam em lados opostos: ora o recolhimento, ora o ímpeto. Vale conhecer o próprio ritmo e avisar quem convive.',
  },
  'mercurio-venus': {
    conjuncao: 'Palavra e afeto andam juntos: conversa agradável, gosto por ideias bonitas e jeito diplomático de dizer. Vale dizer também o que não agrada.',
    sextil: 'A fala é gentil e a gentileza é inteligente, quando há um gesto para juntá-las. Boa combinação para negociar e expressar carinho. Vale usar a palavra para aproximar, e não só para evitar conflito.',
  },
  'mercurio-marte': {
    conjuncao: 'Pensamento e ação juntos: raciocínio rápido, fala direta, vontade de debater. A mente é afiada. Vale medir o tom, para que a franqueza não vire dureza.',
    sextil: 'Ideias e iniciativa se ajudam: dá para decidir e falar com firmeza sem brigar. Vale transformar o plano em um primeiro passo concreto.',
    quadratura: 'Mente e impulso se atropelam: palavras que saem antes da hora, discussões, pressa em concluir. Vale reler antes de enviar e respirar antes de responder.',
    trigono: 'Pensar e agir fluem: decisão rápida, argumentos claros, coragem de dizer. Vale lembrar que ganhar a discussão nem sempre é o que importa.',
    oposicao: 'Pensamento e impulso ficam em polos opostos: discussões com outros ou dúvida entre pensar mais e agir logo. Vale ouvir o outro lado antes de defender o seu.',
  },
  'venus-marte': {
    conjuncao: 'Desejo e afeto se juntam: atração intensa, vontade de conquistar e de ser conquistado. Há paixão. Vale combinar o impulso com cuidado pelo outro.',
    sextil: 'Afeto e desejo se entendem com facilidade quando há um gesto: flerte, cooperação, energia criativa. Vale tomar a iniciativa de aproximar.',
    quadratura: 'Afeto e desejo disputam espaço: o que se quer nem sempre é o que se ama, e a tensão aparece nas relações. Vale dizer o que se deseja, com clareza e respeito.',
    trigono: 'Afeto e desejo caminham juntos: atração natural, energia a serviço do prazer e da criação. Vale cultivar o vínculo além da atração.',
    oposicao: 'A necessidade de harmonia e a vontade de se impor ficam em lados opostos nas relações: ora ceder, ora competir. Vale combinar o que é de cada um.',
  },
};

/** O texto próprio do par, em qualquer ordem; nulo quando o par não tem (ficam os montados). */
export const textoProprioDoAspecto = (a: string, b: string, tipo: TipoDeAspecto): string | null =>
  ASPECTO_ENTRE_PESSOAIS[`${a}-${b}`]?.[tipo] ?? ASPECTO_ENTRE_PESSOAIS[`${b}-${a}`]?.[tipo] ??
  ASPECTO_COM_LENTOS[`${a}-${b}`]?.[tipo] ?? ASPECTO_COM_LENTOS[`${b}-${a}`]?.[tipo] ??
  ASPECTO_ENTRE_LENTOS[`${a}-${b}`]?.[tipo] ?? ASPECTO_ENTRE_LENTOS[`${b}-${a}`]?.[tipo] ??
  ASPECTO_DOS_PONTOS[`${a}-${b}`]?.[tipo] ?? ASPECTO_DOS_PONTOS[`${b}-${a}`]?.[tipo] ?? null;
