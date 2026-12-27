/**
 * Poções por dentro (Matheus, 27/12/2026): uma estante de frascos que se toca. Cada prateleira guarda um tipo: as que curavam, as que dão saber, as que não deixam morrer, as que mandam no outro, as
 * que matam e as que ficam só por fora. A página conta história: não ensina nada para beber, não dá dose nem promete cura. A "poção de hoje", no caldeirão, é feita de gestos, e não de bebida.
 * Os exemplos, as perguntas, os gestos e o caldeirão são do app, em rascunho. Puro.
 */
import type { CenaDeSala, SalaDeCenas } from './salas';

export type SalaDasPocoesId = 'cura' | 'saber' | 'vida' | 'encanto' | 'veneno' | 'fora' | 'caldeirao' | 'livro';
export type SalaDasPocoes = SalaDeCenas<SalaDasPocoesId>;
type Linhas = CenaDeSala['linhas'];

const cena = (id: string, nome: string, tema: string, linhas: Linhas, observe: string, gestos: readonly string[], extra: Partial<CenaDeSala> = {}): CenaDeSala => ({ id, nome, tema, linhas, observe, gestos, ...extra });
const VIDA = 'Na vida real', QUEE = 'O que é', DIZ = 'O que se conta', FAZ = 'Como se faz', VEM = 'De onde vem', SABE = 'O que se sabe', ENSINA = 'O que ela mostra';

const CURA: readonly CenaDeSala[] = [
  cena('colirio', 'O colírio de mil anos', 'Alho, vinho e um vaso de latão', [[QUEE, 'Um remédio para os olhos, num livro inglês do século X. Levava alho, uma planta parente da cebola, vinho e fel de boi, e descansava nove dias num vaso de latão.'], [SABE, 'Em 2015, cientistas refizeram a receita. No laboratório, ela matou uma bactéria que resiste a antibiótico. Tirando um ingrediente, perdia força. Ninguém testou em gente.'], [VIDA, 'A bisavó de Cida anotava tudo num caderno de capa dura. O neto, que estuda farmácia, pediu para fotografar página por página.']], 'Que saber antigo da sua família merece ser conferido, e não jogado fora?', ['Pedir a alguém mais velho uma receita da família', 'Fotografar um caderno antigo', 'Conferir uma informação que sempre repeti'], { cuidado: 'Não ponha isso nem nada caseiro no olho. Olho vermelho que dói ou embaça pede médico.' }),
  cena('triaga', 'A triaga', 'O remédio para tudo', [[DIZ, 'O rei Mitrídates tinha medo de ser envenenado. Dizem que juntou dezenas de antídotos num só preparo. Em Roma, o médico de Nero aumentou a receita, com carne de víbora.'], [SABE, 'Chegou a 64 ingredientes e foi vendida por quase dois mil anos, até o século XX. Muitas vezes levava ópio, o que ajuda a entender por que tanta gente se sentia melhor.'], [VIDA, 'Na bancada de Nilton há onze potes de vitamina. A médica pediu para ver todos. Ficaram dois.']], 'O que você acumula por medo?', ['Levar ao médico a lista do que eu tomo', 'Separar remédios vencidos para o descarte', 'Tirar da rotina algo que não uso']),
  cena('garrafada', 'A garrafada', 'A poção brasileira', [[QUEE, 'Raízes, cascas e folhas de molho em vinho ou cachaça. Quem faz é o raizeiro ou a raizeira, que aprendeu em casa, na mata ou, como alguns contam, em sonho.'], [VEM, 'Junta saber indígena, africano e europeu. Pesquisadores acham que ela descende da triaga dos jesuítas no Brasil, feita com vinho e mel.'], [VIDA, 'Na feira, seu Raimundo pergunta primeiro: "a senhora toma remédio de pressão?" Se toma, ele não vende.']], 'Quem cuida de você faz perguntas antes?', ['Perguntar a uma pessoa mais velha sobre uma planta', 'Conhecer a feira do meu bairro', 'Aprender o nome de uma árvore da minha rua'], { cuidado: 'Garrafada pode intoxicar e mexer com remédio. Num estudo com dez compradas em feira, no Ceará, metade tinha fungo acima do recomendado. Não é para grávidas nem crianças.', atalho: { rotulo: 'A magia popular por dentro', para: '/altar?popular=' } }),
];

