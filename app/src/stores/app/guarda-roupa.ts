/**
 * Ações do guarda-roupa (ADR-024, fase 4). Os registros moram em `espelhoItens`, junto do resto do Espelho. Nada aqui paga:
 * o único encargo (costureira, lavanderia, sapateiro) paga como qualquer encargo, pelo motor das tarefas.
 */
import { AREA_CUIDADO, SUBAREA_ROUPAS, type Desejo, type ItemDoEspelho, type Look, type Peca, type Uso } from '@/lib/espelho/tipos';
import { CATEGORIAS_DE_PECA, CUIDADOS_DA_PECA, ESTACOES_DA_PECA, OCASIOES, SAIDAS, idDoUso, type CuidadoDaPeca, type SaidaDaPeca } from '@/lib/espelho/guarda-roupa';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { StoreGet, StoreSet } from './types';

export interface EntradaDePeca { nome: string; categoria: string; cor?: string; estacao?: string; ocasiao?: string; onde?: string; compradaEm?: string; foto?: string }
export interface EntradaDeLook { nome: string; pecaIds: string[]; foto?: string }
export interface EntradaDeUso { dia: string; pecaIds: string[]; ocasiao?: string; momentoId?: string; nota?: string }
export interface EntradaDeDesejo { nome: string; categoria: string; link?: string; preco?: number | null }

const hoje = () => dailyDateKey(new Date());
const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia) && !Number.isNaN(Date.parse(`${dia}T00:00:00Z`));
const texto = (valor: string | undefined, max: number) => valor?.trim().slice(0, max) || undefined;
const limpo = <T extends object>(objeto: T): T => Object.fromEntries(Object.entries(objeto).filter(([, valor]) => valor !== undefined)) as T;
const nome = (valor: string, falta: string) => { const limpa = texto(valor, 80); if (!limpa) throw new Error(falta); return limpa; };
const daLista = (lista: ReadonlyArray<{ id: string }>, valor: string | undefined, erro: string) => {
  if (!valor) return undefined;
  if (!lista.some(item => item.id === valor)) throw new Error(erro);
  return valor;
};

