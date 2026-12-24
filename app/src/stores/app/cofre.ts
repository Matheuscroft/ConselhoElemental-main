/**
 * Cofre (ADR-016, fase 1): `cofreItens` (renda, contas, assinaturas e dívidas) e `cofreLancamentos` (o que entrou, saiu e o
 * saldo informado), uma linha cada no sync. Nenhum ponto depende de dinheiro: o que pontua é o ciclo da conta paga e o da
 * Revisão, pelas regras comuns dos ciclos. É código do módulo: chama as ações do Core.
 */
import { AREAS_DA_CONTA, AREAS_DA_REVISAO, BASE_DA_CONTA, BASE_DA_REVISAO, MINUTOS_DA_REVISAO, MODULO_DO_COFRE, REVISAO, agendaDaConta, inicioDoCiclo, periodoDoCiclo } from '@/lib/cofre/ciclos';
import { chaveDe, dataDe, inicioDoMes, mesmoPeriodo, ocorrencias, proximaData, somarDias } from '@/lib/cofre/datas';
import { situacaoDaDivida } from '@/lib/cofre/dividas';
import type { LinhaDoExtrato } from '@/lib/cofre/extrato';
import { guardadoDe } from '@/lib/cofre/metas';
import { centavos, dia as conferirDia, mudarItem, novoLancamento, validarItem, type EntradaDeItem, type EntradaDeLancamento } from '@/lib/cofre/itens';
import { idDoPeriodo, movimentos, pagamentoDe, ultimoSaldo } from '@/lib/cofre/saldo';
import type { ItemDoCofre, Lancamento } from '@/lib/cofre/tipos';
import { ID_DOS_COMPROVANTES } from '@/lib/listas/tipos';
import { completionDay } from '@/lib/cycles/completion-day';
import { windowOf } from '@/lib/temporal/periodo';
import type { Habit, HabitCompletion } from '@/types';
import type { StoreGet, StoreSet } from './types';

/** O ciclo que o Cofre criou ou ligou para um item (ou para a Revisão), mesmo que já tenha saído dos Ciclos. */
export const cicloDoCofre = (habits: readonly Habit[], refId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === MODULO_DO_COFRE && habit.sourceRefId === refId && !habit.parentId);
export const nosCiclos = (habits: readonly Habit[], refId: string): Habit | undefined => {
  const habit = cicloDoCofre(habits, refId);
  return habit && !habit.recurrenceConfig.until ? habit : undefined;
};

/** A conclusão de um período da conta: pelo carimbo ou, num ciclo que já existia, pela data. */
export const conclusoesDoPeriodo = (habit: Habit, conta: ItemDoCofre, periodo: string): HabitCompletion[] =>
  habit.completions.filter(item => mesmoPeriodo(item.contaPeriodo ?? periodoDoCiclo(conta, completionDay(item)), periodo));

/** O vencimento de uma conta ou parcela num período, com o valor que valia nele. */
function valorNoPeriodo(item: ItemDoCofre, periodo: string): number {
  const ano = periodo.slice(0, 4);
  return ocorrencias(item, `${Number(ano) - 1}-01-01`, `${Number(ano) + 1}-12-31`).find(o => mesmoPeriodo(o.periodo, periodo))?.valor ?? item.valor;
}

