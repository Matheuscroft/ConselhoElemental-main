/**
 * A geomancia por dentro (ADR-031, seção 43): o que cada uma das 16 figuras diz, como perguntar, o que cada lugar do escudo responde, os
 * parentes pelo mundo e a história. O sentido, o planeta e se a figura fica ou passa vêm das fontes; a vida real, as perguntas e os gestos
 * são do app. É convite à reflexão: não prevê e não dá pontos. Puro.
 */
import type { FiguraDaTerra } from '@/lib/oraculo/figuras-da-terra';
import type { CenaDeSala } from './salas';
import type { Atalho } from './tipos';

export interface FichaDaFigura {
  /** O que os pontos parecem. */ imagem: string; diz: string; naVida: string; /** O que os antigos achavam bom ou ruim com ela. */ boaPara: string; observe: string; gestos: readonly string[]; cuidado?: string;
  planeta: string; /** As estáveis demoram e duram; as móveis chegam e passam. */ fica: boolean;
}
const FICHAS_DAS_FIGURAS: Readonly<Record<string, FichaDaFigura>> = {
  caminho: { imagem: 'Uma estrada vista do alto, um ponto depois do outro.', planeta: 'Lua que diminui', fica: false,
    diz: 'Tudo está em movimento. Nada fica como estava.', naVida: 'Mudança de casa, viagem, uma fase entre duas coisas. É a figura em que os quatro elementos estão acesos.',
    boaPara: 'Boa para viajar e para mudar. Fraca para quem quer que tudo fique igual.', observe: 'O que em mim já saiu do lugar, mesmo que eu ainda não tenha dito?',
    gestos: ['Dar o primeiro passo pequeno de uma mudança', 'Fazer um caminho diferente para casa', 'Andar dez minutos sem celular'] },
  povo: { imagem: 'Gente reunida numa praça, vista do alto.', planeta: 'Lua que cresce', fica: true,
    diz: 'Muita gente, e nenhuma direção própria. Ela reflete o que está em volta.', naVida: 'Família, grupo, plateia, internet. Com boa companhia, ajuda. Com má companhia, arrasta.',
    boaPara: 'Boa ao lado de figura boa, ruim ao lado de figura ruim.', observe: 'Essa vontade é minha ou é do grupo?',
    gestos: ['Perguntar a opinião de uma pessoa de confiança', 'Ficar uma tarde sem redes sociais', 'Encontrar alguém que me faz bem'] },
  menino: { imagem: 'Uma espada apontada.', planeta: 'Marte', fica: false,
    diz: 'Vai primeiro e pensa depois. Tem coragem de sobra.', naVida: 'A mensagem mandada no calor da hora. E também a primeira pessoa a levantar a mão quando ninguém quer ir.',
    boaPara: 'Boa para disputa e para namoro. Nas outras coisas, pede freio.', observe: 'Onde eu preciso de coragem, e onde eu preciso de um minuto antes?',
    gestos: ['Contar até dez antes de responder', 'Começar aquilo que eu venho adiando', 'Gastar energia num exercício'] },
  menina: { imagem: 'Um espelho de mão, ou uma moça de braços abertos.', planeta: 'Vênus', fica: true,
    diz: 'Beleza, gentileza e acordo. Conquista sem empurrar.', naVida: 'O jeito de falar que abre uma porta. A casa arrumada para receber.',
    boaPara: 'Boa para quase tudo, e mais para amor e beleza. Mas ela espera: alguém precisa agir.', observe: 'Onde a gentileza me levaria mais longe que a força?',
    gestos: ['Elogiar alguém com um detalhe verdadeiro', 'Arrumar um canto só para ficar bonito', 'Fazer as pazes com uma mensagem curta'] },
  branco: { imagem: 'Uma taça de pé.', planeta: 'Mercúrio', fica: true,
    diz: 'Calma, clareza e plano. A cabeça fria que enxerga.', naVida: 'A noite de sono antes da resposta. A lista feita antes da compra.',
    boaPara: 'Boa para começos e para o que pede plano. Sozinha é fraca, e melhora com boa companhia.', observe: 'O que eu veria se não tivesse pressa?',
    gestos: ['Dormir antes de decidir', 'Escrever os prós e os contras', 'Beber água e ficar cinco minutos em silêncio'] },
  vermelho: { imagem: 'Uma taça virada.', planeta: 'Marte', fica: false,
    diz: 'Paixão, raiva e fogo. O que ferve e pode transbordar.', naVida: 'A discussão que cresce por mensagem. O desejo que não deixa pensar.',
    boaPara: 'Ruim para quase tudo, diziam. O bom vira mau e o mau vira bom.', observe: 'O que está fervendo em mim, e quem pode se queimar?',
    cuidado: 'Alguns antigos paravam a leitura quando ela saía primeiro. Se você está com raiva agora, parar e voltar outro dia é um bom conselho.',
    gestos: ['Adiar para amanhã uma conversa difícil', 'Escrever a raiva num papel e não enviar', 'Lavar o rosto com água fria'] },
  alegria: { imagem: 'Um arco, uma fonte que sobe, um arco-íris.', planeta: 'Júpiter', fica: false,
    diz: 'O ânimo sobe. É leve, e aparece logo.', naVida: 'A notícia boa, a risada que quebra o gelo, a vontade de sair da cama.',
    boaPara: 'Boa para quase tudo, e mais para o que é rápido.', observe: 'O que me deu alegria esta semana, mesmo pequeno?',
    gestos: ['Contar uma coisa boa do dia a alguém', 'Ouvir uma música e cantar junto', 'Marcar algo divertido na semana'] },
  tristeza: { imagem: 'Uma estaca fincada no chão, ou um arco quebrado.', planeta: 'Saturno', fica: true,
    diz: 'Algo desce e pesa. O que desce também firma.', naVida: 'O luto, o cansaço, o domingo cinza. E o alicerce de uma casa, que se cava para baixo.',
    boaPara: 'Ruim para quase tudo. Boa para construir, plantar e firmar.', observe: 'O que este peso está me pedindo para firmar?',
    cuidado: 'Se a tristeza dura semanas ou tira a vontade de viver, procure ajuda. No Brasil, o CVV atende no 188, dia e noite.',
    gestos: ['Contar a alguém que eu não estou bem', 'Mexer na terra ou cuidar de uma planta', 'Fazer só uma coisa, e devagar'] },
  entrada: { imagem: 'A cabeça de um dragão no céu. É também uma porta que abre.', planeta: 'Nó norte da Lua, com Júpiter e Vênus', fica: true,
    diz: 'Uma porta abre. É hora de começar.', naVida: 'O primeiro dia no emprego, a matrícula, o primeiro encontro.',
    boaPara: 'Boa para começar. No resto, segue a companhia que tiver.', observe: 'O que está pronto para começar, mesmo sem estar perfeito?',
    gestos: ['Fazer hoje a primeira parte, por dez minutos', 'Dizer sim a um convite', 'Separar o material de um projeto novo'] },
  saida: { imagem: 'A cauda do dragão. É também uma porta de saída.', planeta: 'Nó sul da Lua, com Saturno e Marte', fica: false,
    diz: 'Algo chega ao fim. Sair também é um ato.', naVida: 'Pedir demissão, encerrar uma conta, parar de insistir.',
    boaPara: 'Ruim para quase tudo. Boa para terminar e completar.', observe: 'O que eu mantenho aberto só por medo de fechar?',
    cuidado: 'Ela também fazia alguns antigos pararem a leitura quando saía primeiro.',
    gestos: ['Cancelar algo que eu não uso mais', 'Encerrar uma tarefa que se arrasta', 'Doar três coisas paradas em casa'] },
  'fortuna-maior': { imagem: 'O que brota da terra e dá fruto no ar.', planeta: 'Sol', fica: true,
    diz: 'Força que vem de dentro. Começa difícil e dura.', naVida: 'O estudo de anos, a confiança construída, a saúde cuidada todo dia.',
    boaPara: 'Boa para tudo, e mais para o que pede tempo.', observe: 'O que eu já construí e esqueci de contar?',
    gestos: ['Fazer um pouco do que só dá resultado em um ano', 'Anotar três coisas que eu já consegui', 'Acordar cedo e ver o dia nascer'] },
  'fortuna-menor': { imagem: 'Raios de Sol que descem sobre a terra.', planeta: 'Sol', fica: false,
    diz: 'Dá certo rápido, e com ajuda. Não fica para sempre.', naVida: 'A carona, a indicação de um amigo, a promoção que acaba hoje.',
    boaPara: 'Boa para o que se resolve logo. Fraca para o que precisa durar.', observe: 'Que ajuda está à mão hoje, e eu ainda não aceitei?',
    gestos: ['Pedir ajuda em uma coisa concreta', 'Resolver hoje o que leva cinco minutos', 'Agradecer a quem me abriu uma porta'] },
  ganho: { imagem: 'Duas taças de pé, prontas para encher.', planeta: 'Júpiter', fica: true,
    diz: 'Algo chega às suas mãos e fica.', naVida: 'Aprender, juntar, receber. Vale para dinheiro, amizade e conhecimento.',
    boaPara: 'Boa para quase tudo. Ruim só para quem quer se livrar de algo.', observe: 'O que eu já tenho e ainda não recebi de verdade?',
    gestos: ['Guardar um valor pequeno hoje', 'Aceitar um elogio sem me diminuir', 'Aprender uma coisa nova em quinze minutos'] },
  perda: { imagem: 'Duas taças viradas, de onde tudo escorre.', planeta: 'Vênus', fica: false,
    diz: 'Algo escapa das mãos.', naVida: 'O guarda-chuva esquecido, o gasto sem ver. E também o coração, que só ama quando se entrega.',
    boaPara: 'Ruim para guardar. Boa para o amor e para o que você quer mesmo perder.', observe: 'O que eu seguro com tanta força que já dói?',
    gestos: ['Apagar fotos e arquivos que não servem', 'Olhar os gastos da semana', 'Desculpar uma coisa pequena'] },
  prisao: { imagem: 'Uma cela, um cercado, o elo de uma corrente.', planeta: 'Saturno', fica: true,
    diz: 'Um limite. Ele prende, e também protege.', naVida: 'O prazo, a regra, a rotina que aperta. E a cerca que guarda a horta.',
    boaPara: 'Ruim para o que precisa andar. Boa para segurança e firmeza.', observe: 'Esta parede me prende ou me protege?',
    gestos: ['Dizer um não com calma', 'Trancar uma hora só para uma tarefa', 'Definir a hora de parar de trabalhar'] },
  uniao: { imagem: 'Uma encruzilhada, ou duas figuras que se tocam.', planeta: 'Mercúrio', fica: false,
    diz: 'Coisas se encontram. O que estava solto pode se juntar.', naVida: 'A reunião, o contrato, o reencontro. Uma conversa que muda o rumo das duas pessoas.',
    boaPara: 'Boa para juntar e para achar o que se perdeu. No resto, depende de quem chega.', observe: 'Quem eu preciso encontrar para isso andar?',
    gestos: ['Marcar uma conversa que falta', 'Procurar um amigo que sumiu', 'Juntar duas ideias minhas numa só'] },
};
export const fichaDaFigura = (figura: Pick<FiguraDaTerra, 'id'>): FichaDaFigura => FICHAS_DAS_FIGURAS[figura.id];
export const desenhoDaFigura = (id: string) => `/compendio/geomancia/cenas/${id}.webp`;

