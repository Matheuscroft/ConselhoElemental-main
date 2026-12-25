/**
 * Os rituais animados da magia cerimonial (ADR-031, seção 31; Matheus, 25/12/2026). Cada passo diz o que fazer, o nome que se vibra e o que
 * a tela mostra. As ordens, os nomes e os traçados são os do Liber O, da Estrela Rubi e do Liber Resh, em domínio público, e, no Pilar do
 * Meio e na Rosa-Cruz, a sequência ensinada por Israel Regardie, contada com palavras nossas. Puro.
 */
import type { ElementId } from '@/types';
import { idCerimonial, type RitualId } from '../cerimonial-id';
import { hexagrama, hexagramaMenor, pentagrama, rosaCruz, type FormaDoHexagrama, type Modo, type PlanetaDaEstrela, type Ponto } from '../tracados';
import { PLANETAS_DOS_DIAS } from '../momento';
import type { Ritual, TipoDePasso } from '../tipos';

/** Um nome que se entoa. `silabas` é o que a voz do app canta e o que a pessoa lê; "x" soa como em "xale" e "rr", como em "carro". */
export interface NomeEntoado { nome: string; silabas: string; letras?: string; sentido: string }
const n = (nome: string, silabas: string, sentido: string, letras?: string): NomeEntoado => ({ nome, silabas, sentido, letras });
export const NOMES = {
  yhvh: n('YHVH', 'iod-he-vav-he', 'O nome de quatro letras. No judaísmo ele não se pronuncia, e por isso aqui se diz letra por letra.', 'יהוה'),
  adonai: n('Adonai', 'a-do-nai', 'Senhor.', 'אדני'),
  eheieh: n('Eheieh', 'e-he-ie', 'Eu sou, ou Eu serei.', 'אהיה'),
  agla: n('Agla', 'a-gla', 'As iniciais de uma frase: Tu és poderoso para sempre, Senhor.', 'אגלא'),
  elohim: n('Elohim', 'e-lo-him', 'Deus, numa palavra que tem forma de plural.', 'אלהים'),
  el: n('El', 'el', 'Deus.', 'אל'),
  yhvhElohim: n('YHVH Elohim', 'iod-he-vav-he-e-lo-him', 'O Senhor Deus.', 'יהוה אלהים'),
  eloah: n('YHVH Eloah ve-Daath', 'iod-he-vav-he-e-lo-a-ve-da-at', 'Senhor Deus do conhecimento.', 'יהוה אלוה ודעת'),
  shaddai: n('Shaddai El Chai', 'xa-dai-el-rrai', 'Deus vivo e todo-poderoso.', 'שדי אל חי'),
  haaretz: n('Adonai ha-Aretz', 'a-do-nai-ha-a-rets', 'Senhor da Terra.', 'אדני הארץ'),
  gibor: n('Elohim Gibor', 'e-lo-him-gui-bor', 'Deus forte.', 'אלהים גבור'),
  yhvhTzabaoth: n('YHVH Tzabaoth', 'iod-he-vav-he-tsa-ba-ot', 'Senhor dos exércitos, no sentido das multidões do céu.', 'יהוה צבאות'),
  elohimTzabaoth: n('Elohim Tzabaoth', 'e-lo-him-tsa-ba-ot', 'Deus dos exércitos do céu.', 'אלהים צבאות'),
  ararita: n('Ararita', 'a-ra-ri-ta', 'As iniciais de uma frase: Um é o seu começo, um é o que o distingue, e as suas mudanças são um.', 'אראריתא'),
  yeheshuah: n('Yeheshuah', 'ie-he-xu-a', 'As quatro letras com o Shin no meio: o espírito entre os quatro elementos. Foi criado por cristãos do Renascimento.', 'יהשוה'),
  yehovashah: n('Yehovashah', 'ie-ho-va-xa', 'As mesmas cinco letras, com o Shin em outro lugar.', 'יהושה'),
  ateh: n('Ateh', 'a-te', 'A ti, ou Teu é.', 'אתה'), malkuth: n('Malkuth', 'mal-kut', 'o Reino', 'מלכות'),
  geburah: n('ve-Geburah', 've-gue-bu-ra', 'e o Poder', 'וגבורה'), gedulah: n('ve-Gedulah', 've-gue-du-la', 'e a Glória', 'וגדולה'), olam: n('le-Olam, Amen', 'le-o-lam-a-men', 'para sempre, amém', 'לעולם אמן'),
  rafael: n('Rafael', 'ra-fa-el', 'Deus cura.', 'רפאל'), gabriel: n('Gabriel', 'ga-bri-el', 'Deus é a minha força.', 'גבריאל'), miguel: n('Miguel', 'mi-rra-el', 'Quem é como Deus? Em hebraico, Mikhael.', 'מיכאל'), auriel: n('Uriel', 'au-ri-el', 'Deus é minha luz. Nestes rituais se diz Auriel.', 'אוריאל'),
  iao: n('IAO', 'i-a-o', 'Um nome divino grego, comum em amuletos antigos.'), lux: n('LVX, Lux', 'luks', 'Luz, em latim. As três letras são os três sinais.'),
  therion: n('Therion', 'te-ri-on', 'A fera, em grego.'), nuit: n('Nuit', 'nu-it', 'A deusa do céu noturno.'), babalon: n('Babalon', 'ba-ba-lon', 'A mulher escarlate da Thelema.'), hadit: n('Hadit', 'ra-dit', 'O ponto de fogo no centro de cada um.'), pan: n('Io Pan', 'i-o-pan', 'Salve, Pã.'),
  ra: n('Ra', 'ra', 'O Sol que nasce.'), hathor: n('Ahathoor', 'a-ha-tor', 'Hathor, no Sol do meio-dia.'), tum: n('Tum', 'tum', 'Atum, o Sol que se põe.'), khephra: n('Khephra', 'que-pra', 'Khepri, o Sol escondido, à meia-noite.'),
} as const satisfies Record<string, NomeEntoado>;
export type NomeId = keyof typeof NOMES;

