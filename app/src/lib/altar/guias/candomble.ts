/**
 * Candomblé (ADR-031, seção 50; Matheus, 26/12/2026): doze orixás numa paisagem que se toca, as nações, quem é quem na casa, quatro momentos da
 * história e as perguntas de sempre. O orixá aparece pelo lugar e pela ferramenta que se vê em público, nunca com rosto. O app não diz o orixá de
 * ninguém e não mostra fundamento, oferenda nem toque sagrado. Os mitos têm várias versões: vão resumidos, com o livro de Reginaldo Prandi nas
 * fontes. As perguntas e os gestos são do app, em rascunho, até alguém de dentro ler. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';
import type { Resposta } from './umbanda';

// ---------- a paisagem ----------

/** O que se toca na paisagem, em cem partes dela. Na ordem mais comum da roda, que muda de casa para casa. */
export interface LugarDoOrixa { id: string; lugar: string; x: number; y: number; frase: string }
export const PAISAGEM: readonly LugarDoOrixa[] = [
  { id: 'exu', lugar: 'O caminho', x: 19, y: 77, frase: 'Abre os caminhos e leva a palavra. É saudado primeiro.' },
  { id: 'ogum', lugar: 'O ferro', x: 80, y: 80, frase: 'Do ferro, da ferramenta e do trabalho.' },
  { id: 'oxossi', lugar: 'A mata', x: 86, y: 38, frase: 'O caçador de uma flecha só.' },
  { id: 'ossaim', lugar: 'As folhas', x: 69, y: 52, frase: 'Conhece o segredo de cada folha.' },
  { id: 'obaluae', lugar: 'A palha', x: 18, y: 55, frase: 'Da terra, da doença e da cura.' },
  { id: 'oxumare', lugar: 'O arco-íris', x: 47, y: 19, frase: 'Arco-íris e serpente: o que vai e volta.' },
  { id: 'nana', lugar: 'A lama', x: 81, y: 66, frase: 'A mais antiga. Da lama e da memória.' },
  { id: 'xango', lugar: 'A pedreira', x: 17, y: 38, frase: 'Do trovão e da justiça.' },
  { id: 'iansa', lugar: 'O raio', x: 86, y: 14, frase: 'Do vento, do raio e da coragem.' },
  { id: 'oxum', lugar: 'A cachoeira', x: 49, y: 43, frase: 'Da água doce, do ouro e do afeto.' },
  { id: 'iemanja', lugar: 'O mar', x: 49, y: 93, frase: 'Mãe das águas grandes.' },
  { id: 'oxala', lugar: 'O céu branco', x: 21, y: 10, frase: 'Da paz, do branco e da criação.' },
];
export const lugarDoOrixa = (id: string | null | undefined) => PAISAGEM.find(item => item.id === id);

