/**
 * O Egito por dentro (Matheus, 25/12/2026; ADR-031, seção 27): as doze horas da noite, a balança do coração e as 42 declarações, as partes
 * da pessoa, doze deuses, o ano de 365 dias, os amuletos, o nome no cartucho, as contas da tradição e a história. O que é da tradição sai
 * das fontes do fim do arquivo. "Na vida real", perguntas e gestos são do app, em rascunho. Não muda pontos. Puro.
 */
import type { Atalho, Cena } from './tipos';

export type HoraId = 'poente' | 'campos' | 'aguas' | 'areia' | 'caverna' | 'encontro' | 'serpente' | 'portas' | 'remos' | 'afogados' | 'brasas' | 'aurora';
/** Uma hora da viagem do Sol por baixo da terra. `x` e `y` em por cento do desenho `noite`. */
export interface Hora extends Pick<Cena, 'nome' | 'tema' | 'observe' | 'gestos' | 'cuidado'> { id: HoraId; /** Cabe no desenho. */ rotulo: string; x: number; y: number; oQueE: string; naVida: string; atalho: Atalho }
/** Na ordem do Amduat, "o que há no mundo de baixo". */
export const HORAS: readonly Hora[] = [
  { id: 'poente', rotulo: 'Poente', nome: 'O poente', tema: 'O Sol entra na noite', x: 20, y: 36,
    oQueE: 'A barca de Rá passa pelo horizonte do oeste. Maat vai na frente, duas vezes: a ordem entra junto na escuridão.',
    naVida: 'Fechar o dia é uma passagem, e quase ninguém faz. O trabalho entra na cama com a gente.', observe: 'O que você carrega para dentro da noite sem precisar?',
    gestos: ['Escrever o que ficou para amanhã', 'Guardar o trabalho e apagar a luz da mesa', 'Olhar o fim da tarde por dois minutos'], atalho: { rotulo: 'Repouso', para: '/repouso' } },
  { id: 'campos', rotulo: 'Campos', nome: 'Os campos', tema: 'Água, grão e fartura', x: 40, y: 36,
    oQueE: 'A barca navega por Wernes, uma região de água e lavoura. Seres com espigas cuidam da colheita.',
    naVida: 'A parte difícil ainda não chegou. É a hora de comer bem e separar mantimento.', observe: 'O que sustenta você quando a coisa aperta?',
    gestos: ['Deixar pronta uma refeição de amanhã', 'Beber um copo de água', 'Agradecer a quem cozinha para você'], atalho: { rotulo: 'Caldeirão', para: '/caldeirao' } },
  { id: 'aguas', rotulo: 'Águas', nome: 'As águas de Osíris', tema: 'O rio que vem de baixo', x: 60, y: 36,
    oQueE: 'O rio agora é de Osíris, o deus que morreu e deu vida à terra. Para os egípcios, o Nilo nascia no mundo de baixo.',
    naVida: 'O que você faz bem hoje costuma nascer de algo que doeu. A nascente fica escondida.', observe: 'Que força sua veio de um tempo ruim?',
    gestos: ['Escrever três coisas que você aprendeu na dificuldade', 'Regar uma planta', 'Tomar um banho sem pressa'], atalho: { rotulo: 'Meu diário', para: '/diario' } },
  { id: 'areia', rotulo: 'Areia', nome: 'A areia', tema: 'O deserto de Sokar', x: 80, y: 36,
    oQueE: 'A água acaba. No escuro total, Rá não enxerga e se guia pela própria voz. A barca vira uma serpente e desliza na areia.',
    naVida: 'Quando o jeito de sempre não serve, muda o veículo, e não o destino.', observe: 'O que parou de funcionar e você continua empurrando?',
    gestos: ['Fazer uma tarefa de um jeito diferente', 'Falar em voz alta o próximo passo', 'Pedir uma indicação do caminho'], atalho: { rotulo: 'Grandes Obras', para: '/grandes-obras' } },
  { id: 'caverna', rotulo: 'Gruta', nome: 'A caverna de Sokar', tema: 'O túmulo que guarda uma semente', x: 80, y: 58,
    oQueE: 'A passagem é estreita, e todos puxam a barca. Debaixo do monte de Osíris, um escaravelho já começa a sair.',
    naVida: 'No aperto, uma pessoa só não puxa a barca. E o novo aparece antes de o velho terminar.', observe: 'A quem você poderia dar uma ponta da corda?',
    gestos: ['Pedir ajuda em uma coisa só', 'Ajudar alguém por dez minutos', 'Plantar uma semente'], atalho: { rotulo: 'Laços', para: '/lacos' } },
  { id: 'encontro', rotulo: 'União', nome: 'O encontro', tema: 'O meio da noite', x: 60, y: 58,
    oQueE: 'A alma de Rá encontra o corpo, na forma de Osíris. Uma serpente, Mehen, faz um círculo em volta e protege. A luz volta a acender.',
    naVida: 'A cura acontece quando você para, e não quando corre. O sono fundo é assim.', observe: 'Onde você consegue se recolher sem ser interrompido?',
    gestos: ['Descansar vinte minutos sem tela', 'Dormir meia hora mais cedo', 'Pôr as mãos no peito por dez respirações'], atalho: { rotulo: 'Repouso', para: '/repouso' } },
  { id: 'serpente', rotulo: 'Apófis', nome: 'A serpente Apófis', tema: 'O caos bebe o rio', x: 40, y: 58,
    oQueE: 'Atraída pela luz nova, a serpente do caos engole a água para encalhar a barca. Ísis fala, e a barca anda sem rio.',
    naVida: 'O pior tropeço costuma vir logo depois da melhora. Não quer dizer que a melhora era falsa.', observe: 'O que costuma derrubar você quando tudo começa a dar certo?',
    gestos: ['Escrever o que fazer se a vontade de parar vier', 'Dizer uma frase firme em voz alta', 'Fazer a versão de cinco minutos'], atalho: { rotulo: 'Ciclos', para: '/ciclos' },
    cuidado: 'Se o caos for uma recaída, uma crise ou medo de se machucar, chame alguém agora. O CVV atende no 188, dia e noite.' },
  { id: 'portas', rotulo: 'Portas', nome: 'As cinco portas', tema: 'Abrir com a voz', x: 20, y: 58,
    oQueE: 'Cinco portas fechadas. Rá manda, e cada uma se abre. Lá dentro, tecem roupas novas para quem vai renascer.',
    naVida: 'Muita porta só está encostada. Falta alguém dizer com clareza o que quer.', observe: 'Que pedido você está adiando?',
    gestos: ['Mandar a mensagem que está no rascunho', 'Dizer com clareza o que você precisa', 'Separar uma roupa limpa para amanhã'], atalho: { rotulo: 'Encargos', para: '/rituais' } },
  { id: 'remos', rotulo: 'Remos', nome: 'Os doze remadores', tema: 'Pão, cerveja e braço', x: 20, y: 80,
    oQueE: 'Doze remadores puxam a barca para cima. No caminho, distribui-se pão e cerveja aos mortos.',
    naVida: 'Ninguém chega sozinho à margem. E quem rema precisa comer.', observe: 'Quem rema com você, sem aparecer?',
    gestos: ['Agradecer a alguém que ajuda em silêncio', 'Dividir uma tarefa de casa', 'Levar um lanche para alguém'], atalho: { rotulo: 'Laços', para: '/lacos' } },
  { id: 'afogados', rotulo: 'Margem', nome: 'Os afogados', tema: 'Ninguém fica para trás', x: 40, y: 80,
    oQueE: 'Hórus puxa para a margem quem morreu na água e não teve enterro. Também eles vão viver de novo.',
    naVida: 'Há perdas que não tiveram despedida. Ainda dá para fazer uma.', observe: 'De quem, ou do quê, você não se despediu?',
    gestos: ['Dizer em voz alta o nome de quem faz falta', 'Escrever uma carta que não será enviada', 'Procurar alguém que se afastou'], atalho: { rotulo: 'Meu diário', para: '/diario' },
    cuidado: 'Se a tristeza estiver grande demais, não fique só. O CVV atende no 188, dia e noite, de graça.' },
  { id: 'brasas', rotulo: 'Brasas', nome: 'As brasas', tema: 'Os olhos sarados', x: 60, y: 80,
    oQueE: 'Os olhos de Rá estão curados. Um disco vermelho brilha na proa, e o fogo consome os inimigos de Osíris.',
    naVida: 'Antes de recomeçar, alguma coisa precisa ficar na fogueira.', observe: 'O que você não quer levar para amanhã?',
    gestos: ['Rasgar um papel com o que já acabou', 'Jogar fora três coisas que não servem', 'Descansar os olhos por um minuto'], atalho: { rotulo: 'Morada', para: '/morada' } },
  { id: 'aurora', rotulo: 'Aurora', nome: 'A aurora', tema: 'O Sol nasce escaravelho', x: 80, y: 80,
    oQueE: 'Rá sai da noite como Khepri, o escaravelho, "o que vem a ser". Tudo volta a ser como na primeira manhã.',
    naVida: 'O dia novo não apaga a noite. Ele foi feito dentro dela.', observe: 'O que em você está começando, ainda pequeno?',
    gestos: ['Abrir a janela assim que levantar', 'Começar o dia sem o celular por dez minutos', 'Escolher uma coisa só para hoje'], atalho: { rotulo: 'O momento, no Altar', para: '/altar' } },
];

