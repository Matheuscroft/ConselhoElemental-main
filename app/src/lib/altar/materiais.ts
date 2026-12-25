/**
 * Os materiais do Altar (ADR-031, seção 15): uma lista só para feitiços, rituais, cerimônias e a mesa. Um material é o `id` do
 * catálogo ou o que a pessoa escreveu. O que ela tem em casa fica em `altarItens` (`material`). Não paga nada. Puro.
 */
import type { ItemDoAltar, Material } from './tipos';

export type GrupoDeMaterial = 'mesa' | 'palavra' | 'pedras' | 'ervas';
export const GRUPOS_DE_MATERIAL: readonly { id: GrupoDeMaterial; nome: string }[] = [{ id: 'mesa', nome: 'Da mesa' }, { id: 'palavra', nome: 'Papel, fio e pequenas coisas' }, { id: 'pedras', nome: 'Pedras' }, { id: 'ervas', nome: 'Ervas' }];
export interface ItemDoCatalogo { id: string; nome: string; grupo: GrupoDeMaterial; desenho: string }

const daMesa = (grupo: GrupoDeMaterial, itens: readonly (readonly [string, string, string?])[]): ItemDoCatalogo[] => itens.map(([id, nome, desenho = id]) => ({ id, nome, grupo, desenho: `/altar/${desenho}.webp` }));
/** Os nomes são os do Compêndio (um teste confere); os textos dele ficam lá, para não pesar aqui. */
const PEDRAS: readonly (readonly [string, string])[] = [
  ['agata', 'Ágata'], ['ambar', 'Âmbar'], ['ametista', 'Ametista'], ['azeviche', 'Azeviche'], ['berilo', 'Berilo'], ['citrino', 'Citrino'], ['coral', 'Coral'], ['cornalina', 'Cornalina'], ['cristal-de-rocha', 'Cristal de rocha'],
  ['diamante', 'Diamante'], ['esmeralda', 'Esmeralda'], ['granada', 'Granada'], ['heliotropio-pedra-de-sangue', 'Heliotrópio (pedra-de-sangue)'], ['hematita', 'Hematita'], ['jade', 'Jade'], ['jaspe', 'Jaspe'], ['lapis-lazuli', 'Lápis-lazúli'],
  ['magnetita-pedra-ima', 'Magnetita (pedra-ímã)'], ['malaquita', 'Malaquita'], ['obsidiana', 'Obsidiana'], ['olho-de-gato', 'Olho de gato'], ['olho-de-tigre', 'Olho de tigre'], ['onix', 'Ônix'], ['opala', 'Opala'], ['pedra-da-lua', 'Pedra da lua'],
  ['perola', 'Pérola'], ['pirita', 'Pirita'], ['quartzo-rosa', 'Quartzo rosa'], ['rubi', 'Rubi'], ['safira', 'Safira'], ['selenita', 'Selenita'], ['serpentina', 'Serpentina'], ['shungita', 'Shungita'], ['topazio', 'Topázio'],
  ['turmalina-negra', 'Turmalina negra'], ['turquesa', 'Turquesa'],
];
const ERVAS: readonly (readonly [string, string])[] = [
  ['alecrim', 'Alecrim'], ['alho', 'Alho'], ['aroeira-vermelha', 'Aroeira-vermelha'], ['arruda', 'Arruda'], ['artemisia', 'Artemísia'], ['comigo-ninguem-pode', 'Comigo-ninguém-pode'], ['erva-de-sao-joao', 'Erva-de-são-joão'],
  ['espada-de-sao-jorge', 'Espada-de-são-jorge'], ['guine', 'Guiné'], ['lavanda', 'Lavanda'], ['losna', 'Losna'], ['louro', 'Louro'], ['manjericao', 'Manjericão'], ['mirra', 'Mirra'], ['olibano', 'Olíbano'], ['palo-santo', 'Palo santo'],
  ['sabugueiro', 'Sabugueiro'], ['salvia', 'Sálvia'], ['salvia-branca', 'Sálvia branca'], ['verbena', 'Verbena'], ['visco', 'Visco'],
];
/** Venenosos ou perigosos de manusear: são história no Compêndio, nunca material. O sal já está entre os da mesa. */
export const SO_NO_COMPENDIO: readonly string[] = ['cinabrio', 'galena', 'realgar-e-orpimento', 'sal-halita', 'beladona', 'estramonio-trombeteira', 'mandragora'];

