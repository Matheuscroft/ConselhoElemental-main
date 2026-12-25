/**
 * Anjos (ADR-031, seção 21): quem cada tradição nomeia, as ordens, os 72 nomes do Êxodo e os selos dos livros de magia cristã. É história e
 * símbolo: não ensina evocação, não promete resposta e não dá pontos. Religião aparece como religião. Textos em rascunho, até Matheus revisar. Puro.
 */
import { semAcento } from './caminhos';

export interface Anjo { id: string; nome: string; sentido?: string; texto: string; onde: string }
export const ARCANJOS: readonly Anjo[] = [
  { id: 'miguel', nome: 'Miguel', sentido: 'Quem é como Deus?', texto: 'O príncipe que protege o povo, em Daniel, e quem luta contra o dragão, no Apocalipse. No islã é Mikail, ligado à chuva e ao sustento.', onde: 'Judaísmo, cristianismo e islã' },
  { id: 'gabriel', nome: 'Gabriel', sentido: 'Deus é minha força', texto: 'O mensageiro. Explica visões a Daniel e anuncia João Batista e Jesus, em Lucas. No islã é Jibril, que leva o Alcorão a Maomé.', onde: 'Judaísmo, cristianismo e islã' },
  { id: 'rafael', nome: 'Rafael', sentido: 'Deus cura', texto: 'Acompanha o jovem Tobias na viagem e cura o pai dele. É quem diz ser "um dos sete anjos" diante de Deus.', onde: 'Livro de Tobias: Bíblia católica e ortodoxa' },
  { id: 'uriel', nome: 'Uriel', sentido: 'Deus é minha luz', texto: 'Ensina Esdras com perguntas difíceis e avisa Noé do dilúvio, no livro de Enoque.', onde: 'Ortodoxos, parte dos anglicanos e livro de Enoque' },
  { id: 'selafiel', nome: 'Selafiel', sentido: 'Oração a Deus', texto: 'Nos ícones, aparece de mãos cruzadas e olhos baixos. É ligado à oração.', onde: 'Igrejas ortodoxas e católicas orientais' },
  { id: 'jegudiel', nome: 'Jegudiel', sentido: 'Louvor a Deus', texto: 'Traz uma coroa na mão. É ligado ao trabalho feito com dedicação.', onde: 'Igrejas ortodoxas e católicas orientais' },
  { id: 'baraquiel', nome: 'Baraquiel', sentido: 'Bênção de Deus', texto: 'Costuma levar rosas, sinal de bênção.', onde: 'Igrejas ortodoxas e católicas orientais' },
  { id: 'jeremiel', nome: 'Jeremiel', sentido: 'Misericórdia de Deus', texto: 'Responde às almas dos justos no segundo livro de Esdras. Em algumas igrejas é o oitavo arcanjo.', onde: 'Igrejas ortodoxas' },
  { id: 'raguel', nome: 'Raguel', sentido: 'Amigo de Deus', texto: 'Um dos sete que vigiam, no livro de Enoque. Cuida da justiça.', onde: 'Livro de Enoque e tradição etíope' },
  { id: 'fanuel', nome: 'Fanuel', sentido: 'Rosto de Deus', texto: 'Um dos quatro que ficam ao redor do trono, em Enoque. É ligado ao arrependimento e à esperança.', onde: 'Livro de Enoque e tradição etíope' },
];
export const LISTAS_DE_SETE: readonly { quem: string; nomes: string; nota?: string }[] = [
  { quem: 'Igreja Católica', nomes: 'Miguel, Gabriel e Rafael', nota: 'São sete, mas só três têm nome na Bíblia. Desde 2001 a orientação é não dar nome aos outros.' },
  { quem: 'Igrejas ortodoxas', nomes: 'Miguel, Gabriel, Rafael, Uriel, Selafiel, Jegudiel, Baraquiel e, em algumas, Jeremiel', nota: 'São festejados juntos em 8 de novembro.' },
  { quem: 'Livro de Enoque', nomes: 'Uriel, Rafael, Raguel, Miguel, Saracael, Gabriel e Remiel' },
  { quem: 'Igreja etíope', nomes: 'Miguel, Gabriel, Rafael, Uriel, Raguel, Fanuel e Remiel' },
  { quem: 'Igreja copta', nomes: 'Miguel, Gabriel, Rafael, Suriel, Zadquiel, Saratiel e Ananiel' },
  { quem: 'Lista popular no Ocidente', nomes: 'Miguel, Gabriel, Rafael, Uriel, Camael, Jofiel e Zadquiel', nota: 'Está em vitrais e em livros esotéricos. Não é lista oficial de igreja.' },
  { quem: 'Yazidis', nomes: 'Jabrail, Mikail, Rafail, Dadrail, Azrail, Shamkil e Azazil', nota: 'Na fé yazidi, os sete cuidam da criação.' },
];
export const NO_ISLA: readonly Anjo[] = [
  { id: 'jibril', nome: 'Jibril', texto: 'O mais honrado. Leva a revelação aos profetas.', onde: 'Alcorão' }, { id: 'mikail', nome: 'Mikail', texto: 'Ligado à chuva e ao sustento.', onde: 'Alcorão' },
  { id: 'israfil', nome: 'Israfil', texto: 'Toca a trombeta que anuncia o último dia.', onde: 'Tradição' }, { id: 'anjo-da-morte', nome: 'O anjo da morte', texto: 'Recolhe as almas. A tradição o chama de Azrail, nome que não está no Alcorão.', onde: 'Alcorão' },
  { id: 'os-que-escrevem', nome: 'Os que escrevem', texto: 'Dois anjos com cada pessoa, anotando o que ela faz de bom e de mau.', onde: 'Alcorão' }, { id: 'munkar-e-nakir', nome: 'Munkar e Nakir', texto: 'Fazem perguntas ao morto no túmulo.', onde: 'Tradição' },
  { id: 'malik-e-ridwan', nome: 'Malik e Ridwan', texto: 'Malik guarda o inferno. Ridwan, segundo a tradição, guarda o paraíso.', onde: 'Alcorão e tradição' },
];
/** Não são anjos, mas costumam ser vistos como parentes da ideia. */
export const AMESHA_SPENTA: readonly Anjo[] = [
  { id: 'vohu-manah', nome: 'Vohu Manah', texto: 'O bom pensamento.', onde: 'Animais' }, { id: 'asha-vahishta', nome: 'Asha Vahishta', texto: 'A melhor verdade, a ordem justa.', onde: 'Fogo' },
  { id: 'kshatra-vairya', nome: 'Kshatra Vairya', texto: 'O governo que se deseja.', onde: 'Céu e metal' }, { id: 'spenta-armaiti', nome: 'Spenta Armaiti', texto: 'A devoção.', onde: 'Terra' },
  { id: 'haurvatat', nome: 'Haurvatat', texto: 'A inteireza, a saúde.', onde: 'Água' }, { id: 'ameretat', nome: 'Ameretat', texto: 'A imortalidade.', onde: 'Plantas' },
];

