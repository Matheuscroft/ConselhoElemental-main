/**
 * O Compêndio do Altar (ADR-031, fase 8): uma ficha por tradição e os temas que atravessam todas. As fichas saem do levantamento por
 * `scripts/gerar-compendio.mjs`; aqui ficam os temas, os níveis e as ligações com o resto do app. Não ensina rito fechado, não promete e
 * não dá pontos. Pesado: só a tela do Compêndio importa este arquivo. Puro.
 */
import dados from '@/data/compendio.json';
import { toxicaPorId } from '@/lib/jardim/toxicas';
import { BRUXARIA } from './fichas/bruxaria';
import { AFRO } from './fichas/afro';
import { ANTIGA } from './fichas/antiga';
import { ASIATICA } from './fichas/asiatica';
import { CRISTA } from './fichas/crista';
import { HERMETICA } from './fichas/hermetica';
import { INDIGENA } from './fichas/indigena';
import { MODERNA } from './fichas/moderna';
import { POPULAR } from './fichas/popular';
import type { TextoLongo } from './fichas/tipos';
import { GUIAS, SEQUENCIAS } from './guias';
import { CAMINHOS, GRUPOS_DE_CAMINHO, semAcento, type GrupoDeCaminho } from './caminhos';

export type Nivel = 'F' | 'M' | 'R';
export interface Fonte { nome: string; url: string }
export interface Item { nome: string; texto: string; fontes: readonly Fonte[]; duvida?: boolean }
export interface Ligacao { rotulo: string; para: string }
export interface Ficha extends Item { id: string; grupo: GrupoDeCaminho; nivel: Nivel; praticas?: string; ligacoes: readonly Ligacao[]; /** Fonte incompleta, ou tradição viva que pede o olhar de quem a pratica. */ emRevisao: boolean; /** A parte longa (Matheus, 24/12/2026): `fichas/`, por grupo. */ longa?: TextoLongo }
export interface Tema { id: string; nome: string; abertura: string; aviso?: string; itens: readonly Item[]; ligacoes?: readonly Ligacao[] }

export const NIVEIS: Readonly<Record<Nivel, { nome: string; oQue: string }>> = {
  F: { nome: 'Para conhecer', oQue: 'Aqui você lê sobre ela. O que vivenciar, pode anotar no Diário.' },
  M: { nome: 'Dá para praticar só', oQue: 'Você pode criar rituais e práticas do seu jeito, na aba Rituais.' },
  R: { nome: 'Pede mestre, iniciação ou comunidade', oQue: 'O app não ensina o rito. Você anota o que viveu, e aprende com quem pode ensinar.' },
};

