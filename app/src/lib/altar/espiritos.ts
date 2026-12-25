/**
 * Espíritos e selos (ADR-031, seção 21): os 72 da Ars Goetia, com o selo, o que o livro conta e o anjo que faz par. É história de um livro:
 * não ensina evocação (sem invocação, hora, metal, oferenda ou modo de usar o selo), não oferece o selo para rituais e não dá pontos.
 * Resumo próprio da edição de 1904; `tests/altar/espiritos.test.mjs` confere a contagem. Textos em rascunho, até Matheus revisar. Puro.
 */
import { semAcento } from './caminhos';

export type Posto = 'rei' | 'duque' | 'principe' | 'marques' | 'presidente' | 'conde' | 'cavaleiro';
export const POSTOS: readonly { id: Posto; nome: string; varios: string }[] = [
  { id: 'rei', nome: 'Rei', varios: 'Reis' }, { id: 'duque', nome: 'Duque', varios: 'Duques' }, { id: 'principe', nome: 'Príncipe', varios: 'Príncipes' }, { id: 'marques', nome: 'Marquês', varios: 'Marqueses' },
  { id: 'presidente', nome: 'Presidente', varios: 'Presidentes' }, { id: 'conde', nome: 'Conde', varios: 'Condes' }, { id: 'cavaleiro', nome: 'Cavaleiro', varios: 'Cavaleiro' },
];
export interface Espirito {
  id: string; numero: number; nome: string; outros?: string; postos: readonly Posto[]; legioes: number; anjo: string;
  /** Como o livro o descreve e o que diz que ele faz. */
  forma: string; atribui: string; /** O que se sabe de antes do livro. */ antes?: string;
  selos: readonly string[]; gravuras: readonly string[];
}
type Linha = readonly [id: string, nome: string, postos: string, legioes: number, anjo: string, forma: string, atribui: string, mais?: { outros?: string; antes?: string; selos?: 2; gravuras?: 1 | 2 }];

