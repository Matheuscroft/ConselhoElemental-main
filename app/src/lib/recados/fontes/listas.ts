/**
 * Recado das Listas (ADR-023 e ADR-028): a devolução combinada que está chegando ou que passou do dia, num cartão só. Mercado e desejos
 * não mandam recado. O documento pessoal perto de vencer vai à parte, na antecedência que a pessoa escolheu. Quem está guardado no Laços não tem o nome mostrado. Puro.
 */
import { pessoasDe } from '@/lib/lacos/tipos';
import { documentosAAvisar } from '@/lib/listas/documentos';
import { comQuemEsta, emAberto } from '@/lib/listas/emprestados';
import { chaveDoDia, nomesCurtos, quando, diasEntre, somarDias, type FonteDeRecados } from './comum';

/** Quantos dias antes do combinado o recado aparece. */
export const AVISA_ANTES = 2;

const dosDocumentos: FonteDeRecados = (estado, agora, { nomes }) => {
  const hoje = chaveDoDia(agora), itens = documentosAAvisar(estado.listasItens ?? [], hoje);
  if (!itens.length) return [];
  const [primeiro] = itens, um = itens.length === 1, { vence } = primeiro.documento, passou = vence < hoje;
  return [{
    id: `listas:documento:${itens.map(item => `${item.id}@${item.documento.vence}`).join(',')}`, modulo: 'listas', tipo: 'atencao', peso: passou ? 15 : 8,
    titulo: !um ? `${itens.length} documentos para renovar` : passou ? 'Um documento venceu' : `Um documento vence ${quando(diasEntre(hoje, vence))}`,
    ...(nomes ? { apoio: nomesCurtos(itens.map(item => item.nome)) } : {}),
    // Antes do dia, volta quando vencer; depois, uma vez por mês.
    acao: { rotulo: 'Ver os documentos', rota: '/listas?aba=vencer' }, dispensar: passou ? { dias: 30 } : { ate: somarDias(vence, 1) }, maisTarde: { dias: 7 },
  }];
};

export const recadosDasListas: FonteDeRecados = (estado, agora, opcoes) => [...dosEmprestados(estado, agora, opcoes), ...dosDocumentos(estado, agora, opcoes)];

const dosEmprestados: FonteDeRecados = (estado, agora, { nomes }) => {
  const hoje = chaveDoDia(agora), limite = somarDias(hoje, AVISA_ANTES);
  const itens = emAberto(estado.listasItens ?? []).filter(item => item.ate && item.ate <= limite);
  if (!itens.length) return [];
  const [primeiro] = itens, um = itens.length === 1, seguinte = itens.find(item => item.ate! > hoje);
  const guardada = pessoasDe(estado.lacosItens).some(pessoa => pessoa.id === primeiro.pessoaId && pessoa.guardada);
  const apoio = !um ? (nomes ? nomesCurtos(itens.map(item => item.nome)) : undefined)
    : !nomes ? (primeiro.sentido === 'peguei' ? 'Algo que você pegou emprestado' : 'Algo que você emprestou')
      : guardada ? primeiro.nome : `${primeiro.nome}, ${primeiro.sentido === 'peguei' ? 'de' : 'com'} ${comQuemEsta(primeiro, estado.lacosItens)}`;
  return [{
    id: `listas:devolver:${itens.map(item => `${item.id}@${item.ate}`).join(',')}`, modulo: 'listas', tipo: 'atencao', peso: primeiro.ate! <= hoje ? 15 : 10,
    titulo: !um ? `${itens.length} devoluções combinadas` : primeiro.ate! < hoje ? 'Uma devolução passou do dia' : `Devolução combinada ${quando(diasEntre(hoje, primeiro.ate!))}`,
    ...(apoio ? { apoio } : {}),
    // Dispensado antes da hora, volta no dia combinado; depois dele, só numa semana.
    acao: { rotulo: 'Ver os emprestados', rota: '/listas?aba=outras&ver=emprestados' }, dispensar: seguinte ? { ate: seguinte.ate! } : { dias: 7 }, maisTarde: { dias: 1 },
  }];
};
