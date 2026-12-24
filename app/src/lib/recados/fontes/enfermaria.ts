/**
 * Recados da Enfermaria (ADR-023; ADR-020; ADR-027): o atendimento de hoje ou de amanhã, o que espera a resposta "fui?", o que está
 * para marcar e perto do prazo, e o cuidado da boca que passou do dia. Sempre genérico, com qualquer valor da chave de nomes: nunca o problema, a parte do corpo, a especialidade, o profissional, o local nem o título.
 * Só lê as regras do módulo (`proximos`, `esperandoResposta`, `aMarcarPerto`); não pontua. Puro.
 */
import { moraNaBoca } from '@/lib/espelho/catalogo';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import { aMarcarPerto, esperandoResposta, proximos, type EstadoDaEnfermaria } from '@/lib/enfermaria/regras';
import { cicloDoAlinhador, estaLigado, relogioDoAlinhador } from '@/lib/enfermaria/rotina-da-boca';
import type { TipoDeAtendimento } from '@/lib/enfermaria/tipos';
import { dosesAAvisar } from '@/lib/enfermaria/vacinas';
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
  const alinhador = cicloDoAlinhador(estado.habits);
  if (!registros.length && !escova && !alinhador) return [];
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

  // O que ficou para marcar, na mesma conta do início do módulo: de 14 dias antes do prazo em diante. O título cabe numa linha do
  // celular; o prazo vai no apoio.
  const marcar = aMarcarPerto(enfermaria, hoje);
  if (marcar.length) {
    const [primeiro] = marcar, vencidos = marcar.filter(item => item.emDias! < 0).length;
    recados.push({
      id: `enfermaria:marcar:${marcar.map(item => `${item.atendimento.id}@${item.atendimento.prazo}`).join(',')}`, modulo: 'enfermaria', tipo: 'atencao', peso: 15,
      titulo: marcar.length === 1 ? `${maiuscula(umDe(primeiro.atendimento.tipo))} para marcar` : `${marcar.length} atendimentos para marcar`,
      apoio: !vencidos ? 'O prazo está chegando' : vencidos === marcar.length ? 'O prazo já passou' : vencidos === 1 ? 'Um já passou do prazo' : `${vencidos} já passaram do prazo`, acao: ENFERMARIA, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
    });
  }

  // A próxima dose de uma vacina, na data que a pessoa anotou. Genérico: nem diz que é vacina.
  const doses = dosesAAvisar(registros, hoje);
  if (doses.length) recados.push({
    id: `enfermaria:dose:${doses.map(dose => `${dose.id}@${dose.proxima}`).join(',')}`, modulo: 'enfermaria', tipo: 'atencao', peso: 12,
    titulo: doses.length === 1 ? 'Um cuidado de saúde na agenda' : `${doses.length} cuidados de saúde na agenda`, apoio: doses[0].proxima! < hoje ? 'Já passou do dia' : 'O dia está chegando',
    acao: { rotulo: 'Ver na Enfermaria', rota: '/enfermaria?aba=papeis' }, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
  });

  // Os cuidados da boca que contam da última vez (ADR-027): a troca da escova, guardada no Espelho, e a do alinhador, que pode ter o
  // primeiro dia escolhido pela pessoa. Genérico como os outros: não diz o que é.
  const daEscova = escova && relogioDaManutencao(escova, diasDoCiclo(estado.habits, escova.id), hoje);
  const doAlinhador = alinhador && estaLigado(alinhador, hoje) ? relogioDoAlinhador(alinhador, hoje) : undefined;
  const passados = [
    ...(escova && daEscova?.haDias != null ? [{ id: escova.id, relogio: daEscova }] : []),
    ...(alinhador && doAlinhador ? [{ id: alinhador.id, relogio: doAlinhador }] : []),
  ].flatMap(({ id, relogio }) => relogio.emDias !== null && relogio.emDias < 0 ? [{ id: `${id}@${relogio.proximo}`, atraso: -relogio.emDias }] : []);
  if (passados.length) recados.push({
    id: `enfermaria:cuidado:${passados.map(item => item.id).join(',')}`, modulo: 'enfermaria', tipo: 'convite', peso: Math.min(Math.max(...passados.map(item => item.atraso)), 30) / 5,
    titulo: passados.length === 1 ? 'Um cuidado da sua rotina' : `${passados.length} cuidados da sua rotina`, apoio: passados.length === 1 ? 'Já passou do prazo' : 'Já passaram do prazo',
    acao: { rotulo: passados.length === 1 ? 'Ver o cuidado' : 'Ver os cuidados', rota: '/enfermaria/boca' }, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
  });
  return recados;
};