/** Leste, sul, oeste e norte: a volta do relógio. */
export const LADOS = ['leste', 'sul', 'oeste', 'norte'] as const;
export type Lado = typeof LADOS[number];
export type Canto = 0.5 | 1.5 | 2.5 | 3.5;
/** O gesto da figura. Ela é como um espelho: a mão direita de quem faz aparece à direita. */
export type Pose = 'repouso' | 'testa' | 'peito' | 'ombro-direito' | 'ombro-esquerdo' | 'maos-juntas' | 'cruz' | 'entrar' | 'silencio' | 'labio' | 'isis' | 'tifao' | 'osiris-vivo' | 'fogo' | 'agua' | 'ar' | 'terra' | 'veu-abrir' | 'veu-fechar' | 'ventre' | 'varrer';
export type Luz = 'testa' | 'pes' | 'ombro-direito' | 'ombro-esquerdo' | 'coracao' | 'kether' | 'daath' | 'tiphareth' | 'yesod' | 'malkuth';
export type Fluxo = 'lados' | 'frente' | 'fonte' | 'respiro';
export type Tom = 'fogo' | 'agua' | 'ar' | 'terra' | 'azul' | 'branco' | 'ouro';

export interface Momento {
  tipo: TipoDePasso; texto: string; nome?: NomeId; /** O que se diz sem entoar. */ dito?: string; /** Segundos quando a tela anda sozinha. */ seg: number; elemento?: ElementId;
  /** Para onde se olha: 0 é o leste, 1 o sul, 2 o oeste e 3 o norte; os meios são os cantos. Sem ele, a tela mostra a figura. */ olhar?: number; /** Os olhos vão ao teto ou ao chão. */ altura?: 'alto' | 'baixo';
  tracos?: readonly (readonly Ponto[])[]; tom?: Tom; /** O sinal riscado no meio da estrela. */ dentro?: string; /** A linha de luz que vem do lado anterior. */ arco?: boolean; /** Fecha a volta até o leste. */ fecha?: boolean;
  /** A volta para a esquerda. */ esquerda?: boolean; arcanjo?: Lado; /** As quatro estrelas e a de seis pontas, todas acesas. */ tudo?: boolean;
  /** Um gesto depois do outro, em partes iguais do tempo. */ poses?: readonly Pose[]; /** As luzes que se acendem com cada gesto. */ luzes?: readonly Luz[]; fluxo?: Fluxo; /** O que se vê no corpo: a cruz ou a coluna. */ eixo?: 'cruz' | 'coluna';
}

const CRUZ: readonly Momento[] = [
  { tipo: 'gesto', texto: 'De pé, de frente para o leste, toque a testa. Imagine uma luz branca que desce do alto.', nome: 'ateh', seg: 7, poses: ['testa'], luzes: ['testa'], eixo: 'cruz' },
  { tipo: 'gesto', texto: 'Desça a mão até o peito e aponte para baixo. A luz vai até os pés.', nome: 'malkuth', seg: 7, poses: ['peito'], luzes: ['pes'], eixo: 'cruz' },
  { tipo: 'gesto', texto: 'Toque o ombro direito. Um ponto de luz se acende ali.', nome: 'geburah', seg: 7, poses: ['ombro-direito'], luzes: ['ombro-direito'], eixo: 'cruz' },
  { tipo: 'gesto', texto: 'Toque o ombro esquerdo. A luz atravessa o peito e faz a cruz.', nome: 'gedulah', seg: 7, poses: ['ombro-esquerdo'], luzes: ['ombro-esquerdo'], eixo: 'cruz' },
  { tipo: 'gesto', texto: 'Junte as mãos no peito, no meio da cruz.', nome: 'olam', seg: 8, poses: ['maos-juntas'], luzes: ['coracao'], eixo: 'cruz' },
];
const CRUZ_DE_NOVO: Momento = { tipo: 'gesto', texto: 'Faça a cruz cabalística mais uma vez: testa, peito, ombro direito, ombro esquerdo e mãos juntas.', dito: 'Ateh, Malkuth, ve-Geburah, ve-Gedulah, le-Olam, Amen', seg: 15, poses: ['testa', 'peito', 'ombro-direito', 'ombro-esquerdo', 'maos-juntas'], luzes: ['testa', 'pes', 'ombro-direito', 'ombro-esquerdo', 'coracao'], eixo: 'cruz' };
const NOME_DO_LADO = ['o leste', 'o sul', 'o oeste', 'o norte'] as const, VIRE = ['Volte-se para o leste', 'Vire-se para o sul', 'Vire-se para o oeste', 'Vire-se para o norte'] as const;

