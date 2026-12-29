/**
 * O catálogo do Sopro (ADR-039): respirar, ouvir, meditar e imaginar, com guia. Textos em rascunho.
 *
 * O Sopro conduz; o Altar explica e guarda. `vale` diz qual prática do Altar cada uma é: é por ela que entra no diário e nos pontos,
 * uma vez por dia. Nada aqui prende ou acelera a respiração, e nada promete efeito: o que prende ou acelera só aparece em `CONHECER`,
 * explicado e sem guia. Puro.
 */
import type { ElementId } from '@/types';

export type PortaDoSopro = 'respirar' | 'ouvir' | 'meditar' | 'imaginar';
/** `noite` não é uma porta: é o grupo "Antes de dormir". */
export type GrupoDoSopro = PortaDoSopro | 'noite';
export type MomentoDoSopro = 'acalmar' | 'focar' | 'dormir' | 'acordar' | 'firmar' | 'pausar' | 'viajar';
export type SomDoSopro = 'nenhum' | 'vento' | 'mar' | 'chuva' | 'tigela' | 'tambor' | 'nota';
export type CenaDoSopro = 'ondas' | 'lago' | 'corpo' | 'luz' | 'raizes' | 'lugar' | 'noite' | 'elemento';

export interface FaseDoAr { texto: string; segundos: number; /** Quanto ar há no fim da fase, de 0 a 1. */ ar: number; /** Narina: -1 esquerda, 1 direita. */ lado?: -1 | 1; /** O zumbido. */ treme?: true }
export interface PraticaDoSopro {
  id: string; porta: GrupoDoSopro; /** A prática do Altar que ela é (`lib/altar/praticas.ts`). */ vale: string; nome: string; uma: string; para: readonly MomentoDoSopro[]; min: readonly number[];
  ritmo?: readonly FaseDoAr[]; cena?: CenaDoSopro; falas?: readonly string[]; som?: SomDoSopro; /** Começa lendo em voz alta. */ voz?: true;
  /** Escolhas próprias: a frequência, a palavra e o elemento. */ hz?: true; palavra?: true; elemento?: true; /** A música é da pessoa: o app fica calado. */ mudo?: true;
  como?: string; origem: string; cuidado?: string; altar?: { pagina: string; texto: string }; /** O que acontecer se anota no Repouso. */ sonho?: true;
}

export const PORTAS_DO_SOPRO: readonly { id: PortaDoSopro; nome: string; cor: string; frase: string; ajuda: string }[] = [
  { id: 'respirar', nome: 'Respirar', cor: '#9bb8ed', frase: 'O ar como guia', ajuda: 'Um ritmo na tela conduz o ar. Nada aqui prende ou acelera a respiração.' },
  { id: 'ouvir', nome: 'Ouvir', cor: '#bda6ee', frase: 'O som como guia', ajuda: 'Os sons à sua volta, os que o app cria na hora ou a sua música.' },
  { id: 'meditar', nome: 'Meditar', cor: '#8fd0b4', frase: 'A atenção como guia', ajuda: 'Pousar a atenção em alguma coisa, notar que ela fugiu e voltar.' },
  { id: 'imaginar', nome: 'Imaginar', cor: '#f0b98a', frase: 'A imagem como guia', ajuda: 'De olhos fechados. Vale ver, sentir, ouvir ou só saber que está lá.' },
];
export const NOITE = { nome: 'Antes de dormir', cor: '#93a5ea' } as const;

const VOLTA = 'Volte devagar. Mexa as mãos e os pés e olhe em volta.';