const LINHAS: readonly Linha[] = [
  ['bael', 'Bael', 'rei', 66, 'Vehuiah', 'Ora gato, ora sapo, ora homem, e às vezes os três juntos. Fala rouco.', 'Tornar alguém invisível.', { gravuras: 1, antes: 'O nome vem de Baal, "senhor", título de deuses adorados em Canaã.' }],
  ['agares', 'Agares', 'duque', 31, 'Jelial', 'Um velho de ar manso, montado num crocodilo, com um açor no punho.', 'Ensinar línguas, trazer de volta quem fugiu e causar terremotos.', { gravuras: 1 }],
  ['vassago', 'Vassago', 'principe', 26, 'Sitael', 'O livro não descreve. Diz só que é de boa natureza, parecido com Agares.', 'Contar o passado e o futuro e achar o que se perdeu.'],
  ['samigina', 'Samigina', 'marques', 30, 'Elemiah', 'Um cavalinho ou um burro, e depois gente. Fala rouco.', 'Ensinar as artes liberais e dar notícia de mortos.', { outros: 'Gamigin' }],
  ['marbas', 'Marbas', 'presidente', 36, 'Mahasiah', 'Um grande leão, e depois gente.', 'Responder sobre segredos, trazer e curar doenças e ensinar mecânica.'],
  ['valefor', 'Valefor', 'duque', 10, 'Iehahel', 'Um leão com cabeça de burro, que urra.', 'Ser um bom companheiro, mas que tenta a pessoa a roubar.'],
  ['amon', 'Amon', 'marques', 40, 'Achaiah', 'Um lobo com cauda de serpente, que solta fogo pela boca. Depois, um homem com cabeça de corvo.', 'Contar o passado e o futuro, criar brigas e também reconciliar amigos.', { gravuras: 1 }],
  ['barbatos', 'Barbatos', 'duque', 30, 'Cahethel', 'Vem com quatro reis nobres e as suas tropas, quando o Sol está em Sagitário.', 'Dar a entender o canto dos pássaros e a voz dos bichos, e reconciliar amigos.', { gravuras: 1 }],
  ['paimon', 'Paimon', 'rei', 200, 'Haziel', 'Um homem de coroa brilhante num dromedário. Na frente vão espíritos com trombetas e címbalos.', 'Ensinar artes, ciências e segredos: o que é a terra, o que é a mente.', { gravuras: 1, selos: 2 }],
  ['buer', 'Buer', 'presidente', 50, 'Aladiah', 'Aparece em Sagitário, com a forma do signo.', 'Ensinar filosofia, lógica e o poder das plantas, e curar doenças.', { gravuras: 1 }],
  ['gusion', 'Gusion', 'duque', 40, 'Laviah', 'O livro diz "como um xenopilus", palavra que ninguém sabe explicar ao certo.', 'Responder perguntas, reconciliar amizades e dar honra.'],
  ['sitri', 'Sitri', 'principe', 60, 'Hahaiah', 'Cabeça de leopardo e asas de grifo. Depois, uma pessoa muito bonita.', 'Acender a paixão entre homens e mulheres.'],
  ['beleth', 'Beleth', 'rei', 85, 'Iezalel', 'Um rei terrível num cavalo claro, com música tocando à frente. Chega furioso.', 'Causar amor.', { outros: 'Bileth, Bilet', gravuras: 1, selos: 2 }],
  ['leraje', 'Leraje', 'marques', 30, 'Mebahel', 'Um arqueiro vestido de verde, com arco e aljava.', 'Causar batalhas e fazer piorar a ferida de flecha.', { outros: 'Leraikha', selos: 2 }],
  ['eligos', 'Eligos', 'duque', 60, 'Hariel', 'Um belo cavaleiro com lança, estandarte e serpente.', 'Revelar o que está escondido e o rumo das guerras, e trazer o favor de gente poderosa.', { outros: 'Abigor, no livro de 1863', gravuras: 1 }],
  ['zepar', 'Zepar', 'duque', 26, 'Hakamiah', 'Um soldado de roupa e armadura vermelhas.', 'Fazer mulheres se apaixonarem por homens. Também as deixaria sem filhos.'],
  ['botis', 'Botis', 'presidente conde', 60, 'Loviah', 'Uma víbora feia. Depois, gente com dentes grandes, dois chifres e uma espada afiada.', 'Contar o passado e o futuro e reconciliar amigos e inimigos.'],
  ['bathin', 'Bathin', 'duque', 30, 'Caliel', 'Um homem forte com cauda de serpente, num cavalo claro.', 'Conhecer ervas e pedras e levar gente de um país a outro num instante.', { outros: 'Bathim', selos: 2 }],
  ['sallos', 'Sallos', 'duque', 30, 'Levuiah', 'Um soldado galante, de coroa ducal, montado num crocodilo. Vem em paz.', 'Causar amor entre homens e mulheres.', { outros: 'Saleos; Zaebos, no livro de 1863', gravuras: 1 }],
  ['purson', 'Purson', 'rei', 22, 'Pahaliah', 'Um homem com rosto de leão, uma víbora na mão, montado num urso. Trombetas vão à frente.', 'Achar tesouros e responder sobre o que é terreno, o que é divino e a criação do mundo.'],
  ['marax', 'Marax', 'presidente conde', 30, 'Nelchael', 'Um touro com rosto de homem.', 'Ensinar astronomia, artes liberais e o poder das ervas e das pedras.', { outros: 'Morax' }],
  ['ipos', 'Ipos', 'principe', 36, 'Ieiaiel', 'Um anjo com cabeça de leão, pé de ganso e rabo de lebre.', 'Saber o passado, o presente e o futuro, e dar graça e coragem.', { outros: 'Ipès, no livro de 1863', gravuras: 1 }],
  ['aim', 'Aim', 'duque', 26, 'Melahel', 'Um homem bonito com três cabeças: serpente, homem com duas estrelas na testa e bezerro. Monta uma víbora e leva uma tocha.', 'Pôr fogo em cidades e castelos, dar esperteza e responder sobre assuntos privados.', { outros: 'Haborym, no livro de 1863', gravuras: 1 }],
  ['naberius', 'Naberius', 'marques', 19, 'Haiviah', 'Um grou preto que voa em volta do círculo. Fala rouco.', 'Ensinar artes e ciências, sobretudo a de falar bem, e devolver honras perdidas.', { outros: 'Naberus', gravuras: 1, antes: 'O livro de 1863 o junta a Cérbero, o cão de três cabeças dos gregos.' }],
  ['glasya-labolas', 'Glasya-Labolas', 'presidente conde', 36, 'Nithhaiah', 'Um cão com asas de grifo.', 'Ensinar tudo num instante. O livro também o chama de autor de matanças.', { outros: 'Caacrinolaas', gravuras: 1 }],
  ['bune', 'Bune', 'duque', 30, 'Haaiah', 'Um dragão de três cabeças: cão, grifo e homem. A voz é alta e agradável.', 'Dar riqueza, sabedoria e boa fala, e mudar os mortos de lugar.', { outros: 'Bimé', selos: 2 }],
  ['ronove', 'Ronové', 'marques conde', 19, 'Ierathel', 'Um monstro, sem mais detalhes.', 'Ensinar a falar bem, dar línguas e o favor de amigos e inimigos.', { outros: 'Ronwe', gravuras: 1 }],
  ['berith', 'Berith', 'duque', 26, 'Saeehiah', 'Um soldado de vermelho num cavalo vermelho, com coroa de ouro.', 'Responder sobre o passado e o futuro, dar dignidades e virar metal em ouro.', { outros: 'Beale, Bolfry', gravuras: 1, antes: 'O nome lembra Baal-Berith, "senhor da aliança", deus citado no livro dos Juízes.' }],
  ['astaroth', 'Astaroth', 'duque', 40, 'Reiaiel', 'Um anjo temível, montado num bicho parecido com um dragão, com uma víbora na mão. O hálito faz mal.', 'Revelar segredos, contar como os espíritos caíram e ensinar as artes liberais.', { gravuras: 1, antes: 'O nome vem de Astarte, deusa do antigo Oriente Próximo. Virou figura masculina nos livros cristãos.' }],
  ['forneus', 'Forneus', 'marques', 29, 'Omael', 'Um grande monstro do mar.', 'Ensinar a falar bem, dar línguas e bom nome.'],
  ['foras', 'Foras', 'presidente', 29, 'Lecabel', 'Um homem forte.', 'Ensinar lógica, ética, ervas e pedras, dar vida longa e achar o que se perdeu.'],
  ['asmoday', 'Asmoday', 'rei', 72, 'Vasariah', 'Três cabeças: touro, homem e carneiro. Cauda de serpente, pés de ganso, fogo pela boca. Monta um dragão e leva uma lança.', 'Ensinar aritmética, astronomia, geometria e ofícios, e guardar tesouros.', { outros: 'Asmodeus, Asmodeu', gravuras: 1, antes: 'Asmodeu já aparece no livro de Tobias, da Bíblia católica e da ortodoxa.' }],
  ['gaap', 'Gaap', 'principe presidente', 66, 'Lehuiah', 'Forma de gente. Vai à frente de quatro grandes reis, como um guia.', 'Ensinar filosofia, causar amor ou ódio e levar pessoas depressa de um reino a outro.', { outros: 'Tap, no livro de 1863', gravuras: 1 }],
  ['furfur', 'Furfur', 'conde', 26, 'Lehahiah', 'Um cervo com cauda de fogo. Depois, um anjo de voz rouca. Mente, se puder.', 'Causar amor e levantar raios, trovões e tempestades.', { gravuras: 1 }],
  ['marchosias', 'Marchosias', 'marques', 30, 'Chavakiah', 'Um lobo com asas de grifo e cauda de serpente, que solta fogo pela boca. Depois, um homem.', 'Ser um forte guerreiro. Disse a Salomão que esperava voltar ao céu.', { gravuras: 1 }],
  ['stolas', 'Stolas', 'principe', 26, 'Manadel', 'Um grande corvo. Depois, um homem.', 'Ensinar astronomia e o poder das ervas e das pedras.', { outros: 'Stolos', gravuras: 1, antes: 'A gravura de 1863 o mostra como uma coruja de pernas compridas, e foi ela que ficou famosa.' }],
  ['phenex', 'Phenex', 'marques', 20, 'Haniel', 'A ave fênix, com voz de criança. Canta doce.', 'Falar de todas as ciências. É um ótimo poeta, e espera voltar ao céu.', { outros: 'Pheynix', antes: 'O nome é o da fênix, a ave que renasce, conhecida dos gregos.' }],
  ['halphas', 'Halphas', 'conde', 26, 'Haamiah', 'Um pombo de voz rouca.', 'Erguer torres, enchê-las de armas e mandar guerreiros.', { outros: 'Malthus, Malthas' }],
  ['malphas', 'Malphas', 'presidente', 40, 'Rehael', 'Um corvo. Depois, gente de voz rouca.', 'Erguer casas e torres e contar o que os inimigos pensam. O livro avisa que ele engana.', { gravuras: 1 }],
  ['raum', 'Raum', 'conde', 30, 'Ieiazel', 'Um corvo. Depois, gente.', 'Roubar tesouros de reis, destruir cidades e criar amor entre amigos e inimigos.'],
  ['focalor', 'Focalor', 'duque', 30, 'Hahahel', 'Um homem com asas de grifo.', 'Mandar nos ventos e nos mares e afundar navios de guerra.', { outros: 'Forcalor, Furcalor' }],
  ['vepar', 'Vepar', 'duque', 29, 'Mikael', 'Uma sereia.', 'Governar as águas, guiar navios de guerra e agitar o mar. Também faria feridas infeccionarem.', { outros: 'Vephar', selos: 2 }],
  ['sabnock', 'Sabnock', 'marques', 50, 'Veualiah', 'Um soldado armado com cabeça de leão, num cavalo claro.', 'Erguer torres, castelos e cidades. Também faria feridas infeccionarem.', { outros: 'Savnok' }],
  ['shax', 'Shax', 'marques', 30, 'Ielahiah', 'Um pombo de voz rouca. Mente, se puder.', 'Tirar a visão, a audição ou o juízo, roubar dinheiro de reis e achar o que está escondido.', { outros: 'Shaz, Shass; Scox, no livro de 1863', gravuras: 1 }],
  ['vine', 'Viné', 'rei conde', 36, 'Sealiah', 'Um leão num cavalo preto, com uma víbora na mão.', 'Revelar o que está escondido, erguer torres, derrubar muralhas e agitar as águas.', { outros: 'Vinea' }],
  ['bifrons', 'Bifrons', 'conde', 6, 'Ariel', 'Um monstro. Depois, um homem.', 'Ensinar astrologia, geometria, pedras e madeiras. Mudaria os mortos de lugar e acenderia luzes nos túmulos.', { gravuras: 1, antes: '"Bifrons", duas faces, era um apelido do deus romano Jano.' }],
  ['vual', 'Vual', 'duque', 37, 'Asaliah', 'Um grande dromedário. Depois, gente que fala egípcio, mas mal.', 'Trazer o amor de mulheres e a amizade entre amigos e inimigos.', { outros: 'Uvall, Voval; Wall, no livro de 1863', gravuras: 1, selos: 2 }],
  ['haagenti', 'Haagenti', 'presidente', 33, 'Mihael', 'Um touro com asas de grifo. Depois, gente.', 'Dar sabedoria, virar metal em ouro, vinho em água e água em vinho.'],
  ['crocell', 'Crocell', 'duque', 48, 'Vehuel', 'Um anjo que fala por mistérios.', 'Ensinar geometria, aquecer águas, achar banhos e fazer som de rio onde não há água.', { outros: 'Crokel' }],
  ['furcas', 'Furcas', 'cavaleiro', 20, 'Daniel', 'Um velho cruel de barba longa e cabelo branco, num cavalo claro, com uma arma afiada.', 'Ensinar filosofia, astrologia, lógica, boa fala e a leitura das mãos e do fogo.', { outros: 'Forcas', gravuras: 1 }],
  ['balam', 'Balam', 'rei', 40, 'Hahasiah', 'Três cabeças: touro, homem e carneiro. Cauda de serpente e olhos em chamas. Monta um urso, com um açor no punho.', 'Responder sobre o passado e o futuro, e dar graça e invisibilidade.', { outros: 'Balaam; Balan, no livro de 1863', gravuras: 1 }],
  ['alloces', 'Alloces', 'duque', 36, 'Imamiah', 'Um soldado num grande cavalo, com rosto de leão, muito vermelho, e olhos em chamas.', 'Ensinar astronomia e as artes liberais.', { outros: 'Alocas; Alocer, no livro de 1863', gravuras: 1 }],
  ['camio', 'Camio', 'presidente', 30, 'Nanael', 'Um tordo. Depois, um homem com uma espada afiada, que responde em brasas.', 'Dar a entender a voz dos pássaros, dos bois, dos cães e das águas. É bom de debate.', { outros: 'Caim, Caym', gravuras: 2 }],
  ['murmur', 'Murmur', 'duque conde', 30, 'Nithael', 'Um guerreiro montado num grifo, de coroa ducal, com trombetas à frente.', 'Ensinar filosofia e trazer almas de mortos para responder.', { outros: 'Murmus' }],
  ['orobas', 'Orobas', 'principe', 20, 'Mebahaiah', 'Um cavalo. Depois, um homem.', 'Contar o passado e o futuro, falar da criação do mundo e dar cargos. O livro o chama de fiel.', { gravuras: 1 }],
  ['gremory', 'Gremory', 'duque', 26, 'Poiel', 'Uma bela mulher num grande camelo, com uma coroa de duquesa na cintura.', 'Contar o passado e o futuro, falar de tesouros e trazer o amor de mulheres.', { outros: 'Gamori; Gomory, no livro de 1863', gravuras: 1 }],
  ['ose', 'Osé', 'presidente', 30, 'Nemamiah', 'Um leopardo. Depois, um homem.', 'Ensinar as artes liberais e fazer alguém acreditar que virou outra criatura.', { outros: 'Oso, Voso' }],
  ['amy', 'Amy', 'presidente', 36, 'Ieialel', 'Uma chama. Depois, um homem.', 'Ensinar astrologia e as artes liberais, e mostrar tesouros guardados por espíritos.', { outros: 'Avnas' }],
  ['orias', 'Orias', 'marques', 30, 'Harahel', 'Um leão com cauda de serpente, num cavalo forte, com duas serpentes na mão direita.', 'Ensinar o poder das estrelas e as casas dos planetas, e dar cargos.', { outros: 'Oriax' }],
  ['vapula', 'Vapula', 'duque', 36, 'Mizrael', 'Um leão com asas de grifo.', 'Ensinar ofícios, profissões e filosofia.', { outros: 'Naphula' }],
  ['zagan', 'Zagan', 'rei presidente', 33, 'Umabel', 'Um touro com asas de grifo. Depois, gente.', 'Dar graça, virar água em vinho e metal em moeda, e tornar sábio até o tolo.'],
  ['valac', 'Valac', 'presidente', 38, 'Iahhael', 'Uma criança com asas de anjo, num dragão de duas cabeças.', 'Contar de tesouros escondidos e mostrar onde há serpentes.', { outros: 'Volac, Valak, Valu', gravuras: 1 }],
  ['andras', 'Andras', 'marques', 30, 'Anavel', 'Um anjo com cabeça de corvo, num lobo preto, com uma espada brilhante no alto.', 'Semear discórdia. O livro o trata como um dos mais perigosos.', { gravuras: 1 }],
  ['haures', 'Haures', 'duque', 36, 'Mehiel', 'Um leopardo terrível. Depois, gente com olhos de fogo. Mente, se puder.', 'Falar da criação do mundo e da queda dos espíritos, e queimar inimigos.', { outros: 'Flauros, Hauras, Havres', gravuras: 1 }],
  ['andrealphus', 'Andrealphus', 'marques', 30, 'Damabiah', 'Um pavão barulhento. Depois, gente.', 'Ensinar geometria, medidas e astronomia, e dar a alguém a forma de um pássaro.'],
  ['cimeies', 'Cimeies', 'marques', 20, 'Mavakel', 'Um guerreiro valente num belo cavalo preto.', 'Ensinar gramática, lógica e boa fala, e achar o que se perdeu.', { outros: 'Cimejes, Kimaris' }],
  ['amdusias', 'Amdusias', 'duque', 29, 'Eiael', 'Um unicórnio. Depois, gente, com trombetas e outros instrumentos que se ouvem ao longe.', 'Trazer música e fazer as árvores se curvarem.', { outros: 'Amdukias; Amduscias, no livro de 1863', gravuras: 1 }],
  ['belial', 'Belial', 'rei', 50, 'Habuiah', 'Dois belos anjos num carro de fogo. A voz é agradável.', 'Dar cargos e o favor de amigos e inimigos. O livro avisa que ele mente.', { antes: 'Em hebraico, "belial" quer dizer algo como "sem valor". Nos Manuscritos do Mar Morto já é o chefe das trevas.' }],
  ['decarabia', 'Decarabia', 'marques', 30, 'Roehel', 'Uma estrela dentro de um pentáculo. Depois, um homem.', 'Conhecer aves e pedras e fazer voar pássaros que parecem de verdade.'],
  ['seere', 'Seere', 'principe', 26, 'Yabamiah', 'Um belo homem num cavalo de asas.', 'Ir e vir num piscar de olhos, levar e trazer coisas e revelar roubos. É de natureza quase boa.', { outros: 'Sear, Seir', selos: 2 }],
  ['dantalion', 'Dantalion', 'duque', 36, 'Haiaiel', 'Um homem com muitos rostos, de homens e de mulheres, e um livro na mão direita.', 'Ensinar artes e ciências, saber os pensamentos de todos e mudá-los.'],
  ['andromalius', 'Andromalius', 'conde', 36, 'Mumiah', 'Um homem com uma grande serpente na mão.', 'Trazer de volta o ladrão e o que foi roubado, e revelar a maldade e o negócio escuso.'],
];

