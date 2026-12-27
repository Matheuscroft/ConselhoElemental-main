/**
 * O céu dos povos daqui (ADR-031, seção 69; Matheus, 27/12/2026): a primeira das páginas dos povos indígenas do Brasil.
 * Tudo aqui diz de que povo é e quem contou. Só entra o céu do dia a dia: o dos espíritos é dos pajés, e fica de fora de propósito.
 * Nada daqui dá pontos nem fica guardado. Falta a leitura de alguém de cada povo.
 */
import type { FiguraId } from './ceu-figuras';

const AFONSO = 'https://www.mat.uc.pt/mpt2013/files/tupi_guarani_GA.pdf', RELEA = 'https://relea.ufscar.br/index.php/relea/article/download/751/606', DESANA = 'https://revistacienciaecultura.org.br/?artigos=chuvas-e-constelacoes', TUKANO = 'https://pib.socioambiental.org/pt/Astronomia_tukano', KAINGANG = 'https://pib.socioambiental.org/pt/Povo:Kaingang', MBYA = 'https://pib.socioambiental.org/pt/Povo:Guarani_Mbya', KEREXU = 'https://acervo.socioambiental.org/acervo/noticias/fique-por-dentro-dos-mitos-e-usos-das-constelacoes-indigenas';

export interface FiguraDoCeu {
  id: FiguraId; nome: string; guarani: string;
  /** A quinzena em que ela já aparece inteira no começo da noite (0 a 23), e o que isso avisa. */ quinzena: number; aviso: string; sul: string; norte: string;
  historia: string; quem: string; procure: string;
  /** As estrelas com nome: que parte do corpo são, e onde estão no céu. */ marcos: readonly { nome: string; parte: string; hora: number; grau: number }[];
  gestos: readonly string[];
}
export const FIGURAS: readonly FiguraDoCeu[] = [
  { id: 'homem-velho', nome: 'O Homem Velho', guarani: "Tuya'i", quinzena: 23, aviso: 'Fim de dezembro', sul: 'Começa o verão.', norte: 'Começam as chuvas.',
    historia: 'Um homem era casado com uma mulher bem mais nova, que se encantou pelo irmão dele. Para ficar com o cunhado, ela cortou a perna do marido, e ele morreu. Os deuses tiveram pena e o puseram no céu, de cocar e apoiado num bastão.',
    quem: 'Mito guarani, contado por Germano Afonso. Em 1612, os Tupinambás do Maranhão já mostravam essa figura a um padre francês.',
    procure: 'Ache as Três Marias: são o joelho da perna boa. De um lado delas brilha uma estrela avermelhada, a Betelgeuse. É onde a perna foi cortada.',
    marcos: [{ nome: 'Plêiades', parte: 'o penacho', hora: 3.79, grau: 24.1 }, { nome: 'Aldebaran', parte: 'a cabeça', hora: 4.599, grau: 16.51 }, { nome: 'Betelgeuse', parte: 'a perna cortada', hora: 5.919, grau: 7.41 }, { nome: 'Três Marias', parte: 'o joelho', hora: 5.604, grau: -1.2 }, { nome: 'Saiph', parte: 'o pé', hora: 5.796, grau: -9.67 }],
    gestos: ['Achar as Três Marias no céu hoje', 'Ligar para alguém mais velho da família', 'Mostrar o Homem Velho a uma criança'] },
  { id: 'veado', nome: 'O Veado', guarani: 'Guaxu', quinzena: 5, aviso: 'Fim de março', sul: 'O calor vai virando frio.', norte: 'A chuva vai virando seca.',
    historia: 'Ele carregava Nhanderu, o pai criador, nos chifres, e é nos chifres que mora o seu poder. Tinha tanto amor e tanta humildade que ficou nos dois lugares: na Terra, como bicho, e no céu, como estrelas.',
    quem: 'Contam Geraldo Moreira e Wanderley Moreira, autores guaranis, num trabalho de 2015.',
    procure: 'Ache o Cruzeiro do Sul: é a parte de trás e a cauda. Há outra cruz perto, maior e mais fraca, a Falsa Cruz. O pescoço começa ali.',
    marcos: [{ nome: 'Gama da Vela', parte: 'o focinho', hora: 8.159, grau: -47.34 }, { nome: 'Lambda da Vela', parte: 'os chifres', hora: 9.133, grau: -43.43 }, { nome: 'Miaplacidus', parte: 'a pata da frente', hora: 9.22, grau: -69.72 }, { nome: 'Cruzeiro do Sul', parte: 'a cauda', hora: 12.62, grau: -58.6 }],
    gestos: ['Separar o cobertor antes do frio', 'Fazer uma gentileza sem contar a ninguém', 'Procurar o Cruzeiro e a Falsa Cruz'] },
  { id: 'ema', nome: 'A Ema', guarani: 'Guyra Nhandu', quinzena: 11, aviso: 'Fim de junho', sul: 'Começa o inverno.', norte: 'Começa a seca.',
    historia: 'A Ema quer comer dois ovos que estão perto do bico, e já engoliu outros dois, que descem pelo pescoço. O Cruzeiro do Sul segura a cabeça dela. Se ele soltar, ela bebe toda a água da Terra, e nós morremos de sede.',
    quem: 'Mito guarani. Kerexu Yxapyry, liderança Mbyá Guarani, a chama de pássaro da sabedoria: é por ela que se aprende o resto do céu.',
    procure: 'Longe das luzes da cidade, ache a mancha escura encostada no Cruzeiro: é a cabeça. As duas estrelas fortes ao lado são os ovos no pescoço. O corpo é a própria Via Láctea, com as manchas fazendo as penas.',
    marcos: [{ nome: 'Mancha escura', parte: 'a cabeça', hora: 12.85, grau: -63 }, { nome: 'Alfa e Beta da Mosca', parte: 'os ovos que ela quer', hora: 12.7, grau: -68.6 }, { nome: 'Alfa e Beta do Centauro', parte: 'os ovos engolidos', hora: 14.36, grau: -60.6 }, { nome: 'Cauda do Escorpião', parte: 'uma perna', hora: 17.4, grau: -41.5 }],
    gestos: ['Fechar a torneira ao escovar os dentes', 'Consertar um vazamento em casa', 'Ver a Via Láctea num lugar escuro'] },
  { id: 'anta', nome: 'A Anta do Norte', guarani: "Tapi'i", quinzena: 17, aviso: 'Fim de setembro', sul: 'O frio vai virando calor.', norte: 'A seca vai virando chuva.',
    historia: 'Ela anda dentro da Via Láctea, que é o caminho dela. É a figura de quem mora no norte: no sul, passa tão rente ao chão que quase ninguém vê.',
    quem: 'É conhecida sobretudo dos povos do norte do Brasil. Há outras Antas no céu, e por isso Germano Afonso chamou esta de Anta do Norte.',
    procure: 'No Norte ou no Nordeste, olhe para o lado norte. A estrela mais forte dali, a Deneb, é o focinho.',
    marcos: [{ nome: 'Deneb', parte: 'o focinho', hora: 20.69, grau: 45.28 }, { nome: 'Tau do Cisne', parte: 'as orelhas', hora: 21.246, grau: 38.05 }, { nome: 'Alderamin', parte: 'a pata da frente', hora: 21.31, grau: 62.59 }, { nome: 'Ruchbah', parte: 'a pata de trás', hora: 1.43, grau: 60.24 }],
    gestos: ['Caminhar sem pressa por um lugar com árvores', 'Plantar uma semente na lua minguante', 'Descobrir que bicho do mato vive perto de mim'] },
];
export const figuraDoCeu = (id: string | null | undefined) => FIGURAS.find(item => item.id === id);
/** A última figura que apareceu no começo da noite. */
export const figuraDaVez = (q: number) => FIGURAS[q >= 23 || q < 5 ? 0 : q < 11 ? 1 : q < 17 ? 2 : 3];

