/**
 * O Yoga por dentro (ADR-031, seção 37; Matheus, 25/12/2026): os oito passos, a saudação ao Sol, que yoga combina com hoje, os tipos e a história.
 * As dez regras e os quatro caminhos moram no Hinduísmo; as posturas, nos Treinos; os centros, nos Chakras: aqui só há atalhos para lá. A ordem dos
 * passos e a respiração da saudação vêm das fontes do fim; as frases, os exemplos, os gestos e as sugestões são do app, em rascunho. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';

export type PassoId = 'outros' | 'comigo' | 'postura' | 'folego' | 'recolher' | 'concentrar' | 'meditar' | 'uniao';
/** Onde cada passo fica na montanha, em cem partes do desenho, do pé ao alto. */
export const NA_MONTANHA: Readonly<Record<PassoId, readonly [x: number, y: number, curto: string]>> = {
  outros: [24, 87, 'Os outros'], comigo: [66, 80, 'Comigo'], postura: [32, 69, 'Postura'], folego: [70, 59, 'Fôlego'],
  recolher: [36, 49, 'Para dentro'], concentrar: [64, 39.5, 'Um ponto'], meditar: [42, 28.5, 'Meditar'], uniao: [54, 14, 'União'],
};
export const PASSOS: SalaDeCenas & { cenas: readonly (SalaDeCenas['cenas'][number] & { id: PassoId })[] } = {
  id: 'passos', nome: 'Os oito passos', curto: 'Passos', lugar: 'A montanha', x: 50, y: 50, tema: '', uma: 'passo',
  abertura: 'A postura é só o terceiro. Eles vão de fora para dentro: primeiro o jeito de viver, depois o corpo, por fim a mente.',
  deOnde: 'A lista vem dos Yoga Sutras, de Patanjali, escritos nos primeiros séculos da nossa era. São partes de um todo, e dá para cuidar de várias ao mesmo tempo.',
  cenas: [
    { id: 'outros', nome: 'Com os outros', tema: 'Yama: o que evitar', linhas: [['O que é', 'Cinco regras de convivência: não ferir, não mentir, não roubar, guardar a energia e não acumular.'], ['No dia a dia', 'Responder sem machucar, mesmo quando você tem razão.']], observe: 'Com quem você tem sido mais duro do que precisava?', gestos: ['Responder com calma a quem me irritou', 'Doar uma coisa que eu não uso'], atalho: { rotulo: 'As dez regras, uma por uma', para: '/altar?hinduismo=regras' } },
    { id: 'comigo', nome: 'Comigo', tema: 'Niyama: o que cultivar', linhas: [['O que é', 'Cinco cuidados: limpeza, contentamento, disciplina, estudo de si e entrega.'], ['No dia a dia', 'Fazer o combinado com você mesmo, sem ninguém olhando.']], observe: 'Que cuidado simples você abandonou?', gestos: ['Arrumar o canto onde eu descanso', 'Escrever três coisas que hoje já bastam'], atalho: { rotulo: 'As dez regras, uma por uma', para: '/altar?hinduismo=regras' } },
    { id: 'postura', nome: 'A postura', tema: 'Asana: o assento', linhas: [['O que é', 'A palavra quer dizer assento. Nos Sutras, só se pede que ele seja firme e confortável, para dar para ficar.'], ['No dia a dia', 'Perceber como você está sentado agora, e soltar os ombros.']], observe: 'Onde o seu corpo está segurando força à toa?', gestos: ['Alongar o corpo por cinco minutos', 'Sentar com as costas apoiadas para trabalhar'], cuidado: 'Dor aguda não é avanço. Saia da postura e respire.', atalho: { rotulo: 'As posturas, nos Treinos', para: '/treinos?source=yoga' } },
    { id: 'folego', nome: 'O fôlego', tema: 'Pranayama: a respiração', linhas: [['O que é', 'Cuidar do ar que entra e que sai. Para a tradição, com ele se move também a energia vital.'], ['No dia a dia', 'Soltar o ar mais devagar do que ele entrou, três vezes, antes de responder uma mensagem difícil.']], observe: 'Como está o seu ar neste minuto: curto ou longo?', gestos: ['Respirar devagar por dois minutos', 'Parar três vezes no dia para soltar o ar'], cuidado: 'Prender o ar ou respirar muito rápido pede professor. Aqui, só respiração suave.', atalho: { rotulo: 'Respirar com os chakras', para: '/chakras?pratica=cardiaco' } },
    { id: 'recolher', nome: 'Para dentro', tema: 'Pratyahara: recolher os sentidos', linhas: [['O que é', 'Como a tartaruga que recolhe as patas: o mundo continua lá, e você para de correr atrás de cada barulho.'], ['No dia a dia', 'Comer sem tela, só com a comida.']], observe: 'O que mais puxa a sua atenção para fora?', gestos: ['Fazer uma refeição sem tela', 'Deixar o celular em outro cômodo por uma hora'] },
    { id: 'concentrar', nome: 'Um ponto só', tema: 'Dharana: concentrar', linhas: [['O que é', 'Pôr a mente num lugar: a chama, o som, o ar no nariz. Ela foge, e você traz de volta. Esse é o exercício.'], ['No dia a dia', 'Uma tarefa de cada vez, até o fim.']], observe: 'Em que você se concentra sem fazer força?', gestos: ['Fazer uma tarefa só por vinte minutos', 'Olhar uma chama por dois minutos'] },
    { id: 'meditar', nome: 'Ficar', tema: 'Dhyana: meditar', linhas: [['O que é', 'Quando a atenção para de ir e voltar e segue sozinha, como óleo que escorre num fio só.'], ['No dia a dia', 'Aquele tempo em que você toca, desenha ou anda e esquece do relógio.']], observe: 'Quando foi a última vez que o tempo sumiu?', gestos: ['Ficar cinco minutos em silêncio', 'Caminhar dez minutos sem fone'], atalho: { rotulo: 'Como meditar, passo a passo', para: '/altar?budismo=' } },
    { id: 'uniao', nome: 'A união', tema: 'Samadhi: inteiro', linhas: [['O que é', 'Quem olha e o que é olhado deixam de parecer dois. A palavra yoga vem da ideia de unir.'], ['No dia a dia', 'Um pôr do sol em que, por um segundo, não havia você olhando: só havia o céu.']], observe: 'O que já fez você se esquecer de si, de um jeito bom?', gestos: ['Ver o sol se pôr até o fim', 'Escrever sobre um momento em que eu me senti inteiro'], cuidado: 'Não é meta de aplicativo nem prova de valor. A tradição fala de uma vida de prática.' },
  ],
};
export const passoDe = (id: string | null | undefined) => PASSOS.cenas.find(item => item.id === id);

