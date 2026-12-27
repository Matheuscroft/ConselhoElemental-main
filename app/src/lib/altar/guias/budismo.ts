/**
 * O Budismo por dentro (Matheus, 25/12/2026): um jardim de templo em que cada parte abre uma sala. A roda do samsara tem os textos em `samsara.ts`. As listas saem dos textos antigos citados no
 * fim do arquivo; os exemplos, as perguntas, os gestos e "Antes de falar" são do app, em rascunho. É uma religião viva: a página apresenta,
 * não ensina rito de escola nem fala em nome dela, e o Buda aparece como na arte mais antiga, pela árvore e pelo assento vazio. Puro.
 */
import type { SalaDeCenas, CenaDeSala } from './salas';
import { ANEIS_DA_RODA } from './samsara';

export type SalaDoJardimId = 'verdades' | 'caminho' | 'preceitos' | 'coracao' | 'obstaculos' | 'joias' | 'meditar' | 'historia' | 'roda';
export type SalaDoJardim = SalaDeCenas<SalaDoJardimId>;

const VERDADES: readonly CenaDeSala[] = [
  { id: 'dor', nome: 'Existe a dor', tema: 'A primeira: olhar de frente',
    linhas: [['O que diz', 'Nascer, adoecer, envelhecer e morrer doem. Perder quem se ama dói. Não ter o que se quer também.'], ['A palavra', 'No original é dukkha. Vai da dor forte àquele incômodo de que falta alguma coisa. "Sofrimento" é só uma das traduções.'], ['Na vida real', 'Clara diz a todos que está ótima. Um dia conta a uma amiga que está cansada. Nada se resolveu, e mesmo assim ela respira melhor.']],
    observe: 'O que está doendo, e você ainda não disse?', gestos: ['Dizer a alguém o que está difícil', 'Escrever uma dor em uma frase', 'Descansar sem me justificar'],
    cuidado: 'Olhar a dor não é aguentar maus-tratos. Se há violência, ligue 190 ou 180. Se pesar demais, o CVV atende pelo 188.' },
  { id: 'sede', nome: 'A dor tem uma causa', tema: 'A segunda: a sede que não passa',
    linhas: [['O que diz', 'O que alimenta a dor é a sede: querer sempre mais, querer ser outra coisa, querer que algo suma.'], ['A palavra', 'Tanha, que quer dizer sede.'], ['Na vida real', 'Rui troca de celular e fica feliz por uma semana. Logo está olhando o próximo. Ele percebe que a sede continua, só muda de copo.']],
    observe: 'Do que você tem sede, e nunca basta?', gestos: ['Esperar um dia antes de comprar', 'Anotar o que eu queria sentir', 'Ficar uma noite sem rede social'] },
  { id: 'alivio', nome: 'A dor pode cessar', tema: 'A terceira: soltar',
    linhas: [['O que diz', 'Quando a sede se apaga, a dor que vem dela também cessa.'], ['A palavra', 'Nirvana, que quer dizer apagar, como uma chama. Para o budismo é a libertação, e não um lugar.'], ['Na vida real', 'Bia passou meses querendo ouvir um pedido de desculpas. Numa tarde nota que parou de esperar. O que houve continua errado, mas já não manda no dia dela.']],
    observe: 'O que ficou mais leve quando você parou de segurar?', gestos: ['Soltar uma cobrança antiga', 'Apagar uma conversa que me prende', 'Lembrar de um dia em que me senti em paz'] },
  { id: 'saida', nome: 'Existe um caminho', tema: 'A quarta: um passo depois do outro',
    linhas: [['O que diz', 'A saída é o caminho de oito partes. Passa pelo meio: nem viver atrás de prazer, nem se castigar.'], ['A imagem', 'O caminho do meio. O próprio Buda, dizem os textos, tinha tentado os dois extremos.'], ['Na vida real', 'Toda segunda, Léo começa uma dieta dura, e na quarta desiste. Agora troca só o lanche da tarde. Já faz dois meses.']],
    observe: 'Onde você vai do tudo ao nada?', gestos: ['Escolher uma mudança pequena', 'Fazer metade do que eu planejava', 'Parar antes de ficar exausto'] },
];

