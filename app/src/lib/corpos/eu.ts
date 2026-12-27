/**
 * "Eu por inteiro", em Corpos (ADR-032; Matheus, 26/12/2026): eu sou, eu sinto, eu penso, eu faço e eu quero, cada um no seu corpo, e a roda do pensamento ao
 * hábito. Juntar as cinco vozes aos quatro elementos e ao éter é do app; o que é dos outros está em `ORIGENS`, com a fonte. Não paga, não mede e não guarda
 * nada: o que a pessoa escreve some ao sair, a não ser que ela leve um gesto para os Encargos. Puro.
 */
import type { ElementId } from '@/types';
import type { CorpoId } from './corpos';

export type VozId = 'sou' | 'penso' | 'sinto' | 'quero' | 'faco';
export interface Voz {
  id: VozId; nome: string; /** O éter não tem corpo nem luz para medir. */ corpo?: CorpoId; elemento?: ElementId; tema: string;
  oQue: string; percebe: string; confunde: string; observe: string; atalho: { rotulo: string; para: string };
}

/** Na ordem do exercício: do que faz mais barulho ao que fica quieto. */
export const VOZES: readonly Voz[] = [
  { id: 'penso', nome: 'Eu penso', corpo: 'mental', elemento: 'ar', tema: 'O que passa pela cabeça', oQue: 'Lembranças, planos, contas, julgamentos. Vêm e vão, muitas vezes sem você chamar.', percebe: 'Vem em palavras ou imagens. Dá para escrever numa frase inteira.', confunde: 'Com a verdade. Pensar uma coisa não faz ela ser assim.', observe: 'Que frase está passando agora?', atalho: { rotulo: 'Escrever no Meu diário', para: '/diario' } },
  { id: 'sinto', nome: 'Eu sinto', corpo: 'emocional', elemento: 'agua', tema: 'O que mexe por dentro', oQue: 'Tristeza, raiva, medo, alegria, vergonha, carinho.', percebe: 'No corpo: aperto no peito, rosto quente, frio na barriga. Cabe numa palavra só.', confunde: 'Com pensamento. "Sinto que ninguém gosta de mim" é um pensamento. O sentimento ali pode ser tristeza.', observe: 'Que palavra, uma só, diz o que você sente?', atalho: { rotulo: 'Registrar na Maré', para: '/mare' } },
  { id: 'quero', nome: 'Eu quero', corpo: 'vontade', elemento: 'fogo', tema: 'Para onde você vai', oQue: 'O que você escolhe e sustenta, mesmo sem aplauso.', percebe: 'Como um puxão para a frente, ou como um não bem claro.', confunde: 'Com impulso. A vontade de agora costuma passar. O que você quer de verdade ainda está lá amanhã.', observe: 'O que ainda vai importar amanhã?', atalho: { rotulo: 'Ver os Encargos', para: '/rituais' } },
  { id: 'faco', nome: 'Eu faço', corpo: 'fisico', elemento: 'terra', tema: 'O que aparece no mundo', oQue: 'O passo, a mão, a palavra dita, o prato lavado.', percebe: 'Quem está de fora consegue ver.', confunde: 'Com intenção. Planejar a caminhada ainda não é caminhar.', observe: 'O que alguém veria você fazendo agora?', atalho: { rotulo: 'Ver os Ciclos', para: '/ciclos' } },
  { id: 'sou', nome: 'Eu sou', tema: 'Quem percebe', oQue: 'O pensamento muda, a emoção muda, o corpo muda. E tem alguém vendo mudar.', percebe: 'Numa pausa. Você ouve um barulho, sente a cadeira e sabe que está aqui.', confunde: 'Com um rótulo. "Eu sou um fracasso" é um pensamento. Quem nota esse pensamento é maior do que ele.', observe: 'Quem está lendo esta frase?', atalho: { rotulo: 'Uma pausa no Sopro', para: '/sopro' } },
];
export const vozPorId = (id: string | null) => VOZES.find(voz => voz.id === id);

// ---------- agora, de uma vez ----------

export const SENTIMENTOS = ['Calma', 'Alegria', 'Carinho', 'Cansaço', 'Tristeza', 'Medo', 'Raiva', 'Vergonha', 'Nada bem claro'] as const;
/** "Sinto que…" é o começo de um pensamento. */
export const pareceIdeia = (texto: string) => /^\s*(eu )?(sinto )?(que|como se)\b/i.test(texto);
export interface PassoDoAgora { voz: Exclude<VozId, 'sou'>; comeco: string; pergunta: string; exemplo: string }
export const PASSOS_DO_AGORA: readonly PassoDoAgora[] = [
  { voz: 'penso', comeco: 'Eu penso', pergunta: 'Que frase está passando pela sua cabeça?', exemplo: 'que não vai dar tempo' },
  { voz: 'sinto', comeco: 'Eu sinto', pergunta: 'E o que você sente? Uma palavra basta.', exemplo: 'ansiedade' },
  { voz: 'quero', comeco: 'Eu quero', pergunta: 'O que você quer que aconteça?', exemplo: 'terminar sem correr' },
  { voz: 'faco', comeco: 'Eu faço', pergunta: 'Qual é o menor passo que dá para dar hoje?', exemplo: 'a primeira parte agora' },
];

