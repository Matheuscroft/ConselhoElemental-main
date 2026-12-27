/**
 * Os opostos (ADR-031, seção 60; Matheus, 26/12/2026): os símbolos que juntam dois lados numa figura só, uma balança para olhar os seus, e cinco jeitos de lidar com eles.
 * O que é história sai das fontes do fim do arquivo; os exemplos, a balança e os passos são do app, em rascunho. Puro.
 */
import type { Atalho } from './tipos';

/** Um ponto que se toca no desenho, em cem partes dele. */
export interface ParteDoSimbolo { id: string; nome: string; texto: string; x: number; y: number }
export interface SimboloDosOpostos {
  id: string; nome: string; curto: string; /** Os dois lados que ele junta. */ lados: readonly [string, string]; abertura: string; partes: readonly ParteDoSimbolo[];
  /** O que muita gente confunde. */ confunda: string; /** Para levar ao dia. */ naVida: string; atalho?: Atalho;
}

/** O que muda enquanto os dois triângulos se aproximam: de 0, longe, a 100, juntos. */
export const ENCONTRO = [
  { ate: 24, nome: 'Dois lados', texto: 'Um triângulo aponta para cima, como o fogo que sobe. O outro aponta para baixo, como a água que desce. Longe um do outro, parecem inimigos.' },
  { ate: 92, nome: 'Eles se cruzam', texto: 'Cada um entra no espaço do outro, e nenhum perde as pontas. A parte do meio já é dos dois.' },
  { ate: 100, nome: 'Uma estrela só', texto: 'Seis pontas e um centro. Continuam sendo dois triângulos, e agora formam uma coisa que nenhum dos dois fazia sozinho.' },
] as const;
export const momentoDoEncontro = (quanto: number) => ENCONTRO.find(item => quanto <= item.ate) ?? ENCONTRO[ENCONTRO.length - 1];

/** Quem usa a estrela de seis pontas, e para quê. */
export const ESTRELA_PELO_MUNDO = [
  { id: 'judaismo', nome: 'Povo judeu', texto: 'É a Estrela de Davi. Aparecia como enfeite em lugares antigos e virou sinal do povo aos poucos, a partir de Praga. No nazismo, foi imposta como marca de perseguição. Hoje está na bandeira de Israel. Não é um símbolo de magia.' },
  { id: 'india', nome: 'Índia', texto: 'Chama-se shatkona. O triângulo para cima é Shiva, e o para baixo é Shakti. Juntos, são a criação.' },
  { id: 'alquimia', nome: 'Alquimia', texto: 'O triângulo para cima é o sinal do fogo, e o para baixo, o da água. A estrela é a paz entre os dois.' },
  { id: 'salomao', nome: 'Selo de Salomão', texto: 'Nas histórias medievais, de judeus, cristãos e muçulmanos, é o desenho do anel do rei Salomão, que mandava nos espíritos. Às vezes ele tem cinco pontas.' },
] as const;

