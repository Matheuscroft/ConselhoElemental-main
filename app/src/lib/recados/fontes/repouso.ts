/**
 * Recados do Repouso (ADR-023): a noite que terminou hoje sem registro (de manhã, para quem registra quase toda noite), as
 * noites seguidas abaixo da meta e a festa das noites seguidas na meta. Lê a meta que cada noite guardou. Puro.
 */
import { bateuAMeta, noiteDoDia, type RegistroDeSono } from '@/lib/repouso/noites';
import type { Recado } from '../tipos';
import { chaveDoDia, seguidosAte, somarDias, type FonteDeRecados } from './comum';

/** "A noite não foi registrada" só para quem registrou pelo menos tantas das últimas 7 noites. */
export const REGISTRA_QUASE_TODA_NOITE = 4;
export const NOITES_CURTAS = 3;
export const NOITES_NA_META = 5;

const REPOUSO = { rotulo: 'Abrir o Repouso', rota: '/repouso' };
const curta = (noite: RegistroDeSono | undefined) => !!noite && noite.metaMinutos !== null && noite.minutos < noite.metaMinutos;

export const recadosDoRepouso: FonteDeRecados = (estado, agora) => {
  const noites = (estado.sleepEntries ?? []).filter(item => item.tipo === 'noite');
  if (!noites.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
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
