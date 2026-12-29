/**
 * O Taoismo por dentro (Matheus, 25/12/2026; ADR-031, seção 24): o corpo como paisagem, do Tao às dez mil coisas, o yin e o yang do dia, os
 * oito trigramas, os três tesouros, os dez preceitos, os oito imortais, as contas da tradição e a história. O que é da tradição sai das fontes
 * do fim do arquivo. "Na vida real", perguntas e gestos são do app, em rascunho. Não muda pontos. Puro.
 */
import type { Atalho, Cena } from './tipos';

export type LugarId = 'kunlun' | 'olhos' | 'pagode' | 'coracao' | 'floresta' | 'celeiro' | 'boi' | 'rodas';
/** Um lugar do mapa do corpo. `x` e `y` em por cento do desenho `montanha`. */
export interface Lugar extends Pick<Cena, 'nome' | 'tema' | 'observe' | 'gestos' | 'cuidado'> { id: LugarId; /** Curto, para caber no desenho. */ rotulo: string; x: number; y: number; onde: string; oQueE: string; naVida: string; atalho: Atalho }
/** De cima para baixo, como no mapa. */
export const LUGARES: readonly Lugar[] = [
  { id: 'kunlun', nome: 'Monte Kunlun', rotulo: 'Kunlun', tema: 'O alto da cabeça', x: 46, y: 9, onde: 'O crânio',
    oQueE: 'A cabeça é uma serra. Ali fica o campo de cima, um dos três "campos do elixir", ligado ao espírito.',
    naVida: 'Do alto de um morro, o problema do vale parece menor. Distância também é um jeito de pensar.', observe: 'Que assunto você está olhando de perto demais?',
    gestos: ['Olhar o céu por dois minutos', 'Escrever um problema em uma frase só', 'Deixar uma decisão para amanhã'], atalho: { rotulo: 'Oráculo', para: '/oraculo' } },
  { id: 'olhos', nome: 'O Sol e a Lua', rotulo: 'Sol e Lua', tema: 'Os dois olhos', x: 54, y: 24, onde: 'Os olhos',
    oQueE: 'No mapa, um olho traz o nome do Sol e o outro, o da Lua. Dentro da gente há um dia e uma noite.',
    naVida: 'Há hora de olhar para fora e hora de fechar os olhos. A tela rouba a segunda.', observe: 'Quando foi a última vez que você descansou os olhos de propósito?',
    gestos: ['Olhar para longe por um minuto', 'Fechar os olhos por dez respirações', 'Desligar as telas meia hora antes de dormir'], atalho: { rotulo: 'Respirar, nos Chakras', para: '/chakras' } },
  { id: 'pagode', nome: 'O pagode de doze andares', rotulo: 'Pagode', tema: 'A garganta', x: 46, y: 37.5, onde: 'A traqueia',
    oQueE: 'A traqueia é uma torre de doze andares. O sopro sobe e desce por ela.',
    naVida: 'Uma palavra dita na hora da raiva desce a torre correndo. Uma respiração dá tempo de escolher outra.', observe: 'O que você diria com mais calma?',
    gestos: ['Respirar fundo antes de responder', 'Ler um texto em voz alta, devagar', 'Beber um copo de água sem pressa'], atalho: { rotulo: 'Respirar, nos Chakras', para: '/chakras' } },
  { id: 'coracao', nome: 'O vaqueiro e as estrelas', rotulo: 'Coração', tema: 'O coração', x: 62, y: 46, onde: 'O coração',
    oQueE: 'No coração está o vaqueiro, a estrela Altair, com a Ursa Maior na mão. A tecelã, a estrela Vega, é o amor dele. Os dois fazem o sopro subir.',
    naVida: 'Na lenda, os dois se encontram uma vez por ano. Vínculo também vive de espera e de reencontro.', observe: 'De quem você tem saudade e ainda não falou?',
    gestos: ['Mandar notícias a alguém distante', 'Procurar uma estrela no céu', 'Marcar um encontro'], atalho: { rotulo: 'Laços', para: '/lacos' } },
  { id: 'floresta', nome: 'A floresta', rotulo: 'Floresta', tema: 'O fígado e a vesícula', x: 35, y: 53, onde: 'O fígado e a vesícula',
    oQueE: 'O fígado e a vesícula são um bosque. Entre os cinco elementos, os dois são da madeira, que cresce.',
    naVida: 'Uma árvore cresce em volta da pedra, sem brigar com ela. Você também pode dar a volta.', observe: 'Onde você está forçando, quando podia contornar?',
    gestos: ['Caminhar perto de árvores', 'Alongar os lados do corpo', 'Regar uma planta'], atalho: { rotulo: 'Cinco elementos', para: '/altar?compendio=yin-yang-e-cinco-fases-wuxing' } },
  { id: 'celeiro', nome: 'O celeiro', rotulo: 'Celeiro', tema: 'O estômago', x: 63, y: 61, onde: 'O estômago',
    oQueE: 'O estômago é o celeiro, onde se guarda o grão que sustenta tudo.',
    naVida: 'Celeiro vazio não aguenta o inverno. Celeiro cheio demais estraga o grão.', observe: 'Você come com fome, com pressa ou com tédio?',
    gestos: ['Comer uma refeição sem tela', 'Cozinhar algo simples', 'Parar um pouco antes de encher'], atalho: { rotulo: 'Caldeirão', para: '/caldeirao' },
    cuidado: 'Isto não é dieta. Comer de menos não aproxima ninguém do Tao.' },
  { id: 'boi', nome: 'O boi que ara', rotulo: 'Boi', tema: 'O ventre', x: 37, y: 69, onde: 'O baixo ventre',
    oQueE: 'Um boi de ferro ara o campo onde se semeiam moedas de ouro. É o campo de baixo, onde começa o trabalho do elixir.',
    naVida: 'O boi não corre: volta amanhã e faz mais um sulco. Quase tudo que dura foi feito assim.', observe: 'Que trabalho lento você está quase largando?',
    gestos: ['Sentir a barriga mexer em dez respirações', 'Fazer dez minutos de um projeto longo', 'Ficar de pé, com os joelhos soltos, por um minuto'], atalho: { rotulo: 'Grandes Obras', para: '/grandes-obras' } },
  { id: 'rodas', nome: 'As rodas de água', rotulo: 'Rodas', tema: 'A base da coluna', x: 54, y: 81.5, onde: 'A base da coluna',
    oQueE: 'Duas crianças, o yin e o yang, pedalam uma roda e fazem a água subir pelas costas. É a volta do sopro pelo corpo.',
    naVida: 'Uma criança só não move a roda. Esforço sem descanso para, e descanso sem esforço também.', observe: 'Qual das duas crianças está cansada em você?',
    gestos: ['Balançar o corpo por um minuto', 'Alternar trabalho e pausa', 'Dormir meia hora mais cedo'], atalho: { rotulo: 'Treinos', para: '/treinos' } },
];