/** As 42 frases do papiro de Ani, resumidas em português a partir da tradução de Budge, em seis grupos do app. `n` é o lugar delas no papiro. */
export interface Declaracao { n: number; texto: string }
export const DECLARACOES: readonly { id: string; nome: string; itens: readonly Declaracao[] }[] = [
  { id: 'boca', nome: 'A boca', itens: [{ n: 8, texto: 'Não menti.' }, { n: 10, texto: 'Não roguei praga.' }, { n: 15, texto: 'Não enganei.' }, { n: 18, texto: 'Não caluniei.' }, { n: 32, texto: 'Não falei demais.' }, { n: 36, texto: 'Não levantei a voz.' }, { n: 37, texto: 'Não amaldiçoei o deus.' }] },
  { id: 'maos', nome: 'As mãos', itens: [{ n: 2, texto: 'Não roubei com violência.' }, { n: 3, texto: 'Não furtei.' }, { n: 5, texto: 'Não roubei grãos.' }, { n: 9, texto: 'Não levei a comida de ninguém.' }, { n: 16, texto: 'Não tomei terra cultivada.' }, { n: 35, texto: 'Não cortei a água do vizinho.' }, { n: 41, texto: 'Não tirei o pão da criança.' }] },
  { id: 'forca', nome: 'A força', itens: [{ n: 4, texto: 'Não matei.' }, { n: 14, texto: 'Não ataquei ninguém.' }, { n: 19, texto: 'Não me irritei sem motivo.' }, { n: 23, texto: 'Não aterrorizei ninguém.' }, { n: 25, texto: 'Não me enfureci.' }, { n: 28, texto: 'Não fui violento.' }, { n: 29, texto: 'Não aticei brigas.' }] },
  { id: 'casa', nome: 'A casa e a rua', itens: [{ n: 11, texto: 'Não traí.' }, { n: 12, texto: 'Não fiz ninguém chorar.' }, { n: 17, texto: 'Não escutei atrás da porta.' }, { n: 20, texto: 'Não seduzi a esposa de outro.' }, { n: 21, texto: 'Não seduzi as esposas dos outros.' }, { n: 31, texto: 'Não me meti na vida alheia.' }, { n: 33, texto: 'Não prejudiquei ninguém.' }] },
  { id: 'dentro', nome: 'Por dentro', itens: [{ n: 1, texto: 'Não fiz o mal.' }, { n: 13, texto: 'Não comi o meu coração.' }, { n: 22, texto: 'Não me manchei.' }, { n: 24, texto: 'Não passei por cima da lei.' }, { n: 26, texto: 'Não fechei os ouvidos à verdade.' }, { n: 30, texto: 'Não agi com pressa demais.' }, { n: 38, texto: 'Não fui arrogante.' }] },
  { id: 'sagrado', nome: 'O sagrado', itens: [{ n: 6, texto: 'Não desviei oferendas.' }, { n: 7, texto: 'Não roubei o que é do deus.' }, { n: 27, texto: 'Não blasfemei.' }, { n: 34, texto: 'Não fiz feitiço contra o rei.' }, { n: 39, texto: 'Não roubei o pão dos deuses.' }, { n: 40, texto: 'Não levei os bolos dos mortos.' }, { n: 42, texto: 'Não matei o gado do deus.' }] },
];