export const ESPIRITOS: readonly Espirito[] = LINHAS.map(([id, nome, postos, legioes, anjo, forma, atribui, mais = {}], i) => ({
  id, numero: i + 1, nome, outros: mais.outros, postos: postos.split(' ') as Posto[], legioes, anjo, forma, atribui, antes: mais.antes,
  selos: mais.selos ? [id, `${id}-2`] : [id], gravuras: mais.gravuras === 2 ? [id, `${id}-2`] : mais.gravuras ? [id] : [],
}));
export const espiritoPorId = (id: string | null | undefined) => ESPIRITOS.find(espirito => espirito.id === id);
/** "Rei e conde". */
export const nomeDosPostos = ({ postos }: Pick<Espirito, 'postos'>) => postos.map((posto, i) => { const { nome } = POSTOS.find(item => item.id === posto)!; return i ? nome.toLowerCase() : nome; }).join(' e ');
/** Copiados das pranchas do livro por `scripts/desenhos/selos.mjs`. */
export const desenhoDoSelo = (selo: string) => `/compendio/selos/${selo}.webp`;
/** As gravuras de Louis Le Breton, de 1863, preparadas por `scripts/desenhos/gravuras.mjs`. */
export const desenhoDaGravura = (gravura: string) => `/compendio/gravuras/${gravura}.webp`;