export const SIMBOLOS: readonly SimboloDosOpostos[] = [
  { id: 'caduceu', nome: 'O caduceu de Hermes', curto: 'Caduceu', lados: ['Uma serpente', 'A outra'],
    abertura: 'É o bastão do mensageiro dos deuses. Uma história conta que Hermes viu duas serpentes brigando e pôs a vara entre elas. As duas se enrolaram nela e pararam. Virou sinal de paz.',
    partes: [
      { id: 'asas', nome: 'As asas', texto: 'Hermes é quem leva o recado, entre os deuses, os vivos e os mortos. Nem todo caduceu antigo tem asas.', x: 36, y: 14 },
      { id: 'serpentes', nome: 'As duas serpentes', texto: 'Elas se cruzam várias vezes, e em cada volta trocam de lado. Continuam sendo duas.', x: 38, y: 45 },
      { id: 'vara', nome: 'A vara', texto: 'É o que separa e também o que une. Sem ela, só há briga.', x: 50, y: 88 }],
    confunda: 'Não é o símbolo da medicina. O da medicina é o bastão de Asclépio, com uma serpente só e sem asas. A troca pegou depois que o exército dos Estados Unidos usou o caduceu nos seus médicos, em 1902.',
    naVida: 'Numa briga, às vezes o que ajuda não é escolher um lado: é pôr uma regra no meio. "Cada um fala três minutos, sem ser cortado."', atalho: { rotulo: 'Hermes, na página da Grécia', para: '/altar?grecia=hermes' } },
  { id: 'bafome', nome: 'O Bafomé de Lévi', curto: 'Bafomé', lados: ['O que solta', 'O que junta'],
    abertura: 'O francês Éliphas Lévi desenhou esta figura para o seu livro de magia, de 1854 a 1856. Ela é um quebra-cabeça: cada parte foi posta ali para dizer que os opostos precisam um do outro. Ele a chamou de figura do Absoluto.',
    partes: [
      { id: 'tocha', nome: 'A tocha', texto: 'Fica entre os dois chifres. É a inteligência que equilibra os dois lados.', x: 50, y: 8 },
      { id: 'pentagrama', nome: 'A estrela na testa', texto: 'Tem uma ponta para cima. Para Lévi, é a inteligência humana, e assim ela é sinal de luz.', x: 50, y: 25 },
      { id: 'cabeca', nome: 'A cabeça de bode', texto: 'Mistura cão, touro e asno. É o peso da matéria e do corpo.', x: 68, y: 30 },
      { id: 'mao-alta', nome: 'A mão que sobe', texto: 'Aponta para a lua branca, a misericórdia. No braço está escrito "solve": dissolver, soltar.', x: 21, y: 29 },
      { id: 'mao-baixa', nome: 'A mão que desce', texto: 'Aponta para a lua negra, a justiça. No braço está escrito "coagula": juntar, dar forma.', x: 78, y: 66 },
      { id: 'corpo', nome: 'O corpo', texto: 'Junta homem e mulher, bicho e gente, asa e pé no chão. É de propósito: a figura não cabe em um lado só.', x: 50, y: 56 },
      { id: 'caduceu-no-colo', nome: 'O caduceu no colo', texto: 'As duas serpentes de Hermes, sobre a parte coberta do corpo. É a vida que continua nascendo.', x: 50, y: 74 },
      { id: 'cubo', nome: 'O cubo', texto: 'Ele está sentado numa pedra quadrada, firme.', x: 50, y: 92 }],
    confunda: 'O nome é bem mais velho que o desenho. Apareceu numa carta de 1098 e, em 1307, em confissões tiradas dos templários sob tortura. Estudiosos acham que é "Maomé" mal escrito. A ligação com o satanismo é outra história, bem depois de Lévi: a estrela com a ponta para baixo saiu num livro de 1897, e grupos do século XX adotaram a figura.',
    naVida: '"Soltar e juntar" serve para uma gaveta, um texto ou uma briga: primeiro separe as peças, depois monte de um jeito melhor.', atalho: { rotulo: 'Dissolver, na Alquimia', para: '/altar?alquimia=dissolver' } },
  { id: 'capa-do-dogma', nome: 'Os dois anciãos', curto: 'Os dois anciãos', lados: ['A luz', 'O reflexo'],
    abertura: 'É o desenho que abre o livro "Dogma e Ritual da Alta Magia", de Lévi, e muita edição usa na capa. Ele o chamou de grande símbolo de Salomão: dois triângulos, com um velho em cada um.',
    partes: [
      { id: 'anciao-claro', nome: 'O ancião de cima', texto: 'Está vestido de claro, no triângulo que sobe. Lévi o chama de Deus da luz, a misericórdia. O nome antigo é Macroprosopo, "o rosto grande".', x: 50, y: 41 },
      { id: 'anciao-escuro', nome: 'O ancião de baixo', texto: 'Está na sombra, no triângulo que desce. É o Deus dos reflexos, a justiça que cobra. O nome é Microprosopo, "o rosto pequeno".', x: 50, y: 61 },
      { id: 'linha-dagua', nome: 'O encontro', texto: 'O de baixo é o reflexo do de cima, como num lago. É a frase "o que está em cima é como o que está embaixo" virando desenho.', x: 82, y: 51 }],
    confunda: 'O escuro ali não é o diabo. São dois rostos do mesmo Deus, um que perdoa e outro que cobra. E a leitura é de Lévi, um francês do século XIX: o judaísmo tem a sua.',
    naVida: 'Com um filho, com um amigo ou com você: só perdão deixa solto, só cobrança machuca. A Cabala põe a Misericórdia e a Severidade em dois pilares, e o Equilíbrio no do meio. "Eu entendo, e mesmo assim precisa arrumar."', atalho: { rotulo: 'Os dois pilares, na Árvore da Vida', para: '/altar?compendio=cabala-hermetica' } },
  { id: 'yin-e-yang', nome: 'O yin e o yang', curto: 'Yin e yang', lados: ['O yin, que recolhe', 'O yang, que expande'],
    abertura: 'Na China, são os dois movimentos de tudo. O yin é a sombra, o frio, o parar. O yang é o sol, o calor, o agir. Um cresce enquanto o outro diminui, como o dia e a noite.',
    partes: [
      { id: 'yang', nome: 'O lado claro', texto: 'O yang: agir, subir, aquecer, falar.', x: 30, y: 45 },
      { id: 'yin', nome: 'O lado escuro', texto: 'O yin: recolher, descer, esfriar, ouvir.', x: 70, y: 58 },
      { id: 'semente', nome: 'O ponto dentro do outro', texto: 'No meio do claro há uma semente escura, e no escuro, uma clara. No auge de um, o outro já começou.', x: 50, y: 31.7 },
      { id: 'curva', nome: 'A curva', texto: 'Não há uma linha reta separando os dois. A divisa anda.', x: 50, y: 50 }],
    confunda: 'Não é o bem contra o mal, nem um lado melhor que o outro. Descansar é yin, e faz falta.',
    naVida: 'Depois de um dia inteiro resolvendo coisas, o corpo pede o contrário: luz baixa, pouca fala, comida quente.', atalho: { rotulo: 'O Taoismo por dentro', para: '/altar?taoismo=' } },
  { id: 'rebis', nome: 'O Rebis', curto: 'Rebis', lados: ['O Sol', 'A Lua'],
    abertura: 'Na alquimia, é o nome do que nasce no fim do trabalho: "a coisa dupla". Aparece como uma pessoa de duas cabeças, um rei e uma rainha no mesmo corpo. A gravura mais conhecida é de 1613.',
    partes: [
      { id: 'rei', nome: 'O lado do Sol', texto: 'O rei, o ouro, o quente e seco, a ideia clara.', x: 17, y: 27 },
      { id: 'rainha', nome: 'O lado da Lua', texto: 'A rainha, a prata, o frio e úmido, o que se sente.', x: 83, y: 27 },
      { id: 'um-corpo', nome: 'O mesmo corpo', texto: 'Antes de juntar, foi preciso separar e limpar cada um. Só então eles cabem na mesma roupa.', x: 50, y: 60 }],
    confunda: 'Não é uma pessoa de verdade nem fala do corpo de ninguém. É um desenho para uma ideia: juntar o que foi separado.',
    naVida: 'A cabeça faz a conta, e o coração diz se vale. Uma decisão boa costuma ter os dois na mesa.', atalho: { rotulo: 'Juntar, na Alquimia', para: '/altar?alquimia=juntar' } },
  { id: 'shiva-e-parvati', nome: 'Ardhanarishvara', curto: 'Metade e metade', lados: ['Shiva', 'Parvati'],
    abertura: 'Na Índia, é o deus Shiva e a deusa Parvati num corpo só, metade de cada um. O nome quer dizer "o Senhor que é metade mulher". As imagens mais antigas têm quase dois mil anos, e muita gente reza para ele hoje.',
    partes: [
      { id: 'shiva-metade', nome: 'A metade de Shiva', texto: 'O cabelo preso alto, a lua, a serpente. É a consciência, parada e atenta.', x: 35, y: 62 },
      { id: 'parvati-metade', nome: 'A metade de Parvati', texto: 'A joia, o tecido colorido, a flor. É a energia que faz as coisas existirem.', x: 66, y: 60 },
      { id: 'divisa', nome: 'O meio', texto: 'Não há uma divisa que se possa cortar: um nunca está sem o outro.', x: 50, y: 86 }],
    confunda: 'É um deus de uma religião viva, e não um símbolo solto. Aqui está para conhecer, com respeito.',
    naVida: 'Só atenção, sem energia, fica na ideia. Só energia, sem atenção, corre para qualquer lado.', atalho: { rotulo: 'O Hinduísmo por dentro', para: '/altar?hinduismo=shiva' } },
  { id: 'jano', nome: 'Jano, de dois rostos', curto: 'Jano', lados: ['O que passou', 'O que vem'],
    abertura: 'Em Roma, era o deus das portas e dos começos. Um rosto olha para trás, e o outro, para a frente. O mês de janeiro tem o nome dele.',
    partes: [
      { id: 'rosto-velho', nome: 'O rosto que olha para trás', texto: 'Vê o que passou.', x: 29, y: 53 },
      { id: 'rosto-novo', nome: 'O rosto que olha para a frente', texto: 'Vê o que ainda não chegou.', x: 71, y: 50 },
      { id: 'porta', nome: 'A porta', texto: 'O templo dele em Roma tinha portões: abertos na guerra, fechados na paz.', x: 50, y: 86 }],
    confunda: 'Hoje "duas caras" é xingamento. Para os romanos, dois rostos eram uma vantagem: ver os dois lados da porta.',
    naVida: 'Na virada de um ano, de um emprego ou de um mês, faça as duas perguntas: o que eu levo, e o que eu deixo?', atalho: { rotulo: 'Escrever no Meu diário', para: '/diario' } },
];
export const simboloDosOpostos = (id: string) => SIMBOLOS.find(item => item.id === id);