/** Cada linha é um elemento, de cima para baixo. Um ponto é aceso; dois, em repouso. */
export const LINHAS_DA_FIGURA = [
  { elemento: 'Fogo', oQue: 'vontade' }, { elemento: 'Ar', oQue: 'conversa e ideia' }, { elemento: 'Água', oQue: 'sentimento' }, { elemento: 'Terra', oQue: 'corpo e coisa concreta' },
] as const;
export const FICA_OU_PASSA = { fica: 'Fica: demora a chegar e dura.', passa: 'Passa: chega rápido e vai embora.' } as const;

/** Os quatro lugares do escudo que respondem. */
export const LUGARES_DO_ESCUDO = [
  { id: 'direita', nome: 'O seu lado', texto: 'A testemunha da direita: você e o que já aconteceu.' },
  { id: 'esquerda', nome: 'O outro lado', texto: 'A testemunha da esquerda: a outra pessoa, ou o que vem pela frente.' },
  { id: 'juiz', nome: 'A resposta', texto: 'O juiz junta os dois lados.' },
  { id: 'reconciliador', nome: 'O que fica com você', texto: 'O reconciliador junta a resposta com a sua primeira figura.' },
] as const;
/** As dezesseis figuras, uma de cada, somam 96 pontos. Pedro de Abano comparava o escudo com esse número. */
export const ritmoDoEscudo = (total: number) => total === 96 ? 'O escudo tem 96 pontos, a medida exata: as coisas andam no tempo delas.' : total < 96 ? `O escudo tem ${total} pontos, menos que 96: os antigos liam como assunto que anda depressa.` : `O escudo tem ${total} pontos, mais que 96: os antigos liam como assunto que anda devagar.`;