export const ORIXAS: SalaDeCenas = {
  id: 'orixas', nome: 'Doze orixás', curto: 'Os orixás', lugar: 'A paisagem', x: 50, y: 50, uma: 'orixá', tema: 'A natureza com nome e história', abertura: 'Acima de tudo há um criador, Olorum. Os orixás cuidam do mundo, cada um num lugar da natureza. Têm qualidades e defeitos, como a gente.',
  deOnde: 'Há muito mais do que doze, e as histórias têm várias versões. O nome, a ordem e o dia mudam conforme a casa e a nação.',
  cenas: [
    { id: 'exu', nome: 'Exu', tema: 'A encruzilhada e o mercado', linhas: [['Do que cuida', 'Do movimento e da conversa. Leva os recados entre as pessoas e os orixás.'], ['Conta-se', 'Passou entre dois amigos com um chapéu de duas cores. Cada um viu uma cor só, e os dois brigaram, certos de ter razão.']], observe: 'Por qual assunto você briga tendo visto só um lado?', gestos: ['Ouvir o outro lado antes de responder', 'Mandar a mensagem que está parada'], cuidado: 'Exu não é o diabo. Essa ideia veio de fora da religião.', atalho: { rotulo: 'Três Exus, e nenhum é o diabo', para: '/altar?quimbanda=' } },
    { id: 'ogum', nome: 'Ogum', tema: 'O ferro e a estrada', linhas: [['Do que cuida', 'Da ferramenta, do trabalho e da tecnologia.'], ['Conta-se', 'Quando os orixás vieram à terra, o mato fechava a passagem. Só o facão de ferro de Ogum abriu o caminho.']], observe: 'Que ferramenta falta para você avançar?', gestos: ['Consertar uma coisa quebrada em casa', 'Fazer primeiro a tarefa mais difícil do dia'] },
    { id: 'oxossi', nome: 'Oxóssi', tema: 'A mata e a flecha', linhas: [['Do que cuida', 'Da caça, da fartura e do que se aprende na mata. É muito ligado ao povo de Ketu.'], ['Conta-se', 'Um pássaro enorme assustava a cidade, e muitos caçadores erraram o tiro. Ele tinha uma flecha só, e acertou.']], observe: 'Se você tivesse uma flecha só, em que miraria?', gestos: ['Fazer uma coisa só, até terminar', 'Dividir uma refeição com alguém'] },
    { id: 'ossaim', nome: 'Ossaim', tema: 'As folhas', linhas: [['Do que cuida', 'Das folhas e do segredo de cada uma. Diz o povo de santo que sem folha não há orixá.'], ['Conta-se', 'Ele guardava todas as folhas. Iansã soprou, elas voaram, e cada orixá pegou as suas. O segredo de usá-las ficou com Ossaim.']], observe: 'O que você usa todo dia sem saber como funciona?', gestos: ['Regar as plantas da casa', 'Descobrir o nome de uma planta da minha rua'], cuidado: 'Folha também tem veneno. Não tome nem misture nada por conta própria.' },
    { id: 'obaluae', nome: 'Obaluaê', tema: 'A palha e a pipoca', linhas: [['Do que cuida', 'Da terra, da doença e da cura.'], ['Conta-se', 'Chegou a uma festa coberto de palha, por causa das feridas. Iansã soprou, a palha subiu, e as feridas viraram pipoca.'], ['Varia', 'Também se diz Omolu. Em muitas casas, um é o moço e o outro é o velho.']], observe: 'Que ferida sua já virou outra coisa?', gestos: ['Marcar a consulta que venho adiando', 'Visitar ou ligar para alguém que está doente'] },
    { id: 'oxumare', nome: 'Oxumarê', tema: 'O arco-íris e a serpente', linhas: [['Do que cuida', 'Do que vai e volta: a chuva, o dinheiro, as fases da vida.'], ['Conta-se', 'Leva a água da terra para o céu, e ela torna a cair. Num tempo é arco-íris, no outro é serpente.']], observe: 'Que fase está acabando para outra começar?', gestos: ['Olhar o céu por cinco minutos', 'Trocar um hábito pequeno só por hoje'] },
    { id: 'nana', nome: 'Nanã', tema: 'A lama e a lagoa', linhas: [['Do que cuida', 'Dos mais velhos, da memória e da passagem entre a vida e a morte.'], ['Conta-se', 'Oxalá tentou fazer as pessoas com várias coisas. Só deu certo com a lama que Nanã tirou da lagoa. No fim da vida, a lama volta para ela.']], observe: 'O que você só entendeu com o tempo?', gestos: ['Lembrar com carinho de quem já partiu', 'Fazer uma tarefa bem devagar'] },
    { id: 'xango', nome: 'Xangô', tema: 'A pedreira e o trovão', linhas: [['Do que cuida', 'Da justiça. O machado dele tem dois gumes: corta para os dois lados.'], ['Conta-se', 'Foi rei da cidade de Oyó, na África, e depois virou orixá.']], observe: 'Onde você está sendo juiz de um lado só?', gestos: ['Corrigir uma injustiça pequena que vi hoje', 'Cumprir um combinado que ficou para trás'] },
    { id: 'iansa', nome: 'Iansã', tema: 'O vento e o raio', linhas: [['Do que cuida', 'Do vento, da mudança e da coragem. Também conduz os mortos. O outro nome dela é Oyá.'], ['Conta-se', 'Guardava uma pele de búfala. Com ela, era búfala. Sem ela, era mulher.']], observe: 'Que lado seu você anda escondendo?', gestos: ['Abrir as janelas e arejar a casa', 'Dizer não a uma coisa que me pesa'] },
    { id: 'oxum', nome: 'Oxum', tema: 'A cachoeira e o ouro', linhas: [['Do que cuida', 'Da água doce, do afeto e de quem vai nascer.'], ['Conta-se', 'Os homens decidiam tudo sem as mulheres. Oxum fez as coisas pararem de dar certo, e nada mais nascia. Tiveram de chamá-la para a reunião.']], observe: 'Em que decisão falta alguém ser ouvido?', gestos: ['Cuidar do rosto ou do cabelo com calma', 'Fazer um elogio sincero'] },
    { id: 'iemanja', nome: 'Iemanjá', tema: 'O mar', linhas: [['Do que cuida', 'Das águas grandes, das mães e da cabeça das pessoas.'], ['Conta-se', 'Na África, é das águas de um rio. No Brasil, virou a rainha do mar. O nome lembra "mãe cujos filhos são peixes".']], observe: 'Quem cuida de você, e quem cuida dessa pessoa?', gestos: ['Ligar para quem cuida de mim', 'Beber um copo de água com calma, sem tela'], atalho: { rotulo: 'As sete ondas do Ano-Novo', para: '/altar?popular=sete-ondas' } },
    { id: 'oxala', nome: 'Oxalá', tema: 'O céu branco e o pombo', linhas: [['Do que cuida', 'Da criação e da paz. Muita gente veste branco na sexta-feira por causa dele.'], ['Conta-se', 'Foi visitar Xangô e o prenderam por engano, sete anos. O reino secou, até perceberem a injustiça e lavarem o velho com água limpa.']], observe: 'A quem você deve um pedido de desculpa?', gestos: ['Ficar dez minutos em silêncio', 'Pedir desculpa por um engano meu'] },
  ],
};
export const orixa = (id: string | null | undefined) => ORIXAS.cenas.find(item => item.id === id);

