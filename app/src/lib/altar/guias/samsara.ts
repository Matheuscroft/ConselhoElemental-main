/**
 * A roda do samsara (Matheus, 27/12/2026): o desenho budista do ciclo de nascer, morrer e renascer, com cinco partes que se tocam. As figuras e os nomes vêm da tradição,
 * nas fontes do fim. Os seis mundos como estados da mente são uma leitura moderna, e a tela diz. "Onde a corrente se quebra", os exemplos e os gestos são do app, em rascunho. Puro.
 */
import type { CenaDeSala, SalaDeCenas } from './salas';

export type AnelId = 'veneno' | 'rumo' | 'mundo' | 'elo' | 'fora';
/** Uma parte da roda. `raio` é a distância do centro e `de`/`ate`, onde a parte começa e termina, nas medidas do desenho (1200 × 1400). */
export interface Anel extends SalaDeCenas<AnelId> { raio: number; de: number; ate: number; /** O ângulo da primeira cena, em graus, a partir do alto. */ comeca: number }

const VENENOS: readonly CenaDeSala[] = [
  { id: 'veneno-porco', nome: 'O porco', tema: 'Ignorância: não ver, e nem notar que não vê',
    linhas: [['A figura', 'Come o que aparece, sem escolher. Em muitas pinturas, o galo e a cobra saem da boca dele, porque os outros dois venenos nascem deste.'], ['O que diz', 'Aqui, ignorância não é falta de estudo. É viver como se tudo fosse durar e nada tivesse consequência.'], ['Na vida real', 'Nilo diz que "o dinheiro some". Nunca abriu o extrato.']],
    observe: 'O que você prefere não olhar?', gestos: ['Abrir o extrato e só olhar', 'Fazer a pergunta que venho evitando', 'Anotar uma coisa que eu não sei'] },
  { id: 'veneno-galo', nome: 'O galo', tema: 'Apego: puxar para si e não soltar',
    linhas: [['A figura', 'Uma ave que não larga o par. Na pintura, ela morde o rabo do porco: quem agarra também enxerga menos.'], ['O que diz', 'Gostar não é o problema. O nó aparece quando a paz da pessoa depende de aquilo não mudar.'], ['Na vida real', 'Lia ama o filho. Ele foi morar em outra cidade, e ela liga oito vezes por dia. No domingo, liga uma vez, e os dois riem.']],
    observe: 'O que você segura com força demais?', gestos: ['Dar algo que guardo sem usar', 'Deixar alguém escolher por hoje', 'Mandar uma mensagem só, e esperar'] },
  { id: 'veneno-cobra', nome: 'A cobra', tema: 'Aversão: empurrar e atacar',
    linhas: [['A figura', 'Dá o bote ao menor toque.'], ['O que diz', 'É a raiva, e também o nojo, o desprezo e a fuga. O apego puxa, e a aversão empurra. Os dois prendem.'], ['Na vida real', 'Caio responde a mensagem na hora, com raiva. Passa o resto do dia pensando nela.']],
    observe: 'O que faz você dar o bote?', gestos: ['Esperar dez minutos antes de responder', 'Dizer "isso me irritou" sem acusar', 'Andar um pouco antes de voltar ao assunto'],
    cuidado: 'Raiva também avisa que algo está errado. Se há ameaça ou violência, ligue 190 ou 180.' },
];

const RUMOS: readonly CenaDeSala[] = [
  { id: 'rumo-sobe', nome: 'A metade clara', tema: 'Quem vai subindo',
    linhas: [['A figura', 'Pessoas tranquilas caminham para o alto.'], ['O que diz', 'Atos feitos com cuidado levam a lugares melhores. A palavra é carma, que quer dizer ação.'], ['Na vida real', 'Dora ajuda a vizinha com as compras. Meses depois, é a vizinha quem fica com a chave dela. Ninguém combinou nada.']],
    observe: 'Que gesto pequeno já voltou para você?', gestos: ['Fazer um favor sem contar a ninguém', 'Agradecer por algo antigo', 'Cumprir uma promessa pequena'] },
  { id: 'rumo-desce', nome: 'A metade escura', tema: 'Quem vai descendo',
    linhas: [['A figura', 'Pessoas aflitas são puxadas para baixo.'], ['O que diz', 'Atos que ferem levam a lugares piores. A roda gira, e por isso ninguém fica em baixo para sempre.'], ['Na vida real', 'Uma mentira pede outra, e mais outra. Edu conta a verdade na terceira. A conversa é ruim, e ele dorme bem.']],
    observe: 'O que está descendo e ainda dá para virar?', gestos: ['Corrigir uma mentira pequena', 'Pedir desculpas sem me explicar', 'Devolver o que não é meu'],
    cuidado: 'Carma não serve para culpar quem sofre. Doença, pobreza e violência têm muitas causas, e quem passa por isso merece ajuda, e não sentença.' },
];