const OBJETOS: Ligacao = { rotulo: 'Objetos e sigilos', para: '/altar?aba=objetos' }, RODA: Ligacao = { rotulo: 'Roda do Ano', para: '/altar?roda=' }, OPUS: Ligacao = { rotulo: 'Magnum Opus', para: '/altar?aba=diario' };
const ORACULO: Ligacao = { rotulo: 'Oráculo', para: '/oraculo' }, RUNAS: Ligacao = { rotulo: 'Runas no Oráculo', para: '/oraculo?arte=runas' }, AS_24: Ligacao = { rotulo: 'As 24 runas', para: '/altar?compendio=runas' }, REPOUSO: Ligacao = { rotulo: 'Diário de sonhos', para: '/repouso?aba=sonhos' }, noSonho = (id = ''): Ligacao => ({ rotulo: 'Sonhos e viagem astral', para: `/altar?sonhos=${id}` }), CHAKRAS: Ligacao = { rotulo: 'Chakras', para: '/chakras' }, OS_72: Ligacao = { rotulo: 'Os 72 espíritos e selos', para: '/altar?compendio=espiritos' }, ANJOS: Ligacao = { rotulo: 'Anjos', para: '/altar?compendio=anjos' }, QUADRADOS: Ligacao = { rotulo: 'Quadrados e selos dos planetas', para: '/altar?compendio=planetas' };
const GUARDA: Ligacao = { rotulo: 'Quem caminha comigo', para: '/altar?compendio=guarda' };
const CORPOS: Ligacao = { rotulo: 'Corpos', para: '/corpos' }, JARDIM: Ligacao = { rotulo: 'Jardim', para: '/jardim' }, ASTROLABIO: Ligacao = { rotulo: 'Astrolábio', para: '/astrolabio' }, MOMENTO: Ligacao = { rotulo: 'O momento, no Altar', para: '/altar' };
/** Cada jeito de bruxaria abre a sua parte da casa. */
const naCasa = (id: string): Ligacao => ({ rotulo: 'A casa da bruxa', para: `/altar?bruxaria=${id}` });
const TAOISMO: Ligacao = { rotulo: 'O Taoismo por dentro', para: '/altar?taoismo=' }, ICHING: Ligacao = { rotulo: 'O I Ching por dentro', para: '/altar?iching=' };
/** O templo da magia cerimonial, já na sala pedida. */
/** O mapa do gnosticismo, já no lugar pedido. */
const noMapa = (sala = ''): Ligacao => ({ rotulo: 'O gnosticismo por dentro', para: `/altar?gnosticismo=${sala}` });
/** O Cristianismo por dentro, já na parte pedida. */
const naEstrada = (parte = ''): Ligacao => ({ rotulo: 'O Cristianismo por dentro', para: `/altar?cristianismo=${parte}` });
/** O Islã por dentro, já na parte pedida. */
const noPatio = (parte = ''): Ligacao => ({ rotulo: 'O Islã por dentro', para: `/altar?isla=${parte}` });
const ESPIRITISMO: Ligacao = { rotulo: 'O Espiritismo por dentro', para: '/altar?espiritismo=' };
const UMBANDA: Ligacao = { rotulo: 'A Umbanda por dentro', para: '/altar?umbanda=' }, CANDOMBLE: Ligacao = { rotulo: 'O Candomblé por dentro', para: '/altar?candomble=' }, QUIMBANDA: Ligacao = { rotulo: 'A Quimbanda por dentro', para: '/altar?quimbanda=' };
const NA_CIDADE: Ligacao = { rotulo: 'A Mesopotâmia por dentro', para: '/altar?mesopotamia=' };
const noPomar = (sala = ''): Ligacao => ({ rotulo: 'A Cabala por dentro', para: `/altar?cabala=${sala}` });
const NA_AREIA: Ligacao = { rotulo: 'A geomancia por dentro', para: '/altar?geomancia=' }, GEOMANCIA_NO_ORACULO: Ligacao = { rotulo: 'Geomancia no Oráculo', para: '/oraculo?arte=geomancia' };
const FENGSHUI: Ligacao = { rotulo: 'O feng shui por dentro', para: '/altar?fengshui=' };
const naEstante = (frasco = ''): Ligacao => ({ rotulo: 'As poções por dentro', para: `/altar?pocoes=${frasco}` });
const noCastelo = (sala = ''): Ligacao => ({ rotulo: 'Proteção e limpeza por dentro', para: `/altar?protecao=${sala}` });
const naVila = (sala = ''): Ligacao => ({ rotulo: 'A magia popular por dentro', para: `/altar?popular=${sala}` });
/** A sala da adivinhação, já no lugar pedido. */
const naSala = (lugar = ''): Ligacao => ({ rotulo: 'A adivinhação por dentro', para: `/altar?videncia=${lugar}` });
/** A oficina das velas, dos nós e dos talismãs, já no lugar pedido. */
const naOficina = (lugar = ''): Ligacao => ({ rotulo: 'Velas, nós e talismãs', para: `/altar?talismas=${lugar}` });
/** O vale do som, já no canto pedido. */
const noVale = (sala = ''): Ligacao => ({ rotulo: 'O som, a voz e a palavra', para: `/altar?som=${sala}` });
/** O horto da magia natural, já no canto pedido. */
const noHorto = (sala = ''): Ligacao => ({ rotulo: 'A magia natural por dentro', para: `/altar?natural=${sala}` });
const ANGELICA: Ligacao = { rotulo: 'A magia angelical', para: '/altar?angelica=' };
const TEURGIA: Ligacao = { rotulo: 'A teurgia por dentro', para: '/altar?teurgia=' };
const GOECIA: Ligacao = { rotulo: 'A goécia por dentro', para: '/altar?goecia=' };
const noTemplo = (sala = ''): Ligacao => ({ rotulo: 'A magia cerimonial por dentro', para: `/altar?cerimonial=${sala}` });
const GRECIA: Ligacao = { rotulo: 'A Grécia e Roma por dentro', para: '/altar?grecia=' };
const EGITO: Ligacao = { rotulo: 'O Egito por dentro', para: '/altar?egito=' };
/** A magia do caos por dentro, já na seta pedida. */
const noCaos = (seta = ''): Ligacao => ({ rotulo: 'A magia do caos por dentro', para: `/altar?caos=${seta}` });
const TEOSOFIA: Ligacao = { rotulo: 'A Teosofia por dentro', para: '/altar?teosofia=' };
const YOGA: Ligacao = { rotulo: 'O yoga por dentro', para: '/altar?yoga=' }, KUNDALINI: Ligacao = { rotulo: 'O corpo sutil', para: '/altar?kundalini=' }, WICCA: Ligacao = { rotulo: 'A Wicca por dentro', para: '/altar?wicca=' }, ALQUIMIA: Ligacao = { rotulo: 'A alquimia por dentro', para: '/altar?alquimia=' }, BUDISMO: Ligacao = { rotulo: 'O budismo por dentro', para: '/altar?budismo=' }, HINDUISMO: Ligacao = { rotulo: 'O hinduísmo por dentro', para: '/altar?hinduismo=' }, NORDICA: Ligacao = { rotulo: 'A tradição nórdica por dentro', para: '/altar?nordica=' }, CELTA: Ligacao = { rotulo: 'A tradição celta por dentro', para: '/altar?celta=' }, ELEMENTAL: Ligacao = { rotulo: 'A magia elemental por dentro', para: '/altar?elemental=' };
/** Pelo id do caminho. */
export const LIGACOES: Readonly<Record<string, readonly Ligacao[]>> = {
  'magia-cerimonial': [noTemplo(), OS_72], abramelin: [noTemplo('porta'), GUARDA], thelema: [noTemplo(), GUARDA, ORACULO],
  helenismo: [GRECIA, GUARDA], 'paganismo-romano': [GRECIA, GUARDA], 'greco-romana': [GRECIA, GUARDA, OBJETOS], 'papiros-magicos-gregos': [GRECIA, EGITO], 'romana-etrusca-e-celta-antigas': [GRECIA, CELTA],
  guarani: [{ rotulo: 'Os Guarani por dentro', para: '/altar?guarani=' }, { rotulo: 'O céu dos povos daqui', para: '/altar?ceu=' }], umbanda: [UMBANDA, GUARDA], candomble: [CANDOMBLE], quimbanda: [QUIMBANDA, UMBANDA, GUARDA], espiritismo: [ESPIRITISMO, GUARDA], 'passe-espirita': [ESPIRITISMO], 'mediunidade-e-psicografia': [{ ...ESPIRITISMO, para: '/altar?espiritismo=mediunidade' }], mesopotamica: [NA_CIDADE], kemetismo: [EGITO], 'egipcia-heka': [EGITO, OBJETOS], taoismo: [TAOISMO, ICHING], 'feng-shui': [FENGSHUI], gnosticismo: [noMapa()], geomancia: [NA_AREIA, GEOMANCIA_NO_ORACULO], 'psiquica-e-intuitiva': [naSala('palpite-bom'), ORACULO], 'gnose-de-samael-aun-weor': [noMapa('gnose-samael')], 'alquimia-interna-neidan': [{ rotulo: 'Jing, qi e shen', para: '/altar?taoismo=jing' }, TAOISMO], 'talismas-taoistas-fulu': [TAOISMO, naOficina('vitrine')],
  'alquimia-ocidental': [ALQUIMIA, OPUS], caibalion: [OPUS], 'magia-natural': [noHorto(), JARDIM], paracelsismo: [{ ...ALQUIMIA, para: '/altar?alquimia=principios' }, noHorto('assinaturas'), OPUS], 'magia-planetaria': [QUADRADOS, MOMENTO], 'picatrix-e-magia-astral': [QUADRADOS, MOMENTO, ASTROLABIO], 'cabala-hermetica': [noPomar('hermetica'), ORACULO, ANJOS], 'cabala-judaica': [noPomar(), ANJOS], 'cabala-crista': [noPomar('crista'), ANJOS], 'cabala-pratica': [ANGELICA, noPomar('hoje'), ANJOS], teurgia: [TEURGIA, ANJOS, GOECIA], 'magia-enoquiana': [ANGELICA, ANJOS, noTemplo('porta')], judaismo: [ANJOS, GUARDA], cristianismo: [naEstrada(), ANJOS, GUARDA], hesicasmo: [naEstrada('silencio')], 'mistica-e-oracao-contemplativa': [naEstrada('gente')], 'via-sacra-adoracao-romaria': [naEstrada('andar')], 'pentecostal-e-carismatica': [naEstrada('pentecostais')], isla: [noPatio(), ANJOS, GUARDA], dhikr: [noPatio('lembrar')], ruqyah: [noPatio('jinn-ou-doenca')], 'marabuto-e-zar': [noPatio('mestre')], 'amuleto-escrito-islamico-ta-wiz': [noPatio('males')], zoroastrismo: [ANJOS, GUARDA], 'golden-dawn': [noTemplo('colunas'), ORACULO, QUADRADOS], teosofia: [TEOSOFIA, CORPOS], goetia: [GOECIA, OS_72, TEURGIA], 'magia-salomonica': [GOECIA, OS_72, ANJOS, noTemplo('porta')],
  wicca: [WICCA, RODA, OBJETOS], 'wicca-dianica-feri-e-reclaiming': [WICCA, RODA], paganismo: [RODA], 'paganismo-celta': [CELTA, RODA], 'druidismo-moderno': [CELTA, RODA], 'druidas-antigos': [CELTA], 'paganismo-nordico-heathenry-asatru': [NORDICA, AS_24, RUNAS, GUARDA], 'magia-runica': [AS_24, RUNAS, NORDICA], 'bruxaria-verde': [naCasa('bruxaria-verde'), noHorto(), JARDIM], 'bruxaria-de-cozinha': [naCasa('bruxaria-de-cozinha')], 'bruxaria-lunar': [naCasa('bruxaria-lunar'), RODA, MOMENTO], 'bruxaria-do-mar': [naCasa('bruxaria-do-mar')],
  'bruxaria-de-cristais': [naCasa('bruxaria-de-cristais'), OBJETOS], 'bruxaria-hedge-da-cerca': [naCasa('bruxaria-hedge-da-cerca'), REPOUSO], 'bruxaria-ecletica': [naCasa('bruxaria-ecletica')], 'bruxaria-tradicional': [naCasa('')], 'magia-elemental': [ELEMENTAL], 'franz-bardon': [{ ...ELEMENTAL, para: '/altar?elemental=historia' }],
  'magia-do-caos': [noCaos()], sigilos: [noCaos('sigilos'), naOficina('letras-juntas'), QUADRADOS], servidores: [noCaos('servidores')], tulpa: [noCaos('servidores')], egregora: [noCaos('servidores')], discordianismo: [noCaos()], 'tecnomagia-e-tecnopaganismo': [OBJETOS], 'projecao-astral': [noSonho('viagem'), REPOUSO], conscienciologia: [noSonho('viagem'), REPOUSO], 'yoga-dos-sonhos': [noSonho('ioga-dos-sonhos'), REPOUSO], 'banho-de-ervas': [noCastelo('fosso'), naEstante('banho-de-cheiro'), JARDIM], defumacao: [noCastelo('defumacao'), JARDIM], 'xintoismo-omamori-e-ofuda': [noCastelo('omamori')],
  curandeirismo: [naEstante('garrafada')], benzimento: [naVila('benzimento')], simpatias: [naVila('simpatias'), naOficina('sorte')], hoodoo: [naOficina('cores')], carranca: [naVila('carranca'), OBJETOS], 'promessa-e-ex-voto': [naVila('promessa'), naOficina('sala-dos-milagres')], 'fitinha-cirio-e-lavagem': [naVila('fita')], 'catolica-popular': [naVila('promessas'), naEstrada('rosario')], 'mau-olhado-e-figa': [naVila('figa'), noCastelo('espelho'), naOficina('bancada'), OBJETOS], sacramentais: [naVila('medalha'), noCastelo('agua-benta'), OBJETOS], pranayama: [{ ...YOGA, para: '/altar?yoga=folego' }, CHAKRAS], kundalini: [KUNDALINI, CHAKRAS], tantra: [{ ...KUNDALINI, rotulo: 'Tantra sem mito', para: '/altar?kundalini=tantra' }], mudra: [CHAKRAS], mantra: [noVale('repetir'), CHAKRAS], hinduismo: [HINDUISMO, YOGA, CHAKRAS], budismo: [BUDISMO], 'budismo-zen-vipassana-metta': [{ ...BUDISMO, para: '/altar?budismo=meditar' }], vajrayana: [{ ...BUDISMO, para: '/altar?budismo=historia' }],
};