// ---------- as nações e a casa ----------

export const NACOES: readonly Resposta[] = [
  { id: 'ketu', nome: 'Ketu', texto: 'Vem dos povos iorubás, da Nigéria e do Benim de hoje. Também se diz nagô. Aqui se cultuam os orixás, e se canta em iorubá.' },
  { id: 'jeje', nome: 'Jeje', texto: 'Vem dos povos fon e ewe, do antigo Daomé. Aqui eles se chamam voduns.' },
  { id: 'angola', nome: 'Angola', texto: 'Vem dos povos bantos, do Congo e de Angola. Aqui são os inquices, e se canta em línguas como o quimbundo e o quicongo.' },
];
export const NA_CASA: readonly Resposta[] = [
  { id: 'dirige', nome: 'Ialorixá e babalorixá', texto: 'A mãe ou o pai de santo. Dirige a casa, joga os búzios e responde por todos. Na Bahia, a maioria das casas é de mulheres.' },
  { id: 'abia', nome: 'Abiã', texto: 'Quem frequenta e aprende, mas ainda não se iniciou.' },
  { id: 'iao', nome: 'Iaô', texto: 'Quem se iniciou há pouco. Passou um tempo recolhido na casa e está aprendendo.' },
  { id: 'ebomi', nome: 'Ebomi', texto: 'Quem já cumpriu sete anos de obrigações. Pode vir a abrir a própria casa.' },
  { id: 'equede', nome: 'Equede', texto: 'Mulher que não entra em transe. Cuida de quem está com o orixá: enxuga o suor, arruma a roupa, dança junto.' },
  { id: 'oga', nome: 'Ogã', texto: 'Homem que também não entra em transe. Cuida da casa e, em muitas, toca os tambores.' },
];

// ---------- a história ----------

export const HISTORIA_DO_CANDOMBLE: SalaDeCenas = {
  id: 'historia', nome: 'A resistência', curto: 'A história', lugar: 'A rua', x: 50, y: 50, uma: 'época', tema: 'De 1830 até hoje', abertura: 'Povos separados à força se juntaram de novo em volta do tambor. Manter a casa aberta custou caro.',
  deOnde: 'As datas da fundação das casas antigas são aproximadas: muita coisa se guardou só de boca em boca.',
  cenas: [
    { id: 'tres-mulheres', nome: 'Três mulheres', tema: 'Salvador, por volta de 1830', linhas: [['O que conta', 'Perto da igreja da Barroquinha, três mulheres africanas fundam uma casa: Iyá Nassô, Iyá Akalá e Iyá Detá. Dela vem a Casa Branca.'], ['O que ficou', 'Nos anos 1980, foi o primeiro terreiro do Brasil a virar patrimônio nacional.']], observe: 'Que casa você ajuda a manter de pé?', gestos: ['Agradecer a uma mulher que me ensinou algo', 'Ajudar a cuidar de um espaço de todos'] },
    { id: 'licenca', nome: 'Licença da polícia', tema: 'De 1890 a 1976', linhas: [['O que conta', 'A lei de 1890 tratava como crime a "magia" e o "curandeirismo". A polícia invadia as casas e levava os tambores.'], ['O que mudou', 'Na Bahia, até janeiro de 1976, era preciso pedir licença à polícia para tocar.']], observe: 'O que você faz livre hoje e já foi proibido a alguém?', gestos: ['Ler uma notícia sobre liberdade de crença', 'Conversar com alguém de fé diferente da minha'] },
    { id: 'acervo', nome: 'O nosso sagrado', tema: 'Rio de Janeiro, 2020', linhas: [['O que conta', 'Mais de quinhentos objetos tomados dos terreiros ficaram com a polícia. A coleção tinha o nome de "Magia Negra".'], ['O que mudou', 'Mães e pais de santo fizeram campanha. Em 2020, tudo foi para o Museu da República, com outro nome: Nosso Sagrado.']], observe: 'O que ainda chamam pelo nome errado na sua vida?', gestos: ['Devolver uma coisa que não é minha', 'Visitar um museu ou uma exposição'] },
    { id: 'casa', nome: 'A casa aberta', tema: 'Dos anos 2000 até hoje', linhas: [['O que conta', 'Mãe Gilda, de Salvador, morreu em 21 de janeiro de 2000, depois de ataques à fé dela. A data virou o dia de combate à intolerância religiosa.'], ['O que mudou', 'Desde 2023, a lei pune com mais rigor quem impede um culto. E mais gente passou a dizer de que religião é.']], observe: 'O que você já pode dizer em voz alta?', gestos: ['Defender alguém que foi alvo de piada', 'Aprender o nome certo de uma tradição'] },
  ],
};