const SABER: readonly CenaDeSala[] = [
  cena('tres-gotas', 'As três gotas', 'O caldeirão de Ceridwen', [[DIZ, 'Em Gales, Ceridwen ferve ervas por um ano e um dia, para dar sabedoria ao filho. Três gotas saltam no dedo do menino que mexia. Ele põe o dedo na boca e passa a entender tudo.'], [ENSINA, 'Só as três gotas prestavam. O resto do caldeirão era veneno. Saber não é beber tudo: é reconhecer a parte que serve.'], [VIDA, 'Depois de um curso de oitenta horas, Ivo ficou com três frases na parede. São as que ele usa.']], 'De tudo o que você estudou, quais são as três gotas?', ['Resumir em três frases algo que aprendi', 'Reler uma anotação antiga', 'Ensinar a alguém uma coisa que sei'], { atalho: { rotulo: 'O caldeirão do saber', para: '/altar?celta=caldeirao-do-saber' } }),
  cena('hidromel', 'O hidromel da poesia', 'Quem bebe vira poeta', [[DIZ, 'Na Escandinávia, dois anões matam Kvasir, o mais sábio de todos, e misturam o sangue dele com mel. Odin toma tudo em três goles e foge voando, como águia.'], [ENSINA, 'Na fuga, umas gotas caem para trás. É a parte dos maus poetas, que qualquer um pode pegar.'], [VIDA, 'O primeiro poema de Jonas era ruim, e ele leu assim mesmo no sarau. Na semana seguinte, levou outro.']], 'O que você deixaria sair, mesmo malfeito?', ['Escrever quatro linhas sem corrigir', 'Mostrar a alguém algo que criei', 'Desenhar por dez minutos'], { atalho: { rotulo: 'Odin, na tradição nórdica', para: '/altar?nordica=odin' } }),
  cena('kykeon', 'A taça de Elêusis', 'O segredo que ninguém contou', [[QUEE, 'O kykeon, "o que se mexe", era uma bebida grega de cevada. Nos Mistérios de Elêusis, quem ia ser iniciado jejuava e então a tomava.'], [SABE, 'Há quem pense que ela dava visões. Outros dizem que o jejum, a noite e a festa já bastavam. Quem viu tinha jurado calar, e a dúvida continua.'], [VIDA, 'Na véspera da formatura, a turma subiu o morro em silêncio. Ninguém postou. Até hoje eles se olham e sabem.']], 'Que momento seu fica melhor guardado?', ['Viver um momento bom sem tirar foto', 'Guardar um segredo que me confiaram', 'Jantar com calma, à luz fraca'], { atalho: { rotulo: 'Deméter, na Grécia', para: '/altar?grecia=demeter' } }),
];

const DA_VIDA: readonly CenaDeSala[] = [
  cena('mar-batido', 'O mar batido', 'Amrita, o néctar da Índia', [[DIZ, 'Deuses e demônios enrolam uma serpente numa montanha e puxam, cada lado por sua vez, até o mar virar manteiga. De dentro sai a amrita, que quer dizer "sem morte".'], [ENSINA, 'Um lado sozinho não bate o mar. Os rivais precisaram puxar a mesma corda. Dividir o que saiu dali foi a parte mais difícil.'], [VIDA, 'Os dois vizinhos não se falavam. Para tirar o carro do barro, um empurrou e o outro puxou.']], 'Com quem você precisa puxar a mesma corda?', ['Fazer uma tarefa junto com alguém', 'Agradecer a quem dividiu um trabalho comigo', 'Combinar antes como dividir algo'], { atalho: { rotulo: 'O hinduísmo por dentro', para: '/altar?hinduismo=' } }),
  cena('coelho-da-lua', 'O coelho da Lua', 'Um pilão que nunca para', [[DIZ, 'Olhe as manchas da Lua cheia. Na China, são um coelho de jade que soca, num pilão, o elixir da vida longa para a deusa Chang’e.'], [VEM, 'A história correu a Ásia. No Japão e na Coreia, o mesmo coelho soca bolinho de arroz.'], [VIDA, 'Toda noite, dona Sumiko deixa pronto o café de amanhã. O pó, a xícara, a colher. Ninguém vê.']], 'Que trabalho pequeno e repetido sustenta a sua vida?', ['Procurar o coelho na Lua cheia', 'Deixar algo pronto para amanhã', 'Agradecer a quem faz o trabalho que ninguém vê']),
  cena('imperadores', 'O elixir dos imperadores', 'Beber para não morrer, e morrer', [[DIZ, 'Por séculos, alquimistas da China prepararam elixires com mercúrio e arsênico para o imperador viver para sempre.'], [SABE, 'Vários imperadores morreram disso. Aos poucos, muitos taoistas trocaram o forno pelo próprio corpo: respirar, comer bem, dormir e se mexer.'], [VIDA, 'Rubens tomava um pó que prometia dez anos a menos. O exame do fígado contou outra história.']], 'Que promessa de juventude já custou caro a você?', ['Desconfiar de uma promessa boa demais', 'Marcar um exame que está atrasado', 'Caminhar vinte minutos'], { cuidado: 'Mercúrio, chumbo e arsênico envenenam mesmo em pouca quantidade. Desconfie de pó ou gota sem rótulo.', atalho: { rotulo: 'O Taoismo por dentro', para: '/altar?taoismo=' } }),
];

