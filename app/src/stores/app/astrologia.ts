/**
 * Astrolábio, fase 3 (ADR-013): as pessoas cadastradas para comparar mapas, uma linha cada em `astro_entries`.
 * Os dados do próprio nascimento continuam em `user.astrologia`. Nenhuma ação daqui dá pontos.
 */
import { notaDoDia, type NotaDoCeu } from '@/lib/astrologia/diario';
import type { Pessoa } from '@/lib/astrologia/relacoes';
import type { StoreSet } from './types';

export function createAstrologiaSlice(set: StoreSet) {
  return {
    pessoasDoAstrolabio: [] as Pessoa[],
    salvarPessoa: (pessoa: Pessoa) => {
      set(state => ({
        pessoasDoAstrolabio: state.pessoasDoAstrolabio.some(item => item.id === pessoa.id)
          ? state.pessoasDoAstrolabio.map(item => item.id === pessoa.id ? pessoa : item)
          : [...state.pessoasDoAstrolabio, pessoa],
      }));
    },
    apagarPessoa: (id: string) => { set(state => ({ pessoasDoAstrolabio: state.pessoasDoAstrolabio.filter(item => item.id !== id) })); },
    diarioDoCeu: [] as NotaDoCeu[],
    /** Uma nota por dia; texto vazio apaga a nota daquele dia. */
    salvarNotaDoCeu: (dia: string, texto: string, agora: Date = new Date()) => {
      const nota = notaDoDia(dia, texto, agora);
      set(state => ({ diarioDoCeu: [...state.diarioDoCeu.filter(item => item.dia !== dia), ...(nota ? [nota] : [])].sort((a, b) => b.dia.localeCompare(a.dia)) }));
    },
    apagarNotaDoCeu: (dia: string) => { set(state => ({ diarioDoCeu: state.diarioDoCeu.filter(item => item.dia !== dia) })); },
  };
}