// ---------- as ordens ----------

export const COROS: readonly { nome: string; texto: string }[] = [
  { nome: 'Serafins', texto: 'Os que ardem. Isaías os vê com seis asas, em volta do trono.' }, { nome: 'Querubins', texto: 'Os que sabem. Guardam o Éden. Ezequiel os vê com quatro rostos.' }, { nome: 'Tronos', texto: 'Sustentam a presença de Deus. São ligados às rodas cheias de olhos.' },
  { nome: 'Dominações', texto: 'Dão a direção aos que vêm depois.' }, { nome: 'Virtudes', texto: 'São ligadas aos milagres e à coragem.' }, { nome: 'Potestades', texto: 'Contêm as forças do mal.' },
  { nome: 'Principados', texto: 'Cuidam de povos e cidades.' }, { nome: 'Arcanjos', texto: 'Levam os grandes anúncios.' }, { nome: 'Anjos', texto: 'Os mais próximos das pessoas. Daqui viria o anjo da guarda.' },
];
export const DEZ_ORDENS = ['Chayot', 'Ofanim', 'Erelim', 'Chashmalim', 'Serafim', 'Malachim', 'Elohim', 'Bene Elohim', 'Querubim', 'Ishim'] as const;

// ---------- os 72 nomes ----------

export interface NomeDoExodo { numero: number; nome: string; letras: string; coro: string; versiculo?: string }
/** Nome, três letras do Êxodo e o versículo ligado a ele por Rudd. O teste refaz as letras a partir do texto hebraico. */
const NOMES = `Vehuiah והו 3:3|Jelial ילי 22:19|Sitael סיט 91:2|Elemiah עלמ 6:4|Mahasiah מהש 34:4|Iehahel ללה 9:11|Achaiah אכא 103:8|Cahethel כהת 95:6|Haziel הזי 25:6|Aladiah אלד 33:22|Laviah לאו 18:46|Hahaiah ההע|Iezalel יזל 98:4|Mebahel מבה 9:9|Hariel הרי 94:22|Hakamiah הקמ 88:1|Loviah לאו 8:9|Caliel כלי 35:24
Levuiah לוו 40:1|Pahaliah פהל 120:1|Nelchael נלכ 31:14|Ieiaiel ייי 121:5|Melahel מלה 121:8|Haiviah חהו 33:18|Nithhaiah נתה 9:1|Haaiah האא 119:145|Ierathel ירת 140:1|Saeehiah שאה 71:12|Reiaiel ריי 54:4|Omael אומ 71:5|Lecabel לכב 71:16|Vasariah ושר 33:4|Lehuiah יחו 94:11|Lehahiah להח 131:3|Chavakiah כוק 116:1|Manadel מנד 26:8
Haniel אני 80:3|Haamiah חעמ 91:9|Rehael רהע 30:10|Ieiazel ייז 88:14|Hahahel ההה 120:2|Mikael מיכ 121:7|Veualiah וול 88:13|Ielahiah ילה 119:108|Sealiah סאל 94:18|Ariel ערי 145:9|Asaliah עשל 92:5|Mihael מיה 98:2|Vehuel והו 145:3|Daniel דני 145:8|Hahasiah החש 104:31|Imamiah עממ 7:17|Nanael ננא 119:75|Nithael נית 103:19
Mebahaiah מבה 102:12|Poiel פוי 145:14|Nemamiah נממ 115:11|Ieialel ייל 6:3|Harahel הרח 113:3|Mizrael מצר 145:17|Umabel ומב 113:2|Iahhael יהה 119:159|Anavel ענו 100:2|Mehiel מחי 33:18|Damabiah דמב 90:13|Mavakel מנק 38:21|Eiael איע 37:4|Habuiah חבו 106:1|Roehel ראה 16:5|Yabamiah יבמ G|Haiaiel היי 109:30|Mumiah מומ 116:7`;
/** Reuchlin, em 1517, põe oito nomes em cada coro, nesta ordem. */
const COROS_DE_REUCHLIN = ['Serafins', 'Querubins', 'Tronos', 'Dominações', 'Potestades', 'Virtudes', 'Principados', 'Arcanjos', 'Anjos'];
export const OS_72: readonly NomeDoExodo[] = NOMES.split(/[|\n]/).map((linha, i) => {
  const [nome, letras, verso] = linha.trim().split(' ');
  return { numero: i + 1, nome, letras, coro: COROS_DE_REUCHLIN[Math.floor(i / 8)], versiculo: verso === 'G' ? 'Gênesis 1:1' : verso && `Salmo ${verso}` };
});
export function buscarNosSetentaEDois(busca: string): readonly NomeDoExodo[] {
  const alvo = semAcento(busca.trim());
  return alvo ? OS_72.filter(item => semAcento(`${item.nome} ${item.coro}`).includes(alvo) || String(item.numero) === alvo) : OS_72;
}
/** Cada nome fica com cinco graus do zodíaco, a partir do começo de Áries. `longitude` é a do Sol, em graus. */
export const doGrauDoSol = (longitude: number): NomeDoExodo => OS_72[Math.floor((((longitude % 360) + 360) % 360) / 5)];