export interface PosicaoDaCruz { id: string; nome: string; /** O giro no desenho, em graus: 0 é a cruz em pé, para quem olha para o sul. */ gira: number; onde: string; texto: string }
export const CRUZ: readonly PosicaoDaCruz[] = [
  { id: 'outono', nome: 'Outono', gira: -90, onde: 'Deitada, do lado do leste', texto: 'Ela acaba de subir. O tempo velho começou.' },
  { id: 'inverno', nome: 'Inverno', gira: 0, onde: 'Em pé, no alto', texto: 'O braço maior aponta para o sul. Com ele à sua frente, o leste fica à esquerda, e o oeste, à direita.' },
  { id: 'primavera', nome: 'Primavera', gira: 90, onde: 'Deitada, do lado do oeste', texto: 'Ela vai descendo. O tempo novo chegou.' },
  { id: 'verao', nome: 'Verão', gira: 180, onde: 'De cabeça para baixo, sob o chão', texto: 'No começo da noite não dá para ver. Ela só volta depois da meia-noite.' },
];
export const posicaoDaCruz = (id: string | null | undefined) => CRUZ.find(item => item.id === id);

export interface HistoriaDoCeu { id: string; nome: string; quem: string; texto: string; noCeu: string; sinta: string; gestos: readonly string[] }
export const HISTORIAS: readonly HistoriaDoCeu[] = [
  { id: 'caminho-da-anta', nome: 'O Caminho da Anta', quem: 'Tupi-guarani', texto: "A faixa clara que atravessa a noite, a Via Láctea, é Tapi'i Rapé: a trilha por onde a anta passa. Para muitos, é também a morada dos deuses. Tudo o que vive na Terra tem o seu par lá em cima, e a Terra seria uma cópia imperfeita do céu.",
    noCeu: 'Perto da trilha há duas nuvenzinhas claras. A maior é o bebedouro da anta. A menor é o bebedouro do porco-do-mato. Os astrônomos as chamam de Nuvens de Magalhães.', sinta: 'Que caminho você faz todo dia sem olhar para cima?', gestos: ['Fazer um caminho conhecido olhando para cima', 'Apagar as luzes de casa e olhar o céu', 'Levar água para as plantas ou os bichos'] },
  { id: 'onca', nome: 'A Onça que corre atrás do Sol', quem: 'Tupi-guarani', texto: 'A onça Xivi persegue os irmãos Sol e Lua. Quando ela alcança um deles, vem o eclipse. As pessoas gritam e fazem barulho para espantá-la, porque o mundo acabaria se ela engolisse os dois.',
    noCeu: 'A cabeça dela aparece em dois lugares, em duas estrelas vermelhas: Antares e Aldebaran. As duas ficam no caminho por onde o Sol e a Lua passam, e é só ali que há eclipse. O mito guarda uma observação certa.', sinta: 'O que você espantaria se todo mundo fizesse barulho junto?', gestos: ['Chamar gente para resolver um problema comum', 'Cantar ou batucar por cinco minutos', 'Ver no calendário quando é o próximo eclipse'] },
  { id: 'mulher-da-lua', nome: 'A mulher da Lua', quem: 'Guaranis do sul e Tembés do norte', texto: 'Aqui a Lua é um rapaz, irmão mais novo do Sol. A mulher dele é Vênus, a estrela da tardinha: linda, vaidosa, que nunca envelhece. Ela só fica perto enquanto ele é novo. Quanto mais ele cresce, mais ela se afasta.',
    noCeu: 'Funciona quando Vênus brilha ao anoitecer. A lua fininha aparece ao lado dela, no oeste, e a cada noite está mais longe. Na lua cheia, os dois ficam em lados opostos. Dois povos que não têm contato contam a mesma história.', sinta: 'Quem ficou perto de você depois que a novidade passou?', gestos: ['Agradecer a quem ficou', 'Procurar a lua fininha depois da lua nova', 'Mandar mensagem a uma amizade antiga'] },
  { id: 'enxame', nome: 'O enxame de vespas', quem: 'Guaranis, Tembés e Tupinambás', texto: 'As Plêiades são Eixu, o vespeiro: um punhado de estrelas bem juntas. Elas somem por cerca de um mês. O dia em que voltam, antes de o Sol nascer, perto de 5 de junho, marcava o começo do ano.',
    noCeu: 'O mesmo sinal diz coisas diferentes conforme o lugar. Para os Tembés, no norte, a volta delas anuncia a chuva. Para os Guaranis, no sul, anuncia o inverno.', sinta: 'Se o seu ano começasse num sinal da natureza, qual seria?', gestos: ['Contar quantas estrelas vejo nas Plêiades', 'Escolher o sinal que começa o meu ano', 'Anotar quando choveu pela primeira vez no mês'] },
];
export const historiaDoCeu = (id: string | null | undefined) => HISTORIAS.find(item => item.id === id);