const ENCANTO: readonly CenaDeSala[] = [
  cena('circe', 'A mesa de Circe', 'A bebida que transforma', [[DIZ, 'Na Odisseia, Circe serve queijo, mel, cevada e vinho com uma droga escondida. Os homens bebem, esquecem a terra deles e viram porcos. Ulisses escapa com uma erva que Hermes lhe dá.'], [ENSINA, 'O perigo não estava na mesa. Estava no que ninguém avisou. Antes de virar porco, eles se esqueceram de casa.'], [VIDA, 'O emprego novo tinha sorvete, jogos e rede. Um ano depois, Tainá percebeu que não via os amigos.']], 'O que é gostoso e está fazendo você esquecer de casa?', ['Ligar para alguém de quem me afastei', 'Voltar a um lugar que me faz bem', 'Reler um plano que deixei de lado'], { atalho: { rotulo: 'Hermes, na Grécia', para: '/altar?grecia=hermes' } }),
  cena('tristao', 'O vinho de Tristão', 'O amor por engano', [[DIZ, 'Isolda ia se casar com o rei Marcos, e a mãe preparou um vinho para os noivos se amarem. No navio, ela e Tristão bebem sem saber, e não se soltam mais.'], [ENSINA, 'Numa das versões, o efeito passa em três anos. Em outra, os dois já se queriam, e o vinho foi só a desculpa.'], [VIDA, '"Foi a festa", dizia Beto. Dez anos de casado depois, ele admite: já olhava para ela no ônibus.']], 'O que você já queria antes de pôr a culpa em outra coisa?', ['Admitir para mim algo que eu quero', 'Contar a alguém como me sinto', 'Passar um tempo a sós com quem amo']),
  cena('filtro-a-venda', 'O filtro à venda', 'Amor não se põe no copo', [[VEM, 'Vender poção de amor é negócio antigo. Em Paris, no século XVII, a Voisin vendia filtros de amor e também venenos. Foi queimada em 1680.'], [ENSINA, 'As duas coisas saíam da mesma loja porque são parecidas: nos dois casos, alguém decide pelo corpo do outro. Amor precisa de um sim.'], [VIDA, 'Lia pagou por uma amarração e esperou três meses. Quem a ouviu chorar, toda semana, foi a prima.']], 'Você quer aquela pessoa ou quer parar de doer?', ['Aceitar um não sem insistir', 'Conversar com alguém sobre uma saudade', 'Perguntar o que o outro quer, e ouvir'], { cuidado: 'Pôr algo escondido na bebida de alguém é crime. Se desconfiar que fizeram isso com você, peça ajuda a alguém de confiança e procure um hospital logo. Emergência: 192. Polícia: 190.', atalho: { rotulo: 'Isso é golpe?', para: '/altar?protecao=masmorra' } }),
];

