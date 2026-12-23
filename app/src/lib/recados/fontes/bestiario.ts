/**
 * Recado do Bestiário (ADR-030, catálogo do ADR-023): um só, com os cuidados, vacinas e consultas dos próximos 7 dias ou que já
 * passaram. A rotina do dia não manda recado: ela já está nos Ciclos e no cartão. O apelido e o que é seguem "Nomes nos recados".
 * Convite, nunca cobrança: não diz quantos dias passou. Só lê o módulo; não marca nem pontua. Puro.
 */
import { pertoDosBichos } from '@/lib/bestiario/saude';
import { bichosDe } from '@/lib/bestiario/tipos';
import type { Recado } from '../tipos';
import { chaveDoDia, nomesCurtos, type FonteDeRecados } from './comum';

const quando = (emDias: number) => emDias <= 0 ? '' : emDias === 1 ? ' amanhã' : ` em ${emDias} dias`;

export const recadosDoBestiario: FonteDeRecados = (estado, agora, { nomes }): Recado[] => {
  const itens = estado.bestiarioItens ?? [];
  if (!itens.length) return [];
  const hoje = chaveDoDia(agora), perto = pertoDosBichos(bichosDe(estado.lacosItens ?? [], itens), itens, estado.bestiarioRegistros ?? [], estado.habits, hoje);
  if (!perto.length) return [];
  const [primeiro] = perto, bichos = [...new Set(perto.map(item => item.bicho.apelido))];
  return [{
    // A ocorrência entra no id: dispensar o antipulgas deste mês não esconde o do próximo.
    id: `bestiario:perto:${perto.map(item => `${item.id}@${item.dia}`).join(',')}`, modulo: 'bestiario', tipo: 'cuidado', peso: Math.max(1, 14 - Math.max(0, primeiro.emDias)),
    titulo: perto.length > 1 ? `${perto.length} cuidados dos bichos por perto` : nomes ? `${primeiro.titulo} · ${primeiro.bicho.apelido}${quando(primeiro.emDias)}` : `Um cuidado de bicho${quando(primeiro.emDias) || ' para fazer'}`,
    apoio: nomes && perto.length > 1 ? nomesCurtos(bichos) : undefined,
    acao: { rotulo: 'Abrir o Bestiário', rota: '/bestiario' }, dispensar: { dias: 2 }, maisTarde: { horas: 4 },
  }];
};