export type SinalDoRio = 'chuva' | 'peixe' | 'inseto' | 'roca' | 'festa';
export const SINAIS: Readonly<Record<SinalDoRio, string>> = { chuva: 'Chuva', peixe: 'Piracema', inseto: 'Insetos', roca: 'Roça', festa: 'Rito' };
export interface PassoDoRio { id: string; meses: string; nome: string; sinais: readonly SinalDoRio[]; texto: string }
/** O ano Desana, de `Chuvas e constelações`, de Berta Ribeiro e Tolamãn Kenhíri. Começa em outubro. */
export const RIO: readonly PassoDoRio[] = [
  { id: 'jararaca', meses: 'Outubro', nome: 'A jararaca', sinais: ['chuva', 'roca'], texto: 'O ano começa. A cobra desce no poente aos pedaços: a luz, a cabeça, o corpo, os ovos. Cada pedaço traz a sua chuva. É hora de derrubar a mata da roça nova.' },
  { id: 'rabo-da-jararaca', meses: 'Novembro e dezembro', nome: 'O rabo da jararaca', sinais: ['chuva', 'peixe', 'inseto'], texto: 'Com essa chuva vem a primeira piracema: os peixes sobem o rio para desovar. Os cupins de asa, os maniuaras, fazem a primeira revoada.' },
  { id: 'osso-de-tatu', meses: 'Janeiro', nome: 'O osso do tatu', sinais: ['chuva', 'roca'], texto: 'Chove, mas o peixe não sobe. Depois abre um tempo seco com nome de fruta, o verão do ingá. Dá para queimar a roça e consertar as armadilhas de pesca.' },
  { id: 'tatu', meses: 'Fevereiro e março', nome: 'O tatu', sinais: ['chuva', 'peixe'], texto: 'O corpo do tatu traz a segunda piracema. Logo vêm dois verões curtos, o da cucura e o da pupunha.' },
  { id: 'camarao', meses: 'Abril', nome: 'O camarão', sinais: ['chuva', 'peixe', 'inseto'], texto: 'Terceira piracema, e as saúvas voam. Se a chuva não vem, diz-se que a constelação se perdeu.' },
  { id: 'onca-do-rio', meses: 'Fim de abril', nome: 'A onça', sinais: ['chuva', 'peixe', 'inseto'], texto: 'Primeiro desce a barba, que fecha o tempo das piracemas. O corpo traz uma chuva longa e pesada, e o rabo, a última.' },
  { id: 'moquem', meses: 'Maio', nome: 'O moquém de peixe', sinais: ['chuva'], texto: 'É a grade de assar peixe. Junto dela, uma cuia com polpa de umari no seu suporte, que devem ser as Plêiades. São as chuvas mais fortes.' },
  { id: 'enxo', meses: 'Junho', nome: 'O enxó enfeitado', sinais: ['chuva', 'roca', 'festa'], texto: 'O enxó é a ferramenta de talhar madeira, aqui com penas. Vêm três dias de sol, e o milho plantado depois deles é o que vinga. É também o tempo de os rapazes virarem homens, quando as frutas do mato amadurecem.' },
  { id: 'lontra', meses: 'Julho e agosto', nome: 'A lontra, o passarinho e o caranguejo', sinais: ['inseto', 'roca'], texto: 'Tempo das larvas que se comem, cada uma na sua árvore. Em agosto se limpa o lugar da roça que vem.' },
  { id: 'garca', meses: 'Setembro', nome: 'A garça', sinais: ['chuva', 'inseto'], texto: 'A garça anuncia a última revoada dos maniuaras. Alguns dias de sol, e a jararaca volta. O ano recomeça.' },
];
export const passoDoRio = (id: string | null | undefined) => RIO.find(item => item.id === id);