// ---------- a roda ----------

export type PontoId = 'pensar' | 'sentir' | 'agir' | 'habito';
export const PONTOS: readonly { id: PontoId; nome: string; elemento: ElementId }[] = [
  { id: 'pensar', nome: 'Pensamento', elemento: 'ar' }, { id: 'sentir', nome: 'Sentimento', elemento: 'agua' }, { id: 'agir', nome: 'Ação', elemento: 'fogo' }, { id: 'habito', nome: 'Hábito', elemento: 'terra' },
];
/** `gira`: como costuma ir. `muda`: o que a pessoa faz ali e o que vem depois. */
export interface Historia { id: string; nome: string; comeca: string; gira: Readonly<Record<PontoId, string>>; muda: Readonly<Record<PontoId, readonly [faz: string, eDai: string]>> }
export const HISTORIAS: readonly Historia[] = [
  { id: 'resposta', nome: 'Ninguém respondeu', comeca: 'Você mandou mensagem de manhã. Já é noite.',
    gira: { pensar: 'Viu e não respondeu. Fiz algo errado.', sentir: 'Aperto no peito, medo de perder a amizade.', agir: 'Olho o celular de cinco em cinco minutos.', habito: 'Toda demora vira prova de que não gostam de mim.' },
    muda: { pensar: ['Pode ser só um dia cheio. Já aconteceu comigo.', 'O aperto afrouxa, e o celular volta para a mesa.'], sentir: ['Dou nome: é medo. Respiro devagar algumas vezes.', 'Com nome, o medo ocupa menos espaço, e cabe outra explicação.'], agir: ['Escrevo "tudo bem por aí?" e vou lavar a louça.', 'Fiz a minha parte. A espera não toma a noite inteira.'], habito: ['No jantar, o celular fica em outro cômodo.', 'Longe dos olhos, a conferência não começa sozinha.'] } },
  { id: 'adiar', nome: 'Amanhã eu começo', comeca: 'O trabalho é para sexta. Hoje é terça.',
    gira: { pensar: 'É muita coisa. Só dá com a tarde livre.', sentir: 'Peso, preguiça e um pouco de culpa.', agir: 'Abro um vídeo. Só um.', habito: 'Toda noite acaba igual, e a tarefa cresce.' },
    muda: { pensar: ['Preciso de dez minutos, e não da tarde inteira.', 'O peso diminui, porque a tarefa coube no dia.'], sentir: ['Reconheço: é medo de fazer malfeito.', 'Um rascunho ruim já serve. Ninguém vai ver.'], agir: ['Abro o arquivo e escrevo uma linha, sem vontade mesmo.', 'Às vezes a vontade só chega depois de começar.'], habito: ['Depois do café, abro o arquivo antes do celular.', 'Na mesma hora e no mesmo lugar, começar pede menos esforço.'] } },
  { id: 'erro', nome: 'Errei no trabalho', comeca: 'A conta que você mandou estava errada.',
    gira: { pensar: 'Eu sempre estrago tudo.', sentir: 'Vergonha, rosto quente.', agir: 'Escondo o erro e fujo da conversa.', habito: 'Cada erro vira segredo, e o próximo assusta mais.' },
    muda: { pensar: ['Errei esta conta. Acertei as outras nove.', 'A vergonha fica do tamanho de uma conta.'], sentir: ['Conto a um colega que estou com vergonha.', 'Dita em voz alta, ela pesa menos, e aparece ajuda.'], agir: ['Aviso hoje, já com o conserto.', 'O susto dura uma conversa, e não uma semana.'], habito: ['Leio a conta em voz alta antes de mandar.', 'Os erros diminuem, e o medo também.'] } },
];
/** O plano de Gollwitzer: a situação e o que se faz nela. Vazio enquanto faltar um lado. */
export const LIMITE_DO_PLANO = 34;
const semPonta = (texto: string) => texto.trim().replace(/[.,;]+$/, '');
export const montarPlano = (quando: string, faco: string) => semPonta(quando) && semPonta(faco) ? `Se ${semPonta(quando)}, então ${semPonta(faco)}` : '';