export const LONGOS: Readonly<Record<string, TextoLongo>> = { ...BRUXARIA, ...HERMETICA, ...MODERNA, ...POPULAR, ...AFRO, ...INDIGENA, ...CRISTA, ...ASIATICA, ...ANTIGA };
const brutas = new Map(dados.fichas.map(item => [item.nome, item]));
export const FICHAS: readonly Ficha[] = CAMINHOS.flatMap(({ id, nome, grupo }) => {
  const bruta = brutas.get(nome);
  return bruta ? [{ ...bruta, id, grupo, nivel: bruta.nivel as Nivel, ligacoes: LIGACOES[id] ?? [], longa: LONGOS[id], emRevisao: !!(bruta as Item).duvida || bruta.nivel === 'R' }] : [];
});
export const fichaPorId = (id: string | null | undefined) => FICHAS.find(ficha => ficha.id === id);

const wiki = (nome: string, pagina: string, lingua = 'en'): Fonte => ({ nome, url: `https://${lingua}.wikipedia.org/wiki/${pagina}` });
const l = dados.listas as Readonly<Record<keyof typeof dados.listas, readonly Item[]>>;
/** Os textos de abertura resumem o levantamento, seções 5 a 19. Em rascunho, até Matheus revisar. */
export const TEMAS: readonly Tema[] = [
  { id: 'alquimia', nome: 'Alquimia: a obra e a pedra', abertura: 'A obra é o processo e a pedra é o resultado. O Graal é outra lenda. As fases são nigredo, albedo, citrinitas e rubedo; depois do século XV, muitos autores juntaram as duas últimas.', itens: [...l.obra,
    { nome: 'Sal, enxofre e mercúrio', texto: 'Os três princípios: o fixo, o corpo; o que queima, a alma; o volátil, o espírito', fontes: [{ nome: 'Oxford, Cabinet', url: 'https://www.cabinet.ox.ac.uk/node/3388' }] }], ligacoes: [ALQUIMIA, OPUS] },
  { id: 'preparos', nome: 'Poções, garrafadas e banhos', abertura: 'Nomes parecidos para coisas diferentes.', aviso: 'O app não ensina nada para ingerir. Planta também faz mal e pode mexer com remédio.', itens: l.preparos, ligacoes: [naEstante(), OBJETOS, JARDIM] },
  { id: 'cabalas', nome: 'As três cabalas', abertura: 'Três tradições com o mesmo nome de raiz e propósitos diferentes.', itens: [
    { nome: 'Judaica', texto: 'A de origem: a mística do judaísmo, estudada em geral com mestre', fontes: [wiki('Kabbalah', 'Kabbalah')] },
    { nome: 'Cristã', texto: 'Nasce no Renascimento, com Pico della Mirandola e Reuchlin', fontes: [wiki('Christian Kabbalah', 'Christian_Kabbalah')] },
    { nome: 'Hermética', texto: 'Leitura ocidental que soma planetas, tarô e alquimia. Não é a cabala judaica', fontes: [wiki('Hermetic Qabalah', 'Hermetic_Qabalah')] }], ligacoes: [noPomar(), ORACULO] },
  { id: 'planetas', nome: 'Planetas, dias e metais', abertura: 'Em muitas línguas os dias levam o nome dos sete planetas clássicos. O dia planetário começa ao nascer do sol.', itens: l.planetas.map(item => ({ ...item, fontes: [wiki('Classical planet', 'Classical_planet'), { nome: 'Agrippa, livro I', url: 'https://www.esotericarchives.com/agrippa/agripp1b.htm' }, { nome: 'Yeats Vision', url: 'https://yeatsvision.com/Cabbala.html' }] })), ligacoes: [MOMENTO, ASTROLABIO] },
  { id: 'elementos', nome: 'Os elementos pelo mundo', abertura: 'Éter, espaço e vazio são parentes, não a mesma coisa. Luz e trevas não são elementos nesses sistemas: são um par de opostos.', itens: l.elementos, ligacoes: [{ ...ELEMENTAL, para: '/altar?elemental=mundo' }] },
  { id: 'elementais', nome: 'Elementais e duendes', abertura: 'Paracelso, no século XVI, deu a cada elemento um ser. São quatro: o éter não tem o seu.', itens: [
    ...([['Gnomos', 'Terra'], ['Ondinas', 'Água'], ['Silfos', 'Ar'], ['Salamandras', 'Fogo']] as const).map(([nome, texto]) => ({ nome, texto, fontes: [wiki('Elemental', 'Elemental')] })),
    { nome: 'Duende', texto: 'Do folclore ibérico e latino-americano, parecido com o gnomo. Não é um dos quatro', fontes: [wiki('Duende', 'Duende')] }], ligacoes: [ELEMENTAL] },
  { id: 'corpos', nome: 'Corpos sutis, energia vital e aura', abertura: 'Cada tradição conta os corpos de um jeito, e as listas não se encaixam uma na outra.', itens: [...l.corpos,
    { nome: 'Qi, chi, ki e prana', texto: 'Qi ou chi, na China, e ki, no Japão, são a mesma palavra. Prana, na Índia, é o sopro vital. Aqui no app, Prana é a energia do jogo', fontes: [wiki('Qi', 'Qi'), wiki('Prana', 'Prana')] },
    { nome: 'Mana', texto: 'Na Oceania, a força e a autoridade que pessoas e objetos podem ter. É outra coisa', fontes: [wiki('Mana', 'Mana_(Oceanian_cultures)')] },
    { nome: 'Aura', texto: 'Campo que envolveria pessoas e objetos. As cores por emoção vêm em boa parte de um livro de Leadbeater, de 1902', fontes: [wiki('Aura', 'Aura_(paranormal)')] }], ligacoes: [CORPOS, { rotulo: 'Eu por inteiro', para: '/corpos?eu=' }, CHAKRAS] },
  { id: 'sombra', nome: 'Luz, trevas e sombra', abertura: 'O escuro não é o mal. Em cada tradição o par tem um sentido.', itens: [
    { nome: 'Yin e yang', texto: 'Claro e escuro se completam', fontes: [wiki('Yin and yang', 'Yin_and_yang')] }, { nome: 'Maniqueísmo', texto: 'Luz é o bem e trevas, o mal', fontes: [wiki('Manichaeism', 'Manichaeism')] },
    { nome: 'Sombra, em Jung', texto: 'A parte de si que a pessoa não reconhece. O alvo é reconhecer, não eliminar', fontes: [wiki('Shadow', 'Shadow_(psychology)')] }], ligacoes: [{ rotulo: 'Sombras, no Diário', para: '/altar?aba=diario' }, { rotulo: 'Jung e o inconsciente', para: '/altar?jung=mata' }] },
  { id: 'geometria', nome: 'Geometria sagrada', abertura: 'Formas para contemplar ou desenhar com calma. O sentido é de cada tradição.', itens: l.geometria },
  { id: 'simbolos', nome: 'Símbolos', abertura: 'De onde vem cada um. Um mesmo sinal pode ter mais de uma casa.', itens: l.simbolos, ligacoes: [naOficina('sinais'), OBJETOS] },
  { id: 'numeros', nome: 'Números', abertura: 'Não há um sentido único. Ver um número repetido e sentir que ele diz algo é o que Jung chamou de sincronicidade.', aviso: 'Se os sinais começarem a mandar em você ou a assustar, converse com alguém de confiança ou com um profissional.', itens: l.numeros, ligacoes: [{ rotulo: 'Números no Oráculo', para: '/oraculo?arte=numeros' }] },
  { id: 'dimensoes', nome: 'Dimensões e consciência crística', abertura: 'Dois assuntos que circulam muito na internet. Aqui está o que cada palavra quer dizer e de onde ela vem.', aviso: 'Ninguém mede a consciência de ninguém. Desconfie de quem cobra para "subir" a sua.', itens: [
    { nome: '1D, 2D, 3D e 4D', texto: 'Na matemática, dimensão é quantos números bastam para dizer onde algo está. Na linha, um. Na folha, dois. No quarto, três. Um espaço de quatro dimensões pede quatro números. Na física, o quarto costuma ser o tempo', fontes: [wiki('Four-dimensional space', 'Four-dimensional_space')] },
    { nome: '5D como consciência', texto: 'É outro uso da palavra, de grupos espirituais do século XX em diante: a quinta dimensão seria onde vivem mestres e seres elevados. É crença, e não vem da matemática nem da física', fontes: [wiki('Ascended master', 'Ascended_master'), wiki('New Age', 'New_Age')] },
    { nome: 'Consciência crística', texto: 'A ideia de que qualquer pessoa pode chegar ao estado espiritual de Jesus. Edgar Cayce falava em "padrão crístico". É da espiritualidade moderna, e não é doutrina das igrejas cristãs', fontes: [wiki('Higher consciousness', 'Higher_consciousness')] },
    { nome: 'Cristo cósmico', texto: 'Nos grupos de mestres ascensos, é um cargo que mais de um mestre pode ocupar. É diferente do Cristo das igrejas', fontes: [wiki('Ascended master', 'Ascended_master')] }], ligacoes: [TEOSOFIA, { rotulo: 'Geometria sagrada', para: '/altar?compendio=tema-geometria' }] },
  { id: 'sons', nome: 'Sons e frequências', abertura: 'Som acompanha oração e meditação em muitos lugares. Nenhuma frequência tem prova de cura.', itens: l.sons },
  { id: 'anjos', nome: 'Anjos e espíritos com selo', abertura: 'A história das listas, dos nomes e dos selos.', aviso: 'O app não ensina evocação.', itens: l.anjos, ligacoes: [ANJOS, GUARDA, OS_72] },
  { id: 'egregora', nome: 'Egrégora e obsessão', abertura: 'Duas ideias sobre influência invisível, cada uma da sua tradição.', aviso: 'O app nunca diz que alguém tem um obsessor. Voz, visão ou medo que não passa pede cuidado de saúde.', itens: [
    { nome: 'Egrégora', texto: 'Entidade ou mente que nasceria do pensamento de um grupo', fontes: [wiki('Egregore', 'Egregore')] },
    { nome: 'Obsessão', texto: 'No espiritismo, a influência persistente de um espírito sobre alguém. É crença dessa doutrina', fontes: [wiki('Obsessão', 'Obsess%C3%A3o_(espiritismo)', 'pt')] }] },
  { id: 'sol', nome: 'O Sol', abertura: 'Muitos povos viram no Sol uma divindade. O corpo também precisa da luz, na medida certa.',
    aviso: 'Nunca olhe direto para o Sol, nem no eclipse: pode causar cegueira. Sol demais queima e aumenta o risco de câncer de pele. Evite das 10 às 16 horas.', itens: [
      { nome: 'Divindades solares', texto: 'Aparecem em quase toda a história escrita, ligadas a força e poder. Hélio era o Sol entre os gregos', fontes: [wiki('Solar deity', 'Solar_deity')] },
      { nome: 'Inti', texto: 'O deus do Sol dos incas, protetor do império. Os incas o viam em vários aspectos, conforme a hora do Sol', fontes: [wiki('Inti', 'Inti')] },
      { nome: 'Surya Namaskar', texto: 'A saudação ao Sol do yoga, com 8 a 12 posturas ligadas. Tomou a forma atual no começo do século XX', fontes: [wiki('Sun Salutation', 'Surya_Namaskar')] },
      { nome: 'Liber Resh', texto: 'Quatro saudações diárias da Thelema: ao amanhecer, virado para o leste; ao meio-dia, para o sul; ao pôr do sol, para o oeste; e à meia-noite, para o norte', fontes: [wiki('Liber Resh', 'Liber_Resh_vel_Helios')] },
      { nome: 'Banho de sol', texto: 'Gregos, egípcios e romanos já usavam o Sol como cuidado. Incas, assírios e antigos povos germânicos o viam como um deus que traz saúde', fontes: [wiki('Light therapy', 'Light_therapy')] },
      { nome: 'Sol e Fogo', texto: 'Na astrologia antiga, o Sol rege de dia os signos de Fogo: Áries, Leão e Sagitário', fontes: [wiki('Astrology and the classical elements', 'Astrology_and_the_classical_elements')] },
      { nome: 'O que a ciência mostra', texto: 'A luz do dia acerta o relógio do corpo, e o Sol na pele ajuda a formar vitamina D. O excesso queima, envelhece a pele e pode causar câncer', fontes: [wiki('Light and circadian rhythm', 'Light_effects_on_circadian_rhythm'), wiki('Health effects of sunlight', 'Health_effects_of_sunlight_exposure')] }], ligacoes: [{ rotulo: 'Saudar o Sol e Banho de sol, em Hoje', para: '/altar' }] },
  { id: 'medicinas', nome: 'Medicinas da natureza', abertura: 'Ayahuasca, rapé, kambô, peiote e cogumelos pertencem a povos e religiões, com quem os conduza. Aqui não há dose, preparo nem indicação.',
    aviso: 'A ayahuasca com antidepressivos pode ser fatal. Fale com quem receitou o remédio e não pare por conta própria.', itens: [
      { nome: 'Lei, no Brasil', texto: 'O uso religioso da ayahuasca é reconhecido, e a venda é vedada. Mescalina, do peiote, e psilocibina, dos cogumelos, são proibidas', fontes: [{ nome: 'Resolução CONAD nº 1/2010', url: 'https://www.normasbrasil.com.br/norma/resolucao-1-2010_113527.html' }, wiki('Mescaline', 'Mescaline'), wiki('Legal status', 'Legal_status_of_psilocybin_mushrooms')] },
      { nome: 'Kambô', texto: 'A secreção de uma rã amazônica. A Anvisa suspendeu a propaganda dela como remédio, por risco sério à saúde', fontes: [{ nome: 'Consultor Jurídico, 2005', url: 'https://www.conjur.com.br/2005-dez-12/anvisa_tenta_coibir_consumo_vacina_registro/' }] },
      { nome: 'Rapé', texto: 'Tabaco em pó, às vezes com cinzas ou outras plantas. Entre os Huni Kuin, é soprado com tipi ou kuripe. O tabaco pelo nariz vicia e aumenta o risco de câncer', fontes: [wiki('Rapé', 'Rap%C3%A9', 'pt'), wiki('Snuff', 'Snuff_(tobacco)')] },
      { nome: 'Risco com remédios', texto: 'O cipó inibe a enzima MAO. Com antidepressivos do tipo ISRS há risco de síndrome serotoninérgica', fontes: [{ nome: 'Callaway e Grob, 1998', url: 'https://pubmed.ncbi.nlm.nih.gov/9924842/' }] }] },
  { id: 'objetos', nome: 'Amuletos, talismãs e livros', abertura: 'Cada tradição tem o seu verbo: benzer, abençoar, consagrar, imantar, carregar, firmar.', itens: [
    { nome: 'Amuleto e talismã', texto: 'O amuleto protege quem o leva. O talismã é feito para um fim', fontes: [wiki('Amulet', 'Amulet'), wiki('Talisman', 'Talisman')] },
    { nome: 'No catolicismo', texto: 'Um escapulário não ganha poder: ele lembra um compromisso e a oração', fontes: [{ nome: 'Catecismo, 2111 e 2117', url: 'https://www.vatican.va/archive/cathechism_po/index_new/p3s2cap1_2083-2195_po.html' }] },
    { nome: 'Livro das Sombras', texto: 'Na Wicca, o livro pessoal de ritos e notas', fontes: [wiki('Book of Shadows', 'Book_of_Shadows')] }, { nome: 'Cristais', texto: 'Não há base científica para cura por pedras. Não beba água em que ficou uma pedra: algumas soltam veneno', fontes: [wiki('Crystal healing', 'Crystal_healing')] }], ligacoes: [OBJETOS] },
];
/** Pedras e ervas (Matheus, 24/12/2026): listas próprias, com busca. `cuidado` vazio não quer dizer segura, e a tela diz isso. */
export interface Natural extends Item { id: string; cuidado?: string; /** O que a lista de tóxicas do Jardim diz, para quem tem bicho. */ bichos?: string }
export interface Acervo { id: 'pedras' | 'ervas'; nome: string; abertura: string; aviso: string; itens: readonly Natural[]; ligacoes: readonly Ligacao[] }
const naturais = (itens: readonly (Item & { cuidado?: string })[]): Natural[] => itens.map(item => { const id = semAcento(item.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return { ...item, id, bichos: toxicaPorId(id)?.efeito }; }).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
export const ACERVOS: readonly Acervo[] = [
  { id: 'pedras', nome: 'Pedras', abertura: 'O que cada tradição vê em cada pedra.', aviso: 'Pedra não trata doença. Não beba água em que ficou uma pedra, e não lixe nem quebre: o pó faz mal.', itens: naturais(l.pedras), ligacoes: [OBJETOS] },
  { id: 'ervas', nome: 'Ervas', abertura: 'Como cada erva aparece em banhos, defumações e proteção.', aviso: 'Só história e uso de fora: nada aqui é para beber. Planta sem cuidado escrito não é planta segura. Na gravidez, com criança, bicho ou remédio, pergunte antes a um profissional.', itens: naturais(l.ervas), ligacoes: [JARDIM, OBJETOS] },
];
/** O desenho de cada um, feito por `scripts/desenhos`. Para trocar por outra arte, basta trocar o arquivo. */
export const desenhoDoNatural = (acervo: Pick<Acervo, 'id'>, item: Pick<Natural, 'id'>) => `/compendio/${acervo.id}/${item.id}.webp`;
export const acervoPorId = (id: string | null | undefined) => ACERVOS.find(acervo => acervo.id === id);
export function buscarNoAcervo(acervo: Acervo, busca: string): readonly Natural[] {
  const alvo = semAcento(busca.trim());
  if (!alvo) return acervo.itens;
  const noNome = (item: Natural) => Number(!semAcento(item.nome).includes(alvo));
  return acervo.itens.filter(item => semAcento(`${item.nome} ${item.texto} ${item.cuidado ?? ''}`).includes(alvo)).sort((a, b) => noNome(a) - noNome(b));
}
export const temaPorId = (id: string | null | undefined) => TEMAS.find(tema => tema.id === id);
/** As leis eram um tema; hoje moram no Caibalion. O endereço antigo continua valendo. */
export const enderecoAtual = (id: string) => id === 'tema-leis' ? 'caibalion' : id;
/** O que a ficha mostra por dentro também entra na busca. */
const textoDeDentro = (id: string) => [...(SEQUENCIAS[id]?.cenas ?? []).flatMap(cena => [cena.nome, cena.tema, cena.diz, cena.falta ?? '', cena.sobra ?? '']), ...(GUIAS[id]?.ideias ?? []).flatMap(ideia => [ideia.nome, ideia.texto]), ...(GUIAS[id]?.situacoes ?? []).map(item => item.frase)];

/** Busca sem acento, no nome, no texto e nas práticas. Quem tem o nome vem antes. */
export function buscarNoCompendio(busca: string): { fichas: Ficha[]; temas: Tema[]; naturais: { acervo: Acervo; item: Natural }[] } {
  const alvo = semAcento(busca.trim());
  if (!alvo) return { fichas: [...FICHAS], temas: [...TEMAS], naturais: [] };
  const tem = (...textos: (string | undefined)[]) => textos.some(texto => texto && semAcento(texto).includes(alvo)), noNome = (item: { nome: string }) => Number(!tem(item.nome));
  return {
    fichas: FICHAS.filter(ficha => tem(ficha.nome, ficha.texto, ficha.praticas, ficha.longa?.historia, ficha.longa?.crencas, ...textoDeDentro(ficha.id))).sort((a, b) => noNome(a) - noNome(b)),
    temas: TEMAS.filter(tema => tem(tema.nome, tema.abertura, ...tema.itens.flatMap(item => [item.nome, item.texto]))).sort((a, b) => noNome(a) - noNome(b)),
    naturais: ACERVOS.flatMap(acervo => buscarNoAcervo(acervo, busca).map(item => ({ acervo, item }))),
  };
}
export const nomeDoGrupo = (id: GrupoDeCaminho) => GRUPOS_DE_CAMINHO.find(grupo => grupo.id === id)!.nome;