export const MATERIAIS: readonly ItemDoCatalogo[] = [
  ...daMesa('mesa', [['vela', 'Vela'], ['vela-colorida', 'Vela colorida', 'vela-votiva'], ['incenso', 'Incenso'], ['agua', 'Copo de água', 'calice'], ['terra', 'Vaso com terra'], ['sal', 'Sal'], ['flores', 'Flores'], ['oleo', 'Óleo'], ['sino', 'Sino', 'instrumento'], ['imagem', 'Imagem']]),
  ...daMesa('palavra', [['papel', 'Papel e caneta'], ['fita', 'Fita ou linha'], ['saquinho', 'Saquinho de pano', 'patua'], ['pote', 'Pote com tampa'], ['espelho', 'Espelho'], ['chave', 'Chave'], ['moeda', 'Moeda'], ['caixa', 'Caixinha', 'outro'], ['baralho', 'Baralho'], ['terco', 'Terço ou japamala']]),
  ...PEDRAS.map(([id, nome]): ItemDoCatalogo => ({ id, nome, grupo: 'pedras', desenho: `/compendio/pedras/${id}.webp` })),
  ...ERVAS.map(([id, nome]): ItemDoCatalogo => ({ id, nome, grupo: 'ervas', desenho: `/compendio/ervas/${id}.webp` })),
];
const PELO_ID = new Map(MATERIAIS.map(item => [item.id, item]));
export const doCatalogo = (material: string) => PELO_ID.get(material);
/** Uma pedra ou erva do Compêndio que também se usa. As perigosas ficam só na leitura. */
export const ehMaterial = (id: string) => PELO_ID.has(id) && !SO_NO_COMPENDIO.includes(id);
/** O que a pessoa escreveu e o app não conhece aparece como uma caixinha. */
export const desenhoDoMaterial = (material: string) => PELO_ID.get(material)?.desenho ?? '/altar/outro.webp';
export const nomeDoMaterial = (material: string) => PELO_ID.get(material)?.nome ?? material;

const simples = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const buscarMateriais = (busca: string) => { const alvo = simples(busca); return alvo ? MATERIAIS.filter(item => simples(item.nome).includes(alvo)) : []; };
/** O que a pessoa escreve vira o do catálogo quando é o mesmo nome: "alecrim" e "Alecrim" são um só. */
export function lerMaterial(texto: string): string { const alvo = simples(texto); return MATERIAIS.find(item => simples(item.nome) === alvo || item.id === texto)?.id ?? texto.trim().replace(/\s+/g, ' '); }
export const MATERIAIS_POR_RITUAL = 12, LETRAS_DO_MATERIAL = 60;
/** Sem vazio, sem repetido e dentro do limite. */
export const limparMateriais = (materiais: readonly string[] = []): string[] | undefined => {
  const vistos = new Map(materiais.map(lerMaterial).filter(Boolean).map(item => [simples(item), item.slice(0, LETRAS_DO_MATERIAL)]));
  return vistos.size ? [...vistos.values()].slice(0, MATERIAIS_POR_RITUAL) : undefined;
};

export const idDoMaterial = (material: string) => `material:${simples(lerMaterial(material))}`;
export const materiaisDe = (itens: readonly ItemDoAltar[]) => itens.filter((item): item is Material => item.kind === 'material');
/** Água ninguém precisa anotar. */
export const SEMPRE_TEM = 'agua';
export const temEmCasa = (itens: readonly ItemDoAltar[]): ReadonlySet<string> => new Set([SEMPRE_TEM, ...materiaisDe(itens).map(item => item.material)]);
export const oQueFalta = (materiais: readonly string[] = [], tem: ReadonlySet<string>) => materiais.filter(material => !tem.has(material));