const CAMINHO: readonly CenaDeSala[] = [
  { id: 'entender', nome: 'Entendimento correto', tema: 'Ver as coisas como são',
    linhas: [['O que é', 'Entender as quatro verdades, e que todo gesto deixa uma consequência.'], ['Em qual grupo', 'Sabedoria.'], ['Na vida real', 'Ivo chegou atrasado e culpou o trânsito. No fundo, saiu tarde. Quando admite isso, sabe o que mudar.']],
    observe: 'Que história você conta para não ver um fato?', gestos: ['Separar o que houve do que imaginei', 'Perguntar antes de concluir', 'Admitir uma parte que foi minha'] },
  { id: 'intencao', nome: 'Intenção correta', tema: 'De onde sai o gesto',
    linhas: [['O que é', 'Agir por desapego, boa vontade e sem querer ferir.'], ['Em qual grupo', 'Sabedoria.'], ['Na vida real', 'Antes de mandar a mensagem, Nara se pergunta: quero resolver ou quero vencer? Apaga duas linhas e manda o resto.']],
    observe: 'Você quer resolver, ou quer ter razão?', gestos: ['Parar um segundo antes de agir', 'Fazer um favor sem contar a ninguém', 'Escolher uma intenção para o dia'] },
  { id: 'fala', nome: 'Fala correta', tema: 'A palavra que não fere',
    linhas: [['O que é', 'Não mentir, não criar intriga, não ofender e não falar por falar.'], ['Em qual grupo', 'Ética.'], ['Na vida real', 'No grupo da família começa uma fofoca. Davi não entra nela. Liga para a pessoa e pergunta como ela está.']],
    observe: 'O que você diria de outro jeito, se a pessoa estivesse ouvindo?', gestos: ['Não repetir uma fofoca hoje', 'Fazer um elogio sincero', 'Ouvir sem preparar a resposta'] },
  { id: 'acao', nome: 'Ação correta', tema: 'O corpo que não fere',
    linhas: [['O que é', 'Não matar, não roubar e não usar o sexo para ferir ninguém.'], ['Em qual grupo', 'Ética.'], ['Na vida real', 'O caixa devolve troco a mais. Ana volta e entrega. São dez reais, e ela dorme bem.']],
    observe: 'O que você faz quando ninguém está vendo?', gestos: ['Devolver uma coisa emprestada', 'Cuidar de um bicho ou de uma planta', 'Consertar um estrago que causei'] },
  { id: 'sustento', nome: 'Meio de vida correto', tema: 'Ganhar a vida sem fazer mal',
    linhas: [['O que é', 'Viver de um trabalho honesto. Um texto antigo cita cinco comércios a evitar: armas, gente, carne, bebida e veneno.'], ['Em qual grupo', 'Ética.'], ['Na vida real', 'Pedem a Téo que esconda um defeito do produto. Ele fala do defeito e oferece desconto. Vende menos naquele dia, e o cliente volta.']],
    observe: 'O seu trabalho combina com o que você acha certo?', gestos: ['Ser claro com um cliente ou colega', 'Terminar no prazo o que prometi', 'Agradecer a quem trabalha comigo'], atalho: { rotulo: 'Abrir o Ofício', para: '/oficio' },
    cuidado: 'Muita gente não pode escolher o trabalho que tem. Isto é para pensar, e não para culpar ninguém.' },
  { id: 'esforco', nome: 'Esforço correto', tema: 'Nem frouxo, nem apertado',
    linhas: [['O que é', 'Evitar o que faz mal e ainda não veio, largar o que já veio, começar o que faz bem e manter o que já existe.'], ['Em qual grupo', 'Treino da mente.'], ['Na vida real', 'Um texto antigo compara com a corda de um instrumento: frouxa não toca, apertada demais desafina. Mila estuda uma hora boa, e para.']],
    observe: 'A sua corda está frouxa ou apertada demais?', gestos: ['Trabalhar com uma pausa marcada', 'Tirar um gatilho da minha frente', 'Repetir um hábito que já deu certo'], atalho: { rotulo: 'Ver os seus hábitos', para: '/rituais' } },
  { id: 'atencao', nome: 'Atenção correta', tema: 'Estar onde o corpo está',
    linhas: [['O que é', 'Notar o corpo, as sensações, a mente e o que passa por ela, sem se agarrar.'], ['Em qual grupo', 'Treino da mente.'], ['Na vida real', 'Gil lava a louça pensando na reunião de amanhã. Volta para a água morna nas mãos. Dura cinco segundos, e já é prática.']],
    observe: 'O que o seu corpo está sentindo agora?', gestos: ['Lavar a louça prestando atenção', 'Comer sem tela', 'Notar três sons ao redor'], modelo: 'sentar-e-voltar' },
  { id: 'concentracao', nome: 'Concentração correta', tema: 'A mente que assenta',
    linhas: [['O que é', 'Reunir a mente num ponto só, até ela ficar firme e calma. É o que a meditação treina.'], ['Em qual grupo', 'Treino da mente.'], ['Na vida real', 'Sara fecha as abas, põe o celular em outro cômodo e lê dez páginas. Fazia meses que não lia assim.']],
    observe: 'Quando foi a última vez que você fez uma coisa só?', gestos: ['Fazer uma coisa de cada vez', 'Deixar o celular em outro cômodo', 'Respirar com atenção por cinco minutos'], modelo: 'sentar-e-voltar' },
];