/** Um lado da balança: o que acontece quando sobra dele, e um passo na direção dele. */
export interface LadoDoPar { nome: string; sobra: string; passos: readonly [string, string, string] }
export interface ParDeOpostos { id: string; a: LadoDoPar; b: LadoDoPar; meio: string }
export const PARES: readonly ParDeOpostos[] = [
  { id: 'esforco-e-descanso', meio: 'Você trabalha e para. O corpo agradece, e o serviço também.',
    a: { nome: 'Esforço', sobra: 'Esforço demais vira cansaço que o sono não resolve. A pessoa faz muito e rende pouco.', passos: ['Trabalhar 25 minutos numa coisa só', 'Terminar uma tarefa parada', 'Arrumar um canto da casa'] },
    b: { nome: 'Descanso', sobra: 'Descanso demais também pesa. Quanto mais parado, mais difícil levantar.', passos: ['Parar dez minutos sem tela', 'Deitar meia hora mais cedo', 'Deixar uma tarefa para amanhã'] } },
  { id: 'falar-e-calar', meio: 'Você diz o que precisa e escuta o que vem.',
    a: { nome: 'Falar', sobra: 'Quando se fala sem parar, ninguém consegue contar nada. E o que era importante se perde no meio.', passos: ['Dizer uma coisa que venho engolindo', 'Mandar uma mensagem que está parada', 'Pedir ajuda com uma frase curta'] },
    b: { nome: 'Calar', sobra: 'O que não se diz não some. Costuma sair depois, mais alto, ou no corpo.', passos: ['Ouvir alguém até o fim, sem cortar', 'Esperar uma hora antes de responder', 'Fazer uma refeição em silêncio'] } },
  { id: 'sozinho-e-junto', meio: 'Você tem gente por perto e um tempo que é só seu.',
    a: { nome: 'Sozinho', sobra: 'Sozinho demais, a cabeça fala sem ninguém para responder.', passos: ['Ficar vinte minutos só comigo', 'Dizer não a um convite hoje', 'Caminhar sem fone'] },
    b: { nome: 'Junto', sobra: 'Junto o tempo todo, a pessoa esquece do que ela mesma gosta.', passos: ['Chamar alguém para um café', 'Ligar para uma pessoa querida', 'Almoçar com alguém'] } },
  { id: 'guardar-e-gastar', meio: 'Você cuida do amanhã sem apagar o hoje.',
    a: { nome: 'Guardar', sobra: 'Guardar tudo também é medo. A roupa boa fica anos no armário.', passos: ['Separar um valor pequeno hoje', 'Esperar um dia antes de comprar', 'Anotar os gastos de hoje'] },
    b: { nome: 'Gastar', sobra: 'Gastar para se sentir melhor dura pouco, e a conta chega depois.', passos: ['Usar uma coisa boa que está guardada', 'Fazer um agrado pequeno a alguém', 'Doar uma peça de roupa'] } },
  { id: 'controlar-e-soltar', meio: 'Você cuida do que é seu e deixa o resto andar.',
    a: { nome: 'Controlar', sobra: 'Quem segura tudo cansa, e os outros param de ajudar.', passos: ['Escrever o que depende de mim', 'Marcar a data de uma coisa solta', 'Fazer uma lista de três itens'] },
    b: { nome: 'Soltar', sobra: 'Soltar tudo vira deixar cair. O que era seu fica sem dono.', passos: ['Deixar outra pessoa fazer do jeito dela', 'Riscar uma tarefa que não é minha', 'Sair sem plano por uma hora'] } },
  { id: 'razao-e-emocao', meio: 'Você sente e pensa antes de decidir.',
    a: { nome: 'Razão', sobra: 'Só com a razão, a pessoa explica tudo e não percebe que está triste.', passos: ['Escrever os fatos numa linha só', 'Fazer as contas antes de decidir', 'Dormir antes de responder'] },
    b: { nome: 'Emoção', sobra: 'Só com a emoção, cada hora pede uma coisa, e a decisão muda com o dia.', passos: ['Dar nome ao que estou sentindo', 'Ouvir uma música que mexe comigo', 'Contar a alguém como foi o dia'] } },
];
export const parDeOpostos = (id: string) => PARES.find(item => item.id === id);