const MUNDOS: readonly CenaDeSala[] = [
  { id: 'mundo-deuses', nome: 'O mundo dos deuses', tema: 'Tudo está ótimo, e a pessoa se distrai',
    linhas: [['Na pintura', 'Palácios, música e uma vida muito longa. Mesmo assim, ela acaba, e eles não se prepararam.'], ['Como estado da mente', 'A fase boa em que ninguém quer pensar em nada difícil.'], ['O que ajuda', 'Aproveitar, e usar a folga para cuidar do que importa.']],
    observe: 'O que você deixa para depois quando está tudo bem?', gestos: ['Marcar o exame que adio', 'Guardar uma parte do que sobrou', 'Ligar para alguém que está mal'] },
  { id: 'mundo-semideuses', nome: 'O mundo dos semideuses', tema: 'Quase tudo, e ainda assim inveja',
    linhas: [['Na pintura', 'Também têm fartura, mas vivem em guerra com os deuses por ciúme. E perdem.'], ['Como estado da mente', 'Comparar o tempo todo. O que é meu perde a graça quando vejo o do outro.'], ['O que ajuda', 'Ficar feliz por alguém, de propósito. No começo, parece fingido.']],
    observe: 'Com quem você se compara sem perceber?', gestos: ['Elogiar alguém que eu invejo', 'Ficar um dia sem ver perfis', 'Anotar três coisas boas que já tenho'] },
  { id: 'mundo-humanos', nome: 'O mundo dos humanos', tema: 'Dor e alegria na medida de acordar',
    linhas: [['Na pintura', 'Nascer, trabalhar, amar, adoecer. Fome, frio e saudade também.'], ['Como estado da mente', 'Querer, duvidar, perguntar. Para o budismo, é o melhor mundo para praticar: nem prazer demais, nem dor demais.'], ['O que ajuda', 'Lembrar que o dia de hoje não se repete.']],
    observe: 'O que hoje tem de raro?', gestos: ['Almoçar sem tela', 'Dizer a alguém que gosto dele', 'Começar aquilo por dez minutos'] },
  { id: 'mundo-bichos', nome: 'O mundo dos animais', tema: 'Medo e hábito no comando',
    linhas: [['Na pintura', 'Bichos na terra e na água, sempre com medo de virar comida.'], ['Como estado da mente', 'O piloto automático: comer, dormir, trabalhar e fugir de susto, sem parar para pensar.'], ['O que ajuda', 'Uma pausa e uma pergunta: eu escolhi isto?']],
    observe: 'O que você faz no automático?', gestos: ['Mudar o caminho de sempre', 'Parar um minuto antes de comer', 'Perguntar o porquê de uma regra'],
    cuidado: 'É uma imagem antiga. Os animais sentem, aprendem e merecem cuidado.' },
  { id: 'mundo-fantasmas', nome: 'O mundo dos fantasmas famintos', tema: 'Querer sem nunca encher',
    linhas: [['Na pintura', 'Barriga enorme e pescoço fino. Quando acham água, ela queima na garganta.'], ['Como estado da mente', 'Rolar a tela, comprar, beber, buscar elogio. Entra muito, e nada enche.'], ['O que ajuda', 'Perguntar de que é a fome. Às vezes é de sono, de companhia ou de descanso.']],
    observe: 'Do que é a sua fome de verdade?', gestos: ['Beber água e esperar dez minutos', 'Ligar para alguém em vez de rolar a tela', 'Dormir uma hora mais cedo'],
    atalho: { rotulo: 'Vícios, na Enfermaria', para: '/enfermaria/vicios' }, cuidado: 'Dependência é problema de saúde, e não fraqueza. O CAPS atende de graça.' },
  { id: 'mundo-infernos', nome: 'O mundo dos infernos', tema: 'Tudo queima ou congela',
    linhas: [['Na pintura', 'Fogo e gelo. Para o budismo, ninguém fica ali para sempre: um dia termina.'], ['Como estado da mente', 'A raiva que consome, ou o desespero em que nada parece ter saída.'], ['O que ajuda', 'Não ficar só. Alguém do lado muda o tamanho da dor.']],
    observe: 'Quem poderia ficar com você nessa hora?', gestos: ['Contar a alguém como estou', 'Sair do lugar onde a briga começou', 'Tomar um banho morno'],
    cuidado: 'Se a dor pesar demais ou vier vontade de morrer, ligue 188, o CVV, de graça e a qualquer hora. Em emergência, 192.' },
];

