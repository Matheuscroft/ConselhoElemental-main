/**
 * Afinidade e títulos (ADR-031, fase 7). O mapa sugere uma tendência, nunca uma chance; ao lado, o que a pessoa de fato pratica. Não se
 * soma aos pontos. Títulos não são classes: vêm dos caminhos que a pessoa escolheu, pode haver vários, e não trancam nem pagam nada.
 * "Xamã", "pajé" e cargos de terreiro não entram: esses se recebem de uma comunidade. Textos em rascunho. Puro.
 */
import type { ElementId } from '@/types';
import { CAMINHOS } from './caminhos';
import type { Caminho, RegistroDoAltar } from './tipos';

export const TENDENCIAS: Readonly<Record<ElementId, string>> = {
  agua: 'sonho, intuição e imagem com emoção podem vir fácil',
  fogo: 'vontade, chama e gesto podem chamar mais que o silêncio',
  ar: 'palavra, respiração e estudo podem ser a porta',
  terra: 'o que se toca pode convencer mais: erva, pedra, comida, corpo. Duvidar também é um jeito de praticar',
};
const ORDEM: readonly ElementId[] = ['agua', 'fogo', 'ar', 'terra'];
/** Os que mais aparecem. Se todos empatam, nenhum. */
const maiores = (valor: (id: ElementId) => number): ElementId[] => {
  const maior = Math.max(...ORDEM.map(valor)), lista = ORDEM.filter(id => valor(id) === maior);
  return maior > 0 && lista.length < ORDEM.length ? lista : [];
};
export const tendenciaDoMapa = (elementos: Readonly<Record<ElementId, number>>) => maiores(id => elementos[id]);

export const FEITOS_PARA_LER = 5;
/** Magia é Água, então a Água sozinha só conta quando a prática não foi sobre outro elemento. */
export function elementosPraticados(registros: readonly RegistroDoAltar[]): ElementId[] {
  const feitos = registros.flatMap(item => item.kind === 'feito' && !item.apagado ? [item.elementos.length > 1 ? item.elementos.filter(id => id !== 'agua') : item.elementos] : []);
  return feitos.length < FEITOS_PARA_LER ? [] : maiores(id => feitos.filter(elementos => elementos.includes(id)).length);
}

export interface Titulo { id: string; masculino: string; feminino: string; caminhos: readonly string[] }
export const TITULOS: readonly Titulo[] = [
  { id: 'bruxaria', masculino: 'Bruxo', feminino: 'Bruxa', caminhos: ['Wicca', 'Bruxaria tradicional', 'Bruxaria verde', 'Bruxaria de cozinha', 'Bruxaria lunar', 'Bruxaria do mar', 'Bruxaria de cristais', 'Bruxaria hedge (da cerca)', 'Bruxaria eclética', 'Stregheria', 'Wicca diânica, Feri e Reclaiming'] },
  { id: 'feiticaria', masculino: 'Feiticeiro', feminino: 'Feiticeira', caminhos: ['Feitiçaria', 'Magia do caos', 'Sigilos', 'Servidores'] },
  { id: 'alquimia', masculino: 'Alquimista', feminino: 'Alquimista', caminhos: ['Alquimia ocidental', 'Tábua de Esmeralda', 'Paracelsismo', 'Alquimia interna (neidan)'] },
  { id: 'cerimonial', masculino: 'Cerimonialista', feminino: 'Cerimonialista', caminhos: ['Magia cerimonial', 'Magia salomônica', 'Abramelin', 'Magia enoquiana', 'Magia planetária', 'Cabala hermética', 'Golden Dawn', 'Thelema', 'Teurgia'] },
  { id: 'benzimento', masculino: 'Benzedor', feminino: 'Benzedeira', caminhos: ['Benzimento'] },
  { id: 'mistica', masculino: 'Místico', feminino: 'Mística', caminhos: ['Mística e oração contemplativa', 'Hesicasmo', 'Gnosticismo'] },
  { id: 'druidismo', masculino: 'Druida', feminino: 'Druidesa', caminhos: ['Druidismo moderno'] },
  { id: 'tecnomagia', masculino: 'Tecnomago', feminino: 'Tecnomaga', caminhos: ['Tecnomagia e tecnopaganismo'] },
];
const ORACULISTA: Titulo = { id: 'oraculo', masculino: 'Oraculista', feminino: 'Oraculista', caminhos: [] };

/** A forma é a do mago que a pessoa criou; sem ele, as duas. */
export function titulosDe(caminhos: readonly Pick<Caminho, 'catalogo'>[], temLeituraNoOraculo: boolean, forma?: 'masculino' | 'feminino'): string[] {
  const nomes = new Set(caminhos.map(caminho => CAMINHOS.find(item => item.id === caminho.catalogo)?.nome));
  return [...TITULOS.filter(titulo => titulo.caminhos.some(nome => nomes.has(nome))), ...(temLeituraNoOraculo ? [ORACULISTA] : [])]
    .map(titulo => forma ? titulo[forma] : titulo.masculino === titulo.feminino ? titulo.masculino : `${titulo.feminino} ou ${titulo.masculino.toLowerCase()}`);
}