export const COMO_PERGUNTAR_A_TERRA = {
  abertura: 'Uma pergunta por vez, sobre algo que está perto de você. Troque o "vai dar certo?" por algo que você possa fazer.',
  trocas: [
    { fechada: 'Vou passar na entrevista?', aberta: 'O que eu preciso levar para esta entrevista?', porque: 'A resposta vira preparo.' },
    { fechada: 'Essa pessoa gosta de mim?', aberta: 'Como eu estou nesta relação?', porque: 'Você só pode olhar o seu lado.' },
    { fechada: 'Mudo de cidade?', aberta: 'O que pesa mais nesta mudança?', porque: 'A escolha continua sua.' },
  ],
  regras: [
    { nome: 'Risque sem contar', texto: 'É isso que tira a sua mão do comando. Se contar, você escolhe.' },
    { nome: 'Uma vez só', texto: 'Repetir até sair a que você quer é responder sozinho. Volte ao assunto quando alguma coisa mudar.' },
    { nome: 'Repare no que sentiu', texto: 'Alívio ou aperto ao ver a figura já diz muito sobre o que você queria.' },
  ],
  cuidado: 'Não use para decidir sobre saúde, remédio, dinheiro ou segurança. Para isso, fale com quem entende do assunto.',
} as const;

const cena = (id: string, nome: string, tema: string, oQue: string, liga: string, vida: string, observe: string, gestos: readonly string[], extra: { cuidado?: string; atalho?: Atalho } = {}): CenaDeSala =>
  ({ id, nome, tema, linhas: [['O que é', oQue], ['O que tem a ver', liga], ['Na vida real', vida]], observe, gestos, ...extra });