// ---------- a saudação ao Sol ----------

export type Ar = 'inspire' | 'solte';
export interface PosicaoDaSaudacao { nome: string; ar: Ar; faca: string; leve: string }
/** As doze, na ordem. `{lado}` vira direita na primeira metade e esquerda na segunda. A figura mora em `components/altar/figura-saudacao.ts`, na mesma ordem. */
export const SAUDACAO: readonly PosicaoDaSaudacao[] = [
  { nome: 'Mãos no peito', ar: 'solte', faca: 'Em pé, pés firmes, palmas juntas no peito.', leve: 'Afaste os pés para ter mais equilíbrio.' },
  { nome: 'Braços ao céu', ar: 'inspire', faca: 'Suba os braços e abra o peito, sem jogar a cabeça para trás.', leve: 'Suba só até onde o ombro deixa.' },
  { nome: 'Dobrar à frente', ar: 'solte', faca: 'Desça a partir do quadril e leve as mãos para o chão.', leve: 'Dobre os joelhos à vontade, ou apoie as mãos numa cadeira.' },
  { nome: 'Passo atrás', ar: 'inspire', faca: 'Leve a perna {lado} para trás e olhe para a frente.', leve: 'Pouse o joelho de trás no chão, sobre uma manta.' },
  { nome: 'A montanha', ar: 'solte', faca: 'Leve a outra perna para trás e suba o quadril.', leve: 'Mantenha os joelhos dobrados e os calcanhares no ar.' },
  { nome: 'Joelhos, peito, queixo', ar: 'solte', faca: 'Desça os joelhos, depois o peito e o queixo, soltando o resto do ar.', leve: 'Fique com os joelhos no chão e desça só um pouco.' },
  { nome: 'A cobra', ar: 'inspire', faca: 'Deslize para a frente e suba o peito, com os cotovelos dobrados.', leve: 'Fique baixinho, com os antebraços no chão.' },
  { nome: 'A montanha', ar: 'solte', faca: 'Empurre o chão e suba o quadril de novo.', leve: 'Passe por quatro apoios antes de subir.' },
  { nome: 'Passo à frente', ar: 'inspire', faca: 'Traga a perna {lado} para a frente, entre as mãos.', leve: 'Ajude o pé com a mão, ou dê dois passos curtos.' },
  { nome: 'Dobrar à frente', ar: 'solte', faca: 'Traga a outra perna e deixe a cabeça pesar.', leve: 'Dobre os joelhos à vontade.' },
  { nome: 'Braços ao céu', ar: 'inspire', faca: 'Suba devagar, com os braços abrindo caminho.', leve: 'Suba com as mãos nas pernas, se a cabeça girar.' },
  { nome: 'Mãos no peito', ar: 'solte', faca: 'Junte as palmas no peito e sinta o corpo.', leve: 'Fique aqui o tempo que quiser.' },
];
export const RITMOS_DA_SAUDACAO = [{ id: 'devagar', nome: 'Devagar', segundos: 6 }, { id: 'normal', nome: 'Normal', segundos: 4 }] as const;
export type RitmoDaSaudacao = typeof RITMOS_DA_SAUDACAO[number]['id'];
export const LADOS = ['direita', 'esquerda'] as const;
/** Doze posições de cada lado: com as duas pernas, fechou uma volta. */
export const PASSOS_DA_VOLTA = SAUDACAO.length * LADOS.length;
/** O que mostrar num passo da volta, de 0 a 23. Fora dela, fica na ponta mais perto. */
export function naSaudacao(passo: number) {
  const n = Math.min(PASSOS_DA_VOLTA - 1, Math.max(0, Math.trunc(passo) || 0)), indice = n % SAUDACAO.length, lado = LADOS[Math.floor(n / SAUDACAO.length)], posicao = SAUDACAO[indice];
  return { indice, lado, ...posicao, faca: posicao.faca.replace('{lado}', lado) };
}