/** "O Tao gera um, um gera dois, dois gera três, três gera as dez mil coisas": capítulo 42 do Tao Te Ching. */
export const GERACAO: readonly { id: string; numero: string; nome: string; sinal: string; texto: string; naVida: string }[] = [
  { id: 'tao', numero: '0', nome: 'O sem limite', sinal: '無極', texto: 'Wuji: antes de qualquer divisão. O desenho é um círculo vazio.', naVida: 'A folha em branco, antes da primeira palavra.' },
  { id: 'um', numero: '1', nome: 'O um', sinal: '太極', texto: 'Taiji: tudo junto, já com o movimento dentro.', naVida: 'A ideia inteira, que você sente antes de explicar.' },
  { id: 'dois', numero: '2', nome: 'O dois', sinal: '陰陽', texto: 'Yin e yang: o lado da sombra e o lado do sol de uma mesma montanha.', naVida: 'Fazer e parar. Um pede o outro.' },
  { id: 'tres', numero: '3', nome: 'O três', sinal: '三', texto: 'O encontro dos dois. Os estudiosos discutem o que ele é; muitos dizem que é o sopro entre yin e yang.', naVida: 'O que nasce quando duas pessoas se escutam.' },
  { id: 'dez-mil', numero: '10.000', nome: 'As dez mil coisas', sinal: '萬物', texto: 'O jeito chinês de dizer "tudo o que existe".', naVida: 'A louça, o ônibus, a sua avó, a chuva.' },
];