const menorDoPentagrama = (modo: Modo): Momento[] => {
  const nomes: NomeId[] = ['yhvh', 'adonai', 'eheieh', 'agla'], estrela = [pentagrama('terra', modo)];
  return [...CRUZ,
    ...nomes.map((nome, i): Momento => ({ tipo: 'movimento', texto: i ? `Leve a linha de luz até ${NOME_DO_LADO[i]}. Trace a mesma estrela e aponte o centro dela.` : `Trace a estrela da Terra diante de você, ${modo === 'banir' ? 'saindo da ponta de baixo, à esquerda, para o alto' : 'saindo do alto para a ponta de baixo, à esquerda'}. Aponte o centro.`, nome, seg: 11, olhar: i, tracos: estrela, tom: 'azul', dentro: NOMES[nome].letras, arco: i > 0 })),
    { tipo: 'movimento', texto: 'Leve a linha de luz de volta ao leste. O círculo se fecha.', seg: 5, olhar: 4, arco: true, fecha: true },
    { tipo: 'visualizacao', texto: 'Abra os braços em cruz. Você segue de frente para o leste; a tela mostra um lado por vez. À sua frente, o anjo do Ar.', dito: 'Diante de mim, Rafael', nome: 'rafael', seg: 8, olhar: 4, arcanjo: 'leste' },
    { tipo: 'visualizacao', texto: 'Atrás de você, o anjo da Água.', dito: 'Atrás de mim, Gabriel', nome: 'gabriel', seg: 8, olhar: 6, arcanjo: 'oeste' },
    { tipo: 'visualizacao', texto: 'À sua direita, o anjo do Fogo.', dito: 'À minha direita, Miguel', nome: 'miguel', seg: 8, olhar: 5, arcanjo: 'sul' },
    { tipo: 'visualizacao', texto: 'À sua esquerda, o anjo da Terra.', dito: 'À minha esquerda, Uriel', nome: 'auriel', seg: 8, olhar: 3, arcanjo: 'norte' },
    { tipo: 'palavra', texto: 'Veja as quatro estrelas em volta e, em você, a de seis pontas.', dito: 'Ao meu redor flameja o pentagrama, e na coluna está a estrela de seis raios', seg: 9, poses: ['cruz'], tudo: true, eixo: 'cruz' },
    CRUZ_DE_NOVO];
};

const DO_ELEMENTO: Readonly<Record<'ar' | 'fogo' | 'agua' | 'terra', { nome: NomeId; pose: Pose; espirito: 'ativo' | 'passivo'; sinal: string; signo: string; diz: string; elemento: ElementId }>> = {
  ar: { nome: 'yhvh', pose: 'ar', espirito: 'ativo', sinal: 'Braços abertos e dobrados, palmas para cima, como quem segura um peso.', signo: '♒', diz: 'do Ar', elemento: 'ar' },
  fogo: { nome: 'elohim', pose: 'fogo', espirito: 'ativo', sinal: 'Mãos no alto da cabeça, com polegares e indicadores em triângulo de ponta para cima.', signo: '♌', diz: 'do Fogo', elemento: 'fogo' },
  agua: { nome: 'el', pose: 'agua', espirito: 'passivo', sinal: 'Mãos no peito, com polegares e indicadores em triângulo de ponta para baixo.', signo: '♏', diz: 'da Água', elemento: 'agua' },
  terra: { nome: 'adonai', pose: 'terra', espirito: 'passivo', sinal: 'Pé direito à frente, mão direita para o alto e a esquerda para baixo e para trás.', signo: '♉', diz: 'da Terra', elemento: 'terra' },
};
export const ELEMENTOS_DO_RITUAL = ['ar', 'fogo', 'agua', 'terra'] as const;
export const SINAL_DO_ELEMENTO = DO_ELEMENTO;
const maiorDoPentagrama = (modo: Modo): Momento[] => [...CRUZ, ...ELEMENTOS_DO_RITUAL.flatMap((id, i): Momento[] => {
  const { nome, pose, espirito, sinal, signo, diz, elemento } = DO_ELEMENTO[id], doEspirito: NomeId = espirito === 'ativo' ? 'eheieh' : 'agla';
  return [
    { tipo: 'movimento', texto: `${VIRE[i]}. Trace a estrela do Espírito ${espirito}.`, nome: doEspirito, seg: 10, olhar: i, tracos: [pentagrama(espirito, modo)], tom: 'branco', dentro: '☸', arco: i > 0 },
    { tipo: 'movimento', texto: `Por cima dela, trace a estrela ${diz}.`, nome, seg: 10, olhar: i, tracos: [pentagrama(id, modo)], tom: id, dentro: signo, elemento },
    { tipo: 'gesto', texto: `Faça o sinal ${diz}. ${sinal}`, seg: 7, poses: [pose], elemento },
  ];
}), { tipo: 'movimento', texto: 'Leve a linha de luz de volta ao leste. O círculo se fecha.', seg: 5, olhar: 4, arco: true, fecha: true }, CRUZ_DE_NOVO];

