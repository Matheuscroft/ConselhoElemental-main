/** O fundo de cada passo do ritual em tela cheia (ADR-031, seção 2). É só cenário: não diz o elemento do passo nem mexe em pontos. Puro. */
import type { Passo, TipoDePasso } from './tipos';

export type CenaId = 'vela' | 'agua' | 'terra' | 'ar' | 'lua' | 'estrelas' | 'fecho';
export interface Cena { id: CenaId; /** "Apague a vela": a chama se vai e fica a fumaça. */ apagada?: true }

const DO_ELEMENTO = { fogo: 'vela', agua: 'agua', terra: 'terra', ar: 'ar' } as const;
const DO_TIPO: Readonly<Record<TipoDePasso, CenaId>> = {
  gesto: 'terra', movimento: 'terra', respiracao: 'ar', meditacao: 'estrelas', visualizacao: 'estrelas', mudra: 'estrelas', silencio: 'estrelas', palavra: 'vela', canto: 'vela', escrita: 'vela', oferenda: 'vela',
};
/** O que o passo diz vale mais que o tipo dele. A ordem decide quando há mais de uma palavra. */
const PALAVRAS: readonly (readonly [RegExp, CenaId])[] = [
  [/\b(vela|velas|chama|fogo|fogueira|lamparina)\b/, 'vela'], [/\b(lua|luar)\b/, 'lua'], [/\b(agua|aguas|banho|mar|rio|chuva|cachoeira)\b/, 'agua'],
  [/\b(ar|vento|incenso|fumaca|janela|janelas|defumador|respire)\b/, 'ar'], [/\b(chao|terra|pedra|arvore|erva|ervas|planta|flor|folha)\b/, 'terra'], [/\b(ceu|estrela|estrelas)\b/, 'estrelas'],
];
const simples = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function cenaDoPasso(passo: Pick<Passo, 'tipo' | 'texto' | 'elemento'>): Cena {
  const texto = simples(passo.texto), id = passo.elemento ? DO_ELEMENTO[passo.elemento] : PALAVRAS.find(([palavra]) => palavra.test(texto))?.[1] ?? DO_TIPO[passo.tipo];
  return id === 'vela' && /\b(apague|apagar)\b/.test(texto) ? { id, apagada: true } : { id };
}

/** As cenas por onde o ritual passou, sem repetir: são as luzes que se juntam no fecho. */
export const luzesDoRitual = (passos: readonly Pick<Passo, 'tipo' | 'texto' | 'elemento'>[]) => [...new Set(passos.map(passo => cenaDoPasso(passo).id))];

/** Onde a Lua está na volta dela, de 0 (nova) a 1, pela média. Chega para desenhar; as datas do app saem de `ciclo-lunar.ts`. */
export const voltaDaLua = (quando: number) => (((quando - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853) % 1 + 1) % 1;

/** O que se escreveu nos passos, pronto para a nota do diário. */
export const escritosNaNota = (passos: readonly Pick<Passo, 'id'>[], escritos: Readonly<Record<string, string>>) => passos.map(passo => escritos[passo.id]?.trim()).filter(Boolean).join('\n\n');

/** Um passo que fala da frase ou do papel mostra o que foi escrito antes; um que fala do símbolo, o desenho. */
export const lembraAFrase = (texto: string) => /\b(frase|papel|leia)\b/.test(simples(texto));
export const lembraODesenho = (texto: string) => /\b(simbolo|sigilo|desenho|selo)\b/.test(simples(texto));
export const pedeDesenho = (texto: string) => /\b(desenhe|desenho|simbolo|sigilo)\b/.test(simples(texto));