export function createGuardaRoupaSlice(set: StoreSet, get: StoreGet) {
  const achar = <T extends ItemDoEspelho>(id: string, kind: T['kind'], erro: string): T => {
    const item = get().espelhoItens.find(outro => outro.id === id && outro.kind === kind);
    if (!item) throw new Error(erro);
    return item as T;
  };
  const guardar = (item: ItemDoEspelho) => set(state => ({
    espelhoItens: state.espelhoItens.some(outro => outro.id === item.id)
      ? state.espelhoItens.map(outro => outro.id === item.id ? item : outro)
      : [...state.espelhoItens, item],
  }));
  const tirar = (id: string) => set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.id !== id) }));
  const peca = (id: string) => achar<Peca>(id, 'peca', 'Peça não encontrada.');
  const pecasQueExistem = (ids: readonly string[]) => {
    const unicas = [...new Set(ids)];
    unicas.forEach(peca);
    return unicas;
  };
  const dadosDaPeca = (entrada: EntradaDePeca) => {
    if (entrada.compradaEm && (!chaveValida(entrada.compradaEm) || entrada.compradaEm > hoje())) throw new Error('A data da compra não pode ser no futuro.');
    return {
      nome: nome(entrada.nome, 'Dê um nome à peça.'),
      categoria: daLista(CATEGORIAS_DE_PECA, entrada.categoria, 'Escolha a categoria.') ?? 'outro',
      cor: texto(entrada.cor, 40), estacao: daLista(ESTACOES_DA_PECA, entrada.estacao, 'Estação inválida.'),
      ocasiao: daLista(OCASIOES, entrada.ocasiao, 'Ocasião inválida.'), onde: texto(entrada.onde, 80),
      compradaEm: entrada.compradaEm || undefined, foto: entrada.foto || undefined,
    };
  };

  return {
    /** Devolve a peça. */
    addPeca: (entrada: EntradaDePeca): Peca => {
      const nova = limpo<Peca>({ id: crypto.randomUUID(), kind: 'peca', ...dadosDaPeca(entrada), cadastro: hoje() });
      guardar(nova);
      return nova;
    },

    /** Devolve a foto que deixou de ser usada, para o aparelho apagar do servidor. */
    updatePeca: (id: string, entrada: EntradaDePeca): string[] => {
      const atual = peca(id);
      const nova = limpo<Peca>({ id, kind: 'peca', ...dadosDaPeca(entrada), saida: atual.saida, encargoId: atual.encargoId, cadastro: atual.cadastro });
      guardar(nova);
      return atual.foto && atual.foto !== nova.foto ? [atual.foto] : [];
    },

    /** Doei, vendi, guardei longe: sai das listas e dos avisos, o histórico fica. `null` traz de volta. */
    darSaidaNaPeca: (id: string, saida: SaidaDaPeca | null) => {
      const nova = { ...peca(id), saida: saida ? daLista(SAIDAS, saida, 'Saída inválida.') as SaidaDaPeca : undefined };
      if (!nova.saida) delete nova.saida;
      guardar(nova);
    },

    /** Tira a peça, também dos looks e do diário. Devolve as fotos para apagar. */
    removerPeca: (id: string): string[] => {
      const fotos = [peca(id).foto];
      set(state => ({
        espelhoItens: state.espelhoItens.flatMap(item => {
          if (item.id === id && item.kind === 'peca') return [];
          if ((item.kind !== 'look' && item.kind !== 'uso') || !item.pecaIds.includes(id)) return [item];
          const pecaIds = item.pecaIds.filter(outra => outra !== id);
          if (pecaIds.length) return [{ ...item, pecaIds }];
          if (item.kind === 'look') fotos.push(item.foto);
          return [];
        }),
      }));
      return fotos.filter((foto): foto is string => !!foto);
    },

    /** Costureira, lavanderia ou sapateiro: um encargo comum com a peça anotada. Um aberto por peça. */
    pedirCuidadoDaPeca: (id: string, cuidado: CuidadoDaPeca, dia: string) => {
      const atual = peca(id), servico = CUIDADOS_DA_PECA.find(item => item.id === cuidado);
      if (!servico) throw new Error('Escolha quem vai cuidar.');
      if (!chaveValida(dia) || dia < hoje()) throw new Error('Escolha hoje ou um dia que ainda vem.');
      if (get().tasks.some(tarefa => tarefa.id === atual.encargoId && !tarefa.isCompleted)) throw new Error('Esta peça já tem um encargo aberto.');
      const tarefa = get().addTask({ title: `${servico.nome} · ${atual.nome}`, dueDate: dia, areaId: AREA_CUIDADO, subareaId: SUBAREA_ROUPAS, elementId: 'terra' });
      guardar({ ...atual, encargoId: tarefa.id });
    },

    /** "Usei hoje": junta as peças ao dia do diário. Um registro por dia; não paga. */
    usei: (pecaIds: string[], dia: string = hoje()) => {
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      const ids = pecasQueExistem(pecaIds);
      if (!ids.length) throw new Error('Escolha ao menos uma peça.');
      const id = idDoUso(dia), atual = get().espelhoItens.find((item): item is Uso => item.id === id && item.kind === 'uso');
      guardar({ ...(atual ?? { id, kind: 'uso' as const, dia }), pecaIds: [...new Set([...(atual?.pecaIds ?? []), ...ids])] });
    },

    /** O dia do diário como a pessoa deixou na folha (troca as peças; sem nenhuma, apaga o dia). */
    salvarUso: (entrada: EntradaDeUso) => {
      if (!chaveValida(entrada.dia) || entrada.dia > hoje()) throw new Error('A data não pode ser no futuro.');
      const pecaIds = pecasQueExistem(entrada.pecaIds), id = idDoUso(entrada.dia);
      if (!pecaIds.length) { tirar(id); return; }
      if (entrada.momentoId && !get().lacosMomentos.some(momento => momento.id === entrada.momentoId)) throw new Error('Rolê não encontrado.');
      guardar(limpo<Uso>({ id, kind: 'uso', dia: entrada.dia, pecaIds, ocasiao: daLista(OCASIOES, entrada.ocasiao, 'Ocasião inválida.'), momentoId: entrada.momentoId || undefined, nota: texto(entrada.nota, 300) }));
    },

    /** Cria ou troca um look. Devolve a foto que sobrou. */
    salvarLook: (entrada: EntradaDeLook, id?: string): string[] => {
      const atual = id ? achar<Look>(id, 'look', 'Look não encontrado.') : null, pecaIds = pecasQueExistem(entrada.pecaIds);
      if (!pecaIds.length) throw new Error('Escolha ao menos uma peça.');
      guardar(limpo<Look>({ id: atual?.id ?? crypto.randomUUID(), kind: 'look', nome: nome(entrada.nome, 'Dê um nome ao look.'), pecaIds, foto: entrada.foto || undefined, cadastro: atual?.cadastro ?? hoje() }));
      return atual?.foto && atual.foto !== entrada.foto ? [atual.foto] : [];
    },

    removerLook: (id: string): string[] => {
      const atual = achar<Look>(id, 'look', 'Look não encontrado.');
      tirar(id);
      return atual.foto ? [atual.foto] : [];
    },

    addDesejo: (entrada: EntradaDeDesejo): Desejo => {
      const link = texto(entrada.link, 500), preco = entrada.preco ?? undefined;
      if (link && !/^https?:\/\//i.test(link)) throw new Error('O link começa com http:// ou https://.');
      if (preco !== undefined && !(Number.isInteger(preco) && preco > 0)) throw new Error('Informe um valor válido.');
      const novo = limpo<Desejo>({ id: crypto.randomUUID(), kind: 'desejo', nome: nome(entrada.nome, 'Diga o que você quer.'), categoria: daLista(CATEGORIAS_DE_PECA, entrada.categoria, 'Escolha a categoria.') ?? 'outro', link, preco, cadastro: hoje() });
      guardar(novo);
      return novo;
    },

    removerDesejo: (id: string) => { achar<Desejo>(id, 'desejo', 'Item não encontrado.'); tirar(id); },

    /** "Comprei": o desejo vira peça. Não paga e não lança gasto. */
    comprarDesejo: (id: string): Peca => {
      const desejo = achar<Desejo>(id, 'desejo', 'Item não encontrado.');
      const nova: Peca = { id: crypto.randomUUID(), kind: 'peca', nome: desejo.nome, categoria: desejo.categoria, compradaEm: hoje(), cadastro: hoje() };
      tirar(id);
      guardar(nova);
      return nova;
    },
  };
}