const PRECEITOS: readonly CenaDeSala[] = [
  { id: 'nao-ferir', nome: 'Não matar', tema: 'Cuidar da vida', linhas: [['O preceito', 'Não tirar a vida de nenhum ser.'], ['O outro lado', 'Proteger, socorrer, ter gentileza.'], ['Na vida real', 'Há uma aranha no banheiro. Luca pega um copo e um papel e a leva para o jardim.']], observe: 'A quem você pode poupar uma dor hoje?', gestos: ['Levar um inseto para fora', 'Dirigir com calma', 'Fazer uma refeição sem carne'], cuidado: 'Nem todo budista é vegetariano. Isso muda de escola para escola e de país para país.' },
  { id: 'nao-tomar', nome: 'Não roubar', tema: 'Pegar só o que é dado', linhas: [['O preceito', 'Não tomar o que não foi dado.'], ['O outro lado', 'Ser generoso. Vale também para o tempo e a ideia dos outros.'], ['Na vida real', 'Na reunião elogiam a ideia de Rafa. A ideia era de uma colega, e Rafa diz o nome dela.']], observe: 'O que você toma dos outros sem notar?', gestos: ['Dar crédito a quem teve a ideia', 'Chegar na hora', 'Doar algo em bom estado'] },
  { id: 'respeito', nome: 'Não ferir pelo sexo', tema: 'Respeito no desejo', linhas: [['O preceito', 'Não usar o sexo de um jeito que faça mal.'], ['O outro lado', 'Consentimento, honestidade e cuidado com quem está com você.'], ['Na vida real', 'Os dois conversam sobre o que cada um quer, e o que não quer. Dá um pouco de vergonha, e depois dá alívio.']], observe: 'O seu desejo leva em conta a outra pessoa?', gestos: ['Ter uma conversa honesta a dois', 'Respeitar um não na primeira vez', 'Dizer com clareza o que não quero'], cuidado: 'Cada época leu este preceito à sua maneira. Aqui ele fala de não ferir, e não de quem se ama.' },
  { id: 'verdade', nome: 'Não mentir', tema: 'A palavra que se sustenta', linhas: [['O preceito', 'Não dizer o que é falso.'], ['O outro lado', 'Ser alguém em quem se confia.'], ['Na vida real', 'Lu ia inventar uma desculpa para não ir à festa. Escreve: "hoje quero ficar em casa, me chama na próxima?". Ninguém se ofende.']], observe: 'Que mentira pequena você repete?', gestos: ['Recusar um convite sem inventar', 'Corrigir uma informação que passei', 'Cumprir uma promessa pequena'] },
  { id: 'mente-clara', nome: 'Não se intoxicar', tema: 'A mente clara', linhas: [['O preceito', 'Evitar bebida e drogas que tiram o cuidado com o que se faz.'], ['O outro lado', 'Lucidez e responsabilidade.'], ['Na vida real', 'Na sexta, Caio nota que bebe para não pensar na semana. Liga para um amigo e vai caminhar.']], observe: 'O que você usa para não sentir?', gestos: ['Passar a noite de hoje sem beber', 'Beber água entre um copo e outro', 'Trocar uma hora de tela por ar livre'], cuidado: 'Dependência não é falta de vontade, e parar de repente pode ser perigoso. O CAPS atende de graça pelo SUS.', atalho: { rotulo: 'Beber água na Fonte', para: '/hidratacao' } },
];