// ---------- quando um puxa para um lado ----------

export interface Desencontro { id: string; nome: string; entre: readonly [VozId, VozId]; texto: string; observe: string; gestos: readonly [string, string, string]; atalho?: { rotulo: string; para: string } }
export const DESENCONTROS: readonly Desencontro[] = [
  { id: 'nao-faco', nome: 'Penso, mas não faço', entre: ['penso', 'faco'], texto: 'Saber o que fazer nem sempre move alguém. Hora e lugar marcados ajudam mais do que mais uma boa razão.', observe: 'Quando e onde isso vai acontecer?', gestos: ['Marcar hora e lugar para uma coisa só', 'Fazer só os dois primeiros minutos', 'Deixar o material à vista'] },
  { id: 'nao-digo', nome: 'Sinto, mas não digo', entre: ['sinto', 'faco'], texto: 'O que não é dito pode sair por outro lado: numa resposta seca, no corpo tenso.', observe: 'Quem poderia ouvir isso sem julgar?', gestos: ['Escrever numa palavra o que sinto', 'Contar a alguém de confiança', 'Dizer "isso me incomodou", sem acusar'], atalho: { rotulo: 'Registrar na Maré', para: '/mare' } },
  { id: 'automatico', nome: 'Faço no automático', entre: ['faco', 'quero'], texto: 'Um estudo calculou que perto de 43% do que se faz num dia é hábito. O lugar e a hora puxam antes de você escolher.', observe: 'O que vem logo antes?', gestos: ['Tirar de perto o que me puxa', 'Esperar dois minutos antes de começar', 'Pôr outra coisa no mesmo horário'] },
  { id: 'corpo-nao-vai', nome: 'Quero, mas o corpo não vai', entre: ['quero', 'faco'], texto: 'Pode ser sono, fome, dor ou doença, e não falta de vontade.', observe: 'O que o corpo está pedindo antes?', gestos: ['Beber água e comer alguma coisa', 'Dormir meia hora mais cedo', 'Marcar a consulta que adiei'], atalho: { rotulo: 'Abrir a Enfermaria', para: '/enfermaria' } },
  { id: 'digo-sim', nome: 'Digo sim e penso não', entre: ['faco', 'penso'], texto: 'Quando o que se pensa e o que se faz brigam, dá um incômodo. A gente muda um dos dois, ou inventa um motivo.', observe: 'Que não você está guardando?', gestos: ['Responder "te digo amanhã"', 'Desmarcar algo que aceitei sem querer', 'Dizer um não curto e gentil'] },
];

// ---------- de onde vêm ----------