const VENENO: readonly CenaDeSala[] = [
  cena('uma-palavra', 'Uma palavra só', 'Remédio e veneno', [[QUEE, 'Em grego, "pharmakon" era remédio e também veneno. Daí vem farmácia. Em latim, "potio" era só "bebida", e dela nasceram poção e, em francês, "poison", veneno.'], [ENSINA, 'No século XVI, Paracelso escreveu que é a dose que separa um do outro. Vale para a planta, para a água, para o trabalho e para o conselho.'], [VIDA, 'O café salvou as manhãs de Dora. O sexto do dia era o que tirava o sono dela.']], 'O que faz bem a você e já passou da medida?', ['Parar uma coisa boa antes de cansar', 'Trocar o último café por água', 'Dar um conselho a menos'], { cuidado: 'Se alguém passou mal por algo que bebeu, comeu ou tocou, ligue de graça para o Disque-Intoxicação, 0800 722 6001. Não provoque vômito. Emergência: 192.' }),
  cena('agua-tofana', 'A água de Tofana', 'O frasco com santo no rótulo', [[DIZ, 'Na Itália do século XVII, um veneno era vendido em vidrinhos com a imagem de São Nicolau, como se fosse água de devoção. Muitas compradoras fugiam de maridos violentos.'], [ENSINA, 'Cinco mulheres foram enforcadas em Roma, em 1659. Quase ninguém escreveu sobre o que faltava antes: uma porta para sair.'], [VIDA, 'Na farmácia do bairro, a atendente viu a marca no braço e escreveu um telefone atrás da nota fiscal.']], 'Quem perto de você precisa de uma porta, e não de um julgamento?', ['Perguntar a alguém se está tudo bem', 'Guardar um telefone de ajuda', 'Ouvir uma história sem julgar'], { cuidado: 'Quem sofre violência em casa pode ligar para o 180, de graça, a qualquer hora. Em perigo agora, 190.' }),
  cena('unguento', 'O unguento de voar', 'A vassoura e o sonho', [[DIZ, 'Diziam que as bruxas passavam uma pomada no corpo e saíam voando para a festa. Boa parte das histórias foi arrancada sob tortura ou escrita por quem caçava bruxas.'], [SABE, 'As receitas que sobraram têm plantas que causam delírio e matam. Um pesquisador do século XIX morreu testando nele mesmo. Para muitos historiadores, o voo era sonho, delírio ou invenção.'], [VIDA, 'Zilda voa quase toda semana. Dorme de janela aberta, acorda rindo e anota tudo.']], 'Para onde você voaria hoje à noite?', ['Anotar um sonho ao acordar', 'Dormir sem tela por perto', 'Subir a um lugar alto e olhar longe'], { cuidado: 'Não procure essas plantas para testar. Pequenas quantidades já causam envenenamento grave, até pela pele.', atalho: { rotulo: 'Sonhos e viagem astral', para: '/altar?sonhos=' } }),
];

const FORA: readonly CenaDeSala[] = [
  cena('banho-de-cheiro', 'O banho de cheiro', 'Belém, na véspera de São João', [[QUEE, 'No Pará, as erveiras do mercado Ver-o-Peso misturam ervas cheirosas em água, como a priprioca e o patchouli. O banho pede sorte, amor e caminhos abertos.'], [VEM, 'Ninguém sabe quando começou. A banca e o saber passam de mãe para filha, e hoje as erveiras são patrimônio cultural do estado.'], [VIDA, 'Na bacia de alumínio, a avó de Kelly amassa as folhas à noite. De manhã, a casa inteira cheira a festa.']], 'Que cheiro tem o começo de uma coisa boa?', ['Amassar uma folha e sentir o cheiro', 'Tomar um banho demorado antes de uma festa', 'Comprar algo direto de quem faz'], { modelo: 'banho-ervas', cuidado: 'É só para a pele, e nunca para beber. Teste antes num pedaço pequeno do braço. Longe dos olhos e de feridas.', atalho: { rotulo: 'O banho que fecha o dia', para: '/altar?protecao=banho-que-fecha' } }),
  cena('agua-de-florida', 'A água de Florida', 'Um perfume que virou ritual', [[VEM, 'É uma colônia lançada em Nova York em 1808. O nome fala de flores. Com o tempo, entrou em altares e limpezas do Caribe, dos Andes e do sul dos Estados Unidos.'], [ENSINA, 'Nada nela era secreto. Foi o uso que a fez especial: a mesma água, na mão de quem reza, ganha outro nome.'], [VIDA, 'O perfume barato do avô ainda está na gaveta. Um pouco na mão, e Artur entra na prova como quem vai com ele.']], 'Que cheiro traz alguém de volta para você?', ['Usar um perfume que me lembra alguém', 'Passar um pano cheiroso na mesa', 'Abrir uma gaveta de lembranças'], { cuidado: 'Colônia tem álcool e pega fogo. Nunca use perto de vela acesa. Não é para beber.' }),
  cena('frasco-de-ver', 'O frasco de ver', 'Uma poção para os olhos', [[FAZ, 'Lave um vidro bonito. Ponha água, uma flor ou uma folha que você conhece e feche. Deixe onde a luz passa. Escolha uma palavra para ele.'], [ENSINA, 'Não se bebe nem se passa. Ele fica ali para lembrar a palavra toda vez que você olhar. Troque a água em um ou dois dias.'], [VIDA, 'O vidro azul de Noêmia já foi de remédio. Hoje mora na janela, com uma folha de louro e a palavra "calma".']], 'Que palavra você poria na janela?', ['Pôr uma flor num vidro bonito', 'Escrever uma palavra e deixar à vista', 'Lavar um vidro e dar outro uso a ele'], { cuidado: 'Escreva "não beber" se houver criança em casa, e deixe no alto.', atalho: { rotulo: 'Os meus preparos', para: '/altar?aba=objetos' } }),
];