const PALAVRA_CHAVE: readonly Momento[] = [
  { tipo: 'palavra', texto: 'Em pé, pés juntos. Diga as quatro letras e o que cada uma guarda: a que cria, a que desfaz e a que renasce.', dito: 'I, N, R, I. Yod, Nun, Resh, Yod. Ísis, Apófis, Osíris', nome: 'iao', seg: 11, poses: ['repouso'] },
  { tipo: 'gesto', texto: 'Abra os braços em cruz: o sinal de Osíris morto.', seg: 6, poses: ['cruz'], eixo: 'cruz' },
  { tipo: 'gesto', texto: 'Braço direito para cima e esquerdo para baixo, os dois dobrados em ângulo reto. Olhe para a mão esquerda. É o luto de Ísis, um L.', seg: 7, poses: ['isis'] },
  { tipo: 'gesto', texto: 'Braços para o alto, abertos, e a cabeça para trás. É Apófis e Tífon, um V.', seg: 7, poses: ['tifao'] },
  { tipo: 'gesto', texto: 'Cruze os braços no peito e baixe a cabeça. É Osíris que renasce, um X.', seg: 7, poses: ['osiris-vivo'] },
  { tipo: 'gesto', texto: 'Abra os braços de novo e torne a cruzá-los. A luz desce.', nome: 'lux', seg: 9, poses: ['cruz', 'osiris-vivo'], luzes: ['coracao'], eixo: 'cruz' },
];
const PALAVRA_DE_NOVO: Momento = { tipo: 'gesto', texto: 'Repita os sinais: a cruz, o L, o V e o X.', nome: 'lux', seg: 14, poses: ['cruz', 'isis', 'tifao', 'osiris-vivo'], luzes: ['coracao'], eixo: 'cruz' };
const FORMAS: readonly { forma: FormaDoHexagrama; texto: string; diz: string }[] = [
  { forma: 'fogo', diz: 'do Fogo', texto: 'Dois triângulos de ponta para cima, um abaixo do outro.' }, { forma: 'terra', diz: 'da Terra', texto: 'Os dois triângulos cruzados, como a estrela de Davi.' },
  { forma: 'ar', diz: 'do Ar', texto: 'Os triângulos unidos pela base, num losango.' }, { forma: 'agua', diz: 'da Água', texto: 'Os triângulos unidos pela ponta, numa ampulheta.' },
];
const menorDoHexagrama = (modo: Modo): Momento[] => [...PALAVRA_CHAVE,
  ...FORMAS.map(({ forma, texto, diz }, i): Momento => ({ tipo: 'movimento', texto: `${i ? VIRE[i] : 'No leste'}, trace o hexagrama ${diz}. ${texto}`, nome: 'ararita', seg: 13, olhar: i, tracos: hexagramaMenor(forma, modo), tom: 'ouro', arco: i > 0 })),
  { tipo: 'movimento', texto: 'Leve a linha de luz de volta ao leste. O círculo se fecha.', seg: 5, olhar: 4, arco: true, fecha: true }, PALAVRA_DE_NOVO];

export type PlanetaDoRitual = PlanetaDaEstrela | 'sol';
export const PLANETAS_DO_RITUAL: readonly { id: PlanetaDoRitual; nome: string; sinal: string; divino: NomeId; dia: string; para: string }[] = [
  { id: 'lua', nome: 'Lua', sinal: '☽', divino: 'shaddai', dia: 'segunda-feira', para: 'sonho, memória e casa' }, { id: 'marte', nome: 'Marte', sinal: '♂', divino: 'gibor', dia: 'terça-feira', para: 'coragem e limite' },
  { id: 'mercurio', nome: 'Mercúrio', sinal: '☿', divino: 'elohimTzabaoth', dia: 'quarta-feira', para: 'estudo e conversa' }, { id: 'jupiter', nome: 'Júpiter', sinal: '♃', divino: 'el', dia: 'quinta-feira', para: 'fartura e justiça' },
  { id: 'venus', nome: 'Vênus', sinal: '♀', divino: 'yhvhTzabaoth', dia: 'sexta-feira', para: 'afeto e beleza' }, { id: 'saturno', nome: 'Saturno', sinal: '♄', divino: 'yhvhElohim', dia: 'sábado', para: 'tempo e disciplina' },
  { id: 'sol', nome: 'Sol', sinal: '☉', divino: 'eloah', dia: 'domingo', para: 'clareza e centro' },
];
export const OS_SEIS: readonly PlanetaDaEstrela[] = ['saturno', 'jupiter', 'marte', 'venus', 'mercurio', 'lua'];
export const tracosDoPlaneta = (id: PlanetaDoRitual, modo: Modo): Ponto[][] => id === 'sol' ? OS_SEIS.flatMap(outro => hexagrama(outro, modo)) : hexagrama(id, modo);
const maiorDoHexagrama = (modo: Modo, planeta: PlanetaDoRitual): Momento[] => {
  const { sinal, divino } = PLANETAS_DO_RITUAL.find(item => item.id === planeta)!, tracos = tracosDoPlaneta(planeta, modo), sol = planeta === 'sol', { de } = PLANETAS_DOS_DIAS.find(item => item.id === planeta)!;
  return [...PALAVRA_CHAVE,
    ...LADOS.flatMap((_, i): Momento[] => [
      { tipo: 'movimento', texto: sol ? `${VIRE[i]}. O Sol é o centro, então se traçam os seis hexagramas, um sobre o outro.` : `${VIRE[i]}. Trace a estrela ${de}, a partir da ponta do planeta.`, nome: 'ararita', seg: sol ? 18 : 12, olhar: i, tracos, tom: 'ouro', arco: i > 0 },
      { tipo: 'palavra', texto: `Risque o sinal ${de} no centro e entoe o nome.`, nome: divino, seg: 9, olhar: i, dentro: sinal, tom: 'ouro' },
    ]),
    { tipo: 'movimento', texto: 'Leve a linha de luz de volta ao leste. O círculo se fecha.', seg: 5, olhar: 4, arco: true, fecha: true }, PALAVRA_DE_NOVO];
};