/** Quanto do dia é yang, de 0 a 1: cheio ao meio-dia, vazio à meia-noite. */
export const partedeYang = (hora: number) => (1 - Math.cos(((hora % 24 + 24) % 24) / 24 * Math.PI * 2)) / 2;
export const momentoDoDia = (hora: number): { nome: string; texto: string } => {
  const h = (hora % 24 + 24) % 24;
  if (h < 1 || h >= 23) return { nome: 'Yin cheio', texto: 'O mais fundo da noite. Dentro dele o yang já começa a nascer: é o ponto claro no escuro. Hora de dormir.' };
  if (h < 5) return { nome: 'O yang nasce', texto: 'Ainda é noite, mas ela já está voltando. Descanse.' };
  if (h < 11) return { nome: 'O yang cresce', texto: 'Luz, movimento e começo. Boa hora para o que pede força.' };
  if (h < 13) return { nome: 'Yang cheio', texto: 'O mais alto do dia. Dentro dele o yin já começa a nascer: é o ponto escuro no claro. Uma pausa cabe aqui.' };
  if (h < 17) return { nome: 'O yin nasce', texto: 'Ainda é dia, mas ele já está descendo. Termine o que abriu.' };
  return { nome: 'O yin cresce', texto: 'Sombra, silêncio e volta para casa. Boa hora para diminuir o ritmo.' };
};