const CORACAO: readonly CenaDeSala[] = [
  { id: 'bondade', nome: 'Bondade amorosa', tema: 'Metta: querer o bem', linhas: [['O que é', 'Desejar que o outro esteja bem. Um poema antigo compara com a mãe que protege o filho único.'], ['O oposto', 'A má vontade.'], ['Parece, mas não é', 'O apego: gostar de alguém pelo que a pessoa me dá.'], ['Na vida real', 'No ônibus lotado, Iara olha em volta e pensa: que essa gente chegue bem em casa. A viagem muda.']], observe: 'A quem é fácil querer bem? E a você?', gestos: ['Desejar o bem a um desconhecido', 'Falar comigo como falo com um amigo', 'Mandar uma mensagem carinhosa'], modelo: 'desejar-o-bem', atalho: { rotulo: 'Ver os seus Laços', para: '/lacos' } },
  { id: 'compaixao', nome: 'Compaixão', tema: 'Karuna: não virar o rosto', linhas: [['O que é', 'Ver a dor do outro e querer que ela passe.'], ['O oposto', 'A crueldade.'], ['Parece, mas não é', 'Afundar junto na tristeza. Aí são duas pessoas precisando de ajuda.'], ['Na vida real', 'O pai de um amigo morreu. Beto não sabe o que dizer. Leva comida, senta ao lado e fica.']], observe: 'De que dor você costuma desviar o olhar?', gestos: ['Perguntar "como posso ajudar?"', 'Levar comida a quem está mal', 'Ouvir sem dar conselho'], cuidado: 'Ter compaixão não é aceitar violência, nem se gastar até cair. Você também conta.' },
  { id: 'alegria', nome: 'Alegria pelo outro', tema: 'Mudita: festejar junto', linhas: [['O que é', 'Ficar feliz com a felicidade de outra pessoa.'], ['O oposto', 'A inveja e a má vontade com o sucesso alheio.'], ['Parece, mas não é', 'A euforia: entrar na festa e esquecer de quem ela é.'], ['Na vida real', 'A amiga passou no concurso que Vera também tentou. Vera sente um aperto. Depois liga e dá os parabéns de verdade. As duas coisas cabem.']], observe: 'De quem é a alegria que incomoda você?', gestos: ['Dar os parabéns com vontade', 'Contar uma conquista de outra pessoa', 'Comemorar uma vitória pequena'] },
  { id: 'equilibrio', nome: 'Equilíbrio', tema: 'Upekkha: firme e aberto', linhas: [['O que é', 'Ficar inteiro no elogio e na crítica, no ganho e na perda.'], ['O oposto', 'Ir de um lado ao outro, entre a cobiça e a mágoa.'], ['Parece, mas não é', 'A indiferença. Equilíbrio se importa, só não se afoga.'], ['Na vida real', 'O filho de Dora quer largar a faculdade. Ela diz o que pensa, oferece ajuda e aceita que a escolha é dele.']], observe: 'O que você tenta controlar, e não é seu?', gestos: ['Deixar alguém escolher por si', 'Receber uma crítica sem rebater', 'Esperar a poeira baixar para decidir'] },
];