/** As que cabem num dia comum, para a balança. Cada uma tem um jeito pequeno de reparar. */
export const PESOS: readonly { n: number; texto: string; reparo: string }[] = [
  { n: 8, texto: 'Menti', reparo: 'Desfazer uma mentira pequena' }, { n: 12, texto: 'Magoei alguém', reparo: 'Pedir desculpas sem se explicar' },
  { n: 13, texto: 'Fiquei remoendo', reparo: 'Escrever o que está rodando na cabeça' }, { n: 19, texto: 'Descontei em quem não tinha culpa', reparo: 'Reconhecer que descontei na pessoa errada' },
  { n: 26, texto: 'Não quis ouvir uma verdade', reparo: 'Perguntar de novo e escutar até o fim' }, { n: 30, texto: 'Fiz com pressa demais', reparo: 'Fazer uma coisa de cada vez por uma hora' },
  { n: 31, texto: 'Cuidei da vida dos outros', reparo: 'Deixar um comentário sem fazer' }, { n: 32, texto: 'Falei demais', reparo: 'Escutar mais do que falar numa conversa' },
  { n: 36, texto: 'Levantei a voz', reparo: 'Voltar ao assunto com a voz baixa' }, { n: 38, texto: 'Fui arrogante', reparo: 'Elogiar o trabalho de outra pessoa' },
];
/** Quanto a balança pende para o lado do coração, em graus. Passa a pena em qualquer peso, e para de descer no quinto. */
export const inclinacao = (pesos: number) => Math.min(5, Math.max(0, pesos)) * 3.2;
export const leituraDaBalanca = (pesos: number): { nome: string; texto: string } => !pesos
  ? { nome: 'Em equilíbrio', texto: 'O coração e a pena pesam o mesmo. No papiro, quem passava era chamado de "verdadeiro de voz".' }
  : pesos < 4 ? { nome: 'Pesou um pouco', texto: 'É um dia de gente. Escolha um gesto para amanhã.' }
  : { nome: 'Pesou bastante', texto: 'Aqui não há monstro esperando. Ver o peso já é começar a soltar. Escolha um gesto só.' };