export interface Trigrama { id: string; /** De baixo para cima: 1 é linha inteira, yang; 0 é partida, yin. */ linhas: string; sinal: string; som: string; nome: string; qualidade: string; familia: string; corpo: string; animal: string; fase: string; /** Direção na ordem do rei Wen. */ depois: string; /** Direção na ordem de Fuxi. */ antes: string; naVida: string }
export const TRIGRAMAS: readonly Trigrama[] = [
  { id: 'ceu', linhas: '111', sinal: '☰', som: 'qián', nome: 'Céu', qualidade: 'O que cria e insiste', familia: 'Pai', corpo: 'Cabeça', animal: 'Cavalo', fase: 'Metal', depois: 'noroeste', antes: 'sul', naVida: 'Começar, e continuar depois que o entusiasmo passa.' },
  { id: 'lago', linhas: '110', sinal: '☱', som: 'duì', nome: 'Lago', qualidade: 'A alegria', familia: 'Terceira filha', corpo: 'Boca', animal: 'Ovelha', fase: 'Metal', depois: 'oeste', antes: 'sudeste', naVida: 'A conversa boa, que descansa mais que o silêncio.' },
  { id: 'fogo', linhas: '101', sinal: '☲', som: 'lí', nome: 'Fogo', qualidade: 'A clareza que depende', familia: 'Segunda filha', corpo: 'Olho', animal: 'Faisão', fase: 'Fogo', depois: 'sul', antes: 'leste', naVida: 'O fogo precisa da lenha. Do que depende a sua clareza?' },
  { id: 'trovao', linhas: '100', sinal: '☳', som: 'zhèn', nome: 'Trovão', qualidade: 'O susto que move', familia: 'Primeiro filho', corpo: 'Pé', animal: 'Dragão', fase: 'Madeira', depois: 'leste', antes: 'nordeste', naVida: 'A notícia que tira você do lugar.' },
  { id: 'vento', linhas: '011', sinal: '☴', som: 'xùn', nome: 'Vento', qualidade: 'O que entra com suavidade', familia: 'Primeira filha', corpo: 'Coxa', animal: 'Galo', fase: 'Madeira', depois: 'sudeste', antes: 'sudoeste', naVida: 'Pedir de novo, com jeito, em vez de gritar.' },
  { id: 'agua', linhas: '010', sinal: '☵', som: 'kǎn', nome: 'Água', qualidade: 'O perigo que se atravessa', familia: 'Segundo filho', corpo: 'Orelha', animal: 'Porco', fase: 'Água', depois: 'norte', antes: 'oeste', naVida: 'A água passa pelo desfiladeiro sem parar de ser água.' },
  { id: 'montanha', linhas: '001', sinal: '☶', som: 'gèn', nome: 'Montanha', qualidade: 'A parada', familia: 'Terceiro filho', corpo: 'Mão', animal: 'Cão', fase: 'Terra', depois: 'nordeste', antes: 'noroeste', naVida: 'Saber parar é uma força.' },
  { id: 'terra', linhas: '000', sinal: '☷', som: 'kūn', nome: 'Terra', qualidade: 'O que recebe', familia: 'Mãe', corpo: 'Ventre', animal: 'Vaca', fase: 'Terra', depois: 'sudoeste', antes: 'norte', naVida: 'Escutar até o fim antes de responder.' },
];
export const trigramaDe = (linhas: readonly boolean[]) => TRIGRAMAS.find(item => item.linhas === linhas.map(linha => linha ? '1' : '0').join(''))!;
export type OrdemDosTrigramas = 'antes' | 'depois';
export const ORDENS_DOS_TRIGRAMAS: readonly { id: OrdemDosTrigramas; nome: string; texto: string }[] = [
  { id: 'depois', nome: 'Rei Wen', texto: 'O céu posterior: o mundo em movimento, com as estações. É a ordem mais usada no feng shui das casas.' },
  { id: 'antes', nome: 'Fuxi', texto: 'O céu anterior: cada um fica de frente para o seu contrário. Céu com Terra, Fogo com Água.' },
];
/** Nos mapas chineses o sul fica no alto. Graus no sentido do relógio, a partir do alto. */
const RUMO: Readonly<Record<string, number>> = { sul: 0, sudoeste: 45, oeste: 90, noroeste: 135, norte: 180, nordeste: 225, leste: 270, sudeste: 315 };
export const anguloDoTrigrama = (item: Trigrama, ordem: OrdemDosTrigramas) => RUMO[item[ordem]];

export const TESOUROS: { abertura: string; itens: readonly { nome: string; sinal: string; texto: string; frase: string; naVida: string }[]; outros: string } = {
  abertura: 'No capítulo 67 do Tao Te Ching, a voz do livro diz que guarda três tesouros.',
  itens: [
    { nome: 'Compaixão', sinal: '慈', texto: 'A palavra também quer dizer "mãe". É o cuidado que não pede troca.', frase: 'Quem cuida consegue ser corajoso.', naVida: 'Defender alguém dá uma coragem que você não teria por você.' },
    { nome: 'Simplicidade', sinal: '儉', texto: 'Gastar pouco de tudo: dinheiro, força, palavra.', frase: 'Quem poupa consegue ser generoso.', naVida: 'A agenda com espaço é a que acolhe o amigo que liga.' },
    { nome: 'Não querer ser o primeiro', sinal: '不敢為天下先', texto: 'Ir atrás, sem pressa de aparecer.', frase: 'Quem não disputa a frente consegue conduzir.', naVida: 'Na reunião, quem fala por último ouviu todo mundo.' },
  ],
  outros: 'Na alquimia interna e na medicina chinesa, "três tesouros" são outros: jing, a essência; qi, o sopro; e shen, o espírito. Eles vêm logo abaixo.',
};