// ---------- perguntas ----------

export const PERGUNTAS_DO_CANDOMBLE: readonly Resposta[] = [
  { id: 'meu', nome: 'Qual é o meu orixá?', texto: 'O app não diz, e nenhum teste da internet sabe. Quem vê isso é a mãe ou o pai de santo, com os búzios, na casa. Signo e data de nascimento não respondem.' },
  { id: 'visitar', nome: 'Posso visitar?', texto: 'Muitas festas são abertas. Vá de roupa clara, chegue com calma, não filme e siga o que a casa pedir.' },
  { id: 'entrar', nome: 'Preciso me iniciar?', texto: 'Não. Dá para respeitar e até frequentar sem isso. A iniciação leva tempo, custa e é para a vida toda. Desconfie de pressa e de medo.' },
  { id: 'animais', nome: 'Tem sacrifício de animais?', texto: 'Em muitas casas, sim, dentro do rito. Em geral a carne vira comida para todos. Em 2019, o Supremo decidiu que a lei permite. O app não ensina.' },
  { id: 'mal', nome: 'É coisa do mal?', texto: 'Não. O Candomblé busca equilíbrio. O medo vem de séculos de perseguição e de racismo.' },
];
/** A mesma ligação muda de cidade para cidade: por isso as duas colunas. */
export const SANTOS: readonly { orixa: string; rio: string; bahia: string }[] = [
  { orixa: 'Ogum', rio: 'São Jorge', bahia: 'Santo Antônio' }, { orixa: 'Oxóssi', rio: 'São Sebastião', bahia: 'São Jorge' },
];

export const TEXTOS_DO_CANDOMBLE = {
  abertura: 'Povos africanos trazidos à força recriaram no Brasil a sua fé. O altar dela é a natureza.',
  paisagem: 'Toque num lugar e veja quem cuida dele.',
  nacoes: 'Não existe um Candomblé só. Cada casa é de uma nação, com língua, canto e nomes próprios. O que está no desenho são três tambores: o rum, o rumpi e o lé.',
  mistura: 'Há outras nações, e muitas casas misturam. A Umbanda é outra religião.',
  casa: 'A casa se chama terreiro, ilê ou roça. Ela funciona como família, e o que conta é o tempo de iniciação. O que sustenta tudo é o axé, a força que se recebe e se passa adiante.',
  santos: 'No tempo da proibição, o santo católico na parede protegia o orixá. A dupla muda com o lugar:',
  perguntas: 'O que mais se pergunta, com resposta curta.',
  limite: 'Há coisas que só se contam dentro da casa, e o app não tenta adivinhar. Aqui não há oferenda, reza nem toque. Orixá nenhum troca médico, remédio ou terapia.',
  deOnde: 'As perguntas e os gestos são do app, em rascunho. Falta a leitura de alguém da religião. Ler aqui não vale pontos.',
  livro: 'As histórias vão resumidas. Para ler por inteiro: Reginaldo Prandi, Mitologia dos Orixás (Companhia das Letras).',
  fontes: [
    { nome: 'Candomblé (Wikipédia, em inglês)', url: 'https://en.wikipedia.org/wiki/Candombl%C3%A9' },
    { nome: 'Exu, de mensageiro a diabo (Reginaldo Prandi, USP)', url: 'https://revistas.usp.br/revusp/article/view/35275' },
    { nome: 'Nanã (Significados)', url: 'https://www.significados.com.br/nana/' },
    { nome: 'O Acervo Nosso Sagrado (Museu da República)', url: 'https://artsandculture.google.com/story/mwWx9m6ZCuqk5A' },
    { nome: 'Censo 2022 (Agência Brasil)', url: 'https://agenciabrasil.ebc.com.br/geral/noticia/2025-06/crescimento-de-umbanda-e-candomble-reflete-combate-intolerancia' },
    { nome: 'Mãe Aninha (Wikipédia)', url: 'https://pt.wikipedia.org/wiki/M%C3%A3e_Aninha' },
  ],
} as const;
