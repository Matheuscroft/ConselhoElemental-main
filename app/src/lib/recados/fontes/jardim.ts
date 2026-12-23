/**
 * Recado do Jardim (ADR-029, catálogo do ADR-023): um só por dia, com as plantas para olhar e os cuidados que vencem hoje ou já
 * passaram. Convite para ver a terra, nunca cobrança: não diz quantos dias passou. O nome da planta segue "Nomes nos recados". Só lê
 * o módulo; não rega nem pontua. Puro.
 */
import { cuidadosPerto, regaDoDia } from '@/lib/jardim/rega';
import type { Recado } from '../tipos';
import { chaveDoDia, nomesCurtos, type FonteDeRecados } from './comum';

export const recadosDoJardim: FonteDeRecados = (estado, agora, { nomes }): Recado[] => {
  const itens = estado.jardimItens ?? [], registros = estado.jardimRegistros ?? [];
  if (!itens.length) return [];
  const hoje = chaveDoDia(agora), regas = regaDoDia(itens, registros, hoje).faltam, cuidados = cuidadosPerto(itens, registros, hoje);
  if (!regas.length && !cuidados.length) return [];
  const [rega] = regas, [cuidado] = cuidados;
  const titulo = regas.length > 1 ? `${regas.length} plantas para olhar hoje`
    : rega ? (nomes ? `${rega.planta.nome}: olhe a terra hoje` : 'Uma planta para olhar hoje')
      : cuidados.length > 1 ? `${cuidados.length} cuidados no Jardim` : nomes ? `${cuidado.cuidado.titulo} · ${cuidado.planta.nome}` : 'Um cuidado no Jardim';
  const apoio = rega && cuidados.length ? `E ${cuidados.length === 1 ? 'um cuidado' : `${cuidados.length} cuidados`} para fazer`
    : !nomes ? undefined : regas.length > 1 ? nomesCurtos(regas.map(linha => linha.planta.nome))
      : !rega && cuidados.length > 1 ? nomesCurtos([...new Set(cuidados.map(linha => linha.cuidado.titulo))]) : undefined;
  return [{
    id: `jardim:hoje:${hoje}`, modulo: 'jardim', tipo: 'cuidado', peso: 12, titulo, apoio,
    acao: { rotulo: 'Abrir o Jardim', rota: '/jardim' }, dispensar: { dias: 1 }, maisTarde: { horas: 4 },
  }];
};