export interface OutroCeu { id: string; povo: string; onde: string; frase: string; texto: string; para?: { rotulo: string; para: string }; fonte: string }
export const OUTROS: readonly OutroCeu[] = [
  { id: 'kaingang', povo: 'Kaingang', onde: 'Sul e São Paulo', frase: 'O Sol é Kamé, e a Lua é Kairu.', texto: 'Kamé e Kairu são os dois primeiros, de quem vieram as coisas, e as duas metades do povo. Tudo é de um ou do outro: o pinheiro é Kamé, e o cedro é Kairu. Quem é de uma metade se casa com quem é da outra. Uma metade precisa da outra.', para: { rotulo: 'Os opostos, em outros povos', para: '/altar?opostos=' }, fonte: KAINGANG },
  { id: 'tukano', povo: 'Tukano', onde: 'Alto Rio Negro, Amazonas', frase: 'O teto de palha é o céu.', texto: 'A maloca, a casa grande, é o mundo inteiro em tamanho pequeno. As estrelas também são gente, e cada constelação que se põe dá nome a uma cheia do rio. Uremirĩ José Azevedo ensinou esse céu na escola da comunidade, e o filho Dario seguiu com ele.', fonte: TUKANO },
  { id: 'guarani', povo: 'Guarani', onde: 'Sul, Sudeste e Centro-Oeste', frase: 'O ano tem dois tempos: o novo e o velho.', texto: 'Ara pyau é a primavera e o verão. Ara ymã é o outono e o inverno. O milho se planta na primeira lua minguante de agosto. Depois da colheita, com os temporais de verão, as crianças recebem o nome, que vem de uma das regiões do céu.', para: { rotulo: 'A ficha dos Guarani', para: '/altar?compendio=guarani' }, fonte: MBYA },
  { id: 'tupinamba', povo: 'Tupinambá', onde: 'Maranhão, 1612', frase: 'Poucos deles não conheciam as estrelas pelo nome.', texto: 'Foi o que escreveu o padre Claude d’Abbeville, que passou quatro meses com eles e anotou cerca de trinta. Eles já sabiam que a Lua puxa a maré, e que as mais altas vêm na lua cheia e na lua nova. Setenta e cinco anos depois, Newton explicou por quê.', para: { rotulo: 'A Lua de hoje', para: '/lua' }, fonte: AFONSO },
];
export const outroCeu = (id: string | null | undefined) => OUTROS.find(item => item.id === id);

