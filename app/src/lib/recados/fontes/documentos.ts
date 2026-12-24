/** Recado dos Documentos (ADR-033): na antecedência que a pessoa escolheu, um cartão só, sem dizer qual documento, de quem ou o número. Puro. */
import { ROTA_DOS_DOCUMENTOS, documentosAAvisar } from '@/lib/documentos/regras';
import { chaveDoDia, diasEntre, quando, somarDias, type FonteDeRecados } from './comum';

export const recadosDosDocumentos: FonteDeRecados = (estado, agora) => {
  const hoje = chaveDoDia(agora), itens = documentosAAvisar(estado.listasItens ?? [], hoje);
  if (!itens.length) return [];
  const { vence } = itens[0].documento, passou = vence < hoje;
  return [{
    id: `documentos:vence:${itens.map(item => `${item.id}@${item.documento.vence}`).join(',')}`, modulo: 'documentos', tipo: 'atencao', peso: passou ? 15 : 8,
    titulo: itens.length > 1 ? `${itens.length} documentos para renovar` : passou ? 'Um documento venceu' : `Um documento vence ${quando(diasEntre(hoje, vence))}`,
    // Antes do dia, volta quando vencer; depois, uma vez por mês.
    acao: { rotulo: 'Ver os documentos', rota: ROTA_DOS_DOCUMENTOS }, dispensar: passou ? { dias: 30 } : { ate: somarDias(vence, 1) }, maisTarde: { dias: 7 },
  }];
};
