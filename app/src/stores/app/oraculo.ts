/**
 * Módulo Oráculo (ADR-014): as leituras de tarô, as anotações sobre cada carta, as tiragens próprias e o cuidado do
 * baralho e as consultas a outras artes, uma linha cada em `oracle_entries` (`leitura`, `nota`, `tiragem`, `baralho` e `consulta`). Nenhuma ação daqui dá pontos nem toca nos ciclos. A tela grava a cada gesto: a carta que saiu
 * não muda depois.
 */
import type { Gesto, Leitura } from '@/lib/oraculo/leitura';
import { notaDaCarta, type NotaDaCarta } from '@/lib/oraculo/notas';
import type { TiragemPropria } from '@/lib/oraculo/tiragens-proprias';
import type { CuidadoDoBaralho } from '@/lib/oraculo/cuidado';
import type { EstudoDaCarta } from '@/lib/oraculo/estudo';
import type { MeuBaralho } from '@/lib/oraculo/meus-baralhos';
import type { Consulta } from '@/lib/oraculo/outras-artes';
import type { StoreSet } from './types';

export function createOraculoSlice(set: StoreSet) {
  return {
    leiturasDoOraculo: [] as Leitura[],
    guardarLeitura: (nova: Leitura) => { set(state => ({ leiturasDoOraculo: [...state.leiturasDoOraculo, nova] })); },
    mudarLeitura: (id: string, gesto: Gesto) => {
      set(state => ({ leiturasDoOraculo: state.leiturasDoOraculo.map(item => item.id === id ? gesto(item) : item) }));
    },
    apagarLeitura: (id: string) => { set(state => ({ leiturasDoOraculo: state.leiturasDoOraculo.filter(item => item.id !== id) })); },
    apagarLeituras: () => { set({ leiturasDoOraculo: [] }); },
    notasDoOraculo: [] as NotaDaCarta[],
    /** Uma por carta; texto vazio apaga a nota daquela carta. */
    salvarNotaDaCarta: (carta: string, texto: string, agora: Date = new Date()) => {
      const nota = notaDaCarta(carta, texto, agora);
      set(state => ({ notasDoOraculo: [...state.notasDoOraculo.filter(item => item.carta !== carta), ...(nota ? [nota] : [])] }));
    },
    tiragensDoOraculo: [] as TiragemPropria[],
    /** Cria ou troca, pelo id. A tiragem chega montada e conferida (`montarTiragem`). */
    salvarTiragem: (tiragem: TiragemPropria) => {
      set(state => ({ tiragensDoOraculo: state.tiragensDoOraculo.some(item => item.id === tiragem.id)
        ? state.tiragensDoOraculo.map(item => item.id === tiragem.id ? tiragem : item) : [...state.tiragensDoOraculo, tiragem] }));
    },
    /** As leituras feitas com ela guardam a cópia das posições e continuam iguais. */
    apagarTiragem: (id: string) => { set(state => ({ tiragensDoOraculo: state.tiragensDoOraculo.filter(item => item.id !== id) })); },
    cuidadosDoBaralho: [] as CuidadoDoBaralho[],
    /** O registro chega montado e conferido (`registroDeCuidado`). */
    registrarCuidado: (cuidado: CuidadoDoBaralho) => { set(state => ({ cuidadosDoBaralho: [...state.cuidadosDoBaralho.filter(item => item.id !== cuidado.id), cuidado] })); },
    apagarCuidado: (id: string) => { set(state => ({ cuidadosDoBaralho: state.cuidadosDoBaralho.filter(item => item.id !== id) })); },
    estudoDoOraculo: [] as EstudoDaCarta[],
    /** Um por carta: a resposta nova troca a anterior da mesma carta (`responder`). */
    guardarEstudo: (registro: EstudoDaCarta) => { set(state => ({ estudoDoOraculo: [...state.estudoDoOraculo.filter(item => item.carta !== registro.carta), registro] })); },
    baralhosDoOraculo: [] as MeuBaralho[],
    /** Cria ou troca, pelo id. O baralho chega montado e conferido (`montarBaralho`). */
    salvarBaralho: (baralho: MeuBaralho) => { set(state => ({ baralhosDoOraculo: [...state.baralhosDoOraculo.filter(item => item.id !== baralho.id), baralho] })); },
    /** As leituras e os cuidados guardam o nome e continuam iguais. */
    apagarBaralho: (id: string) => { set(state => ({ baralhosDoOraculo: state.baralhosDoOraculo.filter(item => item.id !== id) })); },
    consultasDoOraculo: [] as Consulta[],
    /** Cria ou troca, pelo id. A consulta chega montada e conferida (`montarConsulta`). */
    guardarConsulta: (consulta: Consulta) => { set(state => ({ consultasDoOraculo: [...state.consultasDoOraculo.filter(item => item.id !== consulta.id), consulta] })); },
    apagarConsulta: (id: string) => { set(state => ({ consultasDoOraculo: state.consultasDoOraculo.filter(item => item.id !== id) })); },
  };
}