export const BALANCA = {
  abertura: 'No salão de Maat, Anúbis pesava o coração contra uma pena. Marque o que pesou hoje.',
  julgamento: 'Toth anotava o resultado, diante de Osíris e de 42 juízes. Se o coração pesasse mais, Ammit o comia: cabeça de crocodilo, peito de leão, traseiro de hipopótamo. Era a segunda morte, sem volta.',
  declaracoes: 'Diante de cada juiz, o morto dizia uma falta que não cometeu. A lista mudava de túmulo para túmulo. Esta é a do papiro de Ani, resumida.',
  coracao: '"Comer o coração" costuma ser lido como remoer por dentro. É uma tradução difícil, e não há acordo.',
  cuidado: 'Culpa que não passa também pode ser doença. Se ela não deixa você viver, procure o CAPS ou um profissional. O CVV atende no 188.',
} as const;

export type ParteId = 'ren' | 'ba' | 'ka' | 'ib' | 'khet' | 'shut' | 'akh';
export interface Parte { id: ParteId; nome: string; egipcio: string; x: number; y: number; texto: string; naVida: string }
/** O desenho `pessoa`. As posições batem com ele. */
export const PARTES: readonly Parte[] = [
  { id: 'akh', nome: 'O brilho', egipcio: 'akh', x: 50, y: 10, texto: 'O que a pessoa vira quando o ba e o ka se juntam depois da morte: um ser de luz, que podia ajudar os vivos ou perturbar.', naVida: 'Tem gente que já morreu e ainda clareia uma decisão sua.' },
  { id: 'ren', nome: 'O nome', egipcio: 'ren', x: 80, y: 22, texto: 'O nome fazia parte da pessoa. Apagar um nome da pedra era tentar apagar alguém da eternidade.', naVida: 'Aprender o nome de quem limpa, serve e atende é um jeito de dar lugar.' },
  { id: 'ba', nome: 'A alma que voa', egipcio: 'ba', x: 20, y: 24, texto: 'O que faz cada um ser único. É desenhado como um pássaro com cabeça de gente, que sai de dia e volta para o corpo à noite.', naVida: 'O seu jeito, aquele que os amigos imitam rindo.' },
  { id: 'ka', nome: 'A força de vida', egipcio: 'ka', x: 72, y: 46, texto: 'O sopro que separa o vivo do morto. O deus Khnum moldava a pessoa no torno, como um pote. O ka se sustenta com comida e bebida.', naVida: 'Comer, dormir e beber água é cuidar de algo sagrado.' },
  { id: 'ib', nome: 'O coração', egipcio: 'ib', x: 49, y: 50, texto: 'É ele que conta, no julgamento, o que a pessoa fez. Um amuleto de escaravelho ia no peito para que ele não falasse contra o dono.', naVida: 'O corpo guarda o que a boca não disse.' },
  { id: 'khet', nome: 'O corpo', egipcio: 'khet', x: 49, y: 72, texto: 'Sem o corpo, o resto não tinha para onde voltar. Por isso se guardavam as múmias.', naVida: 'O corpo é a casa. Não dá para mudar dele, então cuide.' },
  { id: 'shut', nome: 'A sombra', egipcio: 'shut', x: 22, y: 84, texto: 'Está sempre com a pessoa e carrega algo dela. Às vezes a sombra do morto sai do túmulo de dia.', naVida: 'O que você não gosta em si também anda com você. Dá para conhecer.' },
];

