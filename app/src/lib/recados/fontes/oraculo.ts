/**
 * Recados do Oráculo (ADR-023; ADR-014): a tiragem da Lua nova ou cheia nos dias dela, a carta do dia ainda não tirada (para quem
 * costuma tirar) e o baralho sem cuidado há tempo. Nunca a pergunta, a carta, a anotação ou a nota do cuidado. Não pontua. Puro.
 */
import { SearchMoonPhase } from 'astronomy-engine';
import { tiragemDaLuaEm } from '@/lib/oraculo/lua';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, somarDias, type FonteDeRecados } from './comum';

/** A carta do dia vira recado para quem tirou em tantos dos últimos 7 dias. */
export const CARTA_DO_DIA_HABITO = 3;
/** O cuidado do baralho: só para quem já registrou um, leu nos últimos 14 dias e está sem cuidado há tanto. */
export const CUIDADO_DIAS = 60;
export const LEU_HA_DIAS = 14;

const ORACULO = { rotulo: 'Abrir o Oráculo', rota: '/oraculo' };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const recadosDoOraculo: FonteDeRecados = (estado, agora) => {
  const leituras = estado.leiturasDoOraculo ?? [];
  if (!leituras.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];

  // A tiragem da Lua: nos dias dela, se ainda não foi feita nesta lunação. O id é o dia exato da fase, para não voltar amanhã.
  const tiragem = tiragemDaLuaEm(agora);
  if (tiragem) {
    // A janela da tiragem vai uns dois dias para cada lado da fase: a busca começa três dias antes.
    const fase = SearchMoonPhase(tiragem === 'lua-cheia' ? 180 : 0, new Date(agora.getTime() - 3 * 86_400_000), 6);
    const diaDaFase = fase ? chaveDoDia(fase.date) : hoje;
    const feita = leituras.some(leitura => leitura.tiragem.id === tiragem && Math.abs(diasEntre(leitura.dia, diaDaFase)) <= 3);
    if (!feita) recados.push({
      id: `oraculo:lua:${tiragem}:${diaDaFase}`, modulo: 'oraculo', tipo: 'convite', peso: 10,
      titulo: `A tiragem da Lua ${tiragem === 'lua-cheia' ? 'cheia' : 'nova'} combina com estes dias`,
      acao: { rotulo: 'Fazer a tiragem', rota: '/oraculo' }, dispensar: { ate: somarDias(diaDaFase, 3) }, maisTarde: { dias: 1 },
    });
  }

  // A carta do dia, para quem costuma tirar.
  const comCarta = new Set(leituras.filter(leitura => leitura.cartaDoDia).map(leitura => leitura.dia));
  const naSemana = Array.from({ length: 7 }, (_, n) => somarDias(hoje, -1 - n)).filter(dia => comCarta.has(dia)).length;
  if (!comCarta.has(hoje) && naSemana >= CARTA_DO_DIA_HABITO) recados.push({
    id: `oraculo:carta:${hoje}`, modulo: 'oraculo', tipo: 'convite', peso: 12,
    titulo: 'Carta do dia ainda não tirada', acao: { rotulo: 'Tirar a carta', rota: '/oraculo' },
    dispensar: { dias: 1 }, maisTarde: { horas: 3 }, janela: { de: 7, ate: 22 },
  });

  // O baralho sem cuidado: limpeza, consagração ou descanso.
  const cuidados = estado.cuidadosDoBaralho ?? [];
  const ultimo = cuidados.map(item => item.dia).sort().at(-1);
  const leuPerto = leituras.some(leitura => diasEntre(leitura.dia, hoje) <= LEU_HA_DIAS);
  if (ultimo && leuPerto && diasEntre(ultimo, hoje) >= CUIDADO_DIAS) recados.push({
    id: `oraculo:cuidado:${ultimo}`, modulo: 'oraculo', tipo: 'convite', peso: 4,
    titulo: `O baralho não recebe cuidado desde ${MESES[Number(ultimo.slice(5, 7)) - 1]}`, apoio: 'Limpeza, consagração ou descanso',
    acao: ORACULO, dispensar: { dias: 30 }, maisTarde: { dias: 3 },
  });
  return recados;
};