const OBSTACULOS: readonly CenaDeSala[] = [
  { id: 'desejo', nome: 'Desejo', tema: 'A água tingida', linhas: [['A imagem', 'Uma tigela com tinta na água. A cor é bonita, e você não vê o seu rosto.'], ['Como aparece', '"Só mais um vídeo." "Só mais um pedaço."'], ['O que ajuda', 'Olhar a coisa inteira, com o lado sem graça também. Esperar a onda passar.'], ['Na vida real', 'Às onze da noite, Jô abre o aplicativo de compras. Põe tudo no carrinho e fecha. De manhã só quer uma das cinco coisas.']], observe: 'Você quer isso, ou quer parar de sentir falta?', gestos: ['Esperar dez minutos antes de ceder', 'Deixar o carrinho para amanhã', 'Guardar o doce no alto do armário'] },
  { id: 'raiva', nome: 'Raiva', tema: 'A água fervendo', linhas: [['A imagem', 'A água ferve e transborda. Não dá para ver nada ali dentro.'], ['Como aparece', 'Repassar a briga na cabeça e ganhar todas.'], ['O que ajuda', 'Bondade. Se ainda não dá com a pessoa, comece por você.'], ['Na vida real', 'Nico escreve um e-mail furioso, salva e sai para andar. Na volta, corta metade.']], observe: 'Quanto da raiva é dor?', gestos: ['Andar um quarteirão antes de responder', 'Salvar o texto e reler amanhã', 'Lavar o rosto com água fria'], modelo: 'desejar-o-bem' },
  { id: 'torpor', nome: 'Preguiça e torpor', tema: 'A água coberta de musgo', linhas: [['A imagem', 'O musgo e as plantas cobrem a água. Ela está parada há tempo demais.'], ['Como aparece', 'Moleza, sono fora de hora, "depois eu vejo".'], ['O que ajuda', 'Movimento, luz, e começar bem pequeno.'], ['Na vida real', 'Lia não consegue arrumar o quarto. Resolve arrumar só a cama. Acaba fazendo a mesa também.']], observe: 'É preguiça, ou é cansaço?', gestos: ['Abrir a janela e me alongar', 'Fazer só os primeiros dois minutos', 'Dormir mais cedo hoje'], cuidado: 'Moleza que dura semanas pode ser doença, falta de sono ou depressão. Vale procurar um profissional.', atalho: { rotulo: 'Cuidar do Repouso', para: '/repouso' } },
  { id: 'agitacao', nome: 'Agitação e remorso', tema: 'A água ao vento', linhas: [['A imagem', 'O vento bate, e a água treme sem parar.'], ['Como aparece', 'Pular de tarefa em tarefa. Remoer o que já foi.'], ['O que ajuda', 'Acalmar o corpo primeiro. O que dá para reparar, reparar.'], ['Na vida real', 'Edu abre nove abas e não termina nada. Fecha todas, respira dez vezes e escolhe uma.']], observe: 'O que você está tentando não ouvir, correndo tanto?', gestos: ['Respirar fundo dez vezes', 'Pedir desculpa por uma coisa', 'Fechar tudo e escolher uma tarefa'], modelo: 'sentar-e-voltar' },
  { id: 'duvida', nome: 'Dúvida', tema: 'A água com lama, no escuro', linhas: [['A imagem', 'A água está turva, e ainda por cima no escuro.'], ['Como aparece', 'Ficar parado na encruzilhada, trocando de plano toda semana.'], ['O que ajuda', 'Separar o que faz bem do que faz mal, perguntar a quem sabe e testar.'], ['Na vida real', 'Mia não sabe se muda de curso. Em vez de pensar mais um mês, assiste a uma aula do outro.']], observe: 'O que você precisaria testar para saber?', gestos: ['Fazer um teste pequeno esta semana', 'Perguntar a quem já passou por isso', 'Escrever prós e contras'], cuidado: 'Fazer perguntas não é o obstáculo. O obstáculo é a dúvida que não deixa sair do lugar.' },
];

const JOIAS: readonly CenaDeSala[] = [
  { id: 'buda', nome: 'O Buda', tema: 'Aquele que despertou', linhas: [['O que é', 'Um homem, Sidarta Gautama, que acordou para como as coisas são. Não é um deus criador.'], ['Outro sentido', 'Para muitas escolas, há muitos budas, e todo ser pode despertar.'], ['No desenho', 'A árvore e o assento vazio. Na arte mais antiga ele quase não aparece em forma de gente.'], ['Na vida real', 'Quando perde a paciência com os filhos, Marta pensa em alguém que admira pela calma. Pergunta o que essa pessoa faria.']], observe: 'Quem mostra a você que dá para ser melhor?', gestos: ['Lembrar de alguém que admiro', 'Ler uma página que me inspira', 'Agradecer a um professor'] },
  { id: 'darma', nome: 'O Darma', tema: 'O ensinamento, e como as coisas são', linhas: [['O que é', 'O que o Buda ensinou. A mesma palavra fala de como as coisas são.'], ['A imagem', 'A roda. A primeira fala do Buda é chamada de "pôr a roda em movimento".'], ['Na vida real', 'Dizem os textos que o ensino é como uma jangada: serve para atravessar o rio, e não para carregar nas costas depois.']], observe: 'O que você já aprendeu, e ainda não usa?', gestos: ['Pôr em prática uma coisa que li', 'Reler uma anotação antiga', 'Ensinar algo que me ajudou'], atalho: { rotulo: 'Abrir a Biblioteca', para: '/biblioteca' } },
  { id: 'sanga', nome: 'A Sanga', tema: 'Quem caminha junto', linhas: [['O que é', 'A comunidade. Em sentido estrito, monges e monjas. Hoje muitos grupos usam a palavra para todos os que praticam.'], ['Na vida real', 'Sozinho, Otto larga a meditação em uma semana. Com três amigos, às terças, já dura um ano.']], observe: 'Com quem você caminha?', gestos: ['Marcar algo fixo com um amigo', 'Aceitar um convite', 'Perguntar a alguém como vai'], cuidado: 'Grupo sério não proíbe perguntas, não afasta você da família e não exige dinheiro nem favores do corpo. Há mestres que já abusaram da confiança.', atalho: { rotulo: 'Ver os seus Laços', para: '/lacos' } },
];