const ELOS: readonly CenaDeSala[] = [
  { id: 'elo-ignorancia', nome: 'Ignorância', tema: 'Uma pessoa cega, com um bastão', linhas: [['O que diz', 'Tudo começa por não ver as coisas como são.'], ['Na vida real', 'Pegar o celular sem saber por quê.']], observe: 'Você sabe o que está procurando?', gestos: ['Dizer em voz alta o que vim fazer', 'Deixar o celular em outro cômodo', 'Olhar a hora antes de abrir a tela'], cuidado: 'A figura é antiga. Quem não enxerga com os olhos não sabe menos do que ninguém.' },
  { id: 'elo-formacoes', nome: 'Formações', tema: 'Um oleiro, moldando um pote', linhas: [['O que diz', 'As intenções moldam. Cada ato deixa a mão um pouco mais acostumada.'], ['Na vida real', 'Na primeira vez, foi escolha. Na vigésima, a mão vai sozinha.']], observe: 'O que você vem moldando todo dia?', gestos: ['Repetir hoje um hábito bom', 'Trocar uma coisa na rotina da manhã', 'Contar quantas vezes faço aquilo'] },
  { id: 'elo-consciencia', nome: 'Consciência', tema: 'Um macaco, de galho em galho', linhas: [['O que diz', 'A mente pula de uma coisa a outra e se segura em cada uma.'], ['Na vida real', 'Ler a mesma linha quatro vezes, pensando no almoço, na conta e no jogo.']], observe: 'Em que galho a sua mente está agora?', gestos: ['Fazer uma coisa só por dez minutos', 'Anotar os pensamentos que pulam', 'Fechar as abas que não uso'] },
  { id: 'elo-forma', nome: 'Nome e forma', tema: 'Pessoas num barco', linhas: [['O que diz', 'Corpo e mente viajam juntos. Um não atravessa sem o outro.'], ['Na vida real', 'O corpo está cansado, e a mente diz que o mundo é ruim.']], observe: 'O que é cansaço do corpo e parece tristeza?', gestos: ['Comer algo antes de decidir', 'Alongar por cinco minutos', 'Ir dormir sem resolver tudo'] },
  { id: 'elo-sentidos', nome: 'Seis sentidos', tema: 'Uma casa com seis janelas', linhas: [['O que diz', 'Olho, ouvido, nariz, língua, corpo e mente. Para o budismo, a mente também é um sentido.'], ['Na vida real', 'Com todas as janelas abertas, entra barulho por todo lado.']], observe: 'Que janela está aberta demais?', gestos: ['Desligar as notificações por uma hora', 'Apagar uma luz forte', 'Ficar cinco minutos sem som'] },
  { id: 'elo-contato', nome: 'Contato', tema: 'Duas pessoas num abraço', linhas: [['O que diz', 'O sentido encontra o mundo. Ainda não é bom nem ruim: é um toque.'], ['Na vida real', 'O cheiro de pão. O toque da mensagem.']], observe: 'O que tocou você hoje, antes de virar opinião?', gestos: ['Notar três sons agora', 'Sentir a água no banho', 'Tirar da vista o que me puxa'] },
  { id: 'elo-sensacao', nome: 'Sensação', tema: 'Uma flecha no olho', linhas: [['O que diz', 'Agradável, desagradável ou nem um nem outro. Vem rápido e forte, como a flecha.'], ['Na vida real', 'Um aperto no peito ao ler um recado. Ele chega antes de qualquer pensamento.'], ['Por que importa', 'Muitos professores dizem que é entre este elo e o próximo que dá para parar.']], observe: 'Onde no corpo você sente primeiro?', gestos: ['Dizer "isto é um aperto" e esperar', 'Pôr a mão no peito por três respirações', 'Contar até dez antes de agir'] },
  { id: 'elo-sede', nome: 'Sede', tema: 'Alguém bebendo sem parar', linhas: [['O que diz', 'Quero mais. Ou quero que suma. É a mesma sede da segunda verdade.'], ['Na vida real', 'A vontade sobe como uma onda, chega ao alto e desce, mesmo que ninguém obedeça.']], observe: 'Quanto tempo dura a sua vontade, se você só olha?', gestos: ['Esperar dez minutos a vontade passar', 'Beber um copo de água devagar', 'Mandar mensagem a quem me ajuda'], atalho: { rotulo: 'A onda da vontade, na Enfermaria', para: '/enfermaria/vicios' } },
  { id: 'elo-apego', nome: 'Apego', tema: 'Uma pessoa colhendo a fruta', linhas: [['O que diz', 'A mão fecha. Já não é vontade: é "eu preciso".'], ['Na vida real', 'Pôr no carrinho, clicar e só depois fazer a conta.']], observe: 'O que você chama de "preciso"?', gestos: ['Tirar um item do carrinho', 'Trocar "preciso" por "quero"', 'Esperar até amanhã para comprar'] },
  { id: 'elo-ser', nome: 'Vir a ser', tema: 'Uma mulher grávida', linhas: [['O que diz', 'O que se repete ganha corpo e vira jeito de ser. Algumas pinturas mostram um casal.'], ['Na vida real', '"Eu sou assim mesmo." Antes, era só uma coisa que a pessoa fazia.']], observe: 'Que "eu sou assim" começou como hábito?', gestos: ['Trocar "sou" por "ando"', 'Fazer uma coisa que não combina comigo', 'Pedir a alguém uma opinião sincera'] },
  { id: 'elo-nascimento', nome: 'Nascimento', tema: 'Um bebê chega', linhas: [['O que diz', 'Algo novo começa: uma vida, uma fase, um problema.'], ['Na vida real', 'A dívida nasceu num dia. A amizade também.']], observe: 'O que está nascendo na sua vida?', gestos: ['Cuidar de algo que acabou de começar', 'Dizer não a um compromisso novo', 'Anotar a data de um começo'] },
  { id: 'elo-morte', nome: 'Velhice e morte', tema: 'Um corpo levado para a despedida', linhas: [['O que diz', 'Tudo o que nasce muda e termina. Quem ainda não vê isso começa a volta de novo.'], ['Na vida real', 'O verão acabou, e a foto ficou bonita porque ele acaba.']], observe: 'O que terminou e você ainda carrega?', gestos: ['Me despedir de uma coisa gasta', 'Visitar alguém mais velho', 'Contar uma história de quem já se foi'], cuidado: 'Luto não tem prazo. Se ele travar os seus dias, converse com alguém ou com um profissional.' },
];