export interface Origem { id: string; nome: string; quando: string; conta: string; parecido: string; diferente: string }
export const ORIGENS: readonly Origem[] = [
  { id: 'platao', nome: 'Platão', quando: 'Grécia antiga', conta: 'Na República, a alma tem três partes: a razão, na cabeça; o brio, no peito; e o desejo, no ventre.', parecido: 'Cada parte tem um lugar no corpo, e a pessoa vai bem quando cada uma faz o que lhe cabe.', diferente: 'Para ele, a razão manda nas outras. Aqui nenhuma voz manda.' },
  { id: 'querer', nome: 'Conhecer, sentir, querer', quando: 'Séculos XVIII e XIX', conta: 'Kant dividiu assim o que a mente faz. Depois, psicólogos como James Ward e George Stout trabalharam com a mesma divisão. O querer ganhou até nome próprio: conação.', parecido: 'São três das cinco vozes, quase iguais.', diferente: 'Ficam de fora o corpo que age e quem percebe.' },
  { id: 'india', nome: 'Mente, palavra e ação', quando: 'Índia antiga', conta: 'O Mahabharata já junta as três. Quando elas combinam, a pessoa é inteira e limpa.', parecido: 'O ideal é o mesmo: pensar, dizer e fazer a mesma coisa. O zoroastrismo também fala em bons pensamentos, boas palavras e boas ações.', diferente: 'A palavra é uma voz à parte. Aqui, falar entra em "eu faço".' },
  { id: 'testemunha', nome: 'A testemunha', quando: 'Vedanta', conta: 'Sakshi é quem vê os pensamentos, as palavras e as ações sem ser mudado por eles.', parecido: 'É de onde vem o nosso "eu sou, quem percebe".', diferente: 'Lá, ela é o próprio Atman, o eu mais fundo. Aqui é só um jeito de olhar.' },
  { id: 'sarca', nome: 'A sarça ardente', quando: 'Êxodo 3:14', conta: 'Moisés pergunta o nome de Deus e ouve: "Eu sou o que sou". Em hebraico, também se pode ler "eu serei".', parecido: 'O "eu sou" sozinho, sem nada depois. O mestre indiano Ramana Maharshi achava que nenhuma definição de Deus era tão boa.', diferente: 'Na Bíblia, quem diz é Deus, e não a pessoa.' },
  { id: 'gurdjieff', nome: 'Gurdjieff', quando: 'Começo do século XX', conta: 'Dizia que a pessoa tem três centros: um pensa, um sente e um move o corpo. E que quase nunca se lembra de si.', parecido: 'Três das vozes, e a ideia de notar que você está aqui.', diferente: 'É um ensino passado em grupo, com centros mais altos que não cabem neste mapa.' },
  { id: 'jung', nome: 'Jung', quando: '1921', conta: 'Descreveu quatro funções: pensar, sentir, perceber pelos sentidos e intuir.', parecido: 'Também são quatro, e muita gente as liga aos elementos.', diferente: 'Não são estas quatro. Falta o querer, e "sentir", para ele, é dar valor, e não emoção.' },
  { id: 'crowley', nome: 'A Vontade Verdadeira', quando: 'Thelema, 1904', conta: 'Para Aleister Crowley, cada pessoa tem um propósito só seu, diferente do capricho e do que os outros esperam.', parecido: 'Separa querer de verdade e impulso.', diferente: 'É doutrina de uma religião, com rituais dela. Aqui é a vontade do dia a dia.' },
];

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DO_EU = {
  abertura: 'Cinco jeitos de dizer "eu", no mesmo corpo. Toque num deles.',
  agora: 'Uma frase de cada vez, para separar o que costuma vir misturado.',
  naoGuarda: 'Nada do que você escreve aqui é guardado. Some quando você sai.',
  fim: 'E quem viu as quatro? Esse é o "eu sou". Fique com ele por três respirações.',
  roda: 'Um pensamento puxa um sentimento, que puxa uma ação. Repetida, ela vira hábito, e o hábito traz o mesmo pensamento de volta. Dá para mexer em qualquer ponto.',
  plano: 'Um hábito muda mais fácil com hora ou lugar. Diga quando, e o que você faz.',
  frase: [
    'Muita gente repete: "cuidado com os seus pensamentos, eles viram palavras; as palavras viram ações; as ações viram hábitos".',
    'Dizem que é de Buda ou de Lao Tzu. O registro mais antigo que se achou é de um jornal do Texas, de 1977, que a dá a Frank Outlaw, presidente de uma rede de supermercados. Ideias parecidas já corriam no século XIX.',
    'Ela acerta em parte. A roda também gira ao contrário: há tratamentos que começam pela ação, e o humor vem depois.',
  ],
  sabe: [
    ['Mexer no pensamento', 'Aaron Beck criou a terapia cognitiva, que ensina a examinar um pensamento em vez de acreditar nele de cara. O método saiu em 1967.'],
    ['Mexer na ação', 'A ativação comportamental planeja atividades antes de a vontade aparecer. É usada no tratamento da depressão.'],
    ['Quanto demora um hábito', 'Num estudo, 66 dias em média. Mas foi de 18 a 254, conforme a pessoa e o hábito. O número redondo de 21 dias não sai dali.'],
    ['O plano "se, então"', 'O psicólogo Peter Gollwitzer mostrou em 1999 que dizer quando e onde aumenta a chance de fazer.'],
  ],
  deOnde: 'Juntar as cinco vozes aos quatro elementos e ao éter é escolha do app. É um mapa para se observar. Não é teste, nota nem diagnóstico.',
  aviso: 'Se um pensamento machuca ou a tristeza não passa, procure um profissional. O CVV atende de graça, a qualquer hora, no 188.',
  fontes: [
    wiki('As partes da alma, em Platão', 'Plato%27s_theory_of_soul'), wiki('Conação', 'Conation'), wiki('Mente, palavra e ação', 'Manasa,_vacha,_karmana'), wiki('Sakshi, a testemunha', 'Sakshi_(witness)'), wiki('Eu sou o que sou', 'I_Am_that_I_Am'),
    wiki('O Quarto Caminho', 'Fourth_Way'), wiki('Tipos psicológicos, de Jung', 'Psychological_Types'), wiki('Vontade Verdadeira', 'True_Will'), wiki('Terapia cognitivo-comportamental', 'Cognitive_behavioral_therapy'), wiki('Ativação comportamental', 'Behavioral_activation'),
    wiki('Hábito', 'Habit'), wiki('O plano "se, então"', 'Implementation_intention'), wiki('Dissonância cognitiva', 'Cognitive_dissonance'), { nome: 'De quem é "cuidado com os seus pensamentos"', url: 'https://quoteinvestigator.com/2013/01/10/watch-your-thoughts/' },
  ],
} as const;