const PILAR: readonly Momento[] = [
  { tipo: 'respiracao', texto: 'Em pé ou sentado, com as costas retas. Solte os ombros e deixe a respiração assentar.', seg: 10, poses: ['repouso'], fluxo: 'respiro', eixo: 'coluna' },
  { tipo: 'canto', texto: 'Uma esfera branca e brilhante, logo acima da cabeça.', nome: 'eheieh', seg: 12, poses: ['repouso'], luzes: ['kether'], eixo: 'coluna' },
  { tipo: 'canto', texto: 'A luz desce até a garganta e abre uma esfera lilás, quase cinza.', nome: 'yhvhElohim', seg: 13, poses: ['repouso'], luzes: ['daath'], eixo: 'coluna' },
  { tipo: 'canto', texto: 'Desce até o coração. Uma esfera de ouro, como o Sol.', nome: 'eloah', seg: 14, poses: ['repouso'], luzes: ['tiphareth'], eixo: 'coluna' },
  { tipo: 'canto', texto: 'Desce até o baixo ventre. Uma esfera violeta.', nome: 'shaddai', seg: 12, poses: ['repouso'], luzes: ['yesod'], eixo: 'coluna' },
  { tipo: 'canto', texto: 'Desce até os pés. Uma esfera da cor da terra. A coluna está inteira.', nome: 'haaretz', seg: 13, poses: ['repouso'], luzes: ['malkuth'], eixo: 'coluna' },
  { tipo: 'respiracao', texto: 'Ao soltar o ar, a luz desce pelo lado esquerdo. Ao inspirar, sobe pelo direito.', seg: 24, poses: ['repouso'], fluxo: 'lados', eixo: 'coluna' },
  { tipo: 'respiracao', texto: 'Agora pela frente e pelas costas: desce ao soltar, sobe ao inspirar.', seg: 24, poses: ['repouso'], fluxo: 'frente', eixo: 'coluna' },
  { tipo: 'respiracao', texto: 'A luz sobe pelo meio, dos pés até o alto, e cai em volta como uma fonte.', seg: 24, poses: ['repouso'], fluxo: 'fonte', eixo: 'coluna' },
  { tipo: 'silencio', texto: 'Deixe a luz aquietar. Sinta os pés no chão antes de se mexer.', seg: 12, poses: ['maos-juntas'], eixo: 'coluna' },
];

const cruzNo = (olhar: number, texto: string, extra: Partial<Momento> = {}): Momento => ({ tipo: 'movimento', texto, nome: 'yeheshuah', seg: 11, olhar, tracos: rosaCruz(), tom: 'ouro', arco: true, ...extra });
const ROSA_CRUZ: readonly Momento[] = [
  cruzNo(.5, 'Com um incenso, vá ao canto sudeste. Trace a cruz e o círculo, e aponte o centro.', { arco: false }),
  cruzNo(1.5, 'Leve a linha, na altura do peito, até o canto sudoeste. Trace outra.'), cruzNo(2.5, 'Siga até o noroeste. Trace outra.'), cruzNo(3.5, 'Siga até o nordeste. Trace outra.'),
  { tipo: 'movimento', texto: 'Volte ao sudeste e aponte a cruz que já está lá. A primeira volta se fecha.', seg: 5, olhar: 4.5, arco: true, fecha: true },
  cruzNo(2.5, 'Atravesse o lugar na diagonal, com o incenso para o alto. No meio, trace uma cruz acima da cabeça.', { altura: 'alto', arco: false }),
  cruzNo(.5, 'Siga até o noroeste e volte, agora com o incenso para o chão. No meio, trace uma cruz abaixo de você.', { altura: 'baixo', arco: false }),
  { tipo: 'movimento', texto: 'Vá ao sudoeste e atravesse a outra diagonal, pelo alto e, na volta, pelo chão. Só aponte as cruzes que já estão no meio.', nome: 'yeheshuah', seg: 9, olhar: 1.5 },
  { tipo: 'movimento', texto: 'Dê a volta por noroeste e nordeste, até o sudeste. Sobre a primeira cruz, trace uma bem grande.', nome: 'yehovashah', seg: 13, olhar: 4.5, tracos: rosaCruz(), tom: 'ouro' },
  { tipo: 'visualizacao', texto: 'Vá ao centro. São seis cruzes: quatro nos cantos, uma no alto e uma no chão. Fique ali, no meio delas.', seg: 10, poses: ['maos-juntas'], tudo: true, eixo: 'cruz' },
  ...PALAVRA_CHAVE.slice(1),
];