const FORA: readonly CenaDeSala[] = [
  { id: 'fora-yama', nome: 'Quem segura a roda', tema: 'Yama, o senhor da morte',
    linhas: [['A figura', 'Dentes, garras e uma coroa de caveiras. Ele abraça a roda inteira, até o mundo dos deuses.'], ['O que diz', 'Não é o diabo, e não castiga. Lembra que nada na roda dura, nem o que é bom, nem o que é ruim.'], ['Na vida real', 'Saber que a visita acaba às seis faz a gente largar o celular às cinco.']],
    observe: 'O que mudaria hoje se você lembrasse que passa?', gestos: ['Ligar para quem tenho saudade', 'Usar a louça bonita num dia comum', 'Largar uma briga sem importância'] },
  { id: 'fora-lua', nome: 'A lua e a saída', tema: 'O Buda, do lado de fora, aponta',
    linhas: [['A figura', 'No alto, fora da roda, o Buda aponta para a lua. Aqui, no lugar dele, fica o assento vazio, como na arte mais antiga.'], ['O que diz', 'Dá para sair. O nome da saída é nirvana, e o caminho é o de oito partes.'], ['Na vida real', 'O dedo que aponta não é a lua. Ler sobre descanso ainda não é descansar.']],
    observe: 'O que já foi apontado, e falta andar?', gestos: ['Fazer hoje a metade de um conselho', 'Olhar a lua por um minuto', 'Pedir ajuda a quem já passou por isso'], atalho: { rotulo: 'O caminho de oito partes', para: '/altar?budismo=caminho' } },
];