export const PRATICAS_DO_SOPRO: readonly PraticaDoSopro[] = [
  { id: 'longa', porta: 'respirar', vale: 'respiracao', nome: 'Solta longa', uma: 'Soltar o ar mais devagar do que puxou.', para: ['acalmar', 'dormir'], min: [2, 3, 5], ritmo: [{ texto: 'Puxe o ar', segundos: 4, ar: 1 }, { texto: 'Solte', segundos: 6, ar: 0 }], como: 'Puxe pelo nariz e solte sem pressa, pelo nariz ou pela boca.', origem: 'Aparece em muitas tradições. Já existe nos Chakras do app, com o nome "Longo".', altar: { pagina: 'yoga', texto: 'O fôlego fica no meio dos oito passos.' } },
  { id: 'igual', porta: 'respirar', vale: 'respiracao', nome: 'Ritmo igual', uma: 'O mesmo tempo para puxar e soltar.', para: ['focar', 'pausar'], min: [2, 3, 5], ritmo: [{ texto: 'Puxe o ar', segundos: 4, ar: 1 }, { texto: 'Solte', segundos: 4, ar: 0 }], como: 'Quatro tempos para dentro, quatro para fora.', origem: 'Na Ioga, um ritmo assim se chama sama vritti, "onda igual".', altar: { pagina: 'yoga', texto: 'O fôlego fica no meio dos oito passos.' } },
  { id: 'suspiro', porta: 'respirar', vale: 'respiracao', nome: 'Suspiro duplo', uma: 'Duas puxadas curtas e uma solta comprida.', para: ['acalmar'], min: [1, 3, 5], ritmo: [{ texto: 'Puxe o ar', segundos: 2, ar: 0.7 }, { texto: 'Mais um pouco', segundos: 1.5, ar: 1 }, { texto: 'Solte tudo', segundos: 6.5, ar: 0 }], como: 'Encha, complete com um golinho de ar e solte devagar pela boca.', origem: 'Um estudo de Stanford, de 2023, viu o humor melhorar com cinco minutos por dia. É um estudo só.' },
  { id: 'narinas', porta: 'respirar', vale: 'respiracao', nome: 'Narinas alternadas', uma: 'Entra por um lado e sai pelo outro.', para: ['focar', 'acalmar'], min: [2, 3, 5], ritmo: [{ texto: 'Puxe pela esquerda', segundos: 4, ar: 1, lado: -1 }, { texto: 'Solte pela direita', segundos: 6, ar: 0, lado: 1 }, { texto: 'Puxe pela direita', segundos: 4, ar: 1, lado: 1 }, { texto: 'Solte pela esquerda', segundos: 6, ar: 0, lado: -1 }], como: 'Feche uma narina com o dedo, de leve, e troque quando o guia trocar.', origem: 'Da Ioga: nadi shodhana, a limpeza dos canais. Esta versão não prende o ar.', cuidado: 'Com o nariz entupido, deixe para outro dia.', altar: { pagina: 'kundalini', texto: 'Os dois canais que sobem trançados terminam nas narinas.' } },
  { id: 'zumbido', porta: 'respirar', vale: 'respiracao', nome: 'Zumbido', uma: 'Soltar o ar de boca fechada, num "mmm".', para: ['acalmar', 'dormir'], min: [1, 2, 3], ritmo: [{ texto: 'Puxe o ar', segundos: 4, ar: 1 }, { texto: 'Mmmmm', segundos: 8, ar: 0, treme: true }], como: 'Lábios juntos, dentes soltos. Sinta o rosto vibrar.', origem: 'Da Ioga: bhramari, a abelha.', altar: { pagina: 'som', texto: 'Sentir onde cada vogal vibra no corpo.' } },
  { id: 'barriga', porta: 'respirar', vale: 'respiracao', nome: 'Pela barriga', uma: 'A mão sobe e desce com o ar.', para: ['pausar', 'firmar'], min: [2, 3, 5], ritmo: [{ texto: 'A barriga cresce', segundos: 4, ar: 1 }, { texto: 'A barriga desce', segundos: 6, ar: 0 }], como: 'Ponha a mão abaixo do umbigo e deixe a barriga mover a mão.', origem: 'O Taoismo guarda a atenção nesse lugar, o campo de cinábrio de baixo.', altar: { pagina: 'taoismo', texto: 'O corpo como montanha, com três campos.' } },
  { id: 'despertar', porta: 'respirar', vale: 'respiracao', nome: 'Abrir o dia', uma: 'Em pé, os braços sobem com o ar.', para: ['acordar'], min: [1, 2], ritmo: [{ texto: 'Puxe e suba os braços', segundos: 5, ar: 1 }, { texto: 'Solte e desça', segundos: 4, ar: 0 }], como: 'Em pé, pés firmes. Os braços sobem pelos lados e descem pela frente.', origem: 'É o gesto que abre muitas séries de Ioga e de qigong.', cuidado: 'Se der tontura, abaixe os braços e pare.' },

  { id: 'redor', porta: 'ouvir', vale: 'meditacao', nome: 'Os sons ao redor', uma: 'Não precisa de áudio. É escutar onde você está.', para: ['pausar', 'focar'], min: [2, 3, 5], cena: 'ondas', falas: ['Feche os olhos, se quiser. Não procure nada, só escute.', 'Ache um som longe daqui.', 'Agora, um som perto.', 'Escute um som do seu corpo.', 'E o silêncio entre um som e outro?', 'Deixe todos soarem juntos, sem dar nome.', VOLTA], origem: 'Parecido com o que muitas escolas de meditação ensinam no começo.' },
  { id: 'tigela', porta: 'ouvir', vale: 'meditacao', nome: 'Seguir a tigela', uma: 'Um toque, e a atenção vai até o som sumir.', para: ['acalmar', 'focar'], min: [2, 3, 5], cena: 'ondas', som: 'tigela', falas: ['Escute o toque desde o começo.', 'Vá com o som até ele sumir.', 'Em que instante ele acabou?', 'Descanse no vazio até o próximo.', VOLTA], origem: 'As tigelas de metal vêm do Himalaia. O uso para relaxar é do século XX.', altar: { pagina: 'som', texto: 'Toque a tigela, o sino e o tambor no vale.' } },
  { id: 'nota', porta: 'ouvir', vale: 'meditacao', nome: 'Uma nota só', uma: 'Um tom contínuo, na frequência que você escolher.', para: ['focar'], min: [3, 5, 10], cena: 'ondas', som: 'nota', hz: true, falas: ['Deixe o som no fundo, baixinho.', 'Perceba que ele não é todo igual.', 'Se a mente fugir, volte para a nota.', 'Deixe o som ficar do tamanho da sala.', VOLTA], origem: 'As fichas do Altar contam o que se sabe: 432 e 528 Hz não têm prova de cura. Use pelo gosto.', altar: { pagina: 'som', texto: 'A frequência 432, a 528 e o que é lenda.' } },
  { id: 'chuva', porta: 'ouvir', vale: 'meditacao', nome: 'Chuva e mar', uma: 'Um som de água, feito na hora pelo app.', para: ['dormir', 'acalmar'], min: [5, 10, 20], cena: 'ondas', som: 'mar', falas: ['Deixe a água fazer o barulho por você.', 'A onda vem.', 'A onda vai.', 'O que estiver pesando pode ir junto.', VOLTA], origem: 'Som simples, criado no aparelho. Funciona sem internet.' },
  { id: 'mantra', porta: 'ouvir', vale: 'mantra', nome: 'Mantra', uma: 'A sua voz, ou o pensamento, repetindo um som.', para: ['firmar', 'focar'], min: [3, 5, 10], cena: 'ondas', palavra: true, falas: ['Diga em voz alta.', 'Agora, mais baixo.', 'Só os lábios.', 'Só por dentro.', 'Volte à voz, uma última vez.', VOLTA], origem: 'Da Índia. Repetir uma palavra sagrada também existe no cristianismo e no islã.', altar: { pagina: 'som', texto: 'De onde vem o Om e por que se repete.' } },
  { id: 'musica', porta: 'ouvir', vale: 'meditacao', nome: 'A sua música', uma: 'Ponha a música no seu aplicativo. Aqui fica só a tela.', para: ['pausar', 'acalmar'], min: [3, 5, 10], cena: 'ondas', mudo: true, falas: ['Escolha um instrumento e siga só ele.', 'Agora, outro.', 'Onde no corpo você sente a música?', 'Deixe tudo tocar junto.', VOLTA], origem: 'O app não traz músicas prontas. Neste modo ele não faz som nenhum.' },

  { id: 'atencao', porta: 'meditar', vale: 'meditacao', nome: 'Atenção ao ar', uma: 'Notar o ar, sem mudar o ritmo dele.', para: ['focar', 'pausar'], min: [3, 5, 10], cena: 'lago', falas: ['Sente-se de um jeito confortável.', 'Sinta o ar entrar. Não precisa mudar nada.', 'Onde ele aparece mais: no nariz, no peito, na barriga?', 'A mente vai fugir. Isso não é erro.', 'Note para onde ela foi e volte.', VOLTA], origem: 'Vem do budismo. Chegou aos hospitais nos anos 1970, sem a parte religiosa.', altar: { pagina: 'budismo', texto: 'O que é próprio de cada escola.' } },
  { id: 'nidra', porta: 'meditar', vale: 'nidra', nome: 'Yoga nidra', uma: 'Você deita, e a voz passa pelo corpo, parte por parte.', para: ['dormir', 'acalmar'], min: [5, 10, 20], cena: 'corpo', voz: true, falas: ['Deite de costas. Braços soltos, palmas para cima.', 'Os pés. Sinta e solte.', 'As pernas, pesadas.', 'A barriga, que sobe e desce.', 'As mãos, dedo por dedo.', 'Os ombros descem.', 'O rosto. A testa se abre.', 'O corpo inteiro, de uma vez.', 'Volte devagar, ou deixe o sono vir.'], origem: 'O nome é antigo. A técnica de hoje ficou famosa com Satyananda, em 1976.', altar: { pagina: 'yoga', texto: 'Ela está nas sugestões de Hoje, à noite.' } },
  { id: 'bondade', porta: 'meditar', vale: 'meditacao', nome: 'Desejar o bem', uma: 'Uma frase boa, para você e para os outros.', para: ['acalmar', 'firmar'], min: [3, 5, 10], cena: 'lago', falas: ['Pense em alguém de quem você gosta.', 'Que essa pessoa esteja bem.', 'Agora você: que eu esteja bem.', 'Alguém que você mal conhece: que esteja bem.', 'Se vier mágoa, não force. Fique com quem é fácil.', VOLTA], origem: 'Do budismo: metta, a bondade.', altar: { pagina: 'budismo', texto: 'A frase que começa em você e chega a todos.' } },
  { id: 'silencio', porta: 'meditar', vale: 'meditacao', nome: 'Silêncio', uma: 'Um sino no começo, outro no fim, e nada no meio.', para: ['pausar'], min: [3, 5, 10], cena: 'lago', falas: ['Só sente.', '', VOLTA], origem: 'O zen chama de "só sentar". O Taoismo, de "sentar e esquecer".', altar: { pagina: 'taoismo', texto: 'Sentar e esquecer, uma meditação antiga.' } },
  { id: 'andando', porta: 'meditar', vale: 'meditacao', nome: 'Andando', uma: 'Devagar, sentindo cada pé tocar o chão.', para: ['firmar', 'acordar'], min: [3, 5, 10], cena: 'lago', voz: true, falas: ['Ande num lugar seguro, longe da rua.', 'O calcanhar toca. Depois, a sola.', 'O peso passa de um pé para o outro.', 'Olhe em frente, sem se prender a nada.', 'Pare. Sinta os dois pés.'], origem: 'Os mosteiros budistas alternam sentar e andar.' },

  { id: 'lugar', porta: 'imaginar', vale: 'visualizacao', nome: 'Um lugar seu', uma: 'Um canto por dentro, para onde voltar.', para: ['acalmar', 'viajar'], min: [3, 5, 10], cena: 'lugar', falas: ['Pense num lugar onde você fica bem. Pode ser inventado.', 'Que luz tem ali? É dia ou noite?', 'Que sons? Que cheiro?', 'Toque em alguma coisa. Como ela é?', 'Deixe ali um sinal seu, para achar o caminho.', VOLTA], origem: 'Usado em terapia e no relaxamento. Na magia, é o começo do templo interior.', altar: { pagina: 'cerimonial', texto: 'O templo que se monta por dentro.' } },
  { id: 'luz', porta: 'imaginar', vale: 'visualizacao', nome: 'A luz que desce', uma: 'Uma luz entra pelo alto e preenche o corpo.', para: ['firmar', 'viajar'], min: [3, 5, 10], cena: 'luz', falas: ['Imagine uma luz acima da cabeça. De que cor?', 'Ela desce pela testa e pelo rosto.', 'Pelo peito e pelos braços.', 'Pela barriga e pelas pernas, até o chão.', 'Agora ela passa da pele e fica à sua volta.', VOLTA], origem: 'Imagens assim existem na cabala hermética, na Ioga e no budismo do Tibete.', altar: { pagina: 'cerimonial', texto: 'O pilar do meio, com a luz descendo.' } },
  { id: 'raizes', porta: 'imaginar', vale: 'aterramento', nome: 'Raízes', uma: 'Dos seus pés para dentro da terra.', para: ['firmar', 'acordar'], min: [2, 3, 5], cena: 'raizes', falas: ['Pés no chão. Sinta o peso.', 'Dos pés saem raízes finas.', 'Elas descem e engrossam.', 'O que sobra em você escorre por elas.', 'O que é firme sobe de volta.', VOLTA], origem: 'Os bruxos de hoje chamam de aterrar.', altar: { pagina: 'celta', texto: 'A raiz e a copa: firmar os pés e olhar de cima.' } },
  { id: 'elemento', porta: 'imaginar', vale: 'visualizacao', nome: 'Respirar um elemento', uma: 'Puxe a qualidade dele. Solte o que sobra.', para: ['firmar', 'viajar', 'acordar'], min: [2, 3, 5], cena: 'elemento', elemento: true, falas: [], origem: 'Vem da magia do século XX. O jeito daqui é leve: só imagem e ar calmo.', altar: { pagina: 'elemental', texto: 'Fogo, água, ar e terra, e qual é o seu.' } },
  { id: 'velho', porta: 'imaginar', vale: 'visualizacao', nome: 'Você mais velho', uma: 'Uma conversa com quem você vai ser.', para: ['viajar'], min: [5, 10], cena: 'lugar', falas: ['Imagine um caminho no fim da tarde.', 'Alguém espera sentado. É você, daqui a muitos anos.', 'Como essa pessoa olha para você?', 'Faça uma pergunta.', 'Escute sem apressar. Pode vir palavra, imagem ou nada.', 'Agradeça e volte pelo mesmo caminho.', VOLTA], origem: 'Exercício de terapia e de escrita. O Altar tem algo parecido com o daimon.', cuidado: 'Se mexer demais com você, abra os olhos e pare.' },

  { id: 'lucido', porta: 'noite', vale: 'visualizacao', nome: 'Sonho lúcido', uma: 'Dormir com uma intenção: perceber que está sonhando.', para: ['dormir', 'viajar'], min: [5, 10], cena: 'noite', voz: true, falas: ['Deite e solte o ar devagar.', 'Lembre do último sonho que ficou.', 'Ache nele algo estranho, que só existe em sonho.', 'Imagine que você está lá de novo e percebe: isto é um sonho.', 'Diga por dentro: da próxima vez, vou perceber.', 'Repita até o sono chegar.'], origem: 'Parecida com a técnica do pesquisador Stephen LaBerge. O Tibete tem a sua própria ioga dos sonhos.', cuidado: 'O app não pede para acordar de madrugada: dormir vem primeiro.', altar: { pagina: 'sonhos', texto: 'Sinais, passos e quando deixar de lado.' }, sonho: true },
  { id: 'projecao', porta: 'noite', vale: 'visualizacao', nome: 'Projeção astral', uma: 'O preparo: corpo solto, luz, vibração e uma imagem.', para: ['dormir', 'viajar'], min: [10, 20], cena: 'noite', voz: true, falas: ['Deite de costas e solte o corpo, dos pés à cabeça.', 'Solte o ar mais devagar do que puxou.', 'Imagine uma luz subindo dos pés à cabeça.', 'E descendo. Suba e desça sem pressa, como uma vibração.', 'Imagine uma corda acima de você. Sinta as mãos nela.', 'Suba só na imaginação. O corpo fica descansando.', 'Se nada acontecer, tudo bem. Deixe o sono vir.'], origem: 'Muitas escolas ensinam algo assim. Quem viveu conta como real. A ciência estuda a sensação e não viu prova de que algo saia do corpo.', cuidado: 'Pode acontecer de acordar sem conseguir se mexer. Assusta, mas passa. Quem já teve psicose, ou se sente fora da realidade, deve deixar esta de lado.', altar: { pagina: 'sonhos', texto: 'O que se conta, como se tenta e o que já se testou.' }, sonho: true },
];