/** As artes irmãs, e uma que só divide o nome. */
export const PARENTES_DA_GEOMANCIA: { id: string; nome: string; uma: string; abertura: string; cenas: readonly CenaDeSala[]; deOnde?: string } = {
  id: 'parentes', nome: 'Pelo mundo', uma: 'parente', abertura: 'A mesma ideia, par ou ímpar, aparece em lugares muito distantes. Alguns têm parentesco conhecido. Outros só se parecem.',
  cenas: [
    cena('areia', 'A ciência da areia', 'Norte da África e mundo árabe', 'Ilm al-raml, em árabe: riscar pontos na areia com o dedo ou uma vara e formar as figuras.', 'É a mãe da geomancia europeia. Os primeiros livros em latim, no século XII, foram traduzidos do árabe.', 'Riscar o chão enquanto se pensa é um jeito antigo de esvaziar a cabeça.', 'O que minha mão faz enquanto eu penso?', ['Rabiscar num papel por três minutos', 'Desenhar na areia ou na terra com o dedo', 'Pensar num problema enquanto caminho'], { cuidado: 'Entre muçulmanos há quem aceite e há quem proíba. Ibn Khaldun, no século XIV, escreveu contra.' }),
    cena('aparelho', 'A máquina de 1241', 'Um aparelho de latão', 'Uma placa com mostradores que giram e revelam desenhos de pontos. Foi feita por Muhammad ibn Khutlukh al-Mawsili, no Egito ou na Síria, e está no Museu Britânico.', 'Os mostradores faziam o papel dos riscos. É uma máquina de acaso, de quase oitocentos anos atrás.', 'O botão "Riscar por mim", nesta página, faz a mesma coisa.', 'O que eu entrego ao acaso para não ter que escolher?', ['Sortear a ordem de três tarefas chatas', 'Escolher o filme na moeda', 'Notar o que eu torci para sair']),
    cena('dante', 'Dante e Chaucer', 'A geomancia nos livros', 'No Purgatório, canto 19, Dante marca a hora: quando os geomantes veem a sua Fortuna maior no leste, antes do dia.', 'Em Chaucer, duas figuras feitas de estrelas brilham sobre a estátua de Marte: Puella e Rubeus, a Menina e o Vermelho.', 'Os dois citam sem explicar. Quem lia já conhecia as figuras, como hoje se conhece um signo.', 'Que símbolo de hoje todo mundo entende sem explicação?', ['Ler uma página de um livro antigo', 'Ver o céu antes de o Sol nascer', 'Contar uma história a alguém']),
    cena('sikidy', 'Sikidy', 'Madagascar', 'O adivinho dispõe sementes, uma ou duas em cada casa, e calcula as outras colunas a partir das quatro primeiras.', 'Vem da geomancia trazida por comerciantes árabes, há séculos, e usa a mesma conta. Os sentidos são do lugar.', 'Antes de ler, o adivinho confere se a conta fecha. Se errou, refaz.', 'O que eu deveria conferir antes de concluir?', ['Conferir uma conta que eu fiz com pressa', 'Pedir a alguém para revisar meu texto', 'Separar grãos com calma'], { cuidado: 'É um saber vivo. Aprende-se com o adivinho de lá, e não aqui.' }),
    cena('ifa', 'Ifá', 'Povo iorubá, e daí a Cuba e ao Brasil', 'O sistema de Orunmilá, com 256 sinais e um enorme conjunto de versos que o sacerdote guarda na memória. A Unesco o reconhece como patrimônio.', 'Também junta marcas simples e duplas, em dezesseis sinais principais. Há quem estude um parentesco com a areia. Para a tradição, veio de Orunmilá.', 'A resposta vem num verso, com história e conselho. O valor está em quem sabe contar.', 'Quem, na minha vida, sabe a história certa para cada hora?', ['Ouvir uma história de alguém mais velho', 'Anotar um conselho que eu recebi', 'Aprender um provérbio e a origem dele'], { cuidado: 'É religião viva, com iniciação. As figuras desta página não servem para ler Ifá.' }),
    cena('iching-primo', 'I Ching', 'China', 'O livro das mutações: seis linhas, inteiras ou partidas, formam 64 hexagramas.', 'Também é feito de par e ímpar. Não se conhece ligação entre os dois: pode ser a mesma ideia, duas vezes.', 'A conta é parecida com a dos computadores, feita só de dois sinais.', 'O que na minha vida é sim ou não, e eu complico?', ['Decidir uma coisa simples em um minuto', 'Reduzir uma dúvida a duas opções', 'Ler um hexagrama e comparar'], { atalho: { rotulo: 'O I Ching por dentro', para: '/altar?iching=' } }),
    cena('feng-shui-nome', 'Feng shui não é isto', 'O mesmo nome, outra coisa', 'No século XIX, missionários chamaram o feng shui de "geomancia", e o nome pegou em inglês.', 'Só o nome. O feng shui olha a casa e o terreno. A geomancia faz uma pergunta e lê pontos.', 'Se um livro em inglês diz "geomancy", confira de qual das duas ele fala.', 'Que palavra eu uso sem saber de onde veio?', ['Procurar a origem de uma palavra', 'Conferir a fonte antes de repassar', 'Arrumar a entrada da casa'], { atalho: { rotulo: 'O feng shui por dentro', para: '/altar?fengshui=' } }),
  ],
  deOnde: 'É um resumo em linguagem simples. Falta a leitura de quem estuda ou pratica.',
};
/** Duas cenas já existem em outras páginas. */
export const desenhoDoParente = (id: string) => id === 'iching-primo' ? '/compendio/iching/cenas/quadro.webp' : id === 'feng-shui-nome' ? '/compendio/fengshui/cenas/casa.webp' : desenhoDaFigura(id);

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DA_GEOMANCIA = {
  abertura: 'Pergunte, risque pontos na areia sem contar e veja que figura aparece. São dezesseis, e dá para ler uma agora.',
  bandeja: 'Um ponto ou dois, em quatro linhas: só há dezesseis jeitos. Toque numa figura para conhecer.',
  tirar: 'Pense na pergunta e risque cada faixa, tocando ou arrastando, sem contar. O app tira os pontos de dois em dois e mostra o que sobra.',
  linhas: 'Um ponto é o elemento aceso. Dois, em repouso.',
  parentes: 'Vire de ponta-cabeça ou troque um por dois, e ela vira outra.',
  juntar: 'Ponto com ponto dá dois. Um com dois dá um. Dois com dois, dois. Assim, duas figuras geram uma terceira, e o escudo inteiro nasce de quatro.',
  juntarUso: 'Escolha uma para cada pessoa, plano ou lado da dúvida. A terceira é o que nasce entre os dois.',
  curioso: 'O Povo deixa a outra como está. O Caminho troca tudo pelo contrário.',
  oito: 'O juiz só pode ser uma de oito: Caminho, Povo, Fortuna maior, Fortuna menor, Ganho, Perda, Prisão ou União. Se der outra, a conta está errada.',
  historia: [
    { nome: 'De onde vem', texto: 'Do mundo árabe e do norte da África, onde se chama ciência da areia. O começo exato não se sabe, e há quem aponte uma origem africana mais antiga.' },
    { nome: 'A lenda', texto: 'Um texto árabe conta que o anjo Gabriel ensinou as figuras ao profeta Idris, que muitos ligam a Hermes. É lenda, e ajudou a dar respeito à arte.' },
    { nome: 'Na Europa', texto: 'Chegou no século XII, em traduções de gente como Hugo de Santalla e Gerardo de Cremona. Cornélio Agripa e Christophe de Cattan escreveram sobre ela no século XVI.' },
    { nome: 'Arte proibida', texto: 'Em 1456, Johannes Hartlieb a listou entre as sete artes proibidas. Mesmo assim, seguiu em uso até o século XVII.' },
    { nome: 'A volta', texto: 'No fim do século XIX, a ordem Golden Dawn a trouxe de volta, numa versão mais curta. Em 2025, as dezesseis figuras entraram no Unicode, a lista de sinais que os computadores usam.' },
  ],
  deOnde: 'Os nomes, os planetas e os sentidos vêm das fontes. Os autores não concordam em tudo, e menos ainda no signo e no elemento de cada figura, que por isso não aparecem. A vida real, as perguntas e os gestos são do app, em rascunho, à espera de Matheus. Ler não vale pontos.',
  fontes: [
    wiki('As figuras da geomancia', 'Geomantic_figures'), wiki('Geomancia', 'Geomancy'), wiki('A geomancia árabe, o escudo e Dante', 'Arabic_geomancy'), wiki('Sikidy', 'Sikidy'), wiki('Ifá', 'If%C3%A1'),
    { nome: 'Ifá na lista da Unesco', url: 'https://ich.unesco.org/en/RL/ifa-divination-system-00146' }, { nome: 'Chaucer, Os contos da Cantuária (texto inteiro)', url: 'https://www.gutenberg.org/ebooks/2383' },
    { nome: 'O método, passo a passo', url: 'https://serenapowers.com/geomancy.html' },
  ],
} as const;