export const ANEIS_DA_RODA: readonly Anel[] = [
  { id: 'veneno', nome: 'No centro, os três venenos', curto: 'Centro', lugar: 'O centro', x: 50, y: 53, raio: 108, de: 0, ate: 165, comeca: 0, tema: 'O que faz a roda girar', uma: 'veneno', cenas: VENENOS,
    abertura: 'Três bichos correm em círculo, um atrás do outro. São o motor: sem eles, a roda para.', deOnde: 'Os três bichos e o que cada um quer dizer vêm da pintura tradicional. Em várias delas, a ave é um pombo.' },
  { id: 'rumo', nome: 'O anel de duas metades', curto: 'Anel', lugar: 'O anel', x: 50, y: 53, raio: 190, de: 165, ate: 215, comeca: 270, tema: 'Quem sobe e quem desce', uma: 'metade', cenas: RUMOS,
    abertura: 'O que se faz empurra para um lado ou para o outro.', deOnde: 'A metade clara e a escura estão na pintura tradicional. Os exemplos são do app.' },
  { id: 'mundo', nome: 'Os seis mundos', curto: 'Mundos', lugar: 'Os seis mundos', x: 50, y: 53, raio: 290, de: 215, ate: 365, comeca: 0, tema: 'Onde se nasce, ou como se está', uma: 'mundo', cenas: MUNDOS,
    abertura: 'Para muitos budistas, são lugares de verdade, onde se pode renascer. Muitos professores também leem os seis como estados da mente, por onde a gente passa num dia só.', deOnde: 'As figuras vêm da tradição. "Como estado da mente" segue uma leitura moderna, contada aqui com palavras do app. Nem toda escola concorda, e algumas contam cinco mundos.' },
  { id: 'elo', nome: 'Na borda, os doze elos', curto: 'Elos', lugar: 'A borda', x: 50, y: 53, raio: 428, de: 365, ate: 490, comeca: 0, tema: 'Uma coisa puxa a outra', uma: 'elo', cenas: ELOS,
    abertura: 'Cada elo nasce do anterior. Os textos usam a corrente para explicar de onde vem a dor, e também como ela termina: se um elo se solta, os outros param.', deOnde: 'Os doze estão no Samyutta Nikaya, um dos textos mais antigos. Muitos os leem ao longo de três vidas; outros, em um só instante. Os exemplos do dia a dia são do app.' },
  { id: 'fora', nome: 'Do lado de fora', curto: 'Fora', lugar: 'Fora da roda', x: 50, y: 53, raio: 0, de: 490, ate: 1200, comeca: 0, tema: 'Quem segura, e a saída', uma: 'figura', cenas: FORA,
    abertura: 'Dois lembretes: nada ali dentro dura, e existe um jeito de sair.', deOnde: 'As duas figuras estão na pintura tradicional.' },
];

/** O desenho tem 1200 × 1400, e o centro da roda fica aqui. */
export const CENTRO_DA_RODA = { x: 600, y: 740 } as const;
const FORA_NO_DESENHO = [{ x: 600, y: 132 }, { x: 1062, y: 150 }] as const;

/** Onde fica uma cena, em cem partes do desenho. */
export function lugarNaRoda(anel: Anel, i: number): { x: number; y: number } {
  const a = (anel.comeca + i * 360 / anel.cenas.length) * Math.PI / 180, ponto = anel.id === 'fora' ? FORA_NO_DESENHO[i] : { x: CENTRO_DA_RODA.x + Math.sin(a) * anel.raio, y: CENTRO_DA_RODA.y - Math.cos(a) * anel.raio };
  return { x: ponto.x / 12, y: ponto.y / 14 };
}
/** O que há debaixo do dedo, com o toque em cem partes do desenho. */
export function tocarNaRoda(x: number, y: number): string {
  const dx = x * 12 - CENTRO_DA_RODA.x, dy = y * 14 - CENTRO_DA_RODA.y, longe = Math.hypot(dx, dy), anel = ANEIS_DA_RODA.find(item => longe < item.ate) ?? ANEIS_DA_RODA[4];
  if (anel.id === 'fora') return anel.cenas[dx > 200 && dy < 0 ? 1 : 0].id;
  const passo = 360 / anel.cenas.length, grau = (Math.atan2(dx, -dy) * 180 / Math.PI - anel.comeca + 720) % 360;
  return anel.cenas[Math.round(grau / passo) % anel.cenas.length].id;
}
export const anelDaCena = (id: string) => ANEIS_DA_RODA.find(anel => anel.cenas.some(cena => cena.id === id));

