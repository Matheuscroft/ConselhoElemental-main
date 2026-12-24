import { EMOCOES, MOTIVOS, nomeDaEnergia, degrauDe, type RegistroMare } from './registros';

export const BOM = String.fromCharCode(0xFEFF);
const nomeDaEmocao = (id: string) => EMOCOES.find(item => item.id === id)?.nome ?? id;
const nomeDoMotivo = (id: string) => MOTIVOS.find(item => item.id === id)?.nome ?? id;
const ordenar = (registros: readonly RegistroMare[]) => [...registros].sort((a, b) => a.registradoEm.localeCompare(b.registradoEm));

/** Campo de CSV: aspas dobradas e, contra fórmula em planilha, um apóstrofo antes de = + - @. */
export const campoDeCsv = (texto: string) => {
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[",\n\r;]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

export interface OpcoesDeExportacao { incluirNota: boolean }

/** CSV com BOM (abre certo no Excel): uma linha por registro. A nota só entra se a pessoa pedir. */
export function paraCsv(registros: readonly RegistroMare[], { incluirNota }: OpcoesDeExportacao): string {
  const cabecalho = ['dia', 'registrado_em', 'agrado', 'agrado_nome', 'energia', 'energia_nome', 'emocoes', 'motivos', ...(incluirNota ? ['nota'] : [])];
  const linhas = ordenar(registros).map(item => [
    item.dia, item.registradoEm, String(item.valor), degrauDe(item.valor).nome,
    item.energia === null || item.energia === undefined ? '' : String(item.energia), item.energia === null || item.energia === undefined ? '' : nomeDaEnergia(item.energia),
    item.emocoes.map(nomeDaEmocao).join(' | '), item.motivos.map(nomeDoMotivo).join(' | '), ...(incluirNota ? [item.nota ?? ''] : []),
  ].map(campoDeCsv).join(','));
  return `${BOM}${[cabecalho.join(','), ...linhas].join('\r\n')}\r\n`;
}

/** JSON com os ids do catálogo (estáveis) e os nomes, para ler sem o app. */
export function paraJson(registros: readonly RegistroMare[], { incluirNota }: OpcoesDeExportacao, agora = new Date()): string {
  return JSON.stringify({
    origem: 'Conselho Elemental · Maré', exportadoEm: agora.toISOString(), registros: ordenar(registros).map(item => ({
      dia: item.dia, registradoEm: item.registradoEm, agrado: item.valor, energia: item.energia ?? null,
      emocoes: item.emocoes.map(id => ({ id, nome: nomeDaEmocao(id) })), motivos: item.motivos.map(id => ({ id, nome: nomeDoMotivo(id) })),
      ...(incluirNota && item.nota ? { nota: item.nota } : {}),
    })),
  }, null, 2);
}

/** Baixa um texto como arquivo, só por ação da pessoa. */
export function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: `${tipo};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url; link.download = nome; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