export function createCofreSlice(set: StoreSet, get: StoreGet) {
  const agora = () => new Date().toISOString();
  const hoje = () => chaveDe(new Date());
  const achar = (id: string): ItemDoCofre => {
    const item = get().cofreItens.find(entry => entry.id === id);
    if (!item) throw new Error('Este item não existe mais.');
    return item;
  };
  const trocar = (item: ItemDoCofre) => { set(state => ({ cofreItens: state.cofreItens.map(entry => entry.id === item.id ? item : entry) })); return item; };
  const gravar = (lancamento: Lancamento) => {
    set(state => ({ cofreLancamentos: state.cofreLancamentos.some(entry => entry.id === lancamento.id)
      ? state.cofreLancamentos.map(entry => entry.id === lancamento.id ? lancamento : entry) : [...state.cofreLancamentos, lancamento] }));
    return lancamento;
  };
  const tirar = (id: string) => set(state => ({ cofreLancamentos: state.cofreLancamentos.filter(entry => entry.id !== id) }));

  /** Sai dos Ciclos sem apagar o histórico nem os pontos: a agenda termina antes do período que está aberto. */
  const encerrar = (habit: Habit | undefined) => {
    if (!habit || habit.recurrenceConfig.until) return;
    const janela = windowOf(habit.recurrenceConfig, hoje());
    get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: somarDias(janela?.start ?? hoje(), -1) } });
  };
  const retomar = (habit: Habit, extra: Partial<Habit> = {}) => {
    const config = { ...(extra.recurrenceConfig ?? habit.recurrenceConfig) };
    delete config.until;
    get().updateHabit(habit.id, { ...extra, recurrenceConfig: config });
  };

  const tituloDaConta = (nome: string) => `Pagar ${nome}`;

  /** Depois de mudar uma conta, o ciclo dela acompanha: nome, dia e repetição. */
  const acompanhar = (antes: ItemDoCofre, depois: ItemDoCofre) => {
    const habit = nosCiclos(get().habits, depois.id);
    if (!habit) return;
    const agenda = agendaDaConta(depois);
    if (!agenda) { encerrar(habit); return; }
    const mudouAgenda = antes.repeticao !== depois.repeticao || antes.primeira !== depois.primeira;
    get().updateHabit(habit.id, {
      ...(habit.title === tituloDaConta(antes.nome) ? { title: tituloDaConta(depois.nome) } : {}),
      ...(mudouAgenda ? { recurrenceType: 'PERIOD' as const, recurrenceConfig: { ...agenda, ...(habit.recurrenceConfig.time ? { time: habit.recurrenceConfig.time } : {}) } } : {}),
    });
  };

  const pagar = (id: string, periodo: string, opcoes: { valor?: number; dia?: string } = {}) => {
    const item = achar(id), atual = pagamentoDe(get().cofreLancamentos, id, periodo);
    const quando = conferirDia(opcoes.dia ?? atual?.dia ?? hoje());
    if (quando > hoje()) throw new Error('Anote o que já foi pago: a data não pode ser no futuro.');
    const valor = centavos(opcoes.valor ?? atual?.valor ?? valorNoPeriodo(item, periodo), { zero: true });
    return gravar({ id: atual?.id ?? idDoPeriodo(id, periodo), kind: 'out', valor, dia: quando, registradoEm: atual?.registradoEm ?? agora(),
      descricao: item.nome, itemId: id, periodo: atual?.periodo ?? periodo });
  };

  return {
    cofreItens: [] as ItemDoCofre[],
    cofreLancamentos: [] as Lancamento[],

    addItemDoCofre: (entrada: EntradaDeItem): ItemDoCofre => {
      const item = validarItem(entrada, crypto.randomUUID(), agora());
      set(state => ({ cofreItens: [...state.cofreItens, item] }));
      return item;
    },

    updateItemDoCofre: (id: string, entrada: EntradaDeItem): ItemDoCofre => {
      const atual = achar(id);
      // Criado hoje, a mudança é correção: não há passado para guardar.
      const item = chaveDe(new Date(atual.criadoEm)) === hoje()
        ? validarItem({ ...entrada, kind: atual.kind }, id, atual.criadoEm) : mudarItem(atual, entrada, hoje());
      trocar(item);
      if (item.kind === 'bill') acompanhar(atual, item);
      return item;
    },

    removeItemDoCofre: (id: string) => {
      const item = achar(id), dia = hoje();
      // O que já entrou ou saiu sozinho vira registro: apagar o cadastro não muda o saldo nem o mês.
      const base = ultimoSaldo(get().cofreLancamentos, dia)?.dia;
      const desde = base && base < inicioDoMes(dia) ? base : inicioDoMes(dia);
      const passados = movimentos([item], get().cofreLancamentos, desde, dia).filter(entry => entry.automatico && !entry.registradoEm);
      passados.forEach(entry => gravar({ id: entry.id, kind: entry.kind, valor: entry.valor, dia: entry.dia, registradoEm: agora(), descricao: item.nome, itemId: id, periodo: entry.periodo, automatico: true }));
      encerrar(nosCiclos(get().habits, id));
      // O que era cobrado nesta fatura passa a ser cobrado por conta própria, daqui em diante.
      get().cofreItens.filter(entry => entry.cobradaEm === id).forEach(entry => {
        const primeira = proximaData(entry, dia) ?? entry.primeira;
        if (entry.kind === 'debt') {
          const resta = situacaoDaDivida(entry, get().cofreLancamentos, dia).parcelas ?? entry.restantes;
          const solta = { ...entry, primeira, restantes: Math.max(1, resta ?? 1) };
          delete solta.cobradaEm;
          trocar(solta);
        } else trocar(mudarItem(entry, { ...entry, primeira, cobradaEm: undefined }, dia));
      });
      set(state => ({ cofreItens: state.cofreItens.filter(entry => entry.id !== id) }));
    },

    /** A pessoa pode apagar tudo do módulo. Os ciclos saem da rotina; o que já foi feito neles fica. */
    apagarCofre: () => {
      get().habits.filter(habit => habit.sourceModule === MODULO_DO_COFRE).forEach(encerrar);
      set(state => ({ cofreItens: [], cofreLancamentos: [], listasItens: state.listasItens.filter(item => !(item.kind === 'item' && item.paiId === ID_DOS_COMPROVANTES)) }));
    },

    anotarNoCofre: (entrada: EntradaDeLancamento): Lancamento => gravar(novoLancamento(entrada, crypto.randomUUID(), agora(), hoje())),

    mudarLancamento: (id: string, entrada: { valor: number; dia: string; descricao?: string }) => {
      const atual = get().cofreLancamentos.find(entry => entry.id === id);
      if (!atual || atual.kind === 'balance') throw new Error('Este lançamento não existe mais.');
      const novo = novoLancamento({ kind: atual.kind, ...entrada }, id, atual.registradoEm, hoje());
      return gravar({ ...atual, valor: novo.valor, dia: novo.dia, ...(atual.itemId ? {} : { descricao: novo.descricao }) });
    },

    /** Apaga um avulso, um acerto de saldo ou o ajuste de um automático (que volta a ser o previsto). */
    removeLancamento: (id: string) => {
      const atual = get().cofreLancamentos.find(entry => entry.id === id);
      if (!atual) return;
      if (atual.itemId && atual.periodo && !atual.automatico && get().cofreItens.some(entry => entry.id === atual.itemId)) get().desfazerPagamento(atual.itemId, atual.periodo);
      else tirar(id);
    },

    acertarSaldo: (valor: number): Lancamento =>
      gravar({ id: crypto.randomUUID(), kind: 'balance', valor: centavos(valor, { zero: true, negativo: true }), dia: hoje(), registradoEm: agora() }),

    /** Guardar numa meta tira do saldo; retirar devolve. O guardado sai destes lançamentos. */
    moverNaMeta: (id: string, valor: number, sentido: 'guardar' | 'retirar'): Lancamento => {
      const meta = achar(id);
      if (meta.kind !== 'goal') throw new Error('Esta meta não existe mais.');
      if (sentido === 'retirar' && centavos(valor) > guardadoDe(meta, get().cofreLancamentos)) throw new Error('Não há tudo isso guardado aqui.');
      return gravar({ id: crypto.randomUUID(), kind: sentido === 'guardar' ? 'out' : 'in', valor: centavos(valor), dia: hoje(), registradoEm: agora(), descricao: meta.nome, itemId: id });
    },

    /** Do extrato entra só o que a pessoa escolheu. O saldo do banco vai depois, já contando com essas linhas. */
    importarExtrato: (linhas: readonly LinhaDoExtrato[], saldo?: { valor: number; dia: string }) => {
      const momento = Date.now(), registradoEm = new Date(momento).toISOString();
      // Uma linha já importada fica como está: regravá-la a contaria de novo depois de um saldo informado.
      const ja = new Set(get().cofreLancamentos.map(entry => entry.id));
      const novos = linhas.filter(linha => linha.dia <= hoje() && !ja.has(linha.id)).map(linha => novoLancamento(
        { kind: linha.valor > 0 ? 'in' : 'out', valor: Math.abs(linha.valor), dia: linha.dia, descricao: linha.descricao }, linha.id, registradoEm, hoje()));
      novos.forEach(gravar);
      if (saldo && saldo.dia <= hoje()) gravar({ id: crypto.randomUUID(), kind: 'balance', valor: centavos(saldo.valor, { zero: true, negativo: true }), dia: saldo.dia, registradoEm: new Date(momento + 1).toISOString() });
    },

    /** O que entrou ou saiu sozinho veio diferente, ou não aconteceu. */
    ajustarAutomatico: (itemId: string, periodo: string, ajuste: { valor: number; dia: string; naoAconteceu?: boolean }) => {
      const item = achar(itemId);
      const id = idDoPeriodo(itemId, periodo), atual = get().cofreLancamentos.find(entry => entry.id === id);
      return gravar({ id, kind: item.kind === 'income' ? 'in' : 'out', valor: centavos(ajuste.valor), dia: conferirDia(ajuste.dia), registradoEm: atual?.registradoEm ?? agora(),
        descricao: item.nome, itemId, periodo, automatico: true, ...(ajuste.naoAconteceu ? { naoAconteceu: true } : {}) });
    },

    /** "Paguei": debita do saldo e marca o ciclo da conta, se ela estiver nos Ciclos. */
    pagarNoCofre: (itemId: string, periodo: string, opcoes: { valor?: number; dia?: string } = {}): Lancamento => {
      const lancamento = pagar(itemId, periodo, opcoes);
      const item = achar(itemId), habit = item.kind === 'bill' ? nosCiclos(get().habits, itemId) : undefined;
      if (habit && !conclusoesDoPeriodo(habit, item, periodo).length) {
        get().completeHabit(habit.id, 0, lancamento.dia === hoje() ? new Date() : dataDe(lancamento.dia), { contaPeriodo: periodo });
      }
      return lancamento;
    },

    /** Desfaz o pagamento: o valor volta para o saldo e o ciclo é desmarcado. */
    desfazerPagamento: (itemId: string, periodo: string) => {
      const atual = pagamentoDe(get().cofreLancamentos, itemId, periodo);
      if (atual) tirar(atual.id);
      const item = get().cofreItens.find(entry => entry.id === itemId);
      const habit = cicloDoCofre(get().habits, itemId);
      if (!item || item.kind !== 'bill' || !habit) return;
      conclusoesDoPeriodo(habit, item, periodo).forEach(conclusao => get().uncompleteHabit(habit.id, completionDay(conclusao), conclusao.contaPeriodo ?? periodo));
    },

    /** Chamada pela conclusão do ciclo da conta, venha de onde vier. O id do pagamento é o mesmo em todos os aparelhos. */
    registrarPagamentoDoCiclo: (itemId: string, periodo: string, quando: Date, valor?: number) => {
      if (!pagamentoDe(get().cofreLancamentos, itemId, periodo)) pagar(itemId, periodo, { valor, dia: chaveDe(quando) > hoje() ? hoje() : chaveDe(quando) });
    },
    removerPagamentosDoCiclo: (itemId: string, periodos: readonly string[]) => {
      periodos.forEach(periodo => { const atual = pagamentoDe(get().cofreLancamentos, itemId, periodo); if (atual) tirar(atual.id); });
    },

    colocarContaNosCiclos: (id: string): Habit => {
      const conta = achar(id), agenda = agendaDaConta(conta);
      if (conta.kind !== 'bill' || !agenda) throw new Error('Só contas semanais, mensais ou anuais vão para os Ciclos.');
      const existente = cicloDoCofre(get().habits, id);
      if (existente) retomar(existente, { recurrenceType: 'PERIOD', recurrenceConfig: agenda });
      else get().addHabit({ title: tituloDaConta(conta.nome), description: '', ...AREAS_DA_CONTA, recurrenceType: 'PERIOD', recurrenceConfig: agenda,
        sourceModule: MODULO_DO_COFRE, sourceRefId: id, effortLevel: 1, baseValue: BASE_DA_CONTA, plannedPoints: BASE_DA_CONTA, plannedTimeMinutes: 0, startDate: inicioDoCiclo(conta) });
      return nosCiclos(get().habits, id)!;
    },

    /** Quem já tem o ciclo "Pagar a internet" liga a conta a ele: pontos e áreas continuam os do ciclo. */
    ligarContaAoCiclo: (id: string, habitId: string): Habit => {
      const conta = achar(id), agenda = agendaDaConta(conta), habit = get().habits.find(entry => entry.id === habitId);
      if (conta.kind !== 'bill' || !agenda) throw new Error('Só contas semanais, mensais ou anuais vão para os Ciclos.');
      if (!habit || habit.sourceModule || habit.childHabits.length || habit.recurrenceType !== 'PERIOD' || habit.recurrenceConfig.per !== agenda.per || (habit.recurrenceConfig.times ?? 1) > 1) {
        throw new Error('Escolha um ciclo de período com a mesma repetição da conta.');
      }
      encerrar(nosCiclos(get().habits, id));
      retomar(habit, { sourceModule: MODULO_DO_COFRE, sourceRefId: id });
      return get().habits.find(entry => entry.id === habitId)!;
    },

    tirarContaDosCiclos: (id: string) => { encerrar(nosCiclos(get().habits, id)); },

    colocarRevisaoNosCiclos: (): Habit => {
      const existente = cicloDoCofre(get().habits, REVISAO);
      if (existente) retomar(existente);
      else get().addHabit({ title: 'Revisão do Cofre', description: 'Conferir o que entrou e saiu, acertar o saldo e olhar os próximos 7 dias.', ...AREAS_DA_REVISAO,
        recurrenceType: 'PERIOD', recurrenceConfig: { per: 'week' }, sourceModule: MODULO_DO_COFRE, sourceRefId: REVISAO,
        effortLevel: 1, baseValue: BASE_DA_REVISAO, plannedPoints: BASE_DA_REVISAO, plannedTimeMinutes: MINUTOS_DA_REVISAO });
      return nosCiclos(get().habits, REVISAO)!;
    },
    tirarRevisaoDosCiclos: () => { encerrar(nosCiclos(get().habits, REVISAO)); },
  };
}
