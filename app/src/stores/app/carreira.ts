/**
 * Módulo Carreira (ADR-034). Tudo é item de `listasItens` sob `ID_DA_CARREIRA`; o trabalho de hoje continua no Ofício. Nada paga ponto
 * novo: o passo ou a entrevista que vira encargo é um encargo comum, em Fogo › Carreira.
 */
import {
  AREA_DA_CARREIRA, ENCONTROS_POR_VAGA, ETAPAS, MODULO_DA_CARREIRA, PASSOS_POR_META, SUBAREA_DAS_METAS, SUBAREA_DAS_VAGAS,
  conferirCargo, conferirContato, conferirEncontro, conferirFeito, conferirMeta, conferirPeriodo, conferirVaga, etapaDoOficio, inicioDoCargoAtual, semVazios,
  type Cargo, type Contato, type EntradaDeCargo, type EntradaDeContato, type EntradaDeEncontro, type EntradaDeFeito, type EntradaDeMeta, type EntradaDeVaga, type Feito, type Meta, type VagaGuardada,
} from '@/lib/carreira/regras';
import { ID_DO_CURRICULO, conferirCurriculo, conferirTrabalho, curriculoDe, type Curriculo, type EntradaDeCurriculo, type EntradaDeTrabalho, type Trabalho } from '@/lib/carreira/curriculo';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ID_DA_CARREIRA, LIMITES, type EtapaDaVaga, type ItemDeLista, type MetaDeCarreira, type RegistroDasListas, type TrabalhoDoPortfolio, type Vaga } from '@/lib/listas/tipos';
import { AREA_DO_NEGOCIO, MODULO_DO_NEGOCIO, SUBAREA_DAS_METAS_DO_NEGOCIO } from '@/lib/negocio/regras';
import { paraEntrada, versaoEm } from '@/lib/oficio/jornada';
import type { Task } from '@/types';
import type { StoreGet, StoreSet } from './types';

const daCarreira = (item: RegistroDasListas): item is ItemDeLista & { carreira: NonNullable<ItemDeLista['carreira']> } => item.kind === 'item' && item.paiId === ID_DA_CARREIRA && !!item.carreira;

