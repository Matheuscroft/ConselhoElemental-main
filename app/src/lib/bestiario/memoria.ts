/**
 * As fotos e a linha do tempo de um bicho (ADR-030, fases 2 e 3). A linha do tempo não guarda nada: junta o que já está na ficha, na
 * saúde, nas fotos e nas lembranças do Laços. A rotina e os cuidados que se repetem ficam de fora, para sobrar a história. Puro.
 */
import { TIPOS_DE_MOMENTO, type DataAnual, type Momento } from '../lacos/tipos';
import { consultasDe, pesoFalado, pesosDe, vacinasDe } from './saude';
import type { Bicho, FotoGuardada, RegistroDoBestiario } from './tipos';

/** As fotos de um bicho (ou as páginas da carteirinha), da mais antiga à mais nova. */
export const fotosDoBicho = (registros: readonly RegistroDoBestiario[], bichoId: string, de: FotoGuardada['de']): FotoGuardada[] =>
  registros.filter((item): item is FotoGuardada => item.kind === 'foto' && item.paiId === bichoId && item.de === de).sort((a, b) => a.dia.localeCompare(b.dia));
export const retratoDoBicho = (registros: readonly RegistroDoBestiario[], bichoId: string): string | undefined => fotosDoBicho(registros, bichoId, 'bicho').at(-1)?.foto;
/** Os arquivos guardados, de um bicho ou de todos: quem apaga a ficha apaga também as fotos do espaço privado. */
export const arquivosDosBichos = (registros: readonly RegistroDoBestiario[], bichoId?: string): string[] =>
  registros.flatMap(item => item.kind === 'foto' && (!bichoId || item.paiId === bichoId) ? [item.foto] : []);

export interface Lembranca {
  id: string; dia: string; titulo: string; detalhe?: string;
  /** Referência no espaço privado. */ foto?: string;
  /** A lembrança mora no Laços. */ momentoId?: string;
}

const comAno = (data: DataAnual | undefined): string | undefined => data?.ano ? `${data.ano}-${String(data.mes).padStart(2, '0')}-${String(data.dia).padStart(2, '0')}` : undefined;

/** Da mais nova à mais antiga. Só o que aconteceu: dose e consulta marcadas, e rolê combinado, não entram. */
export function linhaDoTempo(bicho: Bicho, registros: readonly RegistroDoBestiario[], momentos: readonly Momento[], hoje: string): Lembranca[] {
  const nasceu = comAno(bicho.nascimento), chegou = comAno(bicho.chegada), pesos = pesosDe(registros, bicho.id).reverse();
  const tudo: Lembranca[] = [
    ...(nasceu ? [{ id: 'nasceu', dia: nasceu, titulo: 'Nasceu' }] : []),
    ...(chegou ? [{ id: 'chegou', dia: chegou, titulo: 'Chegou em casa' }] : []),
    ...fotosDoBicho(registros, bicho.id, 'bicho').map(({ id, dia, foto, nota }) => ({ id, dia, titulo: nota ?? 'Foto', foto })),
    ...vacinasDe(registros, bicho.id).flatMap(({ id, dia, nome, nota }) => dia ? [{ id, dia, titulo: `Vacina ${nome}`, detalhe: nota }] : []),
    ...consultasDe(registros, bicho.id).filter(item => item.situacao === 'aconteceu').map(({ id, dia, motivo, nota }) => ({ id, dia, titulo: motivo, detalhe: nota })),
    // Só o primeiro peso e os que mudaram: pesar toda semana não enche a história.
    ...pesos.filter((peso, indice) => peso.gramas !== pesos[indice - 1]?.gramas).map(({ id, dia, gramas }) => ({ id, dia, titulo: `Peso: ${pesoFalado(gramas)}` })),
    ...momentos.filter(item => item.situacao === 'aconteceu' && item.pessoas.includes(bicho.id)).map(({ id, dia, titulo, tipo, lugar, nota }) => ({ id, dia, titulo: titulo || TIPOS_DE_MOMENTO[tipo], detalhe: [lugar, nota].filter(Boolean).join(' · ') || undefined, momentoId: id })),
  ];
  return tudo.filter(item => item.dia <= hoje).sort((a, b) => b.dia.localeCompare(a.dia) || Number(a.id === 'nasceu') - Number(b.id === 'nasceu') || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}