export const PRECEITOS: { abertura: string; itens: readonly { texto: string; hoje: string }[]; deOnde: string } = {
  abertura: 'Na época Tang, a pessoa leiga podia assumir dez preceitos. Os cinco primeiros são iguais aos do Budismo.',
  itens: [
    { texto: 'Não matar.', hoje: 'Cuidar de um bicho, ou poupar um.' }, { texto: 'Não roubar.', hoje: 'Devolver o que é de outra pessoa.' },
    { texto: 'Não ferir ninguém pelo sexo.', hoje: 'Respeitar um não, o seu e o do outro.' }, { texto: 'Não mentir.', hoje: 'Dizer uma verdade com cuidado.' },
    { texto: 'Não se embriagar.', hoje: 'Passar o dia com a cabeça clara.' }, { texto: 'Manter a harmonia com a família e os antepassados.', hoje: 'Lembrar de alguém que veio antes de você.' },
    { texto: 'Alegrar-se com o bem que o outro faz.', hoje: 'Elogiar sem comparar.' }, { texto: 'Ajudar quem está em má sorte, com dignidade.', hoje: 'Oferecer ajuda sem dar lição.' },
    { texto: 'Não guardar vingança de quem fez mal.', hoje: 'Soltar uma resposta que você ensaiava.' }, { texto: 'Não querer chegar ao Tao antes de todos os seres.', hoje: 'Ensinar algo que você já sabe.' },
  ],
  deOnde: 'Os preceitos estão resumidos. "Hoje" é ideia do app. Monges e sacerdotes têm listas maiores, com até centenas de regras.',
};

export interface Imortal { id: string; nome: string; sinal: string; objeto: string; quem: string; lenda: string; ligadoA: string; naVida: string }
/** Os objetos sozinhos também são um símbolo: os "oito imortais escondidos". */
export const IMORTAIS: readonly Imortal[] = [
  { id: 'li-tieguai', nome: 'Li Tieguai', sinal: '李鐵拐', objeto: 'A cabaça e a muleta de ferro', quem: 'Um mendigo manco, de cara fechada e bom coração.', lenda: 'Traz remédio na cabaça e desce à terra para cuidar de quem é pobre ou doente.', ligadoA: 'Os doentes e os necessitados', naVida: 'A ajuda às vezes chega com uma cara que ninguém esperava.' },
  { id: 'zhongli-quan', nome: 'Zhongli Quan', sinal: '鍾離權', objeto: 'O leque de penas', quem: 'Um general da época Han que perdeu a batalha e fugiu para as montanhas.', lenda: 'O leque dele acorda os mortos e transforma pedra em prata ou ouro.', ligadoA: 'A transformação', naVida: 'Uma derrota foi o começo do caminho dele.' },
  { id: 'lu-dongbin', nome: 'Lü Dongbin', sinal: '呂洞賓', objeto: 'A espada', quem: 'Poeta e estudioso, tido como o líder do grupo. Gosta de vinho e tem gênio forte.', lenda: 'Encontra Zhongli Quan na história do "sonho do painço amarelo" e larga a carreira. A espada afasta o mal.', ligadoA: 'O estudo e a alquimia interna', naVida: 'Dá para ser sábio e ainda ter defeitos.' },
  { id: 'he-xiangu', nome: 'He Xiangu', sinal: '何仙姑', objeto: 'A flor de lótus', quem: 'Em geral, a única mulher do grupo.', lenda: 'A imperatriz mandou chamá-la, e ela sumiu no caminho. Depois subiu ao céu em plena luz do dia.', ligadoA: 'A pureza', naVida: 'Nem todo convite importante precisa de um sim.' },
  { id: 'lan-caihe', nome: 'Lan Caihe', sinal: '藍采和', objeto: 'O cesto de flores', quem: 'Artista de rua. Os textos não concordam se é homem, mulher ou nenhum dos dois.', lenda: 'Andava pela China cantando sobre como a vida passa.', ligadoA: 'Floristas e jardineiros', naVida: 'Dá para viver sem caber numa caixa.' },
  { id: 'han-xiangzi', nome: 'Han Xiangzi', sinal: '韓湘子', objeto: 'A flauta', quem: 'Talvez um sobrinho-neto do poeta Han Yu.', lenda: 'Dizem que compôs uma música sagrada taoista.', ligadoA: 'Os flautistas', naVida: 'O tio queria um funcionário. Ele escolheu a música.' },
  { id: 'zhang-guolao', nome: 'Zhang Guolao', sinal: '張果老', objeto: 'O tambor de bambu', quem: 'Um eremita velhíssimo, que existiu de verdade na época Tang.', lenda: 'Monta uma mula branca de costas para a frente. No fim da viagem, dobra a mula como papel.', ligadoA: 'A vida longa', naVida: 'Olhar para trás também é um jeito de seguir.' },
  { id: 'cao-guojiu', nome: 'Cao Guojiu', sinal: '曹國舅', objeto: 'As castanholas de madeira', quem: 'Parente do imperador, na época Song.', lenda: 'Com vergonha do irmão corrupto, gastou o que tinha com os pobres e deixou o palácio.', ligadoA: 'O teatro', naVida: 'Você não responde pelo que o outro faz, mas escolhe o que faz com isso.' },
];