export const SALAS_DAS_POCOES: readonly SalaDasPocoes[] = [
  { id: 'cura', nome: 'As que curavam', curto: 'Curar', lugar: 'O frasco verde', x: 29, y: 25, tema: 'Remédio antigo', uma: 'frasco', abertura: 'Antes da farmácia havia o caldeirão. Umas receitas funcionavam por um motivo que ninguém sabia. Outras só tinham boa fama.', cenas: CURA },
  { id: 'saber', nome: 'As que dão saber', curto: 'Saber', lugar: 'O frasco dourado', x: 71, y: 25, tema: 'Inspiração', uma: 'frasco', abertura: 'Em muitas histórias, a sabedoria se bebe. E quase nunca quem bebe é quem devia.', cenas: SABER },
  { id: 'vida', nome: 'As que não deixam morrer', curto: 'Viver', lugar: 'O frasco azul', x: 29, y: 46, tema: 'Imortalidade', uma: 'frasco', abertura: 'Néctar, elixir, água da vida: a bebida mais procurada do mundo. Ninguém achou. O que se achou no caminho vale a visita.', cenas: DA_VIDA },
  { id: 'encanto', nome: 'As que mandam no outro', curto: 'Encantar', lugar: 'O frasco rosa', x: 71, y: 46, tema: 'Filtros', uma: 'frasco', abertura: 'Poções que mudam a vontade de alguém. As histórias são lindas, e quase todas acabam mal.', cenas: ENCANTO },
  { id: 'veneno', nome: 'As que matam', curto: 'Matar', lugar: 'O frasco roxo', x: 29, y: 67.5, tema: 'Veneno', uma: 'frasco', abertura: 'A mesma palavra já serviu para remédio e veneno. Esta prateleira é para ler, e não para abrir.', cenas: VENENO },
  { id: 'fora', nome: 'Só por fora', curto: 'Por fora', lugar: 'O frasco laranja', x: 71, y: 67.5, tema: 'Banho, cheiro e olhar', uma: 'frasco', abertura: 'As que dá para fazer em casa. Nenhuma se bebe.', cenas: FORA },
  { id: 'caldeirao', nome: 'A poção de hoje', curto: 'Misturar', lugar: 'O caldeirão', x: 32, y: 87.5, tema: 'Uma poção de gestos', abertura: 'Esta não se bebe: se faz. Escolha três medidas e veja o que sai do caldeirão.', cenas: [] },
  { id: 'livro', nome: 'O livro da boticária', curto: 'Livro', lugar: 'O livro aberto', x: 75, y: 87.5, tema: 'Palavras, história e fontes', abertura: 'O que cada nome quer dizer, por onde a poção passou e onde ler mais.', cenas: [] },
];