// ---------- que yoga hoje ----------

export type EstadoId = 'cansado' | 'travado' | 'cheio' | 'insone' | 'aceso';
export interface EstadoDeHoje { id: EstadoId; nome: string; tipo: TipoId; frase: string; /** Posturas do catálogo dos Treinos, que é dono da imagem, do nível e dos cuidados. */ posturas: readonly string[]; tempo: string; final: string }
export const COMO_ESTOU: readonly EstadoDeHoje[] = [
  { id: 'cansado', nome: 'Sem energia', tipo: 'restaurativo', frase: 'Hoje o chão e a almofada fazem a força por você.', posturas: ['balasana', 'setu-bandhasana', 'savasana'], tempo: 'Três minutos em cada uma', final: 'Se o cansaço dura semanas, conte a um médico.' },
  { id: 'travado', nome: 'Corpo travado', tipo: 'hatha', frase: 'Mexer pouco e em todas as direções solta mais do que puxar com força.', posturas: ['marjaryasana-bitilasana', 'ardha-uttanasana', 'salamba-bhujangasana'], tempo: 'Cinco respirações em cada uma', final: 'Se a dor desce pela perna ou dá formigamento, pare e procure ajuda.' },
  { id: 'cheio', nome: 'Cabeça cheia', tipo: 'iyengar', frase: 'Dê um trabalho simples à atenção: um pé, uma linha, um ponto na parede.', posturas: ['tadasana', 'vrksasana', 'uttanasana'], tempo: 'Um minuto em cada uma, com os dois lados na árvore', final: 'Termine soltando o ar devagar, cinco vezes.' },
  { id: 'insone', nome: 'Sem sono', tipo: 'nidra', frase: 'Nada que esquente. Deite, apague a luz e passe a atenção pelo corpo.', posturas: ['balasana', 'ananda-balasana', 'savasana'], tempo: 'Dois minutos nas primeiras; na última, até dormir', final: 'Se a noite ruim virou regra, vale falar com um médico.' },
  { id: 'aceso', nome: 'Energia de sobra', tipo: 'vinyasa', frase: 'Um movimento para cada respiração. A saudação ao Sol é um bom começo.', posturas: ['adho-mukha-svanasana', 'virabhadrasana-ii', 'utkatasana'], tempo: 'Três voltas da saudação e cinco respirações em cada uma', final: 'Guarde dois minutos deitado para o fim.' },
];
export const estadoDe = (id: string | null | undefined) => COMO_ESTOU.find(item => item.id === id);