const RUBI_CRUZ: Momento = { tipo: 'gesto', texto: 'Toque a testa, o baixo ventre, o ombro direito e o esquerdo. Depois trave os dedos das mãos.', dito: 'Soi, o Phalle, Ischyros, Eucharistos', nome: 'iao', seg: 15, poses: ['testa', 'ventre', 'ombro-direito', 'ombro-esquerdo', 'maos-juntas'], luzes: ['testa', 'yesod', 'ombro-direito', 'ombro-esquerdo', 'coracao'], eixo: 'cruz' };
const VARRER: Momento = { tipo: 'gesto', texto: 'De frente para o leste, inspire fundo com o indicador direito no lábio. Solte o ar com força, varrendo a mão para baixo e para trás.', dito: 'Apo pantos kakodaimonos: para longe, todo mau espírito', seg: 10, poses: ['labio', 'varrer'] };
const ESTRELA_RUBI: readonly Momento[] = [VARRER, RUBI_CRUZ,
  ...([['therion', 0, 'No leste, imagine uma estrela na testa. Leve as mãos aos olhos e lance-a para a frente. O nome é um rugido.'], ['nuit', -1, 'Vá pela esquerda até o norte. Lance outra. O nome é dito.'], ['babalon', -2, 'Siga até o oeste. Lance outra. O nome é um sussurro.'], ['hadit', -3, 'Siga até o sul. Lance outra. O nome é um brado.']] as const).map(([nome, olhar, texto], i): Momento => ({ tipo: 'movimento', texto, nome, seg: 9, olhar, tracos: [pentagrama('terra', 'banir')], tom: 'fogo', arco: i > 0, esquerda: true })),
  { tipo: 'canto', texto: 'Feche a volta pela esquerda, vá ao centro e cante a Pã.', nome: 'pan', seg: 9, olhar: -4, arco: true, fecha: true, esquerda: true },
  { tipo: 'palavra', texto: 'Abra os braços em cruz. Os guardas aqui são os dos Oráculos Caldeus.', dito: 'Diante de mim os Iynges, atrás os Teletarcas, à direita os Synoches, à esquerda os Daimones. Ao meu redor arde a estrela de cinco, e no pilar está a de seis', seg: 14, poses: ['cruz'], tudo: true, eixo: 'cruz' },
  RUBI_CRUZ, VARRER];

export const HORAS_DO_SOL: readonly { id: string; nome: string; olhar: number; divino: NomeId; quando: string; rumo: string }[] = [
  { id: 'amanhecer', nome: 'Amanhecer', olhar: 0, divino: 'ra', quando: 'quando o Sol nasce', rumo: 'o leste' }, { id: 'meio-dia', nome: 'Meio-dia', olhar: 1, divino: 'hathor', quando: 'com o Sol no alto', rumo: 'o sul' },
  { id: 'por-do-sol', nome: 'Pôr do sol', olhar: 2, divino: 'tum', quando: 'quando o Sol se põe', rumo: 'o oeste' }, { id: 'meia-noite', nome: 'Meia-noite', olhar: 3, divino: 'khephra', quando: 'com o Sol escondido', rumo: 'o norte' },
];
export const horaDoSol = (hora: number) => HORAS_DO_SOL[hora >= 4 && hora < 10 ? 0 : hora >= 10 && hora < 16 ? 1 : hora >= 16 && hora < 22 ? 2 : 3].id;
const resh = (id: string): Momento[] => { const hora = HORAS_DO_SOL.find(item => item.id === id) ?? HORAS_DO_SOL[0]; return [
  { tipo: 'gesto', texto: `Volte-se para ${hora.rumo}, ${hora.quando}. Pare um instante.`, seg: 7, olhar: hora.olhar },
  { tipo: 'gesto', texto: 'Dê um passo com o pé esquerdo e lance as mãos para a frente.', seg: 6, poses: ['entrar'] },
  { tipo: 'palavra', texto: 'Saúde o Sol com o nome desta hora. O texto original é um pequeno hino; valem também as suas palavras.', nome: hora.divino, seg: 9, olhar: hora.olhar, dentro: '☉', tom: 'ouro' },
  { tipo: 'silencio', texto: 'Recue o pé e ponha o dedo nos lábios. Fique em silêncio.', seg: 10, poses: ['silencio'] },
  { tipo: 'silencio', texto: 'Siga o seu dia lembrando do que você está fazendo dele.', seg: 7, poses: ['maos-juntas'], luzes: ['coracao'] },
]; };

const vibrar = (nome: NomeId): Momento[] => [
  { tipo: 'gesto', texto: 'Em pé, abra os braços em cruz.', seg: 6, poses: ['cruz'] },
  { tipo: 'respiracao', texto: `Inspire pelo nariz, sem forçar, e imagine o nome ${NOMES[nome].nome} entrando com o ar.`, seg: 7, poses: ['cruz'], luzes: ['kether'], eixo: 'coluna', fluxo: 'respiro' },
  { tipo: 'visualizacao', texto: 'O nome desce: coração, ventre, pés. Não prenda o ar se incomodar.', seg: 7, poses: ['cruz'], luzes: ['tiphareth', 'yesod', 'malkuth'], eixo: 'coluna' },
  { tipo: 'canto', texto: 'Avance o pé esquerdo e lance as mãos à frente. O nome sobe e sai com a voz, longo, até o ar acabar.', nome, seg: 13, poses: ['entrar'], eixo: 'coluna', fluxo: 'fonte' },
  { tipo: 'silencio', texto: 'Recue o pé e ponha o dedo nos lábios. Escute o que ficou.', seg: 9, poses: ['silencio'] },
];