/** O que se confere antes de beber algo que alguém preparou. */
export const ANTES_DE_BEBER: readonly { id: string; nome: string; falta: string }[] = [
  { id: 'planta', nome: 'Sei o nome certo de cada planta', falta: 'o nome certo de cada planta' },
  { id: 'quem', nome: 'Sei quem fez, quando e com o quê', falta: 'quem fez, quando e com o quê' },
  { id: 'remedio', nome: 'Perguntei se combina com os meus remédios', falta: 'se combina com os seus remédios' },
  { id: 'gravidez', nome: 'Não é para criança, nem para quem está grávida ou amamentando', falta: 'se é para criança, ou para quem está grávida ou amamentando' },
  { id: 'saude', nome: 'Um profissional de saúde viu a lista', falta: 'mostrar a lista a um profissional de saúde' },
];
/** Com tudo marcado, o app ainda não diz que faz bem. */
export function lerRotulo(marcados: ReadonlySet<string>): { pronto: boolean; texto: string } {
  const faltam = ANTES_DE_BEBER.filter(item => !marcados.has(item.id));
  if (!marcados.size) return { pronto: false, texto: 'Marque o que você já sabe. Nada fica guardado.' };
  if (faltam.length) return { pronto: false, texto: `Ainda não beba. Falta saber ${faltam[0].falta}${faltam.length > 1 ? `, e mais ${faltam.length - 1}` : ''}.` };
  return { pronto: true, texto: 'Você conferiu o principal. O app não sabe se faz bem: siga o que o profissional disse, e pare se sentir algo estranho.' };
}

export interface Medida { id: string; nome: string; gesto: string; cor: string }
export const MEDIDAS: { readonly [K in 'base' | 'falta' | 'toque']: { pergunta: string; itens: readonly Medida[] } } = {
  base: { pergunta: 'Primeiro, a base', itens: [
    { id: 'agua', nome: 'Água', gesto: 'Beber um copo de água bem devagar', cor: '#4fb0e6' }, { id: 'passos', nome: 'Passos', gesto: 'Andar dez minutos', cor: '#6cc47c' }, { id: 'sopro', nome: 'Sopro', gesto: 'Soltar o ar devagar, cinco vezes', cor: '#b9a4f4' }] },
  falta: { pergunta: 'Agora, o que falta hoje', itens: [
    { id: 'coragem', nome: 'Coragem', gesto: 'Fazer cinco minutos do que venho adiando', cor: '#e9543c' }, { id: 'calma', nome: 'Calma', gesto: 'Ficar cinco minutos sem tela', cor: '#3c7cd6' }, { id: 'clareza', nome: 'Clareza', gesto: 'Escrever em três linhas o que me preocupa', cor: '#f2cc42' },
    { id: 'alegria', nome: 'Alegria', gesto: 'Ouvir uma música inteira sem fazer mais nada', cor: '#ff9340' }, { id: 'descanso', nome: 'Descanso', gesto: 'Deitar meia hora mais cedo', cor: '#7250c4' }, { id: 'carinho', nome: 'Carinho', gesto: 'Mandar uma mensagem para quem eu gosto', cor: '#ec68a2' }] },
  toque: { pergunta: 'Por fim, um toque', itens: [
    { id: 'riso', nome: 'Um riso', gesto: 'Rever algo que me faz rir', cor: '#ffd97a' }, { id: 'ordem', nome: 'Um canto em ordem', gesto: 'Arrumar um canto pequeno da casa', cor: '#8fe0c8' }, { id: 'ceu', nome: 'Um pouco de céu', gesto: 'Olhar o céu por um minuto', cor: '#a8d8ff' }] },
};
export type ParteDaPocao = keyof typeof MEDIDAS;
export type Escolha = Readonly<Partial<Record<ParteDaPocao, string>>>;
export const PARTES_DA_POCAO: readonly ParteDaPocao[] = ['base', 'falta', 'toque'];
const medida = (parte: ParteDaPocao, id?: string) => MEDIDAS[parte].itens.find(item => item.id === id);