/** O que dá para contar na tradição, e onde ver. */
export const CONTAS: readonly { numero: string; nome: string; texto: string; atalho?: Atalho }[] = [
  { numero: '3', nome: 'Os Três Puros', texto: 'As divindades mais altas: Pureza de Jade, Pureza Superior e Grande Pureza. A última é ligada a Laozi.' },
  { numero: '3', nome: 'Campos do elixir', texto: 'Ventre, coração e testa. São os dantian, lugares de atenção.', atalho: { rotulo: 'Chakras, para comparar', para: '/chakras' } },
  { numero: '5', nome: 'Fases', texto: 'Madeira, fogo, terra, metal e água.', atalho: { rotulo: 'Cinco elementos', para: '/altar?compendio=yin-yang-e-cinco-fases-wuxing' } },
  { numero: '64', nome: 'Hexagramas', texto: 'Dois trigramas, um sobre o outro: oito vezes oito.', atalho: { rotulo: 'Ver os 64, no I Ching', para: '/altar?iching=' } },
  { numero: '81', nome: 'Capítulos', texto: 'O tamanho do Tao Te Ching. Nove vezes nove, o número mais yang.' },
  { numero: '180', nome: 'Preceitos', texto: 'Uma das listas antigas dos Mestres Celestiais.' },
];

export const PRATICAS_DO_TAO: { abertura: string; itens: readonly { nome: string; texto: string; atalho?: Atalho }[]; modelos: readonly { id: string; nome: string }[] } = {
  abertura: 'O Taoismo se aprende fazendo. Estas são simples e servem a qualquer pessoa.',
  itens: [
    { nome: 'Agir sem forçar', texto: 'Wu wei não é preguiça. É parar de empurrar a porta que se puxa. Escolha uma tarefa e procure o jeito com menos atrito.' },
    { nome: 'Sentar e esquecer', texto: 'Zuowang, uma meditação antiga. Sente-se e solte uma coisa de cada vez: o barulho, a lista, o nome.', atalho: { rotulo: 'Respirar, nos Chakras', para: '/chakras' } },
    { nome: 'Mover-se devagar', texto: 'Qigong e tai chi juntam corpo, atenção e sopro.', atalho: { rotulo: 'Treinos', para: '/treinos' } },
    { nome: 'O sonho da borboleta', texto: 'Zhuangzi sonhou que era borboleta. Ao acordar, já não sabia quem sonhava com quem. Anote um sonho e deixe a dúvida ficar.', atalho: { rotulo: 'Diário', para: '/altar?aba=diario' } },
  ],
  modelos: [{ id: 'sentar-e-esquecer', nome: 'Sentar e esquecer' }, { id: 'yin-e-yang-do-dia', nome: 'O yin e o yang do dia' }],
};