// ---------- os tipos ----------

export type TipoId = 'nidra' | 'restaurativo' | 'yin' | 'hatha' | 'iyengar' | 'kundalini' | 'vinyasa' | 'ashtanga';
export interface TipoDeYoga { id: TipoId; nome: string; /** De 1, quase parado, a 5, forte. */ esforco: 1 | 2 | 3 | 4 | 5; tema: string; postura: string; como: string; serve: string; origem: string; cuidado?: string }
/** Do mais parado ao mais forte. */
export const TIPOS_DE_YOGA: readonly TipoDeYoga[] = [
  { id: 'nidra', nome: 'Yoga nidra', esforco: 1, tema: 'Descansar acordado', postura: 'savasana', como: 'Você deita, e uma voz leva a sua atenção pelo corpo, parte por parte.', serve: 'Quem quer descansar e não consegue se mexer nem mais um pouco.', origem: 'O nome é antigo; a técnica, não. Ela junta relaxamentos do Ocidente e ficou famosa com Satyananda, em 1976.' },
  { id: 'restaurativo', nome: 'Restaurativo', esforco: 1, tema: 'Tudo apoiado', postura: 'setu-bandhasana', como: 'Quatro a seis posturas numa aula inteira, com mantas e almofadas segurando o corpo.', serve: 'Semana pesada, volta de doença, corpo sem força.', origem: 'Nasceu dos apoios que Iyengar usava. Judith Lasater, aluna dele, espalhou a ideia.' },
  { id: 'yin', nome: 'Yin', esforco: 2, tema: 'Parado por minutos', postura: 'paschimottanasana', como: 'Posturas no chão, seguradas por três a cinco minutos, sem empurrar.', serve: 'Quem já treina forte e precisa do contrário.', origem: 'Paulie Zink, professor de artes marciais, criou no fim dos anos 1970, com ideias do Taoismo.', cuidado: 'Ficar muito tempo numa postura mexe com as juntas. Se elas são soltas demais, peça orientação.' },
  { id: 'hatha', nome: 'Hatha', esforco: 2, tema: 'A base, com calma', postura: 'vrksasana', como: 'Uma postura de cada vez, com pausa e respiração entre elas.', serve: 'Quem está começando.', origem: 'Era o nome do yoga do corpo na Idade Média. Hoje, nas escolas, quer dizer aula calma e geral.' },
  { id: 'iyengar', nome: 'Iyengar', esforco: 3, tema: 'O detalhe', postura: 'trikonasana', como: 'Poucas posturas, bem montadas, com bloco, cinto e parede.', serve: 'Quem gosta de entender cada ajuste ou precisa adaptar.', origem: 'Vem de B. K. S. Iyengar, aluno de Krishnamacharya. O livro dele, de 1966, virou referência das posturas.' },
  { id: 'kundalini', nome: 'Kundalini Yoga', esforco: 3, tema: 'Som, ar e repetição', postura: 'sukhasana', como: 'Movimentos repetidos, mantras cantados e muita respiração. Muita gente veste branco.', serve: 'Quem gosta de cantar e quer algo mais devocional.', origem: 'Yogi Bhajan apresentou esse estilo nos Estados Unidos em 1968. Estudiosos dizem que ele juntou fontes diferentes.', cuidado: 'Em 2020, uma investigação considerou prováveis as denúncias de abuso contra Yogi Bhajan. A respiração rápida pede cuidado.' },
  { id: 'vinyasa', nome: 'Vinyasa', esforco: 4, tema: 'Tudo ligado', postura: 'adho-mukha-svanasana', como: 'Uma postura escorre para a outra, no ritmo do ar. Cada aula é diferente.', serve: 'Quem quer suar e não gosta de ficar parado.', origem: 'Saiu da mesma escola de Krishnamacharya, na cidade de Mysore, e se soltou no Ocidente.' },
  { id: 'ashtanga', nome: 'Ashtanga', esforco: 5, tema: 'Sempre a mesma série', postura: 'navasana', como: 'Uma sequência fixa e forte, com o ar contado, várias vezes por semana.', serve: 'Quem gosta de disciplina e já tem base.', origem: 'Pattabhi Jois montou as séries. O nome quer dizer oito partes, como os oito passos, mas aqui é um estilo.', cuidado: 'Alunas também denunciaram Pattabhi Jois por abuso. Nenhum professor precisa tocar você sem pedir.' },
];
export const tipoDe = (id: string | null | undefined) => TIPOS_DE_YOGA.find(item => item.id === id);
export const NOMES_DO_ESFORCO = ['', 'Quase parado', 'Leve', 'Médio', 'Puxado', 'Forte'] as const;

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DO_YOGA = {
  abertura: 'Muito mais do que alongar: um caminho de oito passos, que começa no jeito de viver.',
  montanha: 'Toque num ponto da montanha. Os de baixo sustentam os de cima.',
  saudacao: 'Doze posições, uma para cada respiração. Veja a figura, faça junto ou passe uma por uma.',
  prender: 'Algumas escolas prendem o ar na sexta posição. Aqui, não.',
  hoje: 'Diga como está, e a página sugere um começo. Nada fica guardado.',
  tipos: 'Do mais parado ao mais forte. Toque para ver como é e para quem serve.',
  historia: [
    { nome: 'Sentar', texto: 'Nos textos antigos da Índia, yoga é sobretudo quietude: dominar os sentidos e a mente. Nos Yoga Sutras, a postura ocupa poucas linhas.' },
    { nome: 'O corpo', texto: 'Por volta do século 11 aparecem os textos do hatha yoga. O corpo vira ferramenta, com posturas, respiração e energia.' },
    { nome: 'O palácio', texto: 'Nos anos 1920, o rajá de Aundh espalhou a saudação ao Sol como exercício. Nos anos 1930, Krishnamacharya a juntou às posturas, em Mysore, com ideias da ginástica.' },
    { nome: 'O mundo', texto: 'Os alunos dele, Iyengar, Pattabhi Jois e Indra Devi, levaram essas aulas para fora da Índia. A aula de hoje tem cerca de cem anos, e raízes bem mais velhas.' },
  ],
  estudos: 'O que já se estudou: o yoga pode ajudar no estresse, no sono e no equilíbrio, e um pouco na dor lombar. Ajuda, e não troca tratamento.',
  cuidados: ['Está começando? Deixe para depois a parada de cabeça, a vela, o lótus e a respiração forçada.', 'Grávida, com pressão muito alta, glaucoma, problema de equilíbrio, joelho, quadril ou coluna? Fale antes com quem cuida de você e com o professor.', 'Tontura, dor aguda ou falta de ar: pare, sente e respire normal.', 'Um bom professor pede licença para tocar e aceita um não.'],
  deOnde: 'Os passos, a respiração da saudação, as escolas e a história vêm das fontes abaixo. As frases, os exemplos, as sugestões do dia e os desenhos são do app, em rascunho, à espera de Matheus. Ler e acompanhar a figura não valem pontos; o treino de yoga vale nos Treinos.',
  fontes: [
    { nome: 'Os Yoga Sutras (enciclopédia de filosofia)', url: 'https://iep.utm.edu/yoga/' }, wiki('Os oito passos', 'Eight_limbs_of_yoga'), wiki('A saudação ao Sol', 'Sun_Salutation'), { nome: 'A saudação ao Sol e o yoga (Wellcome Collection)', url: 'https://wellcomecollection.org/stories/sun-salutations-and-yoga-synthesis-in-india' },
    { nome: 'Yoga: o que ajuda e os cuidados (governo dos Estados Unidos)', url: 'https://www.nccih.nih.gov/health/yoga-effectiveness-and-safety' }, wiki('O yoga como exercício', 'Yoga_as_exercise'), wiki('O hatha yoga', 'Hatha_yoga'), wiki('Yoga nidra', 'Yoga_nidra'), wiki('Yoga restaurativo', 'Restorative_yoga'), wiki('Yin yoga', 'Yin_yoga'), wiki('Kundalini e Yogi Bhajan', 'Kundalini'), wiki('Denúncias contra mestres de yoga', 'Sexual_abuse_by_yoga_gurus'),
  ],
} as const;