export interface Deus { id: string; nome: string; egipcio: string; objeto: string; quem: string; historia: string; naVida: string }
/** Doze entre centenas. Cada um pelo seu sinal. */
export const DEUSES: readonly Deus[] = [
  { id: 'ra', nome: 'Rá', egipcio: 'Ra', objeto: 'O disco com a serpente', quem: 'O Sol, a ordem e os reis.', historia: 'Atravessa o céu de dia e o mundo de baixo à noite. Conta-se que as pessoas nasceram das lágrimas dele.', naVida: 'Aparecer todo dia já é um poder.' },
  { id: 'isis', nome: 'Ísis', egipcio: 'Aset', objeto: 'O trono e as asas', quem: 'A maga, a mãe, a que protege.', historia: 'Procurou pelo Egito os pedaços de Osíris, juntou o corpo e o trouxe de volta o bastante para nascer Hórus.', naVida: 'Juntar os pedaços com paciência também é magia.' },
  { id: 'osiris', nome: 'Osíris', egipcio: 'Usir', objeto: 'O pilar, o cajado e o mangual', quem: 'O senhor dos mortos, da terra fértil e do que volta a nascer.', historia: 'O irmão, Set, o matou e o cortou. Ísis o refez, e ele passou a reinar no mundo de baixo.', naVida: 'Dá para voltar diferente, e ainda assim inteiro.' },
  { id: 'horus', nome: 'Hórus', egipcio: 'Heru', objeto: 'O olho', quem: 'O falcão, o céu e o rei vivo.', historia: 'Perdeu um olho lutando contra Set pelo trono do pai. Toth curou o olho, e ele virou sinal de proteção.', naVida: 'Uma ferida cuidada pode virar proteção para outros.' },
  { id: 'toth', nome: 'Toth', egipcio: 'Djehuti', objeto: 'A paleta de escriba e a Lua', quem: 'O íbis, a Lua, a escrita e o saber.', historia: 'Deu a escrita às pessoas, fez as pazes entre Hórus e Set e anota o resultado da balança.', naVida: 'Escrever o que aconteceu acalma mais de uma briga.' },
  { id: 'maat', nome: 'Maat', egipcio: 'Maat', objeto: 'A pena de avestruz', quem: 'A verdade, a justiça e a ordem do mundo.', historia: 'Não é só deusa: é a regra que segura as estrelas, as estações e o trato entre as pessoas. O contrário dela é isfet, o caos e a mentira.', naVida: 'Devolver o troco errado segura o mundo um pouquinho.' },
  { id: 'anubis', nome: 'Anúbis', egipcio: 'Anpu', objeto: 'O chacal na arca', quem: 'O que embalsama, guarda os túmulos e guia os mortos.', historia: 'Leva a pessoa ao salão e cuida da balança. É preto como a terra fértil do Nilo, cor de vida nova.', naVida: 'Fazer companhia a quem tem medo é um ofício.' },
  { id: 'hator', nome: 'Hator', egipcio: 'Hut-Heru', objeto: 'O sistro', quem: 'A música, a dança, o amor e a alegria.', historia: 'É também a face furiosa do olho de Rá. Para salvar as pessoas, os deuses tingiram cerveja de vermelho, e ela bebeu até se acalmar.', naVida: 'Festa também cura. Dance uma música inteira.' },
  { id: 'bastet', nome: 'Bastet', egipcio: 'Bast', objeto: 'A gata', quem: 'A proteção que ronrona.', historia: 'Começou como leoa e, com os séculos, virou gata. É vista como o lado doce de Sekhmet. A cidade dela era Bubástis.', naVida: 'Ser manso não é ser fraco: o gato sabe onde estão as unhas.' },
  { id: 'sekhmet', nome: 'Sekhmet', egipcio: 'Sekhmet', objeto: 'A leoa e o Sol', quem: 'A guerra e a medicina.', historia: 'A mesma deusa que mandava a doença era chamada para curar.', naVida: 'A raiva mostra onde dói. Depois, ela precisa de um trabalho.' },
  { id: 'set', nome: 'Set', egipcio: 'Sutekh', objeto: 'O cetro na areia', quem: 'O deserto, a tempestade e o estrangeiro.', historia: 'Matou o irmão. E também vai na proa da barca de Rá, porque é forte o bastante para enfrentar a serpente do caos.', naVida: 'O mesmo gênio que atrapalha pode proteger, se tiver lugar.' },
  { id: 'nut', nome: 'Nut', egipcio: 'Nut', objeto: 'O corpo de estrelas', quem: 'O céu.', historia: 'Curva-se sobre a terra, engole o Sol à tarde e dá à luz o dia. É mãe de Osíris, Ísis, Set e Néftis.', naVida: 'Olhe para cima antes de dormir.' },
];

