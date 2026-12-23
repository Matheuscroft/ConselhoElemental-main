/**
 * Recados da Enfermaria (ADR-023; ADR-020): o atendimento de hoje ou de amanhã e o que espera a resposta "fui?". Sempre genérico,
 * com qualquer valor da chave de nomes: nunca o problema, a parte do corpo, a especialidade, o profissional, o local nem o título.
 * Só lê as regras do módulo (`proximos`, `esperandoResposta`); não pontua. Puro.
 */
import { moraNaBoca } from '@/lib/espelho/catalogo';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import { esperandoResposta, proximos, type EstadoDaEnfermaria } from '@/lib/enfermaria/regras';
import type { TipoDeAtendimento } from '@/lib/enfermaria/tipos';
import type { Recado } from '../tipos';
import { chaveDoDia, somarDias, type FonteDeRecados } from './comum';

const ENFERMARIA = { rotulo: 'Abrir a Enfermaria', rota: '/enfermaria' };
/** O tipo pode ir para o texto; procedimento, cirurgia e pronto atendimento viram "um atendimento". */
const UM: Partial<Record<TipoDeAtendimento, string>> = { consulta: 'uma consulta', retorno: 'um retorno', exame: 'um exame', sessao: 'uma sessão' };
const umDe = (tipo: TipoDeAtendimento) => UM[tipo] ?? 'um atendimento';
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export const recadosDaEnfermaria: FonteDeRecados = (estado, agora) => {
  const registros = estado.saudeRegistros ?? [];
  const escova = (estado.espelhoItens ?? []).flatMap(item => item.kind === 'manutencao' && !item.arquivado && moraNaBoca(item) ? [item] : [])[0];
  if (!registros.length && !escova) return [];
  const enfermaria: EstadoDaEnfermaria = {
    itens: estado.saudeItens ?? [], registros,
    tasks: estado.tasks as unknown as EstadoDaEnfermaria['tasks'], habits: estado.habits as unknown as EstadoDaEnfermaria['habits'],
  };
  const hoje = chaveDoDia(agora), amanha = somarDias(hoje, 1), recados: Recado[] = [];

  const vindo = proximos(enfermaria, hoje).filter(item => item.dia === hoje || item.dia === amanha);
  if (vindo.length) {
    const [primeiro] = vindo, ehHoje = primeiro.dia === hoje;
    const hora = primeiro.hora ? ` às ${primeiro.hora}` : '';
    recados.push({
      id: `enfermaria:vindo:${vindo.map(item => `${item.atendimento.id}@${item.dia}`).join(',')}`, modulo: 'enfermaria', tipo: 'atencao', peso: ehHoje ? 60 : 45,
      titulo: vindo.length > 1 ? `${vindo.length} atendimentos ${ehHoje ? 'entre hoje e amanhã' : 'amanhã'}` : `Você tem ${umDe(primeiro.atendimento.tipo)} ${ehHoje ? 'hoje' : 'amanhã'}${hora}`,
      apoio: 'Os detalhes estão na Enfermaria', acao: ENFERMARIA, dispensar: { ate: somarDias(vindo.at(-1)!.dia, 1) }, maisTarde: { horas: 3 },
    });
  }

  const resposta = esperandoResposta(enfermaria, hoje);
  if (resposta.length) recados.push({
    id: `enfermaria:foi:${resposta.map(item => `${item.atendimento.id}@${item.dia}`).join(',')}`, modulo: 'enfermaria', tipo: 'convite', peso: 20,
    titulo: resposta.length === 1 ? `${maiuscula(umDe(resposta[0].atendimento.tipo))} passou: você foi?` : `${resposta.length} atendimentos esperam a resposta "fui?"`,
    acao: { rotulo: 'Responder', rota: '/enfermaria' }, dispensar: { dias: 2 }, maisTarde: { horas: 4 },
  });

  // A troca da escova é guardada no Espelho e mostrada na Boca (ADR-027). Genérico como os outros: não diz o que é.
  const relogio = escova && relogioDaManutencao(escova, diasDoCiclo(estado.habits, escova.id), hoje);
  if (escova && relogio?.haDias != null && relogio.emDias !== null && relogio.emDias < 0) recados.push({
    id: `enfermaria:cuidado:${escova.id}@${relogio.proximo}`, modulo: 'enfermaria', tipo: 'convite', peso: Math.min(-relogio.emDias, 30) / 5,
    titulo: 'Um cuidado da sua rotina passou do prazo', acao: { rotulo: 'Ver o cuidado', rota: '/enfermaria/boca' }, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
  });
  return recados;
};