/** A balança tem cinco lugares: de -2, todo do primeiro lado, a 2, todo do segundo. Nos extremos, o convite é para o outro lado; perto do meio, para nenhum. */
export function lerBalanca(par: ParDeOpostos, peso: number): { titulo: string; texto: string; passos?: readonly string[] } {
  if (peso === 0) return { titulo: 'Perto do meio', texto: `${par.meio} O meio também se mexe: amanhã pode ser outro.` };
  const [cheio, falta] = peso < 0 ? [par.a, par.b] : [par.b, par.a];
  if (Math.abs(peso) < 2) return { titulo: `Pende para ${cheio.nome.toLowerCase()}`, texto: 'Às vezes é o que o momento pede. Se for por escolha, está bem. Se já faz tempo, olhe para o outro lado.', passos: falta.passos };
  return { titulo: `Quase só ${cheio.nome.toLowerCase()}`, texto: cheio.sobra, passos: falta.passos };
}

/** Cinco jeitos de lidar com dois lados. Nenhum serve para tudo. */
export const JEITOS = [
  { id: 'juntar-os-dois', nome: 'Juntar', de: 'Alquimia e Jung', diz: 'Dos dois lados nasce uma terceira coisa. O alquimista separa, limpa e une. Jung levou a ideia para dentro da pessoa.', serve: 'Quando os dois lados são seus e nenhum quer sair.', exemplo: 'Bel quer segurança e quer viajar. Guarda um pouco por mês e marca a viagem para setembro.', gestos: ['Escrever o que cada lado meu quer', 'Achar uma saída que sirva aos dois', 'Pedir ajuda a quem pensa diferente'] },
  { id: 'alternar', nome: 'Alternar', de: 'Yin e yang, e Heráclito', diz: 'Cada lado tem a sua hora. O frio esquenta, o quente esfria. O grego Heráclito dizia que o caminho que sobe e o que desce são o mesmo.', serve: 'Quando não dá para ter os dois ao mesmo tempo.', exemplo: 'Rui não tenta trabalhar e brincar com a filha juntos. Das seis às sete, o celular fica na gaveta.', gestos: ['Marcar hora para começar e parar', 'Guardar o celular por uma hora', 'Trocar de atividade ao cansar'] },
  { id: 'achar-a-medida', nome: 'Achar a medida', de: 'Aristóteles', diz: 'A virtude fica entre o que falta e o que sobra. A coragem fica entre a covardia e a imprudência. E a medida muda de pessoa para pessoa.', serve: 'Quando o problema é a quantidade.', exemplo: 'Lia ou some dos amigos, ou aceita tudo. Escolhe um encontro por semana.', gestos: ['Escolher um número: quantas vezes por semana', 'Fazer metade do que eu faria', 'Dobrar o que tenho feito pouco'] },
  { id: 'sair-dos-dois', nome: 'Sair dos dois', de: 'O caminho do meio, do Buda', diz: 'O Buda viveu no luxo e depois passou fome por escolha. Largou os dois. O caminho do meio não é um pouco de cada: é um terceiro caminho.', serve: 'Quando os dois lados fazem mal.', exemplo: 'Téo ou trabalha até meia-noite, ou larga tudo por uma semana. Em vez de metade de cada, passa a fechar o computador às seis.', gestos: ['Escrever o que os dois lados têm de ruim', 'Procurar uma terceira opção', 'Fazer uma refeição com calma'] },
  { id: 'escolher-um', nome: 'Escolher um', de: 'Hércules na encruzilhada', diz: 'Na história grega, duas mulheres aparecem para o jovem Hércules, a Virtude e o Vício. Uma oferece a vida difícil e boa, a outra, a vida fácil. As duas estradas não se juntam.', serve: 'Quando um lado é errado, ou quando ficar no meio é só adiar.', exemplo: 'Ana está há um ano entre ficar e sair do curso. Marca o dia de decidir e conta para uma amiga.', gestos: ['Marcar o dia de decidir', 'Dizer não a uma coisa só', 'Contar a alguém o que escolhi'] },
] as const;
export const jeitoDosOpostos = (id: string) => JEITOS.find(item => item.id === id);