export interface EscolhasDoRitual { modo: Modo; planeta: PlanetaDoRitual; hora: string; nome: NomeId }
export interface RitualGuiado {
  id: RitualId; nome: string; curto: string; /** "Comece por aqui", "Depois", "Quando tiver prática". */ nivel: 1 | 2 | 3; quem: string; para: string; quando: string; precisa: string; cuidado?: string; opcoes: readonly (keyof EscolhasDoRitual)[]; passos: (escolhas: EscolhasDoRitual) => readonly Momento[];
}
export const NIVEIS = { 1: 'Para começar', 2: 'Depois da primeira semana', 3: 'Com alguma prática' } as const;
export const RITUAIS_GUIADOS: readonly RitualGuiado[] = [
  { id: 'cruz', nome: 'Cruz cabalística', curto: 'Uma cruz de luz no corpo', nivel: 1, quem: 'Golden Dawn, a partir de Éliphas Lévi', para: 'Juntar a atenção no corpo. Abre e fecha quase todos os outros.', quando: 'Antes de estudar, de dormir ou de qualquer ritual.', precisa: 'Nada.', opcoes: [], passos: () => CRUZ },
  { id: 'pentagrama', nome: 'Ritual menor do pentagrama', curto: 'O mais conhecido de todos', nivel: 1, quem: 'Golden Dawn; impresso por Crowley em 1905 e 1909', para: 'Limpar e guardar o espaço, com quatro estrelas, quatro nomes e quatro anjos. A sigla em inglês é LBRP.', quando: 'O costume é invocar de manhã e banir à noite. Muita gente aconselha só banir nos primeiros meses.', precisa: 'Espaço para dar uma volta. O dedo serve no lugar da adaga.', opcoes: ['modo'], passos: ({ modo }) => menorDoPentagrama(modo) },
  { id: 'pilar', nome: 'Pilar do Meio', curto: 'Cinco esferas de luz, da cabeça aos pés', nivel: 1, quem: 'Israel Regardie, 1938, com material da Golden Dawn', para: 'Meditar com a coluna do meio da Árvore da Vida dentro do corpo, e fazer a luz circular.', quando: 'De dez a vinte minutos, de preferência todo dia no mesmo horário.', precisa: 'Um lugar quieto. Pode ser feito sentado.', cuidado: 'Pare se ficar tonto, e não prenda o ar. É meditação, e não trata doença.', opcoes: [], passos: () => PILAR },
  { id: 'resh', nome: 'Saudações ao Sol', curto: 'Quatro paradas no dia', nivel: 1, quem: 'Aleister Crowley, 1911: Liber Resh', para: 'Lembrar, quatro vezes ao dia, do que você quer da vida.', quando: 'Ao amanhecer, ao meio-dia, ao pôr do sol e à meia-noite.', precisa: 'Nada. No trabalho, vale fazer só em pensamento.', opcoes: ['hora'], passos: ({ hora }) => resh(hora) },
  { id: 'vibrar', nome: 'Vibrar um nome', curto: 'A voz que enche o corpo', nivel: 2, quem: 'Golden Dawn; a forma daqui é a do Liber O', para: 'Dizer um nome com o corpo inteiro. É o que dá força aos outros rituais.', quando: 'Sozinho, para aprender, ou dentro de outro ritual.', precisa: 'Um lugar onde você possa fazer som. Se não der, entoe em silêncio.', cuidado: 'O original manda ir até a exaustão. Não vá. Pare se ficar tonto ou com a garganta doendo.', opcoes: ['nome'], passos: ({ nome }) => vibrar(nome) },
  { id: 'hexagrama', nome: 'Ritual menor do hexagrama', curto: 'Quatro estrelas de seis pontas', nivel: 2, quem: 'Golden Dawn; a forma daqui é a do Liber O', para: 'Fazer com os planetas o que o pentagrama faz com os elementos. A sigla em inglês é LBRH.', quando: 'Logo depois do ritual menor do pentagrama.', precisa: 'Espaço para dar uma volta.', opcoes: ['modo'], passos: ({ modo }) => menorDoHexagrama(modo) },
  { id: 'rosa-cruz', nome: 'Rosa-Cruz', curto: 'Seis cruzes em volta de você', nivel: 2, quem: 'Segunda ordem da Golden Dawn', para: 'Acalmar e recolher. É tido como mais suave que o pentagrama, como um véu em volta.', quando: 'Antes de meditar, quando o dia foi agitado ou para pedir por alguém.', precisa: 'Um incenso, com janela aberta e longe de tecido. Sem fumaça, serve o dedo.', opcoes: [], passos: () => ROSA_CRUZ },
  { id: 'pentagrama-maior', nome: 'Ritual maior do pentagrama', curto: 'Um elemento em cada lado', nivel: 3, quem: 'Golden Dawn; os nomes e as estrelas são os do Liber O', para: 'Chamar ou despedir os quatro elementos, cada um com a sua estrela, o seu nome e o seu gesto. Uma forma mais longa é chamada de ritual supremo.', quando: 'Quando o trabalho pede um elemento, depois do ritual menor.', precisa: 'Saber de cor o ritual menor.', opcoes: ['modo'], passos: ({ modo }) => maiorDoPentagrama(modo) },
  { id: 'hexagrama-maior', nome: 'Ritual maior do hexagrama', curto: 'A estrela de um planeta', nivel: 3, quem: 'Golden Dawn; a forma daqui é a do Liber O', para: 'Trabalhar com um planeta só: a estrela começa na ponta dele.', quando: 'No dia do planeta, depois dos rituais menores.', precisa: 'Escolher o planeta.', opcoes: ['planeta', 'modo'], passos: ({ planeta, modo }) => maiorDoHexagrama(modo, planeta) },
  { id: 'estrela-rubi', nome: 'Estrela Rubi', curto: 'O pentagrama da Thelema', nivel: 3, quem: 'Aleister Crowley, 1913 e 1929', para: 'Banir, em grego, com os deuses da Thelema. A volta é para a esquerda.', quando: 'No lugar do ritual menor do pentagrama, por quem segue a Thelema.', precisa: 'Fôlego e um lugar onde se possa gritar.', cuidado: 'A segunda palavra fala do falo como força da vida. Há quem troque por outra.', opcoes: [], passos: () => ESTRELA_RUBI },
];
export const ritualGuiado = (id: string | null | undefined) => RITUAIS_GUIADOS.find(item => item.id === id);
export const ESCOLHAS: EscolhasDoRitual = { modo: 'banir', planeta: 'sol', hora: 'amanhecer', nome: 'eheieh' };
export const segundosDe = (momentos: readonly Momento[]) => momentos.reduce((soma, momento) => soma + momento.seg, 0);