const MEDITAR: readonly CenaDeSala[] = [
  { id: 'sentar', nome: 'Sentar e respirar', tema: 'O ar entra, o ar sai', linhas: [['Como fazer', 'Sente-se firme, na almofada ou na cadeira. Sinta o ar. A mente vai fugir. Note, e volte.'], ['O segredo', 'Voltar é a prática. Fugir vinte vezes e voltar vinte vezes não é errar.'], ['Quanto tempo', 'Comece com três minutos. Todo dia vale mais do que muito.']], observe: 'Para onde a sua mente foge?', gestos: ['Sentar três minutos em silêncio', 'Sentir o ar antes de levantar da cama', 'Desligar as notificações por uma hora'], modelo: 'sentar-e-voltar' },
  { id: 'querer-bem', nome: 'Querer o bem', tema: 'Começa em você e se espalha', linhas: [['Como fazer', 'Diga por dentro: "que eu esteja bem". Depois, o mesmo para quem você ama, para um desconhecido, para alguém difícil e para todos.'], ['Se travar', 'Se não sair para a pessoa difícil, volte um passo. Não é preciso forçar.'], ['Quanto tempo', 'Cinco minutos já dão a volta inteira.']], observe: 'Em qual pessoa a frase trava?', gestos: ['Desejar que alguém tenha um bom dia', 'Sorrir para quem me atende', 'Guardar uma palavra boa para mim'], modelo: 'desejar-o-bem' },
  { id: 'caminhar', nome: 'Caminhar com atenção', tema: 'Um passo, e outro', linhas: [['Como fazer', 'Ande devagar, numa reta curta. Sinta o pé subir, avançar e pousar. No fim da reta, pare e volte.'], ['Para quem', 'Para quem não consegue ficar parado, ou sente dor ao sentar.'], ['Quanto tempo', 'Dez idas e voltas. Serve o corredor de casa.']], observe: 'Dá para sentir o chão agora?', gestos: ['Andar dez minutos sem fone', 'Ir a pé a um lugar perto', 'Subir a escada sentindo os pés'], atalho: { rotulo: 'Ir aos Treinos', para: '/treinos' } },
];

