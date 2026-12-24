/**
 * O caminho muda o Altar (ADR-031, seção 1): o que aparece primeiro, a palavra que se usa, a toalha e as peças da mesa. Os caminhos se
 * somam e nenhum manda no outro. É só ordem e aparência: o resto continua à mão, e nada aqui muda pontos. As escolhas são rascunho,
 * a partir das fichas. Puro.
 */
import { caminhoDoCatalogo, verboDoCaminho, type GrupoDeCaminho } from './caminhos';
import type { Caminho } from './tipos';

export type Toalha = 'mesa' | 'mesa-branca' | 'mesa-crua' | 'mesa-verde' | 'mesa-vinho';
interface Jeito { /** Do que mais se faz ao que menos, em `praticas.ts`. */ praticas: readonly string[]; /** Em `modelos.ts`. */ modelos: readonly string[]; toalha: Toalha; /** Duas peças de enfeite, sem dono. */ pecas: readonly [string, string] }
const erva = (id: string) => `/compendio/ervas/${id}.webp`, pedra = (id: string) => `/compendio/pedras/${id}.webp`, peca = (id: string) => `/altar/${id}.webp`;

const DO_GRUPO: Readonly<Record<GrupoDeCaminho, Jeito>> = {
  hermetica: { praticas: ['meditacao', 'visualizacao', 'circulo', 'sigilo', 'vela', 'respiracao'], modelos: ['dia-do-planeta', 'quatro-elementos', 'uma-ideia-no-dia'], toalha: 'mesa', pecas: [peca('espelho'), peca('chave')] },
  bruxaria: { praticas: ['festa-do-ano', 'vela', 'circulo', 'banho-ervas', 'cristais', 'nos'], modelos: ['lua-cheia', 'lua-nova', 'festa-da-estacao'], toalha: 'mesa-verde', pecas: [pedra('ametista'), erva('artemisia')] },
  moderna: { praticas: ['visualizacao', 'sigilo', 'afirmacao', 'quadro', 'energia-maos', 'meditacao'], modelos: ['sigilo', 'transmutacao', 'uma-ideia-no-dia'], toalha: 'mesa', pecas: [peca('papel'), pedra('cristal-de-rocha')] },
  popular: { praticas: ['bencao', 'oracao', 'banho-ervas', 'defumacao', 'vela', 'sache'], modelos: ['banho-ervas', 'bencao-casa', 'limpeza-casa'], toalha: 'mesa-crua', pecas: [erva('arruda'), erva('alecrim')] },
  afro: { praticas: ['celebracao', 'oracao', 'banho-ervas', 'defumacao', 'vela', 'oferenda'], modelos: ['banho-ervas', 'antepassados', 'limpeza-casa'], toalha: 'mesa-branca', pecas: [peca('flores'), erva('manjericao')] },
  indigena: { praticas: ['aterramento', 'danca', 'antepassados', 'oferenda', 'defumacao', 'transe'], modelos: ['quatro-elementos', 'antepassados', 'festa-da-estacao'], toalha: 'mesa-crua', pecas: [peca('terra'), peca('flores')] },
  crista: { praticas: ['oracao', 'bencao', 'celebracao', 'gratidao', 'caminhada', 'meditacao'], modelos: ['bencao-casa', 'novena', 'limpeza-casa'], toalha: 'mesa-branca', pecas: [peca('flores'), peca('oleo')] },
  asiatica: { praticas: ['meditacao', 'respiracao', 'mantra', 'qigong', 'mudra', 'oferenda'], modelos: ['mantra', 'antepassados', 'limpeza-casa'], toalha: 'mesa-vinho', pecas: [peca('flores'), peca('instrumento')] },
  antiga: { praticas: ['oferenda', 'antepassados', 'oracao', 'festa-do-ano', 'defumacao', 'vela'], modelos: ['antepassados', 'festa-da-estacao', 'quatro-elementos'], toalha: 'mesa-vinho', pecas: [peca('oleo'), peca('moeda')] },
};
const varios = (nomes: readonly string[], jeito: Partial<Jeito>) => nomes.map(nome => [nome, jeito] as const);
/** O grupo junta tradições bem diferentes: aqui, o que não caberia nelas. */
const PROPRIO: ReadonlyMap<string, Partial<Jeito>> = new Map([
  ...varios(['Católica popular', 'Sacramentais', 'Via-sacra, adoração, romaria'], { pecas: [peca('terco'), peca('flores')] }),
  ...varios(['Espiritismo', 'Passe espírita', 'Mediunidade e psicografia'], { praticas: ['oracao', 'passe', 'celebracao', 'gratidao', 'meditacao'], modelos: ['bencao-casa', 'antepassados'], pecas: [peca('flores'), peca('papel')] }),
  ...varios(['Islã', 'Dhikr', 'Ruqyah', 'Marabuto e zār', 'Amuleto escrito islâmico (ta\'wiz)'], { praticas: ['oracao', 'mantra', 'gratidao', 'celebracao', 'caminhada'], modelos: ['bencao-casa'], pecas: [peca('flores'), peca('papel')] }),
  ...varios(['Judaísmo', 'Cabala judaica', 'Cabala prática', 'Fé bahá’í', 'Pentecostal e carismática', 'Santos dos Últimos Dias (mórmons)'], { praticas: ['oracao', 'bencao', 'gratidao', 'celebracao', 'meditacao'], modelos: ['bencao-casa'], pecas: [peca('flores'), peca('papel')] }),
  ...varios(['Bruxaria de cristais'], { praticas: ['cristais', 'festa-do-ano', 'vela', 'circulo', 'meditacao', 'nos'], pecas: [pedra('ametista'), pedra('cristal-de-rocha')] }),
  ...varios(['Bruxaria verde', 'Bruxaria de cozinha'], { praticas: ['banho-ervas', 'sache', 'festa-do-ano', 'aterramento', 'vela', 'cristais'], pecas: [erva('alecrim'), erva('lavanda')] }),
  ...varios(['Budismo', 'Budismo: zen, vipassana, metta', 'Meditação Transcendental e Brahma Kumaris'], { praticas: ['meditacao', 'respiracao', 'mantra', 'gratidao', 'caminhada'] }),
  ...varios(['Taoismo', 'Yin-yang e cinco fases (wuxing)', 'Tai chi', 'Alquimia interna (neidan)', 'Qigong', 'Feng shui'], { praticas: ['qigong', 'meditacao', 'respiracao', 'energia-maos', 'caminhada', 'oferenda'], modelos: ['ciclo-das-fases', 'limpeza-casa', 'antepassados'] }),
  ...varios(['Reiki', 'Johrei (Igreja Messiânica)'], { praticas: ['passe', 'energia-maos', 'meditacao', 'gratidao', 'respiracao'] }),
].map(([nome, jeito]) => [nome, jeito]));