export function createCarreiraSlice(set: StoreSet, get: StoreGet) {
  const hoje = () => dailyDateKey(new Date());
  const achar = <T extends ItemDeLista>(id: string, tipo: string): T => {
    const achado = get().listasItens.find(item => item.id === id && daCarreira(item) && item.carreira.tipo === tipo);
    if (!achado) throw new Error('Isto não está mais aqui.');
    return achado as T;
  };
  const por = <T extends ItemDeLista>(item: T): T => {
    set(state => ({ listasItens: state.listasItens.some(outro => outro.id === item.id) ? state.listasItens.map(outro => outro.id === item.id ? item : outro) : [...state.listasItens, item] }));
    return item;
  };
  const novo = <T extends object>(certo: T, antes?: ItemDeLista) => ({ id: antes?.id ?? crypto.randomUUID(), kind: 'item' as const, paiId: ID_DA_CARREIRA, ...certo, cadastro: antes?.cadastro ?? hoje() });
  const meta = (id: string) => achar<Meta>(id, 'meta'), vaga = (id: string) => achar<VagaGuardada>(id, 'vaga');
  const mudarMeta = (atual: Meta, parte: Partial<MetaDeCarreira>) => por<Meta>({ ...atual, carreira: semVazios({ ...atual.carreira, ...parte }) });
  const mudarVaga = (atual: VagaGuardada, parte: Partial<Vaga>) => por<VagaGuardada>({ ...atual, carreira: semVazios({ ...atual.carreira, ...parte }) });
  const tarefaDe = (id: string | undefined) => get().tasks.find(tarefa => tarefa.id === id);
  const encargo = (entrada: { title: string; dueDate?: string; description?: string; subareaId: string }, refId: string, negocio = false): Task => {
    const tarefa = get().addTask({ ...entrada, areaId: negocio ? AREA_DO_NEGOCIO : AREA_DA_CARREIRA, elementId: 'fogo' });
    get().updateTask(tarefa.id, { sourceModule: negocio ? MODULO_DO_NEGOCIO : MODULO_DA_CARREIRA, sourceRefId: refId });
    return tarefa;
  };
  const oficioDe = (id: string) => {
    const oficio = get().workJobs.find(item => item.id === id);
    if (!oficio) throw new Error('Este trabalho não está mais no Ofício.');
    return oficio;
  };

  return {
    // ── trajetória ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
    guardarCargo: (entrada: EntradaDeCargo, id?: string): Cargo => {
      const antes = id ? achar<Cargo>(id, 'cargo') : undefined;
      return por<Cargo>(novo(conferirCargo(entrada, hoje(), antes?.carreira.oficioId), antes));
    },
    /** O cargo de até aqui vira história, com os feitos dele, e o Ofício passa a mostrar o novo. Jornada, horas e pontos não mudam. */
    mudarDeCargo: (oficioId: string, entrada: { cargo: string; quando: string }): Cargo => {
      const oficio = oficioDe(oficioId), dia = hoje(), cargo = entrada.cargo.replace(/\s+/g, ' ').trim(), antigo = oficio.cargo || oficio.profissao.texto, de = inicioDoCargoAtual(get().listasItens, oficio);
      if (oficio.encerramento && oficio.encerramento < dia) throw new Error('Este trabalho já foi encerrado.');
      if (!cargo) throw new Error('Diga qual é o novo cargo.');
      if (cargo.length > LIMITES.nome) throw new Error('Use um nome mais curto.');
      if (cargo === antigo) throw new Error('É o mesmo cargo de agora.');
      if (!entrada.quando) throw new Error('Diga quando mudou.');
      try { conferirPeriodo(de, entrada.quando, dia); } catch (falha) { throw falha instanceof Error && falha.message.startsWith('A saída') ? new Error('Essa data é de antes de você entrar no cargo de agora.') : falha; }
      const passado = novo(conferirCargo({ cargo: antigo, empresa: oficio.empresa, de, ate: entrada.quando }, dia, oficioId)) as Cargo;
      get().updateOficio(oficioId, { ...paraEntrada(oficio, versaoEm(oficio, dia) ?? oficio.versoes.at(-1)!), cargo });
      set(state => ({ listasItens: [...state.listasItens.map(item => daCarreira(item) && item.carreira.tipo === 'feito' && item.carreira.em === etapaDoOficio(oficioId) ? { ...item, carreira: { ...item.carreira, em: passado.id } } : item), passado] }));
      return passado;
    },
    guardarFeito: (etapaId: string, entrada: EntradaDeFeito, id?: string): Feito => {
      const oficioId = etapaId.startsWith('oficio:') ? etapaId.slice(7) : '';
      if (oficioId) oficioDe(oficioId); else achar<Cargo>(etapaId, 'cargo');
      return por<Feito>(novo(conferirFeito(entrada, etapaId, hoje()), id ? achar<Feito>(id, 'feito') : undefined));
    },

    // ── metas ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    guardarMetaDeCarreira: (entrada: EntradaDeMeta, id?: string): Meta => {
      const antes = id ? meta(id) : undefined, { nome, porque, ate } = conferirMeta(entrada);
      return por<Meta>(novo({ nome, carreira: semVazios<MetaDeCarreira>({ ...(antes?.carreira ?? { negocio: entrada.negocio ? true as const : undefined }), tipo: 'meta', porque, ate }) }, antes));
    },
    acrescentarPasso: (metaId: string, texto: string) => {
      const atual = meta(metaId), passos = atual.carreira.passos ?? [], limpo = texto.replace(/\s+/g, ' ').trim().slice(0, LIMITES.nome);
      if (!limpo) throw new Error('Escreva o passo.');
      if (passos.length >= PASSOS_POR_META) throw new Error(`Use até ${PASSOS_POR_META} passos por meta.`);
      mudarMeta(atual, { passos: [...passos, { id: crypto.randomUUID(), texto: limpo }] });
    },
    /** Com encargo, marcar aqui conclui o encargo, que paga o de sempre. Devolve os pontos dele. */
    marcarPasso: (metaId: string, passoId: string, feito: boolean): number => {
      const passo = meta(metaId).carreira.passos?.find(outro => outro.id === passoId);
      if (!passo) throw new Error('Este passo não está mais aqui.');
      const tarefa = tarefaDe(passo.tarefaId);
      let pontos = 0;
      if (tarefa && tarefa.isCompleted !== feito) { if (feito) pontos = get().completeTask(tarefa.id); else get().uncompleteTask(tarefa.id); }
      const atual = meta(metaId);
      mudarMeta(atual, { passos: atual.carreira.passos?.map(outro => outro.id === passoId ? semVazios({ ...outro, feito: feito ? hoje() : undefined }) : outro) });
      return pontos;
    },
    /** O encargo do passo continua nos encargos. */
    tirarPasso: (metaId: string, passoId: string) => { const atual = meta(metaId); mudarMeta(atual, { passos: atual.carreira.passos?.filter(passo => passo.id !== passoId) }); },
    passoNosEncargos: (metaId: string, passoId: string): Task => {
      const atual = meta(metaId), passo = atual.carreira.passos?.find(outro => outro.id === passoId);
      if (!passo) throw new Error('Este passo não está mais aqui.');
      if (tarefaDe(passo.tarefaId)) throw new Error('Este passo já está nos encargos.');
      if (passo.feito) throw new Error('Este passo já foi feito.');
      const tarefa = encargo({ title: passo.texto, description: `Meta: ${atual.nome}`, subareaId: atual.carreira.negocio ? SUBAREA_DAS_METAS_DO_NEGOCIO : SUBAREA_DAS_METAS }, metaId, atual.carreira.negocio);
      mudarMeta(atual, { passos: atual.carreira.passos?.map(outro => outro.id === passoId ? { ...outro, tarefaId: tarefa.id } : outro) });
      return tarefa;
    },
    fecharMetaDeCarreira: (id: string, como: 'cumpri' | 'soltei') => { mudarMeta(meta(id), { fim: { dia: hoje(), como } }); },
    reabrirMetaDeCarreira: (id: string) => { mudarMeta(meta(id), { fim: undefined }); },

    // ── vagas ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    guardarVaga: (entrada: EntradaDeVaga, id?: string): VagaGuardada => {
      const antes = id ? vaga(id) : undefined, { nome, empresa, link, salario, contatoId, nota } = conferirVaga(entrada);
      if (contatoId) achar<Contato>(contatoId, 'contato');
      return por<VagaGuardada>(novo({ nome, carreira: semVazios<Vaga>({ ...antes?.carreira, tipo: 'vaga', etapa: antes?.carreira.etapa ?? 'quero', mudou: antes?.carreira.mudou ?? hoje(), empresa, link, salario, contatoId, sobre: nota }) }, antes));
    },
    mudarEtapaDaVaga: (id: string, etapa: EtapaDaVaga) => {
      if (!ETAPAS.some(item => item.id === etapa)) throw new Error('Escolha a etapa de novo.');
      const atual = vaga(id);
      if (atual.carreira.etapa !== etapa) mudarVaga(atual, { etapa, mudou: hoje() });
    },
    guardarEncontro: (vagaId: string, entrada: EntradaDeEncontro, id?: string) => {
      const atual = vaga(vagaId), encontros = atual.carreira.encontros ?? [], certo = conferirEncontro(entrada), antes = encontros.find(item => item.id === id);
      if (id && !antes) throw new Error('Esta conversa não está mais aqui.');
      if (!id && encontros.length >= ENCONTROS_POR_VAGA) throw new Error(`Use até ${ENCONTROS_POR_VAGA} conversas por vaga.`);
      const guardado = semVazios({ id: id ?? crypto.randomUUID(), ...certo, tarefaId: antes?.tarefaId }), tarefa = tarefaDe(antes?.tarefaId);
      // O encargo ainda aberto acompanha o dia e a hora novos.
      if (tarefa && !tarefa.isCompleted) get().updateTask(tarefa.id, { dueDate: certo.dia, dueScope: null, description: certo.hora ? `Às ${certo.hora}` : '' });
      // Marcar uma conversa já diz em que etapa a vaga está; quem está adiante não volta.
      const anda = !id && (atual.carreira.etapa === 'quero' || atual.carreira.etapa === 'enviada');
      mudarVaga(atual, { encontros: antes ? encontros.map(item => item.id === id ? guardado : item) : [...encontros, guardado], ...(anda ? { etapa: 'conversa' as const, mudou: hoje() } : {}) });
    },
    tirarEncontro: (vagaId: string, id: string) => { const atual = vaga(vagaId); mudarVaga(atual, { encontros: atual.carreira.encontros?.filter(item => item.id !== id) }); },
    encontroNosEncargos: (vagaId: string, id: string): Task => {
      const atual = vaga(vagaId), encontro = atual.carreira.encontros?.find(item => item.id === id);
      if (!encontro) throw new Error('Esta conversa não está mais aqui.');
      if (tarefaDe(encontro.tarefaId)) throw new Error('Esta conversa já está nos encargos.');
      if (encontro.dia < hoje()) throw new Error('Esta conversa já passou.');
      const tarefa = encargo({ title: `${encontro.nome} · ${atual.carreira.empresa ?? atual.nome}`, dueDate: encontro.dia, ...(encontro.hora ? { description: `Às ${encontro.hora}` } : {}), subareaId: SUBAREA_DAS_VAGAS }, vagaId);
      mudarVaga(atual, { encontros: atual.carreira.encontros?.map(item => item.id === id ? { ...item, tarefaId: tarefa.id } : item) });
      return tarefa;
    },

    // ── contatos ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    guardarContato: (entrada: EntradaDeContato, id?: string): Contato => {
      const antes = id ? achar<Contato>(id, 'contato') : undefined;
      return por<Contato>(novo(conferirContato(entrada, antes?.carreira.ultima), antes));
    },
    /** Só anota o dia. Com `null`, volta a não ter dia. */
    faleiComContato: (id: string, dia: string | null) => { const atual = achar<Contato>(id, 'contato'); por<Contato>({ ...atual, carreira: semVazios({ ...atual.carreira, ultima: dia ?? undefined }) }); },

    // ── currículo e portfólio ───────────────────────────────────────────────────────────────────────────────────────────────────
    /** Um só, com id fixo: dois aparelhos que o criam separados chegam ao mesmo. */
    guardarCurriculo: (entrada: EntradaDeCurriculo): Curriculo => {
      const antes = curriculoDe(get().listasItens);
      return por<Curriculo>({ ...novo(conferirCurriculo(entrada, antes?.carreira.fora), antes), id: ID_DO_CURRICULO });
    },
    /** Põe ou tira do currículo; não mexe no original. */
    alternarNoCurriculo: (id: string) => {
      const atual = achar<Curriculo>(ID_DO_CURRICULO, 'curriculo'), fora = atual.carreira.fora ?? [];
      por<Curriculo>({ ...atual, carreira: semVazios({ ...atual.carreira, fora: fora.includes(id) ? fora.filter(outro => outro !== id) : [...fora, id] }) });
    },
    guardarTrabalho: (entrada: EntradaDeTrabalho, { id, de }: { id?: string; de?: TrabalhoDoPortfolio['de'] } = {}): Trabalho => {
      const antes = id ? achar<Trabalho>(id, 'trabalho') : undefined;
      return por<Trabalho>(novo(conferirTrabalho(entrada, hoje(), antes ? antes.carreira.de : de), antes));
    },

    /** O cargo leva os feitos dele. A vaga e a meta não levam os encargos que nasceram delas. */
    removerDaCarreira: (id: string) => set(state => ({
      listasItens: state.listasItens.filter(item => !(daCarreira(item) && (item.id === id || (item.carreira.tipo === 'feito' && item.carreira.em === id))))
        .map(item => daCarreira(item) && item.carreira.tipo === 'vaga' && item.carreira.contatoId === id ? { ...item, carreira: semVazios({ ...item.carreira, contatoId: undefined }) } : item),
    })),
  };
}