export const SALAS_DO_JARDIM: readonly SalaDoJardim[] = [
  { id: 'joias', nome: 'As três joias', curto: 'Joias', lugar: 'A árvore', x: 21, y: 25, tema: 'Onde se busca abrigo', uma: 'joia', cenas: JOIAS,
    abertura: 'Tornar-se budista costuma ser dizer: busco abrigo no Buda, no Darma e na Sanga. Dá para conhecer as três sem mudar de religião.', deOnde: 'A fórmula das três joias é comum a quase todas as escolas. O que cada uma entende por Buda e por Sanga varia.' },
  { id: 'historia', nome: 'Escolas e história', curto: 'História', lugar: 'O templo', x: 68, y: 24, tema: 'Da Índia ao Brasil', cenas: [], abertura: '' },
  { id: 'roda', nome: 'A roda do samsara', curto: 'Samsara', lugar: 'A pintura', x: 88, y: 37, tema: 'O ciclo, e a saída', cenas: ANEIS_DA_RODA.flatMap(anel => anel.cenas), abertura: '' },
  { id: 'caminho', nome: 'O caminho de oito partes', curto: 'Caminho', lugar: 'A roda de pedra', x: 49, y: 42, tema: 'Uma roda com oito raios', uma: 'parte', cenas: CAMINHO,
    abertura: 'As oito andam juntas, como os raios de uma roda. Não é uma escada. Duas são de sabedoria, três de ética e três de treino da mente.', deOnde: 'As oito partes vêm da primeira fala do Buda, segundo a tradição, e são explicadas uma a uma em outro texto antigo. "Correto" traduz samma, que também quer dizer completo.' },
  { id: 'preceitos', nome: 'Os cinco preceitos', curto: 'Preceitos', lugar: 'As cinco lanternas', x: 18, y: 48, tema: 'Cinco cuidados', uma: 'preceito', cenas: PRECEITOS,
    abertura: 'São treinos que a pessoa escolhe assumir, e não ordens de um deus. Cada um tem o que se evita e o que se cultiva.', deOnde: 'Os cinco são a base da ética de quem não é monge, em quase todas as escolas.' },
  { id: 'meditar', nome: 'Três jeitos de meditar', curto: 'Meditar', lugar: 'A almofada e o sino', x: 82, y: 52, tema: 'Sentar, querer o bem, caminhar', uma: 'prática', cenas: MEDITAR,
    abertura: 'Existem muitos jeitos. Estes três são simples e cabem em casa.', deOnde: 'Aqui é só o começo. Cada escola tem o seu método, e um professor ajuda.' },
  { id: 'verdades', nome: 'As quatro nobres verdades', curto: 'Verdades', lugar: 'O lago de lótus', x: 50, y: 66, tema: 'O que dói, e a saída', uma: 'verdade', cenas: VERDADES,
    abertura: 'O centro do ensino. Lembram uma consulta: o que dói, a causa, se tem jeito, e o tratamento. O lótus nasce na lama e abre limpo.', deOnde: 'Vêm da primeira fala do Buda, segundo a tradição. A comparação com a consulta médica é antiga e muito usada.' },
  { id: 'obstaculos', nome: 'Os cinco obstáculos', curto: 'Obstáculos', lugar: 'As tigelas de água', x: 23, y: 83, tema: 'O que turva a mente', uma: 'obstáculo', cenas: OBSTACULOS,
    abertura: 'Um texto antigo compara a mente com uma tigela de água. Quando ela está limpa e parada, você vê o seu rosto. Cinco coisas atrapalham.', deOnde: 'As cinco tigelas estão no Sangarava Sutta. O que ajuda em cada uma parte de outro texto antigo, com palavras e exemplos do app.' },
  { id: 'coracao', nome: 'As quatro qualidades do coração', curto: 'Coração', lugar: 'As flores', x: 77, y: 82, tema: 'Jeitos de amar', uma: 'qualidade', cenas: CORACAO,
    abertura: 'Os textos chamam de moradas divinas: quatro jeitos de estar com os outros. Cada uma tem um oposto, e também uma imitação, que engana.', deOnde: 'As quatro estão nos textos antigos. O oposto e a imitação vêm do Visuddhimagga, um tratado do século V, contados aqui de um jeito simples.' },
];

/** "O que está travando você?": cada frase leva a um obstáculo. */
export const SITUACOES_DO_BUDISMO: readonly { frase: string; cena: string }[] = [
  { frase: 'Só penso no que eu quero', cena: 'desejo' }, { frase: 'Estou remoendo uma briga', cena: 'raiva' }, { frase: 'Não tenho energia para nada', cena: 'torpor' }, { frase: 'Não consigo parar quieto', cena: 'agitacao' }, { frase: 'Não sei o que escolher', cena: 'duvida' },
];