// ---------- os selos dos livros ----------

export interface AnjoComSelo { id: string; nome: string; de: string; texto: string }
export const DOS_DIAS: readonly AnjoComSelo[] = [
  { id: 'miguel', nome: 'Miguel', de: 'Domingo, Sol', texto: 'Abre a semana, junto com Dardiel e Huratapal.' }, { id: 'gabriel', nome: 'Gabriel', de: 'Segunda, Lua', texto: 'Divide o dia com Miguel e Samael.' },
  { id: 'samael', nome: 'Samael', de: 'Terça, Marte', texto: 'Em textos judaicos é também o acusador, figura temida.' }, { id: 'rafael', nome: 'Rafael', de: 'Quarta, Mercúrio', texto: 'Num manuscrito antigo do livro, este dia é de Miguel. As listas não concordam.' },
  { id: 'sachiel', nome: 'Sachiel', de: 'Quinta, Júpiter', texto: 'O livro diz que não há anjos do ar acima do quinto céu, então este dia tem menos nomes.' }, { id: 'anael', nome: 'Anael', de: 'Sexta, Vênus', texto: 'Também escrito Haniel. Divide o dia com Rachiel e Sachiel.' },
  { id: 'cassiel', nome: 'Cassiel', de: 'Sábado, Saturno', texto: 'Divide o dia com Machatan e Uriel.' },
];
export const OLIMPICOS: readonly AnjoComSelo[] = [
  { id: 'aratron', nome: 'Aratron', de: 'Saturno, 49 províncias', texto: 'O livro diz que ensina alquimia, magia e medicina.' }, { id: 'bethor', nome: 'Bethor', de: 'Júpiter, 42 províncias', texto: 'Dá dignidade e faz as pazes com os espíritos do ar.' },
  { id: 'phaleg', nome: 'Phaleg', de: 'Marte, 35 províncias', texto: 'É de Marte, e o livro o chama de príncipe da paz.' }, { id: 'och', nome: 'Och', de: 'Sol, 28 províncias', texto: 'Dá sabedoria, saúde e vida longa.' },
  { id: 'hagith', nome: 'Hagith', de: 'Vênus, 21 províncias', texto: 'Dá beleza e troca cobre por ouro.' }, { id: 'ophiel', nome: 'Ophiel', de: 'Mercúrio, 14 províncias', texto: 'Ensina todas as artes.' },
  { id: 'phul', nome: 'Phul', de: 'Lua, 7 províncias', texto: 'Governa o que é da Lua e troca metal por prata.' },
];
/** Copiados da edição de 1655 por `scripts/desenhos/selos-dos-anjos.mjs`. */
export const desenhoDoAnjo = (id: string) => `/compendio/anjos/${id}.webp`;

