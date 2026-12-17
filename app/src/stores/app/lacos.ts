/**
 * Módulo Laços, fase 1 (ADR-019; Matheus, 17/12/2026). Pessoas e grupos em `lacosItens`, momentos e rolês em
 * `lacosMomentos`. Nenhuma ação daqui dá pontos, mexe em Prana ou toca nos ciclos.
 */
import { adiarPorUmaSemana, descansaAoFalar, semGrupo, semPessoa, type Alvo } from '@/lib/lacos/regras';
import type { ItemDoLacos, Momento } from '@/lib/lacos/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { StoreSet } from './types';

export function createLacosSlice(set: StoreSet) {
  const trocar = <T extends { id: string }>(lista: T[], novo: T) =>
    lista.some(item => item.id === novo.id) ? lista.map(item => item.id === novo.id ? novo : item) : [...lista, novo];
  /** Tira os campos vazios: o registro salvo não leva `undefined`. */
  const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;

  const guardarItemDoLacos = (item: ItemDoLacos) => set(state => ({ lacosItens: trocar(state.lacosItens, limpo(item)) }));
  const guardarMomentoDoLacos = (momento: Momento) => set(state => ({ lacosMomentos: trocar(state.lacosMomentos, limpo(momento)) }));
  const hojeNaoNoLacos = (alvo: Alvo) => {
    const item: ItemDoLacos = alvo.tipo === 'pessoa' ? alvo.pessoa : alvo.grupo;
    guardarItemDoLacos({ ...item, hojeNaoAte: adiarPorUmaSemana(dailyDateKey(new Date())) });
  };

  return {
    lacosItens: [] as ItemDoLacos[],
    lacosMomentos: [] as Momento[],
    guardarItemDoLacos,
    guardarMomentoDoLacos,
    hojeNaoNoLacos,
    /** "Já nos falamos": anota a mensagem de hoje. Devolve se o convite vai descansar uma semana. */
    jaNosFalamosNoLacos: (alvo: Alvo): boolean => {
      guardarMomentoDoLacos({
        id: crypto.randomUUID(), kind: 'momento', tipo: 'mensagem', situacao: 'aconteceu', dia: dailyDateKey(new Date()),
        pessoas: alvo.tipo === 'pessoa' ? [alvo.pessoa.id] : [...alvo.grupo.membros],
        grupoId: alvo.tipo === 'grupo' ? alvo.grupo.id : undefined,
      });
      const descansa = descansaAoFalar(alvo);
      if (descansa) hojeNaoNoLacos(alvo);
      return descansa;
    },
    apagarPessoaDoLacos: (id: string) => set(state => {
      const fica = semPessoa({ itens: state.lacosItens, momentos: state.lacosMomentos }, id);
      return { lacosItens: fica.itens, lacosMomentos: fica.momentos };
    }),
    apagarGrupoDoLacos: (id: string) => set(state => {
      const fica = semGrupo({ itens: state.lacosItens, momentos: state.lacosMomentos }, id);
      return { lacosItens: fica.itens, lacosMomentos: fica.momentos };
    }),
    apagarMomentoDoLacos: (id: string) => set(state => ({ lacosMomentos: state.lacosMomentos.filter(m => m.id !== id) })),
    apagarTudoDoLacos: () => set({ lacosItens: [], lacosMomentos: [] }),
  };
}