/** O ano civil: 3 estações de 4 meses, 12 meses de 30 dias, 36 semanas de 10 dias e 5 dias de fora. */
export const ESTACOES_DO_NILO: readonly { id: string; nome: string; egipcio: string; texto: string; naVida: string }[] = [
  { id: 'cheia', nome: 'A cheia', egipcio: 'akhet', texto: 'O rio sobe, cobre os campos e deixa a lama preta. Não dá para plantar.', naVida: 'Tempo de receber. Nem toda pausa é atraso.' },
  { id: 'semente', nome: 'O emergir', egipcio: 'peret', texto: 'A água baixa, e a terra aparece. É a hora de semear.', naVida: 'Tempo de começar pequeno e cuidar todo dia.' },
  { id: 'colheita', nome: 'A colheita', egipcio: 'shemu', texto: 'O rio está no mais baixo. Colhe-se, conta-se e guarda-se.', naVida: 'Tempo de terminar, agradecer e guardar.' },
  { id: 'cinco', nome: 'Os cinco dias', egipcio: 'os que vêm por cima do ano', texto: 'Ficam fora dos meses. São os aniversários de Osíris, Hórus, Set, Ísis e Néftis.', naVida: 'Dias sem mês, entre um ano e outro. Bom lugar para um balanço.' },
];
export const MESES_COPTAS = ['Thout', 'Paopi', 'Hathor', 'Koiak', 'Tobi', 'Meshir', 'Paremhat', 'Parmouti', 'Pashons', 'Paoni', 'Epip', 'Mesori', 'Nesi'] as const;
const bissexto = (ano: number) => ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
/** O dia no calendário copta, que continua o egípcio e ainda é usado. Vale de 1900 a 2099: o ano começa em 11 de setembro, ou 12 antes de um bissexto. */
export function dataCopta(data: Date): { dia: number; mes: number; estacao: number; /** De 1 a 10, dentro da semana de dez dias. */ diaDaSemana: number } {
  const comeco = (ano: number) => Date.UTC(ano, 8, bissexto(ano + 1) ? 12 : 11), hoje = Date.UTC(data.getFullYear(), data.getMonth(), data.getDate());
  const inicio = hoje >= comeco(data.getFullYear()) ? comeco(data.getFullYear()) : comeco(data.getFullYear() - 1), passados = Math.round((hoje - inicio) / 86_400_000), mes = Math.floor(passados / 30), dia = passados % 30 + 1;
  return { dia, mes, estacao: Math.floor(mes / 4), diaDaSemana: (dia - 1) % 10 + 1 };
}

export type AmuletoId = 'ankh' | 'djed' | 'tyet' | 'escaravelho' | 'olho' | 'shen';
export const AMULETOS: readonly { id: AmuletoId; nome: string; diz: string; texto: string }[] = [
  { id: 'ankh', nome: 'Ankh', diz: 'Vida', texto: 'Os deuses o seguram e o oferecem ao rei. Os cristãos coptas o adotaram como uma forma da cruz.' },
  { id: 'djed', nome: 'Djed', diz: 'Firmeza', texto: 'Um pilar, lido como a coluna vertebral de Osíris.' },
  { id: 'tyet', nome: 'Tyet', diz: 'Proteção de Ísis', texto: 'O nó de Ísis, parecido com um ankh de braços caídos.' },
  { id: 'escaravelho', nome: 'Escaravelho', diz: 'Vir a ser', texto: 'O besouro que rola a sua bola lembrava o Sol da manhã. Também servia de selo.' },
  { id: 'olho', nome: 'Olho de Hórus', diz: 'Inteiro', texto: 'O nome, wedjat, quer dizer inteiro, sarado. Ia nas múmias, nos barcos e no pescoço.' },
  { id: 'shen', nome: 'Shen', diz: 'Eternidade', texto: 'Um laço de corda sem começo nem fim. Esticado em volta de um nome, vira o cartucho.' },
];

