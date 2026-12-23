/**
 * Fotos do sorriso (ADR-027, fase 3): o mesmo enquadramento a cada vez, para comparar dois dias. Só registro: não paga, não vira
 * recado, o app não analisa a imagem e não dá nota. A foto fica no espaço privado `saude`; aqui, só o caminho dela. Puro.
 */
import { fotosDoSorrisoDe, type AnguloDoSorriso, type FotoDoSorriso, type ItemDaEnfermaria } from './tipos';

/** `dica` lembra a posição, para a próxima foto sair igual. */
export const ANGULOS: ReadonlyArray<{ id: AnguloDoSorriso; nome: string; dica: string }> = [
  { id: 'sorriso', nome: 'Sorriso', dica: 'De frente, sorrindo como sempre, com a luz no rosto.' },
  { id: 'frente', nome: 'Dentes juntos', dica: 'De frente, dentes encostados e lábios bem abertos.' },
  { id: 'direita', nome: 'Lado direito', dica: 'O seu lado direito, dentes encostados e a bochecha afastada.' },
  { id: 'esquerda', nome: 'Lado esquerdo', dica: 'O seu lado esquerdo, dentes encostados e a bochecha afastada.' },
];
const diaExiste = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia) && new Date(`${dia}T12:00:00Z`).toJSON()?.slice(0, 10) === dia;
export const anguloDe = (id: AnguloDoSorriso) => ANGULOS.find(a => a.id === id)!;

/** As fotos de um ângulo, da mais antiga à mais nova. */
export const fotosDoAngulo = (itens: readonly ItemDaEnfermaria[], angulo: AnguloDoSorriso): FotoDoSorriso[] =>
  fotosDoSorrisoDe(itens).filter(f => f.sorriso === angulo).sort((a, b) => a.dia.localeCompare(b.dia) || a.criada.localeCompare(b.criada));

/** O ângulo que abre primeiro: o da foto mais nova. */
export const anguloInicial = (itens: readonly ItemDaEnfermaria[]): AnguloDoSorriso =>
  fotosDoSorrisoDe(itens).reduce<FotoDoSorriso | undefined>((nova, f) => !nova || f.criada > nova.criada ? f : nova, undefined)?.sorriso ?? 'sorriso';

export function conferirFotoDoSorriso(foto: Pick<FotoDoSorriso, 'sorriso' | 'arquivo' | 'dia'>, hoje: string): string | null {
  if (!ANGULOS.some(a => a.id === foto.sorriso)) return 'Escolha o ângulo da foto.';
  if (!foto.arquivo.startsWith('arquivo:')) return 'Falta a foto.';
  if (!diaExiste(foto.dia)) return 'Escolha o dia da foto.';
  return foto.dia > hoje ? 'O dia da foto não pode ser no futuro.' : null;
}

export const arquivosDoSorriso = (itens: readonly ItemDaEnfermaria[]) => fotosDoSorrisoDe(itens).map(f => f.arquivo);