type MeuCaminho = Pick<Caminho, 'catalogo'> & Partial<Pick<Caminho, 'id' | 'verbo'>>;
const doCatalogo = (caminho: MeuCaminho) => caminhoDoCatalogo(caminho.catalogo);
export const grupoDe = (caminho: MeuCaminho | undefined) => caminho && doCatalogo(caminho)?.grupo;
/** O caminho que a pessoa criou não tem sugestão: o app não adivinha. */
function jeitoDe(caminho: MeuCaminho): Jeito | null { const achado = doCatalogo(caminho); return achado ? { ...DO_GRUPO[achado.grupo], ...PROPRIO.get(achado.nome) } : null; }

/** Uma de cada, por vez: com dois caminhos, nenhum fica embaixo do outro. */
function misturar(listas: readonly (readonly string[])[]): string[] {
  const maior = Math.max(0, ...listas.map(lista => lista.length));
  return [...new Set(Array.from({ length: maior }, (_, vez) => listas.flatMap(lista => lista[vez] ?? [])).flat())];
}
const jeitosDe = (caminhos: readonly MeuCaminho[]) => caminhos.flatMap(caminho => jeitoDe(caminho) ?? []);
export const praticasDosCaminhos = (caminhos: readonly MeuCaminho[]) => misturar(jeitosDe(caminhos).map(jeito => jeito.praticas));
export const modelosDosCaminhos = (caminhos: readonly MeuCaminho[]) => misturar(jeitosDe(caminhos).map(jeito => jeito.modelos));
/** A toalha é a do primeiro caminho à vista; as duas peças vêm uma de cada. */
export const mesaDosCaminhos = (caminhos: readonly MeuCaminho[]): { toalha: Toalha; pecas: string[] } => { const jeitos = jeitosDe(caminhos); return { toalha: jeitos[0]?.toalha ?? 'mesa', pecas: misturar(jeitos.map(jeito => jeito.pecas)).slice(0, 2) }; };
/** Para quem segue a bruxaria ou o paganismo, a Lua e a Roda do Ano vêm antes. */
export const luaPrimeiro = (caminhos: readonly MeuCaminho[]) => caminhos.some(caminho => grupoDe(caminho) === 'bruxaria');

