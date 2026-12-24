/**
 * Negócio próprio (ADR-035). Tudo é item de `listasItens` sob `ID_DO_NEGOCIO`. O dinheiro recebido vira lançamento do Cofre, se a pessoa
 * quiser; as horas são do Ofício. Nada paga ponto novo: a entrega que vira encargo é um encargo comum, em Fogo › Empreendedorismo.
 */
import { semVazios } from '@/lib/carreira/regras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ID_DO_NEGOCIO, type EtapaDoTrabalho, type ItemDeLista, type RegistroDasListas, type TrabalhoDoNegocio } from '@/lib/listas/tipos';
import {
  AREA_DO_NEGOCIO, ETAPAS_DO_TRABALHO, ID_DOS_DADOS, LINHAS_POR_TRABALHO, MODULO_DO_NEGOCIO, RECEBIDOS_POR_TRABALHO, SUBAREA_DA_ENTREGA,
  clientesDe, conferirCliente, conferirDados, conferirLinha, conferirRecebido, conferirServico, conferirTrabalhoDoNegocio, dadosDoNegocio, paraQuem,
  type Cliente, type Dados, type EntradaDeCliente, type EntradaDeLinha, type EntradaDeServico, type EntradaDeTrabalhoDoNegocio, type EntradaDosDados, type Servico, type TrabalhoFeito,
} from '@/lib/negocio/regras';
import type { Task } from '@/types';
import type { StoreGet, StoreSet } from './types';

const doNegocio = (item: RegistroDasListas): item is ItemDeLista & { negocio: NonNullable<ItemDeLista['negocio']> } => item.kind === 'item' && item.paiId === ID_DO_NEGOCIO && !!item.negocio;