export const TEXTOS_DO_TAOISMO = {
  abertura: 'Tao quer dizer caminho. O Taoismo é o jeito chinês de andar com a natureza, em vez de contra ela.',
  montanha: 'Toque um lugar. O desenho segue o Neijing Tu, um mapa taoista que mostra o corpo como montanhas, rios e estrelas.',
  mapa: 'O mapa é símbolo para meditar, e não anatomia. Dor, falta de ar ou problema de saúde é assunto de médico.',
  dia: 'Yin e yang não são bem e mal. São os dois lados de um movimento, e cada um guarda uma semente do outro. Arraste a hora.',
  trigramas: 'Três linhas, cada uma inteira ou partida, dão oito figuras. Leia de baixo para cima.',
  montar: 'Monte um trigrama tocando as linhas.',
  imortais: 'Oito pessoas que, na lenda, chegaram à vida sem fim. Um ditado diz que eles atravessaram o mar, cada um com o seu poder.',
  imortaisDeOnde: 'As histórias mudam de livro para livro. "Na vida real" é leitura do app.',
  reservado: 'Os talismãs taoistas (fulu) e os ritos de templo são de sacerdotes ordenados. Aqui contamos que existem, sem ensinar a fazer.',
  historia: [
    { nome: 'Laozi', texto: 'O nome quer dizer "velho mestre". Não se sabe se foi uma pessoa. A lenda diz que ele deixou o livro com o guarda da fronteira e partiu para o oeste.' },
    { nome: 'O livro', texto: 'O Tao Te Ching foi juntado aos poucos. As tiras de bambu mais antigas, achadas em Guodian, em 1993, são de cerca de 300 a.C.' },
    { nome: 'A religião', texto: 'Em 142, Zhang Daoling disse ter visto Laozi e fundou os Mestres Celestiais. Quem entrava doava cinco medidas de arroz.' },
    { nome: 'Hoje', texto: 'Há duas grandes linhas: Zhengyi, a Unidade Correta, e Quanzhen, a Perfeição Completa, de monges e monjas. É uma das cinco religiões reconhecidas na China.' },
    { nome: 'O elixir que matava', texto: 'Por séculos, alquimistas buscaram a imortalidade em poções com mercúrio e arsênico. Vários imperadores morreram disso. A alquimia interna trocou o forno pelo corpo.' },
    { nome: 'O mapa', texto: 'O Neijing Tu que se conhece vem de uma pedra gravada em 1886, no Templo da Nuvem Branca, em Pequim.' },
  ],
  fontes: [
    { nome: 'Taoismo', url: 'https://en.wikipedia.org/wiki/Taoism' }, { nome: 'Neijing Tu', url: 'https://en.wikipedia.org/wiki/Neijing_Tu' },
    { nome: 'Tao Te Ching', url: 'https://en.wikipedia.org/wiki/Tao_Te_Ching' }, { nome: 'Três tesouros', url: 'https://en.wikipedia.org/wiki/Three_Treasures_(Taoism)' },
    { nome: 'Os trigramas', url: 'https://en.wikipedia.org/wiki/Bagua' }, { nome: 'Taijitu', url: 'https://en.wikipedia.org/wiki/Taijitu' },
    { nome: 'Oito imortais', url: 'https://en.wikipedia.org/wiki/Eight_Immortals' }, { nome: 'Três Puros', url: 'https://en.wikipedia.org/wiki/Three_Pure_Ones' },
    { nome: 'Dantian', url: 'https://en.wikipedia.org/wiki/Dantian' }, { nome: 'Zuowang', url: 'https://en.wikipedia.org/wiki/Zuowang' },
    { nome: 'Mestres Celestiais', url: 'https://en.wikipedia.org/wiki/Way_of_the_Celestial_Masters' }, { nome: 'Elixires e veneno', url: 'https://en.wikipedia.org/wiki/Chinese_alchemical_elixir_poisoning' },
  ],
  deOnde: 'O que é da tradição vem das fontes acima. "Na vida real", as perguntas e os gestos são do app.',
} as const;