export type LugarDoCeu = 'figuras' | 'cruz' | 'historias' | 'rio' | 'outros';
/** Em que parte da página mora cada endereço. */
export const lugarDoCeu = (id: string | null | undefined): LugarDoCeu | undefined => figuraDoCeu(id) ? 'figuras' : posicaoDaCruz(id) ? 'cruz' : historiaDoCeu(id) ? 'historias' : passoDoRio(id) ? 'rio' : outroCeu(id) ? 'outros' : undefined;

export const TEXTOS_DO_CEU = {
  abertura: 'Antes de haver calendário de papel aqui, já havia o céu. Ele dizia quando plantar, quando o peixe subia e quando a chuva vinha. Ainda diz, para quem sabe ler.',
  figuras: 'Este é o céu das oito da noite, como se você deitasse no chão e olhasse para cima. Mude a época ou toque numa figura. As estrelas estão nos lugares de verdade.',
  manchas: 'As figuras daqui não são só pontos ligados. Os Guaranis também veem bicho nas manchas claras e escuras da Via Láctea, e um pajé conhece mais de cem.',
  cruz: 'Curuxu, o Cruzeiro do Sul, gira em volta de um ponto do céu como um ponteiro. No começo da noite, o jeito dele diz a estação.',
  vara: 'E de dia? Uma vara fincada em pé no chão. A sombra mais curta marca o meio-dia, e o lugar onde o Sol nasce, medido por ela, marca as estações.',
  historias: 'O Sol é Kuaray. A Lua é Jaxy, o irmão mais novo. Em volta deles, muita coisa acontece.',
  rio: 'No alto Rio Negro, no Amazonas, a chuva leva o nome da constelação que está se pondo. Este é o ano do povo Desana, contado e desenhado por Tolamãn Kenhíri, que é de lá, com a antropóloga Berta Ribeiro.',
  rioConclui: 'Os vizinhos leem o mesmo céu de outro jeito: entre os Tukano, o camarão desce em fevereiro. Nenhum está errado. Cada um olha do seu trecho do rio.',
  outros: 'Hoje são centenas de povos no Brasil. Estes são quatro.',
  reserva: 'Germano Afonso conta que há dois céus. Um é de todos e serve para o dia a dia: é o desta página. O outro é o dos espíritos, que em geral só os pajés conhecem. Esse não está aqui, e não é nosso para mostrar.',
  vivos: 'Nada disto é passado. São povos vivos, com escola, livro, terra e luta. O melhor jeito de aprender é ler e ouvir quem é de lá.',
  deOnde: 'Os textos foram escritos a partir das fontes acima. Os desenhos são nossos, feitos em cima das estrelas que elas citam, e as fontes nem sempre concordam. Falta a leitura de alguém de cada povo. Se você é, conte o que está errado.',
  fontes: [
    { nome: 'Mitos e estações no céu tupi-guarani, de Germano Afonso', url: AFONSO }, { nome: 'As quatro constelações, estrela por estrela (revista de ensino de astronomia, 2024)', url: RELEA },
    { nome: 'A Ema, por Kerexu Yxapyry, Mbyá Guarani', url: KEREXU }, { nome: 'Chuvas e constelações, de Berta Ribeiro e Tolamãn Kenhíri, Desana', url: DESANA },
    { nome: 'Astronomia tukano, no Instituto Socioambiental', url: TUKANO }, { nome: 'Kaingang, no Instituto Socioambiental', url: KAINGANG }, { nome: 'Guarani Mbyá, no Instituto Socioambiental', url: MBYA },
  ],
} as const;