/** Antes de falar: as cinco marcas da fala bem dita, em forma de pergunta. */
export const ANTES_DE_FALAR = [
  { id: 'hora', pergunta: 'É a hora certa?', falta: 'Espere um momento melhor.' }, { id: 'verdade', pergunta: 'É verdade?', falta: 'Confira antes, ou diga que não tem certeza.' }, { id: 'gentil', pergunta: 'Digo com gentileza?', falta: 'Troque o tom, e não o conteúdo.' },
  { id: 'util', pergunta: 'Ajuda em alguma coisa?', falta: 'Se não ajuda ninguém, talvez não precise ser dito.' }, { id: 'vontade', pergunta: 'Quero o bem dessa pessoa?', falta: 'Se a vontade é ferir, respire e volte depois.' },
] as const;
/** Só com as cinco respondidas. Sem "não", pode falar; com algum, o que acertar primeiro. */
export const possoFalar = (respostas: Readonly<Record<string, boolean | undefined>>) => ANTES_DE_FALAR.every(item => respostas[item.id] !== undefined) ? { pode: ANTES_DE_FALAR.every(item => respostas[item.id]), acertar: ANTES_DE_FALAR.filter(item => !respostas[item.id]).map(item => item.falta) } : undefined;

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` }), ati = (nome: string, pagina: string) => ({ nome, url: `https://accesstoinsight.org/${pagina}` });
export const TEXTOS_DO_BUDISMO = {
  abertura: 'Um caminho para entender a dor e sofrer menos, com atenção, ética e bondade. Tem mais de dois mil anos e muitas escolas.',
  jardim: 'Toque em uma parte do jardim.',
  trava: 'O que está travando você?',
  falar: 'Pense em algo que você quer dizer a alguém. São cinco perguntas de um texto antigo. Nada fica guardado.',
  escolas: [
    { id: 'theravada', nome: 'Theravada', texto: 'Sri Lanka, Tailândia, Mianmar, Camboja e Laos. Segue os textos em páli. Daqui vem boa parte da meditação de atenção que se espalhou pelo mundo.' },
    { id: 'mahayana', nome: 'Mahayana', texto: 'China, Coreia, Japão e Vietnã. O ideal é o bodisatva, que busca despertar para ajudar todos os seres. Inclui o zen, a Terra Pura e o Nichiren.' },
    { id: 'vajrayana', nome: 'Vajrayana', texto: 'Tibete, Butão, Mongólia e parte do Japão. Usa mantra, mandala e visualização, com mestre e iniciação.' },
  ],
  historia: [
    { nome: 'Quem foi', texto: 'Sidarta Gautama viveu no norte da Índia. As datas são discutidas: em geral, fala-se do século VI ou V a.C. A maioria dos estudiosos aceita que ele existiu.' },
    { nome: 'A história e a lenda', texto: 'O príncipe que larga o palácio ao ver um velho, um doente e um morto é uma narrativa escrita muito depois. Tem valor de ensino, e não de biografia.' },
    { nome: 'De boca em boca', texto: 'Os discursos foram decorados por gerações. No Sri Lanka, passaram para a escrita perto do século I a.C.' },
    { nome: 'O gordinho que ri não é o Buda', texto: 'É Budai, um monge das lendas da China, ligado à alegria e à fartura. O Buda é outro.' },
    { nome: 'É religião ou filosofia?', texto: 'Para milhões de pessoas é religião, com templos, festas, oferendas e renascimento. O recorte só de meditação e bem-estar é moderno.' },
    { nome: 'No Brasil', texto: 'Chegou com força com os imigrantes japoneses, a partir de 1908. Em 2010, o censo contou perto de 244 mil budistas. Há templos japoneses, chineses, tibetanos e theravada.' },
  ],
  aviso: 'Meditar costuma fazer bem, mas não para todo mundo. Em estudos, perto de 8 em cada 100 pessoas relataram algum efeito ruim, como ansiedade. Se isso acontecer, pare, abra os olhos e procure um profissional. Meditação não substitui tratamento.',
  deOnde: 'As listas vêm dos textos antigos citados nas fontes. Os exemplos, as perguntas e os gestos são do app, em rascunho, à espera de Matheus e de quem pratica.',
  fontes: [
    ati('A primeira fala: o caminho do meio e as quatro verdades', 'tipitaka/sn/sn56/sn56.011.than.html'), ati('As oito partes, uma a uma', 'tipitaka/sn/sn45/sn45.008.than.html'), ati('As cinco tigelas de água', 'tipitaka/sn/sn46/sn46.055.wlsh.html'), ati('O que enfraquece os obstáculos', 'tipitaka/sn/sn46/sn46.051.than.html'),
    ati('A fala bem dita', 'tipitaka/an/an05/an05.198.than.html'), ati('Os cinco comércios a evitar', 'tipitaka/an/an05/an05.177.than.html'), ati('A corda do instrumento', 'tipitaka/an/an06/an06.055.than.html'), ati('A jangada', 'tipitaka/mn/mn.022.than.html'), ati('O poema da bondade', 'tipitaka/kn/snp/snp.1.08.amar.html'), ati('As quatro moradas', 'lib/authors/nyanaponika/wheel006.html'),
    wiki('Os cinco preceitos', 'Five_precepts'), wiki('As três joias', 'Refuge_in_Buddhism'), wiki('A roda do Darma', 'Dharmachakra'), wiki('A arte sem a figura do Buda', 'Aniconism_in_Buddhism'), wiki('Budai', 'Budai'), wiki('Budismo', 'Buddhism'), wiki('Budismo no Brasil', 'Buddhism_in_Brazil'),
    { nome: 'As datas do Buda', url: 'https://www.worldhistory.org/article/493/the-dates-of-the-buddha/' }, { nome: 'Censo de 2010 e o budismo no Brasil, SciELO', url: 'https://www.scielo.br/j/ts/a/4stW7nKgcMrs46qzH9Ndpqj/' }, { nome: 'Meditação: o que se sabe da segurança, NCCIH', url: 'https://www.nccih.nih.gov/health/meditation-and-mindfulness-effectiveness-and-safety' },
  ],
} as const;
