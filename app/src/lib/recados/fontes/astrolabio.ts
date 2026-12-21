/**
 * Recados do Astrolábio (ADR-023; ADR-013): a Lua cheia ou nova de hoje, o solstício e o equinócio que chegam, Mercúrio que
 * começa a retrogradar, e, com o mapa pronto, a revolução solar, o retorno de Saturno e um trânsito lento no auge. Os textos são
 * genéricos: o Santuário fica à vista. Também a novidade do mapa sem a hora de nascimento. Não pontua.
 *
 * As contas do mapa (revolução, retornos, trânsitos) são pesadas: guardadas por dia e por dado de nascimento, para a pilha não
 * refazê-las a cada mudança do estado.
 */
import { MoonPhase, Seasons } from 'astronomy-engine';
import { proximaRevolucao, retornosDe } from '@/lib/astrologia/ciclos';
import { calcularMapa } from '@/lib/astrologia/mapa';
import { mapaPronto, type AstrologiaSettings } from '@/lib/astrologia/nascimento';
import { retrogradoDaVez } from '@/lib/astrologia/orbitas';
import { transitosDe } from '@/lib/astrologia/transitos';
import type { Recado } from '../tipos';
import { chaveDoDia, curto, diasEntre, quando, somarDias, type FonteDeRecados } from './comum';

/** Avisa do solstício e do equinócio a partir de tantos dias antes. */
export const ESTACAO_AVISO_DIAS = 3;
export const RETROGRADO_AVISO_DIAS = 3;
export const REVOLUCAO_AVISO_DIAS = 7;
/** Os trânsitos dos astros lentos: os rápidos passam toda semana. */
const LENTOS = new Set(['jupiter', 'saturno', 'urano', 'netuno', 'plutao']);

const CEU = { rotulo: 'Ver o céu', rota: '/astrolabio?aba=ceu' };
const MAPA = { rotulo: 'Ver no mapa', rota: '/astrolabio?aba=mapa' };
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const noDia = (data: Date) => { const nome = DIAS[data.getDay()]; return `${nome.endsWith('a') ? 'na' : 'no'} ${nome}`; };

interface DoMapa { revolucao: Date | null; aproximada: boolean; saturno: boolean; auge: Date | null }
let guardado: { chave: string; valor: DoMapa | null } | null = null;

function doMapa(nascimento: string, dados: AstrologiaSettings, agora: Date): DoMapa | null {
  const chave = `${nascimento}|${JSON.stringify(dados)}|${chaveDoDia(agora)}`;
  if (guardado?.chave === chave) return guardado.valor;
  const mapa = calcularMapa(nascimento, dados);
  let valor: DoMapa | null = null;
  if (mapa) {
    const revolucao = proximaRevolucao(mapa, nascimento, agora);
    const daqui = agora.getTime(), semana = daqui + 7 * 86_400_000;
    const picos = transitosDe(mapa, agora).filter(item => LENTOS.has(item.astro))
      .flatMap(item => item.picos.filter(pico => pico.exato && pico.quando.getTime() >= daqui && pico.quando.getTime() <= semana).map(pico => pico.quando.getTime()));
    valor = {
      revolucao: revolucao?.quando ?? null, aproximada: revolucao?.aproximada ?? true,
      saturno: retornosDe(mapa, nascimento, agora).some(item => item.astro === 'saturno' && item.situacao === 'agora'),
      auge: picos.length ? new Date(Math.min(...picos)) : null,
    };
  }
  guardado = { chave, valor };
  return valor;
}