/** Os sinais de um som só, do jeito que os escribas usavam para nomes estrangeiros, com as aproximações de hoje para as letras que faltavam. */
const SINAIS: Readonly<Record<string, string>> = { a: '𓄿', b: '𓃀', d: '𓂧', e: '𓇋', f: '𓆑', g: '𓎼', h: '𓉔', i: '𓇋', j: '𓆓', k: '𓎡', l: '𓃭', m: '𓅓', n: '𓈖', o: '𓍯', p: '𓊪', q: '𓈎', r: '𓂋', s: '𓋴', t: '𓏏', u: '𓅱', x: '𓈙', y: '𓇌', z: '𓊃' };
const JUNTAS: Readonly<Record<string, string>> = { ch: 'x', sh: 'x', ph: 'f', th: 't', nh: 'ny', lh: 'ly', qu: 'k', ss: 's', rr: 'r', c: 'k', 'ç': 's', v: 'f', w: 'u' };
export const LIMITE_DO_NOME = 14;
/** O nome, som por som. O que não é letra some. */
export const nomeEmSinais = (nome: string): { sinal: string; som: string }[] => {
  const limpo = [...nome.toLowerCase().slice(0, LIMITE_DO_NOME)].map(letra => letra === 'ç' ? letra : letra.normalize('NFD')[0]).join('');
  return [...limpo.replace(/ch|sh|ph|th|nh|lh|qu|ss|rr|[cçvw]/g, junta => JUNTAS[junta])].flatMap(som => SINAIS[som] ? [{ sinal: SINAIS[som], som }] : []);
};

/** O que dá para contar na tradição. */
export const CONTAS_DO_EGITO: readonly { numero: string; nome: string; texto: string; atalho?: Atalho }[] = [
  { numero: '4', nome: 'Filhos de Hórus', texto: 'Guardavam os órgãos nos vasos: Imseti, o fígado; Hapi, os pulmões; Duamutef, o estômago; Qebehsenuef, os intestinos.' },
  { numero: '8', nome: 'A Ogdóade', texto: 'Quatro casais de antes do mundo: a água, o sem fim, o escuro e o oculto.' },
  { numero: '9', nome: 'A Enéade', texto: 'A família de Heliópolis: Atum; Shu e Tefnut, o ar e a umidade; Geb e Nut, a terra e o céu; e Osíris, Ísis, Set e Néftis.' },
  { numero: '36', nome: 'Decanos', texto: 'Grupos de estrelas. Um novo surgia antes do Sol a cada dez dias, e a passagem deles contava as horas da noite.', atalho: { rotulo: 'Astrolábio', para: '/astrolabio' } },
  { numero: '42', nome: 'Juízes', texto: 'Um para cada província do Egito.' },
  { numero: '63/64', nome: 'O olho partido', texto: 'Por muito tempo se ensinou que as partes do olho valiam frações, de 1/2 a 1/64, e que faltava um pedacinho. Hoje há estudiosos que discordam.' },
];

export const PRATICAS_DO_EGITO: { abertura: string; itens: readonly { nome: string; texto: string; atalho?: Atalho }[]; modelos: readonly { id: string; nome: string }[] } = {
  abertura: 'Hoje, quem segue o kemetismo costuma cultuar em casa, com uma imagem, luz, incenso e oferenda. Estas são simples e servem a qualquer pessoa.',
  itens: [
    { nome: 'Pão e água', texto: 'A oferenda alimentava o ka, e não o corpo. Ponha pão e água num lugar bonito, agradeça e depois coma e beba.' },
    { nome: 'Dizer o nome', texto: 'As fórmulas dos túmulos eram lidas em voz alta, com o nome da pessoa. Diga o nome de alguém que você perdeu e conte uma história dela.', atalho: { rotulo: 'Laços', para: '/lacos' } },
    { nome: 'Voz verdadeira', texto: 'Para os egípcios, palavra é ação. Passe um dia sem dizer nada que você não sustente.' },
    { nome: 'Usar um sinal', texto: 'Um amuleto lembra uma intenção. Escolha um, diga para que serve e use.', atalho: { rotulo: 'Objetos', para: '/altar?aba=objetos' } },
  ],
  modelos: [{ id: 'pesar-o-coracao', nome: 'Pesar o coração' }, { id: 'pao-e-agua', nome: 'Pão e água' }],
};