export const MOMENTOS: readonly { id: MomentoDoSopro; nome: string }[] = [
  { id: 'acalmar', nome: 'Acalmar' }, { id: 'focar', nome: 'Focar' }, { id: 'dormir', nome: 'Dormir' }, { id: 'acordar', nome: 'Acordar' },
  { id: 'firmar', nome: 'Firmar os pés' }, { id: 'pausar', nome: 'Só uma pausa' }, { id: 'viajar', nome: 'Viajar por dentro' },
];

/** O grupo da noite junta o que é de outras portas com os dois preparos do sonho. */
export const PARA_O_SONO = ['longa', 'nidra', 'chuva'] as const;

/** Só para conhecer: o app conta o que são e não conduz. */
export const CONHECER: readonly { titulo: string; itens: readonly { nome: string; texto: string }[] }[] = [
  { titulo: 'Prendem o ar', itens: [
    { nome: 'Quadrada', texto: 'Quatro tempos para puxar, segurar, soltar e segurar.' },
    { nome: '4-7-8', texto: 'Puxa em quatro, segura em sete, solta em oito.' },
  ] },
  { titulo: 'De fogo', itens: [
    { nome: 'Kapalabhati', texto: 'Da Ioga. Soltas curtas e fortes, puxadas pela barriga.' },
    { nome: 'Bhastrika, o fole', texto: 'Da Ioga. Puxa e solta com força, depressa.' },
    { nome: 'Respiração de fogo', texto: 'Da Kundalini Yoga, do século XX. Rápida e contínua.' },
  ] },
  { titulo: 'Estados profundos', itens: [
    { nome: 'Tummo', texto: 'Do Tibete. Prende o ar e imagina calor. Aprende-se com mestre.' },
    { nome: 'Holotrópica', texto: 'Dos anos 1970. Rápida e longa, sempre com alguém preparado ao lado.' },
    { nome: 'Jornada com tambor', texto: 'Transe conduzido por quem sabe. Cada povo tem as suas regras.' },
  ] },
];
export const POR_QUE_SEM_GUIA = 'Prender ou acelerar o ar pode dar tontura e até desmaio. Nunca faça na água nem dirigindo. Evite na gravidez e com problema de coração, pressão alta, epilepsia ou pânico.';