/** Pelo nome, pelo anjo e, dentro da página, também pelo que o livro conta. Quem tem o nome vem antes. */
export function buscarEspiritos(busca: string, posto?: Posto | null, soNome = false): readonly Espirito[] {
  const alvo = semAcento(busca.trim()), noNome = (item: Espirito) => semAcento(`${item.nome} ${item.outros ?? ''} ${item.anjo}`).includes(alvo);
  const doPosto = posto ? ESPIRITOS.filter(item => item.postos.includes(posto)) : ESPIRITOS;
  if (!alvo) return doPosto;
  return doPosto.filter(item => noNome(item) || (!soNome && semAcento(`${item.forma} ${item.atribui} ${item.antes ?? ''}`).includes(alvo))).sort((a, b) => Number(noNome(b)) - Number(noNome(a)));
}

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const HISTORIA_DOS_ESPIRITOS = [
  { nome: 'O livro', texto: 'A Ars Goetia abre a Chave Menor de Salomão, reunida no século XVII com material mais antigo. Salomão não a escreveu: a lenda diz que ele prendeu os 72 num vaso de bronze. Selos e textos daqui seguem a edição inglesa de 1904, de Samuel Mathers e Aleister Crowley.' },
  { nome: 'Postos e legiões', texto: 'O livro imagina uma corte, com reis, duques e condes, como as da Europa da época. Alguns têm dois postos.' },
  { nome: 'O anjo que faz par', texto: 'Thomas Rudd, no século XVII, deu a cada espírito um dos 72 anjos tirados do Êxodo, para o conter. A lista antiga não tinha esse par.' },
  { nome: 'As gravuras', texto: 'São de Louis Le Breton, para o Dicionário Infernal de Collin de Plancy, de 1863. Aquele livro usa outra lista, então só parte dos 72 tem imagem, e alguns nomes mudam.' },
  { nome: 'Daimon não é demônio', texto: 'Para os gregos, daimon era um ser entre os deuses e as pessoas, bom ou mau. Sócrates dizia ouvir um, que o avisava do que não fazer. O sentido só de mal veio depois, com o cristianismo.' },
] as const;
export const FONTES_DOS_ESPIRITOS = [
  { nome: 'A edição de 1904', url: 'https://www.gutenberg.org/ebooks/72679' }, { nome: 'As pranchas dos selos', url: 'https://archive.org/details/lesserkeyofsolom00dela' }, wiki('Chave Menor de Salomão', 'The_Lesser_Key_of_Solomon'),
  wiki('Os 72 anjos e os pares de Rudd', 'Shem_HaMephorash'), wiki('Dicionário Infernal', 'Dictionnaire_Infernal'), wiki('Daimon', 'Daimon'), wiki('Baal', 'Baal'), wiki('Astarte', 'Astarte'), wiki('Asmodeu', 'Asmodeus'), wiki('Belial', 'Belial'), wiki('Baal-Berith', 'Baal_Berith'),
] as const;