export const TEXTOS_DO_EGITO = {
  abertura: 'Kemet, "terra preta", é como os egípcios chamavam o seu país, pela lama do Nilo. Kemetismo é a fé de hoje que retoma os deuses deles.',
  noite: 'Toque uma hora. Nut, o céu, engole o Sol à tarde. Ele atravessa doze horas de noite e nasce de novo.',
  noiteDeOnde: 'As horas seguem o Amduat, pintado nos túmulos dos reis. O desenho é novo e junta esse livro com o mito de Nut.',
  pessoa: 'Toque uma parte. Para os egípcios, uma pessoa é feita de muitas, e a morte é quando elas se separam.',
  pessoaDeOnde: 'As listas mudam com os séculos. Algumas trazem também sah, o corpo espiritual, e sekhem, o poder.',
  deuses: 'Eram centenas, e mudavam de cidade para cidade. Um podia se juntar a outro sem deixar de ser quem era.',
  deusesDeOnde: 'As histórias têm versões que não combinam, e os egípcios viviam bem com isso. "Na vida real" é leitura do app.',
  ano: 'Três estações, doze meses de trinta dias e cinco dias de fora. A semana tinha dez dias.',
  anoDeOnde: 'O calendário copta, da Igreja e dos lavradores do Egito, continua o antigo. A cheia já não vem: a represa de Assuã segura o rio.',
  nome: 'Os reis tinham o nome dentro de um cartucho, para que durasse. Escreva um nome.',
  nomeDeOnde: 'É uma aproximação pelo som. A escrita de verdade tem centenas de sinais e não marca as vogais como a nossa.',
  nomeVazio: 'Escreva com letras, para os sinais aparecerem.',
  historia: [
    { nome: 'Um livro que não é um livro', texto: 'O "Livro dos Mortos" ganhou esse nome em 1842. O título antigo quer dizer "sair à luz do dia", e cada pessoa tinha uma cópia diferente.' },
    { nome: 'Heka', texto: 'A palavra para magia era também o nome de um deus. Magia, remédio e religião andavam juntos.' },
    { nome: 'O último templo', texto: 'O templo de Ísis em Philae foi fechado por volta de 535, por ordem do imperador Justiniano.' },
    { nome: 'O silêncio e a volta', texto: 'Ninguém mais lia os hieróglifos depois do século V. A Pedra de Roseta, achada em 1799, ajudou Champollion e outros a decifrar a escrita.' },
    { nome: 'O kemetismo', texto: 'Surgiu nos anos 1970. Há grupos que dizem vir em linha direta dos templos antigos, mas não há prova. Uns reconstroem os ritos, outros criam, e muita gente pratica só.' },
    { nome: 'Uma herança africana', texto: 'Para muita gente negra, o Egito é também ancestralidade. A Ausar Auset Society, pan-africana, nasceu em 1973.' },
  ],
  fontes: [
    { nome: 'Kemetismo', url: 'https://en.wikipedia.org/wiki/Kemetism' }, { nome: 'Ortodoxia Kemética', url: 'https://en.wikipedia.org/wiki/Kemetic_Orthodoxy' },
    { nome: 'Amduat', url: 'https://en.wikipedia.org/wiki/Amduat' }, { nome: 'Maat e as 42 declarações', url: 'https://en.wikipedia.org/wiki/Maat' },
    { nome: 'Os 42 juízes', url: 'https://en.wikipedia.org/wiki/Assessors_of_Maat' }, { nome: 'Ammit', url: 'https://en.wikipedia.org/wiki/Ammit' },
    { nome: 'Livro dos Mortos', url: 'https://en.wikipedia.org/wiki/Book_of_the_Dead' }, { nome: 'As partes da alma', url: 'https://en.wikipedia.org/wiki/Ancient_Egyptian_conception_of_the_soul' },
    { nome: 'Os deuses', url: 'https://en.wikipedia.org/wiki/Ancient_Egyptian_deities' }, { nome: 'O mito de Osíris', url: 'https://en.wikipedia.org/wiki/Osiris_myth' },
    { nome: 'O Livro da Vaca Celeste', url: 'https://en.wikipedia.org/wiki/Book_of_the_Heavenly_Cow' }, { nome: 'Nut', url: 'https://en.wikipedia.org/wiki/Nut_(goddess)' },
    { nome: 'Enéade', url: 'https://en.wikipedia.org/wiki/Ennead' }, { nome: 'Ogdóade', url: 'https://en.wikipedia.org/wiki/Ogdoad_(Egyptian)' },
    { nome: 'Filhos de Hórus', url: 'https://en.wikipedia.org/wiki/Four_sons_of_Horus' }, { nome: 'Olho de Hórus', url: 'https://en.wikipedia.org/wiki/Eye_of_Horus' },
    { nome: 'O calendário', url: 'https://en.wikipedia.org/wiki/Egyptian_calendar' }, { nome: 'O calendário copta', url: 'https://en.wikipedia.org/wiki/Coptic_calendar' },
    { nome: 'Decanos', url: 'https://en.wikipedia.org/wiki/Decan' }, { nome: 'Heka', url: 'https://en.wikipedia.org/wiki/Heka_(god)' },
    { nome: 'A fórmula da oferenda', url: 'https://en.wikipedia.org/wiki/Ancient_Egyptian_offering_formula' }, { nome: 'A decifração', url: 'https://en.wikipedia.org/wiki/Decipherment_of_ancient_Egyptian_scripts' },
  ],
  deOnde: 'O que é da tradição vem das fontes acima. "Na vida real", as perguntas e os gestos são do app.',
} as const;