export const recadosDoAstrolabio: FonteDeRecados = (estado, agora, { hemisferio }) => {
  const hoje = chaveDoDia(agora), recados: Recado[] = [];

  // A Lua de hoje: a fase cheia ou nova cai dentro deste dia local.
  const fim = new Date(agora); fim.setHours(24, 0, 0, 0);
  const comeco = new Date(agora); comeco.setHours(0, 0, 0, 0);
  const antes = MoonPhase(comeco), depois = MoonPhase(fim);
  const cruzou = (alvo: number) => ((antes - alvo + 360) % 360) > 300 && ((depois - alvo + 360) % 360) < 60;
  const lua = cruzou(180) ? 'cheia' : cruzou(0) ? 'nova' : null;
  if (lua) recados.push({
    id: `astrolabio:lua:${hoje}`, modulo: 'astrolabio', tipo: 'convite', peso: 10,
    titulo: `Lua ${lua} hoje`, apoio: lua === 'cheia' ? 'Bom dia para olhar o que amadureceu' : 'Bom dia para começar algo',
    acao: CEU, dispensar: { dias: 1 }, maisTarde: { horas: 4 },
  });

  // Solstícios e equinócios: o nome segue o hemisfério escolhido.
  const sul = hemisferio !== 'north';
  const ano = agora.getFullYear();
  for (const estacoes of [Seasons(ano), Seasons(ano + 1)]) {
    const marcos = [
      { data: estacoes.mar_equinox.date, nome: sul ? 'Equinócio de outono' : 'Equinócio de primavera' },
      { data: estacoes.jun_solstice.date, nome: sul ? 'Solstício de inverno' : 'Solstício de verão' },
      { data: estacoes.sep_equinox.date, nome: sul ? 'Equinócio de primavera' : 'Equinócio de outono' },
      { data: estacoes.dec_solstice.date, nome: sul ? 'Solstício de verão' : 'Solstício de inverno' },
    ];
    for (const marco of marcos) {
      const dia = chaveDoDia(marco.data), faltam = diasEntre(hoje, dia);
      if (faltam < 0 || faltam > ESTACAO_AVISO_DIAS) continue;
      recados.push({
        id: `astrolabio:estacao:${dia}`, modulo: 'astrolabio', tipo: 'convite', peso: 12,
        titulo: faltam === 0 ? `${marco.nome} hoje` : faltam === 1 ? `${marco.nome} amanhã` : `${marco.nome} no dia ${Number(dia.slice(8))}`,
        apoio: 'Uma estação nova começa', acao: { rotulo: 'Ver as estações', rota: '/estacoes' }, dispensar: { ate: somarDias(dia, 1) }, maisTarde: { dias: 1 },
      });
    }
  }

  // Mercúrio começa a retrogradar nos próximos dias.
  const mercurio = retrogradoDaVez('mercurio', agora.getTime());
  if (mercurio && mercurio.de > agora.getTime()) {
    const inicio = new Date(mercurio.de), faltam = diasEntre(hoje, chaveDoDia(inicio));
    if (faltam >= 1 && faltam <= RETROGRADO_AVISO_DIAS) recados.push({
      id: `astrolabio:mercurio:${chaveDoDia(inicio)}`, modulo: 'astrolabio', tipo: 'convite', peso: 8,
      titulo: `Mercúrio retrógrado a partir ${faltam === 1 ? 'de amanhã' : `de ${noDia(inicio).slice(3)}`}`, apoio: `Até ${curto(chaveDoDia(new Date(mercurio.ate)))}`,
      acao: CEU, dispensar: { ate: chaveDoDia(inicio) }, maisTarde: { dias: 1 },
    });
  }

  const { dados, nascimento } = estado.astrologia ?? {};
  if (!dados || !nascimento) return recados;

  // A novidade: começou o mapa e falta a hora (quem marcou "não sei a hora" escolheu assim).
  if (!mapaPronto(dados, nascimento)) {
    if (dados.nascimento && !dados.semHora) recados.push({
      id: 'astrolabio:hora', modulo: 'astrolabio', tipo: 'novidade', peso: 3,
      titulo: 'Seu mapa está sem a hora de nascimento', apoio: 'Com ela vêm o ascendente e as casas',
      acao: { rotulo: 'Completar', rota: '/astrolabio?aba=mapa' }, dispensar: { dias: 30 }, maisTarde: { dias: 3 },
    });
    return recados;
  }

  const calculado = doMapa(nascimento, dados, agora);
  if (!calculado) return recados;
  if (calculado.revolucao) {
    const dia = chaveDoDia(calculado.revolucao), faltam = diasEntre(hoje, dia);
    if (faltam >= 0 && faltam <= REVOLUCAO_AVISO_DIAS) recados.push({
      id: `astrolabio:revolucao:${dia}`, modulo: 'astrolabio', tipo: 'convite', peso: 20,
      titulo: faltam === 0 ? 'Hoje é sua revolução solar' : `Sua revolução solar chega ${quando(faltam)}`,
      apoio: calculado.aproximada ? 'O céu do seu novo ano, aproximado sem a hora' : 'O céu do seu novo ano',
      acao: MAPA, dispensar: { ate: somarDias(dia, 1) }, maisTarde: { dias: 1 },
    });
  }
  if (calculado.saturno) recados.push({
    id: `astrolabio:saturno:${hoje.slice(0, 7)}`, modulo: 'astrolabio', tipo: 'convite', peso: 6,
    titulo: 'Retorno de Saturno em curso', apoio: 'Um tempo de balanço e de escolhas', acao: MAPA, dispensar: { dias: 30 }, maisTarde: { dias: 3 },
  });
  if (calculado.auge) recados.push({
    id: `astrolabio:transito:${chaveDoDia(calculado.auge)}`, modulo: 'astrolabio', tipo: 'convite', peso: 7,
    titulo: 'Um trânsito seu chega ao auge esta semana', apoio: `O ápice é ${noDia(calculado.auge)}`,
    acao: { rotulo: 'Ver os trânsitos', rota: '/astrolabio?aba=transitos' }, dispensar: { ate: somarDias(chaveDoDia(calculado.auge), 1) }, maisTarde: { dias: 1 },
  });
  return recados;
};