/** Só as cristãs: o Catecismo, por exemplo, rejeita a astrologia. As outras tradições do mesmo grupo seguem como estão. */
const SEM_PLANETAS: ReadonlySet<string> = new Set(['Cristianismo', 'Católica popular', 'Sacramentais', 'Unção dos enfermos', 'Imposição das mãos', 'Jejum', 'Hesicasmo', 'Mística e oração contemplativa', 'Via-sacra, adoração, romaria', 'Pentecostal e carismática', 'Santos dos Últimos Dias (mórmons)']);
/** Some só o que nenhum dos caminhos usa. Um caminho criado pela pessoa conta como quem usa. */
export const comPlanetas = (caminhos: readonly MeuCaminho[]) => !caminhos.length || caminhos.some(caminho => !SEM_PLANETAS.has(doCatalogo(caminho)?.nome ?? ''));

// ---------- a palavra ----------
export const verboDe = (caminho: MeuCaminho | undefined) => (caminho?.verbo ?? verboDoCaminho(caminho?.catalogo)).trim().toLowerCase();
const PADRAO = 'consagrar', maiuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);
const IRREGULARES: Readonly<Record<string, readonly [string, string]>> = { fazer: ['feito', 'fez'], abrir: ['aberto', 'abriu'], pôr: ['posto', 'pôs'], cobrir: ['coberto', 'cobriu'] };
export interface Palavras { /** abençoar */ verbo: string; /** Abençoar */ Verbo: string; /** abençoado */ feito: string; /** abençoou */ fez: string }
/** A pessoa escreve o verbo que quiser. Se não der para dizer no passado com segurança, o passado fica com "consagrar". */
export function palavrasDe(verbo: string): Palavras {
  const partes = verbo.match(/^(\p{L}{2,})([aei])r$/u), [feito, fez] = IRREGULARES[verbo] ?? (partes ? [`${partes[1]}${partes[2] === 'a' ? 'a' : 'i'}do`, `${partes[1]}${partes[2] === 'a' ? 'ou' : partes[2] === 'e' ? 'eu' : 'iu'}`] : ['consagrado', 'consagrou']);
  return { verbo, Verbo: maiuscula(verbo), feito, fez };
}
/** A palavra que serve a todos os caminhos à vista; se cada um diz de um jeito, nenhuma. */
export function palavraComum(caminhos: readonly MeuCaminho[]): Palavras | null { const verbos = new Set(caminhos.map(verboDe)); return verbos.size > 1 ? null : palavrasDe([...verbos][0] ?? PADRAO); }
export const botaoDeConsagrar = (caminhos: readonly MeuCaminho[]) => { const palavra = palavraComum(caminhos); return palavra ? `${palavra.Verbo} um objeto` : 'Novo objeto'; };
/** A palavra de um objeto: a do caminho dele; sem caminho, a de todos. */
export const palavrasDoObjeto = (caminhoId: string | undefined, caminhos: readonly MeuCaminho[]): Palavras => { const dele = caminhos.find(caminho => caminho.id && caminho.id === caminhoId); return dele ? palavrasDe(verboDe(dele)) : palavraComum(caminhos) ?? palavrasDe(PADRAO); };
/** Quem abençoa ou benze começa pela oração, não pelos quatro elementos. */
export const comecaPelaBencao = (caminho: MeuCaminho | undefined) => ['crista', 'popular'].includes(grupoDe(caminho) ?? '');
