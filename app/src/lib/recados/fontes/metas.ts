/**
 * Recados das Metas (ADR-023): o ano, a estação, o signo e a Lua sem meta logo no começo, e as metas esperando para fechar.
 * Só para quem já usa as metas. O texto de uma meta nunca aparece aqui (a intenção da Lua é pessoal). Puro.
 */
import { SIGNOS } from '@/lib/astrologia/zodiaco';
import { metaDe, paraFechar } from '@/lib/metas-do-ceu/metas';
import { nomeDaEstacao, periodoEm, type Periodo } from '@/lib/metas-do-ceu/periodos';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, somarDias, type FonteDeRecados } from './comum';

const METAS = { rotulo: 'Definir metas', rota: '/estacoes' };

export const recadosDasMetas: FonteDeRecados = (estado, agora, { hemisferio }) => {
  const metas = estado.metasDoCeu;
  if (!metas.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const semMeta = (periodo: Periodo) => !metaDe(metas, periodo);
  const noComeco = (periodo: Periodo, dias: number) => diasEntre(periodo.inicio, hoje) < dias;

  // O ano: o seguinte durante dezembro, o atual na primeira quinzena de janeiro.
  const mes = agora.getMonth();
  const ano = mes === 11 ? periodoEm('year', `${agora.getFullYear() + 1}-01-01`) : mes === 0 && agora.getDate() <= 15 ? periodoEm('year', hoje) : null;
  if (ano && semMeta(ano)) {
    const nome = ano.inicio.slice(0, 4), faltam = diasEntre(hoje, ano.inicio);
    recados.push({
      id: `metas:sem-meta:${ano.id}`, modulo: 'metas', tipo: 'atencao', peso: 30,
      titulo: faltam > 0 ? `${nome} começa em ${faltam} ${faltam === 1 ? 'dia' : 'dias'} e ainda não tem meta` : `${nome} ainda não tem meta`,
      acao: METAS, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
    });
  }

  const estacao = periodoEm('season', hoje);
  if (semMeta(estacao) && noComeco(estacao, 10)) recados.push({
    id: `metas:sem-meta:${estacao.id}`, modulo: 'metas', tipo: 'atencao', peso: 20,
    titulo: `${nomeDaEstacao(estacao.inicio, hemisferio)} começou e ainda não tem meta`,
    acao: METAS, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  });

  const signo = periodoEm('sign', hoje);
  if (semMeta(signo) && noComeco(signo, 5)) recados.push({
    id: `metas:sem-meta:${signo.id}`, modulo: 'metas', tipo: 'convite', peso: 20,
    titulo: `Sol em ${SIGNOS[signo.signo ?? 0]}: sem etapa ainda`,
    acao: METAS, dispensar: { ate: somarDias(signo.fim, 1) }, maisTarde: { dias: 1 },
  });

  const lua = periodoEm('moon', hoje);
  if (semMeta(lua) && noComeco(lua, 3)) recados.push({
    id: `metas:sem-meta:${lua.id}`, modulo: 'metas', tipo: 'convite', peso: 10,
    titulo: 'Lua nova: que tal uma intenção?', apoio: 'O ciclo da Lua começou',
    acao: { rotulo: 'Ver a Lua', rota: '/estacoes' }, dispensar: { ate: somarDias(lua.fim, 1) }, maisTarde: { dias: 1 },
  });

  const fechar = paraFechar(metas, hoje);
  if (fechar.length) recados.push({
    id: `metas:fechar:${fechar.map(meta => meta.id).join(',')}`, modulo: 'metas', tipo: 'atencao', peso: 25,
    titulo: fechar.length === 1 ? 'Uma meta esperando para fechar' : `${fechar.length} metas esperando para fechar`,
    apoio: 'Cumpri, levo adiante ou soltei', acao: { rotulo: 'Fechar', rota: '/estacoes' }, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  });
  return recados;
};
