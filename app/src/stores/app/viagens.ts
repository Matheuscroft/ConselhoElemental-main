/**
 * Os planos de viagem (ADR-025, 24/12/2026). A viagem é um item da fila da Arcádia; o plano e o roteiro são linhas de `listasItens`.
 * A mala mora nas Listas, e a meta e os gastos, no Cofre: aqui só as ligações. Nada paga ponto.
 */
import { filaDe, type ItemDaFila } from '@/lib/arcadia/tipos';
import { conferirParada, conferirPlano, custoDaViagem, idDoPlano, paradasDa, planoDa, type EntradaDeParada, type EntradaDoPlano, type Parada } from '@/lib/arcadia/viagens';
import type { ItemDoCofre, Lancamento as LancamentoDoCofre } from '@/lib/cofre/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ID_DAS_VIAGENS, type ItemDeLista, type PlanoDeViagem } from '@/lib/listas/tipos';
import type { StoreGet, StoreSet } from './types';

const semVazios = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined)) as T;

export function createViagensSlice(set: StoreSet, get: StoreGet) {
  const hoje = () => dailyDateKey(new Date());
  const viagem = (filaId: string): ItemDaFila => {
    const achada = filaDe(get().arcadiaItens).find(item => item.id === filaId && item.tipo === 'viagem');
    if (!achada) throw new Error('Viagem não encontrada.');
    return achada;
  };
  const por = (item: ItemDeLista) => set(state => ({ listasItens: state.listasItens.some(outro => outro.id === item.id) ? state.listasItens.map(outro => outro.id === item.id ? item : outro) : [...state.listasItens, item] }));
  const gravarPlano = (filaId: string, plano: PlanoDeViagem) => {
    const antes = get().listasItens.find((item): item is ItemDeLista => item.id === idDoPlano(filaId) && item.kind === 'item');
    por({ id: idDoPlano(filaId), kind: 'item', paiId: ID_DAS_VIAGENS, nome: viagem(filaId).titulo.slice(0, 80), viagem: semVazios(plano), cadastro: antes?.cadastro ?? hoje() });
  };
  const parada = (id: string): Parada => {
    const achada = get().listasItens.find((item): item is Parada => item.id === id && item.kind === 'item' && !!item.parada);
    if (!achada) throw new Error('Isto não está mais no roteiro.');
    return achada;
  };

  return {
    guardarPlanoDaViagem: (filaId: string, entrada: EntradaDoPlano) => {
      const { malaId, metaId } = planoDa(get().listasItens, filaId);
      gravarPlano(filaId, { filaId, ...conferirPlano(entrada), malaId, metaId });
    },
    guardarParada: (filaId: string, entrada: EntradaDeParada, id?: string): ItemDeLista => {
      viagem(filaId);
      const antes = id ? parada(id) : undefined, certa = conferirParada(entrada);
      if (antes?.parada.noCofre && certa.parada.valor !== antes.parada.valor) throw new Error('O valor já está no Cofre; acerte lá.');
      const nova = semVazios<ItemDeLista>({ id: id ?? crypto.randomUUID(), kind: 'item', paiId: idDoPlano(filaId), ...certa, parada: semVazios({ ...certa.parada, noCofre: antes?.parada.noCofre }), marcado: antes?.marcado, cadastro: antes?.cadastro ?? hoje() });
      por(nova);
      return nova;
    },
    marcarParada: (id: string, resolvido: boolean) => por(semVazios<ItemDeLista>({ ...parada(id), marcado: resolvido || undefined })),
    /** O que já foi lançado no Cofre continua lá. */
    tirarParada: (id: string) => { parada(id); set(state => ({ listasItens: state.listasItens.filter(item => item.id !== id) })); },
    paradaNoCofre: (id: string): LancamentoDoCofre => {
      const item = parada(id), { valor, noCofre } = item.parada;
      if (!valor) throw new Error('Este item não tem valor.');
      if (noCofre) throw new Error('Este valor já está no Cofre.');
      const nome = filaDe(get().arcadiaItens).find(outro => idDoPlano(outro.id) === item.paiId)?.titulo;
      const lancamento = get().anotarNoCofre({ kind: 'out', valor, dia: hoje(), descricao: [item.nome, nome].filter(Boolean).join(' · ') });
      por({ ...item, parada: { ...item.parada, noCofre: lancamento.id } });
      return lancamento;
    },
    /** Uma mala por viagem. Se a pessoa já terminou aquela nas Listas, faz outra. */
    malaDaViagem: (filaId: string, modeloId: string): string => {
      const { titulo } = viagem(filaId), plano = planoDa(get().listasItens, filaId);
      if (plano.malaId && get().listasItens.some(item => item.id === plano.malaId && item.kind === 'lista')) return plano.malaId;
      const mala = get().fazerMala(modeloId, titulo);
      gravarPlano(filaId, { ...plano, malaId: mala.id });
      return mala.id;
    },
    /** A meta no Cofre, pelo valor dado, pelo previsto ou pela soma do roteiro. */
    juntarParaViagem: (filaId: string, valor?: number): ItemDoCofre => {
      const { titulo } = viagem(filaId), plano = planoDa(get().listasItens, filaId), existente = get().cofreItens.find(item => item.id === plano.metaId && item.kind === 'goal');
      if (existente) return existente;
      const alvo = valor ?? plano.previsto ?? custoDaViagem(paradasDa(get().listasItens, filaId));
      if (!(Number.isInteger(alvo) && alvo > 0)) throw new Error('Diga antes quanto pretende gastar.');
      const meta = get().addItemDoCofre({ kind: 'goal', nome: titulo, valor: alvo, repeticao: 'mensal', primeira: hoje() });
      gravarPlano(filaId, { ...plano, metaId: meta.id });
      return meta;
    },
  };
}