/** Responde de que tradição vem cada parte. */
export const DE_ONDE_VEM: readonly { nome: string; texto: string; para: string; elo: string }[] = [
  { nome: 'Das religiões', texto: 'Os arcanjos vêm do judaísmo, do cristianismo e do islã.', para: 'judaismo', elo: 'Judaísmo' },
  { nome: 'Da teurgia', texto: 'Jâmblico, filósofo neoplatônico, já falava de anjos e arcanjos nos ritos. A filosofia neoplatônica inspirou a lista dos nove coros.', para: 'teurgia', elo: 'Teurgia' },
  { nome: 'Da cabala', texto: 'Os 72 nomes nascem da leitura judaica do Êxodo. A cabala cristã e a hermética os adotaram depois.', para: 'tema-cabalas', elo: 'As três cabalas' },
  { nome: 'Dos livros de magia', texto: 'Os selos vêm do Heptameron e do Arbatel, livros de magia cristã.', para: 'magia-salomonica', elo: 'Magia salomônica' },
];
export interface AnjoAchado { id: string; nome: string; onde: string; parte: 'arcanjos' | 'setenta' | 'selos'; item: string }
const ACHAVEIS: readonly AnjoAchado[] = [
  ...[...ARCANJOS, ...NO_ISLA].map((item): AnjoAchado => ({ id: item.id, nome: item.nome, onde: item.onde, parte: 'arcanjos', item: item.id })),
  ...[...DOS_DIAS, ...OLIMPICOS].filter(item => !ARCANJOS.some(outro => outro.id === item.id)).map((item): AnjoAchado => ({ id: item.id, nome: item.nome, onde: item.de, parte: 'selos', item: `selo-${item.id}` })),
  ...OS_72.map((item): AnjoAchado => ({ id: `nome-${item.numero}`, nome: item.nome, onde: `${item.numero} dos 72 nomes`, parte: 'setenta', item: String(item.numero) })),
];
/** Para a busca do Compêndio: só pelo nome, a partir de três letras. */
export function buscarAnjos(busca: string): readonly AnjoAchado[] {
  const alvo = semAcento(busca.trim());
  return alvo.length < 3 ? [] : ACHAVEIS.filter(item => semAcento(item.nome).includes(alvo));
}

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const FONTES_DOS_ANJOS = {
  arcanjos: [wiki('Sete arcanjos', 'Seven_Archangels'), wiki('Arcanjo', 'Archangel'), wiki('Anjos no islã', 'Angels_in_Islam'), wiki('Amesha Spenta', 'Amesha_Spenta')],
  ordens: [wiki('Ordens de anjos', 'Hierarchy_of_angels'), wiki('Anjos no judaísmo', 'Angels_in_Judaism'), wiki('Anjo da guarda', 'Guardian_angel')],
  setenta: [wiki('Os 72 nomes', 'Shem_HaMephorash')],
  selos: [{ nome: 'Edição de 1655', url: 'https://archive.org/details/b20458563' }, { nome: 'Heptameron', url: 'https://www.esotericarchives.com/solomon/heptamer.htm' }, { nome: 'Arbatel', url: 'https://www.esotericarchives.com/solomon/arbatel.htm' }, wiki('Sobre o Arbatel', 'Arbatel_de_magia_veterum')],
} as const;