/** O que tem endereço próprio em `/altar?opostos=…`. */
export type LugarDosOpostos = 'simbolos' | 'balanca' | 'jeitos';
export const lugarDosOpostos = (id: string): LugarDosOpostos | undefined => simboloDosOpostos(id) ? 'simbolos' : parDeOpostos(id) ? 'balanca' : jeitoDosOpostos(id) ? 'jeitos' : undefined;

export const TEXTOS_DOS_OPOSTOS = {
  abertura: 'Dia e noite, soltar e juntar. Muita tradição desenhou dois lados na mesma figura.',
  estrela: 'Arraste para aproximar os dois.',
  estrelaMundo: 'Quem usa esta estrela',
  simbolos: 'Sete figuras, sete jeitos de dizer a mesma coisa. Escolha uma e toque nos pontos dela.',
  balanca: 'Escolha um par e diga para que lado você tem ido nestes dias.',
  jeitos: 'Equilibrar não é sempre ficar no meio. Há pelo menos cinco jeitos de lidar com dois lados, e nenhum serve para tudo.',
  naoGuarda: 'A balança não é teste nem fica guardada.',
  aviso: 'Nem todo par é para equilibrar. Entre quem machuca e quem é machucado não existe meio do caminho. Se há violência, procure ajuda: 180 para violência contra a mulher, 190 numa emergência.',
  deOnde: 'A história de cada figura vem das fontes acima, e as partes do Bafomé e dos dois anciãos vêm do texto do próprio Lévi. Os pares da balança, os exemplos e os passos são do app.',
  fontes: [
    { nome: 'Transcendental Magic, de Lévi (trad. Waite, 1896)', url: 'https://archive.org/details/transcendentalma00leviuoft' },
    { nome: 'Dogme et Rituel de la Haute Magie', url: 'https://en.wikipedia.org/wiki/Dogme_et_Rituel_de_la_Haute_Magie' },
    { nome: 'Baphomet', url: 'https://en.wikipedia.org/wiki/Baphomet' },
    { nome: 'Caduceus', url: 'https://en.wikipedia.org/wiki/Caduceus' },
    { nome: 'Hexagram', url: 'https://en.wikipedia.org/wiki/Hexagram' },
    { nome: 'Star of David', url: 'https://en.wikipedia.org/wiki/Star_of_David' },
    { nome: 'As above, so below', url: 'https://en.wikipedia.org/wiki/As_above,_so_below' },
    { nome: 'Yin and yang', url: 'https://en.wikipedia.org/wiki/Yin_and_yang' },
    { nome: 'Rebis', url: 'https://en.wikipedia.org/wiki/Rebis' },
    { nome: 'Ardhanarishvara', url: 'https://en.wikipedia.org/wiki/Ardhanarishvara' },
    { nome: 'Janus', url: 'https://en.wikipedia.org/wiki/Janus' },
    { nome: 'Unity of opposites', url: 'https://en.wikipedia.org/wiki/Unity_of_opposites' },
    { nome: 'Golden mean', url: 'https://en.wikipedia.org/wiki/Golden_mean_(philosophy)' },
    { nome: 'Middle Way', url: 'https://en.wikipedia.org/wiki/Middle_Way' },
    { nome: 'Hercules at the crossroads', url: 'https://en.wikipedia.org/wiki/Hercules_at_the_crossroads' },
    { nome: 'Enantiodromia', url: 'https://en.wikipedia.org/wiki/Enantiodromia' },
  ],
} as const;