export function createNegocioSlice(set: StoreSet, get: StoreGet) {
  const hoje = () => dailyDateKey(new Date());
  const achar = <T extends ItemDeLista>(id: string, tipo: string): T => {
    const achado = get().listasItens.find(item => item.id === id && doNegocio(item) && item.negocio.tipo === tipo);
    if (!achado) throw new Error('Isto não está mais aqui.');
    return achado as T;
  };
  const por = <T extends ItemDeLista>(item: T): T => {
    const limpo = semVazios(item);
    set(state => ({ listasItens: state.listasItens.some(outro => outro.id === limpo.id) ? state.listasItens.map(outro => outro.id === limpo.id ? limpo : outro) : [...state.listasItens, limpo] }));
    return limpo;
  };
  const novo = <T extends object>(certo: T, antes?: ItemDeLista) => ({ id: antes?.id ?? crypto.randomUUID(), kind: 'item' as const, paiId: ID_DO_NEGOCIO, ...certo, cadastro: antes?.cadastro ?? hoje() });
  const trabalho = (id: string) => achar<TrabalhoFeito>(id, 'trabalho');
  const mudar = (atual: TrabalhoFeito, parte: Partial<TrabalhoDoNegocio>) => por<TrabalhoFeito>({ ...atual, negocio: semVazios({ ...atual.negocio, ...parte }) });
  const tarefaDe = (id: string | undefined) => get().tasks.find(tarefa => tarefa.id === id);

  return {
    /** Um só, com id fixo: dois aparelhos que o criam separados chegam ao mesmo. */
    guardarDadosDoNegocio: (entrada: EntradaDosDados): Dados => por<Dados>({ ...novo(conferirDados(entrada), dadosDoNegocio(get().listasItens)), id: ID_DOS_DADOS }),
    guardarServico: (entrada: EntradaDeServico, id?: string): Servico => {
      const antes = id ? achar<Servico>(id, 'servico') : undefined;
      return por<Servico>(novo(conferirServico(entrada, antes?.negocio.parado), antes));
    },
    /** Parado, não aparece para escolher; os trabalhos que o usaram ficam como estão. */
    pararServico: (id: string, parado: boolean) => { const atual = achar<Servico>(id, 'servico'); por<Servico>({ ...atual, negocio: semVazios({ ...atual.negocio, parado: parado ? true as const : undefined }) }); },
    guardarCliente: (entrada: EntradaDeCliente, id?: string): Cliente => por<Cliente>(novo(conferirCliente(entrada), id ? achar<Cliente>(id, 'cliente') : undefined)),

    guardarTrabalhoDoNegocio: (entrada: EntradaDeTrabalhoDoNegocio, id?: string): TrabalhoFeito => {
      const antes = id ? trabalho(id) : undefined, certo = conferirTrabalhoDoNegocio(entrada);
      if (certo.negocio.clienteId && !clientesDe(get().listasItens).some(cliente => cliente.id === certo.negocio.clienteId)) throw new Error('Este cliente não está mais aqui.');
      // O nome que ficou de um cliente apagado só sai quando outro é escolhido.
      const guardado = por<TrabalhoFeito>(novo({ ...certo, negocio: semVazios<TrabalhoDoNegocio>({ ...(antes?.negocio ?? { tipo: 'trabalho', etapa: 'proposta', mudou: hoje() }), ...certo.negocio, ...(certo.negocio.clienteId ? { para: undefined } : {}) }) }, antes));
      const tarefa = tarefaDe(guardado.negocio.tarefaId);
      if (tarefa && !tarefa.isCompleted && guardado.negocio.entrega && antes?.negocio.entrega !== guardado.negocio.entrega) get().updateTask(tarefa.id, { dueDate: guardado.negocio.entrega });
      return guardado;
    },
    mudarEtapaDoTrabalho: (id: string, etapa: EtapaDoTrabalho) => {
      const atual = trabalho(id);
      if (!ETAPAS_DO_TRABALHO.some(item => item.id === etapa)) throw new Error('Escolha uma etapa.');
      if (atual.negocio.etapa !== etapa) mudar(atual, { etapa, mudou: hoje() });
    },
    guardarLinhaDoTrabalho: (id: string, entrada: EntradaDeLinha, linhaId?: string) => {
      const atual = trabalho(id), linhas = atual.negocio.linhas ?? [], certa = conferirLinha(entrada);
      if (linhaId && !linhas.some(item => item.id === linhaId)) throw new Error('Isto não está mais aqui.');
      if (!linhaId && linhas.length >= LINHAS_POR_TRABALHO) throw new Error(`Use até ${LINHAS_POR_TRABALHO} linhas por trabalho.`);
      mudar(atual, { linhas: linhaId ? linhas.map(item => item.id === linhaId ? { id: linhaId, ...certa } : item) : [...linhas, { id: crypto.randomUUID(), ...certa }] });
    },
    tirarLinhaDoTrabalho: (id: string, linhaId: string) => { const atual = trabalho(id); mudar(atual, { linhas: atual.negocio.linhas?.filter(item => item.id !== linhaId) }); },

    /** Recebeu. Com `noCofre`, entra também como dinheiro que chegou no Cofre. */
    receberDoTrabalho: (id: string, entrada: { valor?: number | null; dia: string; noCofre: boolean }) => {
      const atual = trabalho(id), recebidos = atual.negocio.recebidos ?? [], certo = conferirRecebido(entrada, hoje());
      if (recebidos.length >= RECEBIDOS_POR_TRABALHO) throw new Error(`Use até ${RECEBIDOS_POR_TRABALHO} pagamentos por trabalho.`);
      const quem = paraQuem(atual, get().listasItens, get().lacosItens);
      const lancamento = entrada.noCofre ? get().anotarNoCofre({ kind: 'in', ...certo, descricao: quem ? `${atual.nome}, ${quem}` : atual.nome }) : undefined;
      mudar(atual, { recebidos: [...recebidos, semVazios({ id: crypto.randomUUID(), ...certo, lancamentoId: lancamento?.id })] });
    },
    /** Sai daqui e, se estava lá, do Cofre: foi anotado por engano. */
    tirarRecebido: (id: string, recebidoId: string) => {
      const atual = trabalho(id), recebido = atual.negocio.recebidos?.find(item => item.id === recebidoId);
      if (!recebido) return;
      if (recebido.lancamentoId) get().removeLancamento(recebido.lancamentoId);
      mudar(atual, { recebidos: atual.negocio.recebidos?.filter(item => item.id !== recebidoId) });
    },
    entregaNosEncargos: (id: string): Task => {
      const atual = trabalho(id);
      if (tarefaDe(atual.negocio.tarefaId)) throw new Error('A entrega já está nos encargos.');
      const quem = paraQuem(atual, get().listasItens, get().lacosItens);
      const tarefa = get().addTask({ title: `Entregar ${atual.nome}`, dueDate: atual.negocio.entrega, description: quem ? `Cliente: ${quem}` : undefined, areaId: AREA_DO_NEGOCIO, subareaId: SUBAREA_DA_ENTREGA, elementId: 'fogo' });
      get().updateTask(tarefa.id, { sourceModule: MODULO_DO_NEGOCIO, sourceRefId: id });
      mudar(atual, { tarefaId: tarefa.id });
      return tarefa;
    },

    /** O cliente apagado deixa o nome nos trabalhos dele. O que já entrou no Cofre e nos encargos continua lá. */
    removerDoNegocio: (id: string) => {
      const nomes = new Map(get().listasItens.flatMap(item => doNegocio(item) && item.negocio.tipo === 'trabalho' && item.negocio.clienteId === id ? [[item.id, paraQuem(item as TrabalhoFeito, get().listasItens, get().lacosItens)] as const] : []));
      set(state => ({ listasItens: state.listasItens.filter(item => !(doNegocio(item) && item.id === id))
        .map(item => nomes.has(item.id) && doNegocio(item) && item.negocio.tipo === 'trabalho' ? { ...item, negocio: semVazios({ ...item.negocio, clienteId: undefined, para: nomes.get(item.id) }) } : item) }));
    },
  };
}