/** O que a tela mostra num passo: o que ficou dos anteriores e o que entra agora. */
export interface Quadro { momento: Momento; /** Onde se olhava antes. */ de: number; olhar: number; estrelas: readonly { olhar: number; altura?: 'alto' | 'baixo'; tracos: NonNullable<Momento['tracos']>; tom: Tom; dentro?: string }[]; arcos: readonly { de: number; ate: number }[]; luzes: readonly Luz[]; arcanjos: readonly Lado[] }
export function quadroDoPasso(momentos: readonly Momento[], i: number): Quadro {
  const momento = momentos[i], antes = momentos.slice(0, i), estrelas: Quadro['estrelas'][number][] = [], arcos: { de: number; ate: number }[] = []; let olhar = 0;
  for (const passado of antes) {
    if (passado.tracos) { const mesma = estrelas.findIndex(outra => outra.olhar === passado.olhar && outra.altura === passado.altura && outra.tom === passado.tom); const nova = { olhar: passado.olhar!, altura: passado.altura, tracos: passado.tracos, tom: passado.tom ?? 'azul', dentro: passado.dentro }; if (mesma >= 0) estrelas[mesma] = nova; else estrelas.push(nova); }
    else if (passado.dentro && estrelas.length) estrelas[estrelas.length - 1] = { ...estrelas[estrelas.length - 1], dentro: passado.dentro };
    if (passado.arco) arcos.push({ de: olhar, ate: passado.olhar! });
    if (passado.olhar !== undefined) olhar = passado.olhar;
  }
  // A cruz do começo não pesa sobre a do fim, e a cada eixo novo o corpo começa apagado.
  const luzes: Luz[] = [];
  for (let k = i - 1; k >= 0 && momentos[k].eixo === momento.eixo && momento.eixo; k--) if (!momentos[k].tudo && !(momento.poses && momento.poses.length > 2)) luzes.unshift(...(momentos[k].luzes ?? []));
  return { momento, de: olhar, olhar: momento.olhar ?? olhar, estrelas, arcos, luzes, arcanjos: antes.flatMap(passado => passado.arcanjo ?? []) };
}

/** O ritual como o Altar conhece: serve à tela cheia e ao diário. Paga como qualquer ritual. */
export function ritualDoAltar(guiado: RitualGuiado, escolhas: EscolhasDoRitual): Ritual {
  const momentos = guiado.passos(escolhas), qual = guiado.opcoes.includes('planeta') ? `: ${PLANETAS_DO_RITUAL.find(item => item.id === escolhas.planeta)!.nome}` : guiado.opcoes.includes('hora') ? `: ${HORAS_DO_SOL.find(item => item.id === escolhas.hora)!.nome.toLowerCase()}` : '';
  return { id: idCerimonial(guiado.id), kind: 'ritual', nome: `${guiado.nome}${qual}`, intencao: guiado.opcoes.includes('modo') ? escolhas.modo === 'banir' ? 'Banir' : 'Invocar' : undefined, passos: momentos.map((momento, i) => ({ id: `p${i}`, tipo: momento.tipo, texto: momento.texto, elemento: momento.elemento })), cadastro: '2026-12-25' };
}
