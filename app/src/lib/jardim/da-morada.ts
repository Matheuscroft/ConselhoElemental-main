/**
 * As plantas que nasceram na Morada passam para o Jardim (ADR-029; Matheus, 23/12/2026: planta fica só no Jardim). O id da planta é o
 * do bem e o do cuidado é o mesmo, e nada aqui usa a data de hoje nem sorteio: dois aparelhos que fazem a passagem chegam ao mesmo
 * resultado. O que já está no Jardim vale; a passagem só acrescenta.
 *
 * As conclusões antigas continuam pagas no ciclo da Morada. Aqui elas viram registros com `daMorada`, que alimentam o relógio e o
 * histórico e não somam pontos. Puro.
 */
import type { Habit } from '@/types';
import { idDoCicloDoCuidado, type Bem, type Cuidado, type ItemDaMorada, type RegistroDaMorada, type RegistroDeCuidado } from '../morada/tipos';
import { CUIDADOS, cuidadosDe, idDoFeito, plantasDe, type CuidadoDaPlanta, type ItemDoJardim, type Planta, type RegistroDeFeito, type RegistroDoJardim } from './tipos';

/** O ritmo de quem vem da Morada, que não tinha rega: só ponto de partida, a pessoa troca. */
export const REGA_DE_QUEM_VEIO = 7;

const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
/** O tipo saiu da Morada, mas o progresso salvo antes ainda o traz. */
const ehPlanta = (item: ItemDaMorada): item is Bem => item.kind === 'bem' && (item.tipo as string) === 'planta';

function plantaDoBem(bem: Bem): Planta {
  const lembrar = (bem.nota ?? '').split('\n').map(linha => linha.trim()).filter(Boolean);
  const daMorada = limpo({ marca: bem.marca, modelo: bem.modelo, ficha: bem.ficha });
  return limpo<Planta>({
    id: bem.id, kind: 'planta', nome: bem.nome, lugar: bem.comodo, lembrar: lembrar.length ? lembrar : undefined, rega: { cadaDias: REGA_DE_QUEM_VEIO },
    guardada: bem.arquivado || undefined, daMorada: Object.keys(daMorada).length ? daMorada : undefined, cadastro: bem.cadastro,
  });
}

export interface Passagem { moradaItens: ItemDaMorada[]; moradaRegistros: RegistroDaMorada[]; jardimItens: ItemDoJardim[]; jardimRegistros: RegistroDoJardim[]; /** Cuidados cujo ciclo da Morada se encerra. */ encerrar: string[] }

/** `null` quando não há nada a passar. */
export function passarPlantas(
  moradaItens: readonly ItemDaMorada[], moradaRegistros: readonly RegistroDaMorada[], jardimItens: readonly ItemDoJardim[], jardimRegistros: readonly RegistroDoJardim[],
  habits: readonly Pick<Habit, 'id' | 'completions'>[],
): Passagem | null {
  const bens = moradaItens.filter(ehPlanta), idsDosBens = new Set([...bens.map(bem => bem.id), ...plantasDe(jardimItens).map(planta => planta.id)]);
  const cuidados = moradaItens.filter((item): item is Cuidado => item.kind === 'cuidado' && idsDosBens.has(item.paiId));
  const jaTem = new Set(jardimItens.map(item => item.id)), novos: ItemDoJardim[] = bens.filter(bem => !jaTem.has(bem.id)).map(plantaDoBem);
  for (const cuidado of cuidados) {
    if (jaTem.has(cuidado.id)) continue;
    const doCatalogo = CUIDADOS.find(item => semAcento(item.titulo) === semAcento(cuidado.titulo));
    // Um cuidado do catálogo por planta: o repetido vira um cuidado próprio, com o nome dele.
    const livre = doCatalogo && !cuidadosDe([...jardimItens, ...novos], cuidado.paiId).some(item => item.tipo === doCatalogo.id) ? doCatalogo : undefined;
    novos.push(limpo<CuidadoDaPlanta>({
      id: cuidado.id, kind: 'cuidado', paiId: cuidado.paiId, tipo: livre?.id ?? 'proprio', titulo: livre?.titulo ?? cuidado.titulo, nivel: (livre ?? doCatalogo)?.nivel ?? 'leve',
      cadaDias: cuidado.cadaDias, ultimaVez: cuidado.ultimaVez, cadastro: cuidado.cadastro,
    }));
  }

  // O histórico de todo cuidado que mora no Jardim: também o que um aparelho atrasado ainda mandar para a Morada.
  const doJardim = new Map(cuidadosDe([...jardimItens, ...novos]).map(cuidado => [cuidado.id, cuidado]));
  const detalhes = moradaRegistros.filter((item): item is RegistroDeCuidado => item.kind === 'historico' && doJardim.has(item.paiId));
  const existentes = new Set(jardimRegistros.map(item => item.id)), feitos: RegistroDeFeito[] = [];
  const ciclos = new Map(habits.map(habit => [habit.id, habit]));
  for (const cuidado of doJardim.values()) {
    const doDia = new Map(detalhes.filter(item => item.paiId === cuidado.id).map(item => [item.dia, item]));
    const dias = new Set([...doDia.keys(), ...(ciclos.get(idDoCicloDoCuidado(cuidado.id))?.completions ?? []).flatMap(feita => feita.dateKey ?? [])]);
    for (const dia of [...dias].sort()) {
      const id = idDoFeito(cuidado.id, dia), detalhe = doDia.get(dia);
      if (existentes.has(id)) continue;
      feitos.push(limpo<RegistroDeFeito>({
        id, kind: 'feito', paiId: cuidado.id, plantaId: cuidado.paiId, dia, tipo: cuidado.tipo, titulo: cuidado.titulo, nivel: cuidado.nivel, daMorada: true,
        nota: detalhe?.nota, onde: detalhe?.quem === 'profissional' ? detalhe.onde ?? 'Profissional' : undefined, valor: detalhe?.valor, noCofre: detalhe?.noCofre,
      }));
    }
  }
  if (!bens.length && !cuidados.length && !detalhes.length && !feitos.length) return null;
  const saem = new Set([...bens.map(bem => bem.id), ...cuidados.map(cuidado => cuidado.id)]), levados = new Set<RegistroDaMorada>(detalhes);
  return {
    moradaItens: moradaItens.filter(item => !saem.has(item.id)), moradaRegistros: moradaRegistros.filter(item => !levados.has(item)),
    jardimItens: [...jardimItens, ...novos], jardimRegistros: [...jardimRegistros, ...feitos], encerrar: cuidados.map(cuidado => cuidado.id),
  };
}