/** "Em qual mundo você está hoje?": a frase leva ao mundo. */
export const SITUACOES_DA_RODA: readonly { frase: string; cena: string }[] = [
  { frase: 'Está tudo ótimo, nem quero pensar', cena: 'mundo-deuses' }, { frase: 'Só vejo o que o outro tem', cena: 'mundo-semideuses' }, { frase: 'Estou cheio de perguntas', cena: 'mundo-humanos' },
  { frase: 'Vivo no automático', cena: 'mundo-bichos' }, { frase: 'Nada me enche', cena: 'mundo-fantasmas' }, { frase: 'Estou com muita raiva ou sem saída', cena: 'mundo-infernos' },
];

/** Onde a corrente se quebra: cinco elos num hábito comum. A pausa fica depois da sensação, o segundo. */
export const PASSOS_DA_CORRENTE = ['Contato', 'Sensação', 'Sede', 'Apego', 'Vir a ser'] as const;
export const ONDE_SE_QUEBRA = 2;
export const HABITOS_DA_RODA = [
  { id: 'celular', nome: 'Celular', passos: ['A tela acende na mesa.', 'Uma coceira de curiosidade.', 'Quero ver o que é.', 'Só cinco minutos.', 'Uma hora depois: "eu não tenho foco".'], pausa: 'A coceira dura pouco. Você vira a tela para baixo e volta ao que fazia.', gesto: 'Virar a tela para baixo por uma hora' },
  { id: 'compra', nome: 'Compra', passos: ['Aparece uma promoção.', 'Um calor de alegria.', 'Quero antes que acabe.', 'Clico em comprar.', 'A fatura chega: "eu sou gastador".'], pausa: 'Você nota a alegria, fecha a página e anota o nome. Amanhã, decide.', gesto: 'Anotar o que quero e decidir amanhã' },
  { id: 'briga', nome: 'Briga', passos: ['Chega um recado seco.', 'Um aperto no peito.', 'Quero que o outro sinta também.', 'Escrevo o que não devia.', 'Ficou a fama: "comigo é assim".'], pausa: 'Você sente o aperto e larga o telefone. Responde depois do café, com metade das palavras.', gesto: 'Responder só depois do café' },
  { id: 'doce', nome: 'Doce', passos: ['O cheiro da padaria.', 'Água na boca.', 'Quero um, quero dois.', 'Como em pé, sem sentir.', 'Vem a culpa: "não tenho jeito".'], pausa: 'Você sente a água na boca e escolhe. Compra um só, senta e come com gosto. Escolher também quebra a corrente.', gesto: 'Comer um doce sentado e com calma' },
] as const;

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DA_RODA = {
  abertura: 'Samsara quer dizer andar sem rumo: nascer, morrer e nascer de novo, movido pelo que se faz. Esta pintura conta o ciclo inteiro. Costuma ficar em mosteiros e templos do budismo tibetano.',
  tocar: 'Toque em qualquer parte da roda.',
  mundos: 'Em qual mundo você está hoje?',
  corrente: 'Escolha um hábito e veja como uma coisa puxa a outra. Depois, solte um elo. Nada fica guardado.',
  outras: [
    { nome: 'De quem é a ideia', texto: 'O samsara é da Índia antiga e está em várias religiões. A roda pintada é do budismo.' },
    { nome: 'No hinduísmo', texto: 'Quem viaja de vida em vida é o atman, o eu mais fundo. Libertar-se se chama moksha.' },
    { nome: 'No budismo', texto: 'Não há um eu que não muda. O que segue é como a chama que acende outra vela.' },
    { nome: 'No jainismo', texto: 'A alma se solta com muito cuidado para não ferir nenhum ser e com uma vida de renúncia.' },
    { nome: 'No siquismo', texto: 'O ciclo também existe. Quem liberta é a graça de Deus, com a lembrança do nome dele e o serviço aos outros.' },
    { nome: 'Não é a Roda do Darma', texto: 'Aquela tem oito raios e mostra o ensino do Buda. Esta mostra o ciclo de que o ensino ajuda a sair.' },
  ],
  fontes: [
    wiki('A roda da vida', 'Bhavacakra'), wiki('Samsara, em várias religiões', 'Sa%E1%B9%83s%C4%81ra'), { nome: 'Os doze elos, no Samyutta Nikaya', url: 'https://accesstoinsight.org/tipitaka/sn/sn12/sn12.002.than.html' },
    wiki('Como os elos são lidos', 'Prat%C4%ABtyasamutp%C4%81da'), wiki('Os seis mundos', 'Six_Paths'), wiki('Siquismo', 'Sikhism'),
  ],
} as const;
