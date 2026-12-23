/**
 * Recados do Repouso (ADR-023): a noite que terminou hoje sem registro (de manhã, para quem registra quase toda noite), as
 * noites seguidas abaixo da meta e a festa das noites seguidas na meta. Lê a meta que cada noite guardou. Dos sonhos (fase 2):
 * o convite da manhã a anotar o sonho (ou dizer que não lembra) e, para quem já usa o diário, o convite de quando ele para. O texto
 * é sempre genérico: nunca cita o que a pessoa sonhou. Puro.
 */
import { bateuAMeta, noiteDoDia, type RegistroDeSono } from '@/lib/repouso/noites';
import { ehSonho, ehSonhoLembrado, temSonhoNoDia, tentativaDoDia } from '@/lib/repouso/sonhos';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, seguidosAte, somarDias, type FonteDeRecados } from './comum';

/** "A noite não foi registrada" só para quem registrou pelo menos tantas das últimas 7 noites. */
export const REGISTRA_QUASE_TODA_NOITE = 4;
export const NOITES_CURTAS = 3;
export const NOITES_NA_META = 5;
/** "Faz tempo" do diário de sonhos: só para quem já guardou pelo menos tantos sonhos, e depois de tantos dias parado. */
export const SONHOS_PARA_O_CONVITE = 3;
export const PAUSA_DO_DIARIO_DIAS = 14;

const REPOUSO = { rotulo: 'Abrir o Repouso', rota: '/repouso' };
const curta = (noite: RegistroDeSono | undefined) => !!noite && noite.metaMinutos !== null && noite.minutos < noite.metaMinutos;

export const recadosDoRepouso: FonteDeRecados = (estado, agora) => {
  const registros = estado.sleepEntries ?? [];
  const noites = registros.filter(item => item.tipo === 'noite');
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  recados.push(...recadosDosSonhos(registros, hoje, !!noiteDoDia(noites, hoje)));
  if (!noites.length) return recados;
  const temHoje = !!noiteDoDia(noites, hoje);

  const naSemana = Array.from({ length: 7 }, (_, n) => somarDias(hoje, -1 - n)).filter(dia => noiteDoDia(noites, dia)).length;
  if (!temHoje && naSemana >= REGISTRA_QUASE_TODA_NOITE) recados.push({
    id: `repouso:sem-noite:${hoje}`, modulo: 'repouso', tipo: 'convite', peso: 15,
    titulo: 'A noite de ontem não foi registrada', apoio: 'Que horas você dormiu e acordou?',
    acao: { rotulo: 'Registrar a noite', rota: '/repouso' }, dispensar: { dias: 1 }, maisTarde: { horas: 2 }, janela: { de: 6, ate: 13 },
  });

  // A sequência termina na noite mais recente registrada (hoje ou ontem): um dia sem registro encerra.
  const fim = temHoje ? hoje : somarDias(hoje, -1);
  const curtas = seguidosAte(fim, dia => curta(noiteDoDia(noites, dia)));
  if (curtas >= NOITES_CURTAS) recados.push({
    id: `repouso:curtas:${somarDias(fim, 1 - curtas)}`, modulo: 'repouso', tipo: 'convite', peso: 20,
    titulo: `${curtas} noites seguidas abaixo da sua meta`, apoio: 'Que tal deitar um pouco mais cedo hoje?',
    acao: REPOUSO, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  });

  if (temHoje) {
    const naMeta = seguidosAte(hoje, dia => bateuAMeta(noiteDoDia(noites, dia)));
    if (naMeta > 0 && naMeta % NOITES_NA_META === 0) recados.push({
      id: `repouso:na-meta:${hoje}`, modulo: 'repouso', tipo: 'festa', peso: 10,
      titulo: `${naMeta} noites seguidas na meta`, acao: REPOUSO, dispensar: { dias: 1 }, maisTarde: { horas: 4 },
    });
  }
  return recados;
};

/** Os convites do diário de sonhos. Não dizem o que a pessoa sonhou nem dão pontos: só abrem a aba Sonhos. */
function recadosDosSonhos(registros: readonly RegistroDeSono[], hoje: string, acordouHoje: boolean): Recado[] {
  const recados: Recado[] = [];
  const semAnotar = !temSonhoNoDia(registros, hoje) && !tentativaDoDia(registros, hoje);
  // De manhã, com a noite de hoje registrada: o sonho ainda está fresco.
  if (acordouHoje && semAnotar) recados.push({
    id: `repouso:sonho:${hoje}`, modulo: 'repouso', tipo: 'convite', peso: 12,
    titulo: 'Anotou o sonho?', apoio: 'Ele escapa rápido. Se não lembra, diga isso também.',
    acao: { rotulo: 'Abrir os sonhos', rota: '/repouso?aba=sonhos' }, dispensar: { dias: 1 }, maisTarde: { horas: 2 }, janela: { de: 6, ate: 13 },
  });

  // Para quem já usa o diário e parou. O texto não cobra: é um convite raro, e dispensá-lo o esconde por um mês.
  const lembrados = registros.filter(ehSonhoLembrado);
  if (lembrados.length >= SONHOS_PARA_O_CONVITE) {
    const ultimo = registros.filter(ehSonho).reduce((max, item) => (item.dia > max ? item.dia : max), '');
    const parado = ultimo ? diasEntre(ultimo, hoje) : 0;
    if (parado >= PAUSA_DO_DIARIO_DIAS) recados.push({
      id: `repouso:sonho-parado:${ultimo}`, modulo: 'repouso', tipo: 'convite', peso: 5,
      titulo: 'O diário de sonhos está quieto', apoio: 'Quando um sonho voltar, ele cabe lá.',
      acao: { rotulo: 'Abrir os sonhos', rota: '/repouso?aba=sonhos' }, dispensar: { dias: 30 }, maisTarde: { dias: 7 },
    });
  }
  return recados;
}