export const ELEMENTOS_DO_SOPRO: Readonly<Record<ElementId, { cor: string; puxe: string; solte: string }>> = {
  ar: { cor: '#9bb8ed', puxe: 'Puxe clareza', solte: 'Solte a confusão' }, fogo: { cor: '#f08a5b', puxe: 'Puxe coragem', solte: 'Solte o desânimo' },
  agua: { cor: '#5cb6e8', puxe: 'Puxe calma', solte: 'Solte a dureza' }, terra: { cor: '#a9c27a', puxe: 'Puxe firmeza', solte: 'Solte a pressa' },
};
export const SONS: readonly { id: SomDoSopro; nome: string }[] = [
  { id: 'nenhum', nome: 'Sem som' }, { id: 'vento', nome: 'Vento' }, { id: 'mar', nome: 'Mar' }, { id: 'chuva', nome: 'Chuva' }, { id: 'tigela', nome: 'Tigela' }, { id: 'tambor', nome: 'Tambor lento' }, { id: 'nota', nome: 'Uma nota' },
];
export const FREQUENCIAS = [136, 432, 440, 528] as const;
export const PALAVRAS = ['Om', 'Paz', 'Amém', 'Eu sou'] as const;

export const praticaDoSopro = (id: string | null | undefined) => PRATICAS_DO_SOPRO.find(item => item.id === id);
export const portaDoSopro = (id: string | null | undefined) => PORTAS_DO_SOPRO.find(item => item.id === id);
export const corDoGrupo = (id: GrupoDoSopro) => portaDoSopro(id)?.cor ?? NOITE.cor;
export const daPorta = (id: GrupoDoSopro) => PRATICAS_DO_SOPRO.filter(item => item.porta === id);
export const doMomento = (id: MomentoDoSopro) => PRATICAS_DO_SOPRO.filter(item => item.para.includes(id));

/** O que a casa convida a fazer agora, pela hora. Sempre algo curto e leve. */
export function paraEstaHora(hora: number): { porque: string; pratica: PraticaDoSopro } {
  const [porque, id] = hora < 4 || hora >= 22 ? ['Antes de dormir', 'nidra'] : hora < 9 ? ['O dia está começando', 'despertar'] : hora < 18 ? ['No meio do dia', 'longa'] : ['O dia está acabando', 'zumbido'];
  return { porque, pratica: praticaDoSopro(id)! };
}