/** As cores que já caíram no caldeirão, na ordem. */
export const coresDaPocao = (escolha: Escolha) => PARTES_DA_POCAO.map(parte => medida(parte, escolha[parte])?.cor).filter((cor): cor is string => !!cor);
/** Três medidas viram uma poção: o nome e três gestos. */
export function preparar(escolha: Escolha): { nome: string; gestos: readonly string[] } | null {
  const [base, falta, toque] = PARTES_DA_POCAO.map(parte => medida(parte, escolha[parte]));
  return base && falta && toque ? { nome: `Poção de ${falta.nome.toLowerCase()}, com ${toque.nome.toLowerCase()}`, gestos: [base.gesto, falta.gesto, toque.gesto] } : null;
}

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DAS_POCOES = {
  abertura: 'Bebidas que curam, encantam, dão sabedoria ou matam: quase todo povo tem uma. Aqui elas moram numa estante, com a história de cada frasco e o que cabe na sua vida.',
  mapa: 'Toque num frasco. O caldeirão e o livro ficam no balcão.',
  rotulo: 'Alguém deu a você uma garrafada, um chá ou umas gotas? Confira antes.', rotuloNota: 'Na dúvida, não beba. Se alguém passou mal, o Disque-Intoxicação atende de graça no 0800 722 6001. Emergência: 192.',
  misturaNota: 'É uma brincadeira do app, feita de gestos comuns. Nada fica guardado e nada promete resultado. Um gesto só já basta.',
  aviso: 'A página conta história e crença. Ela não ensina nada para beber, não dá dose e não promete cura. Planta também faz mal. Não troque nem pare um remédio por causa de uma poção: converse com quem cuida de você.',
  palavras: [
    { nome: 'Poção', texto: 'Do latim "potio", bebida. É o nome geral.' },
    { nome: 'Elixir', texto: 'Veio do árabe "al-iksir". Era a substância que os alquimistas procuravam para mudar o metal e curar. Depois virou nome de remédio líquido.' },
    { nome: 'Filtro', texto: 'Do grego "philtron", a bebida que faz amar.' },
    { nome: 'Garrafada', texto: 'Plantas de molho em vinho ou cachaça. Não se separa nada.' },
    { nome: 'Espagíria', texto: 'O caminho dos alquimistas: separar a planta em partes, limpar cada uma e juntar de novo.' },
  ],
  historia: [
    { nome: 'Século VIII a.C.', texto: 'Na Odisseia, Circe muda homens em porcos com uma bebida.' },
    { nome: 'Século I', texto: 'O médico de Nero aumenta a receita de Mitrídates. Nasce a triaga.' },
    { nome: 'Século X', texto: 'Na Inglaterra, um livro de medicina guarda o colírio de alho e vinho.' },
    { nome: 'Século XII', texto: 'Na França, Béroul e Thomas contam o vinho de Tristão e Isolda.' },
    { nome: 'Século XVI', texto: 'Jesuítas fazem no Brasil uma triaga com vinho e mel. No País de Gales, escreve-se a história das três gotas.' },
    { nome: '1659 e 1680', texto: 'Roma enforca as vendedoras da água de Tofana. Paris queima a Voisin.' },
    { nome: '1808', texto: 'Em Nova York, começa a ser vendida a água de Florida.' },
    { nome: '2015', texto: 'Um laboratório refaz o colírio de mil anos, e ele mata bactérias.' },
  ],
  deOnde: 'As histórias estão resumidas a partir das fontes. Os exemplos, as perguntas, os gestos, o frasco de ver e a poção de hoje são do app, em rascunho.',
  fontes: [
    wiki('Poção', 'Potion'), wiki('Pharmakon', 'Pharmakon'), wiki('A triaga', 'Theriac'), wiki('O colírio de Bald', 'Bald%27s_eyesalve'), { nome: 'O teste de 2015', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4542191' }, { nome: 'O teste de 2020: só funciona com tudo junto', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7387442' },
    { nome: 'Os fazedores de garrafadas no Amazonas, revista Identidade', url: 'https://revistas.est.edu.br/Identidade/article/download/3116/2612/5496' }, { nome: 'Dez garrafadas de feira analisadas, Unilab', url: 'https://repositorio.unilab.edu.br/jspui/bitstream/123456789/5468/1/F%C3%81BIO%20MORAIS%20DA%20SILVA.pdf' },
    wiki('A história de Taliesin', 'Hanes_Taliesin'), wiki('O hidromel da poesia', 'Mead_of_poetry'), wiki('Kykeon', 'Kykeon'), wiki('Amrita', 'Amrita'), wiki('O coelho da Lua', 'Moon_rabbit'), wiki('Elixires e veneno na China', 'Chinese_alchemical_elixir_poisoning'),
    wiki('Tristão e Isolda', 'Tristan_and_Iseult'), wiki('A água de Tofana', 'Aqua_Tofana'), wiki('O unguento de voar', 'Flying_ointment'),
    { nome: 'As erveiras do Ver-o-Peso, O Liberal', url: 'https://www.oliberal.com/belem/dia-de-sao-joao-erveiras-do-ver-o-peso-mantem-tradicao-do-banho-de-cheiro-veja-as-dicas-1.696362' }, wiki('A água de Florida', 'Florida_Water'),
    { nome: 'Disque-Intoxicação, Conselho Federal de Medicina', url: 'https://portal.cfm.org.br/noticias/anvisa-cria-disque-intoxicacao/' },
  ],
} as const;
