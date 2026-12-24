/** Levar os registros do Repouso (ADR-010, fase 3): só por ação da pessoa. As notas e os sonhos só entram se ela marcar. */
import { BOM, campoDeCsv } from '@/lib/mare/exportar';
import { QUALIDADES, bateuAMeta, chaveDoDia, horaLocal, type RegistroDeSono } from './noites';
import { TONS, ehSonho } from './sonhos';

export interface OpcoesDoSono { incluirNotas: boolean; incluirSonhos: boolean }

const escolher = (registros: readonly RegistroDeSono[], { incluirSonhos }: OpcoesDoSono) =>
  registros.filter(item => item.tipo !== 'sonho' || incluirSonhos).sort((a, b) => a.dia.localeCompare(b.dia) || a.inicio.localeCompare(b.inicio));
const quando = (iso: string) => `${chaveDoDia(new Date(iso))} ${horaLocal(iso)}`;
const texto = (valor: number | null) => valor === null ? '' : String(valor);
const nomeDoTom = (tom: string | null) => TONS.find(([id]) => id === tom)?.[1] ?? '';

/** CSV com BOM (abre certo no Excel): uma linha por noite, cochilo ou, se pedido, sonho. */
export function paraCsv(registros: readonly RegistroDeSono[], opcoes: OpcoesDoSono): string {
  const cabecalho = ['dia', 'tipo', 'dormiu', 'acordou', 'minutos', 'meta_minutos', 'bateu_a_meta', 'qualidade', 'qualidade_nome', 'minutos_para_dormir', 'vezes_que_acordou', 'origem',
    ...(opcoes.incluirNotas ? ['nota'] : []), ...(opcoes.incluirSonhos ? ['lembrou_do_sonho', 'sonho', 'tom', 'etiquetas', 'selos'] : [])];
  const linhas = escolher(registros, opcoes).map(item => {
    const sonho = ehSonho(item) ? item.sonho : null;
    return [
      item.dia, item.tipo, ...(sonho ? ['', '', '', '', '', '', '', '', ''] : [quando(item.inicio), quando(item.fim), String(item.minutos), texto(item.metaMinutos),
        item.tipo === 'noite' ? (bateuAMeta(item) ? 'sim' : 'não') : '', texto(item.qualidade), item.qualidade === null ? '' : QUALIDADES[item.qualidade - 1] ?? '', texto(item.latenciaMinutos), texto(item.despertares)]),
      sonho ? '' : item.origem,
      ...(opcoes.incluirNotas ? [item.nota ?? ''] : []),
      ...(opcoes.incluirSonhos ? sonho ? [sonho.lembrou ? 'sim' : 'não', sonho.texto, nomeDoTom(sonho.tom), sonho.etiquetas.join(' | '),
        [sonho.lucido ? 'lúcido' : '', sonho.recorrente ? 'recorrente' : '', sonho.projecao ? 'projeção' : ''].filter(Boolean).join(' | ')] : ['', '', '', '', ''] : []),
    ].map(campoDeCsv).join(',');
  });
  return `${BOM}${[cabecalho.join(','), ...linhas].join('\r\n')}\r\n`;
}

export function paraJson(registros: readonly RegistroDeSono[], opcoes: OpcoesDoSono, agora = new Date()): string {
  return JSON.stringify({
    origem: 'Conselho Elemental · Repouso', exportadoEm: agora.toISOString(), registros: escolher(registros, opcoes).map(item => ehSonho(item)
      ? { dia: item.dia, tipo: item.tipo, sonho: item.sonho }
      : { dia: item.dia, tipo: item.tipo, inicio: item.inicio, fim: item.fim, minutos: item.minutos, metaMinutos: item.metaMinutos, qualidade: item.qualidade,
        latenciaMinutos: item.latenciaMinutos, despertares: item.despertares, fases: item.fases, origem: item.origem, ...(opcoes.incluirNotas && item.nota ? { nota: item.nota } : {}) }),
  }, null, 2);
}
