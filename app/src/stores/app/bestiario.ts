/**
 * Módulo Bestiário (ADR-030). Dois tipos de ciclo `modulo_bestiario`, os dois pelo motor comum, base 5:
 *
 * - `bestiario-rotina`, um só para todos os bichos, fora da Harmonia: conclui quando o dia está resolvido e ao menos um item foi feito
 *   pela pessoa. Só sai ao desmarcar um item; mexer na rotina, guardar ou apagar um bicho nunca tira o que já pagou.
 * - um por cuidado "a cada N dias, da última vez", por bicho.
 *
 * O bicho mora no Laços: criar, renomear, guardar e apagar passam por lá, e o Laços avisa aqui (`conferirBichos`, `tirarDoBestiario`).
 * Vacina e consulta marcadas são encargos comuns com data.
 */
import { diaDaRotina, diasComRotina, proximaVez, rotinaDe } from '@/lib/bestiario/rotina';
import { ehFotoDoBicho } from '@/lib/bestiario/foto';
import { chaveDoNome, vacinasAbertas } from '@/lib/bestiario/saude';
import {
  AREA_DO_BESTIARIO, CICLO_DA_ROTINA, ESPECIES, MODULO_DO_BESTIARIO, NOME_DA_CHEGADA, REF_DA_ROTINA, SUBAREA_DO_BESTIARIO, TIPOS_DA_ROTINA, bichosDe, cuidadosDoBicho, fichasDe, idDoCicloDoBicho, idDoFeito, idDoPeso,
  type Bicho, type Consulta, type CuidadoDoBicho, type Especie, type FichaDoBicho, type FotoGuardada, type ItemDaRotina, type ItemDoBestiario, type Peso, type QuemCuidou, type RegistroDaRotina, type RegistroDoBestiario, type Sexo, type TipoDaRotina, type Vacina,
} from '@/lib/bestiario/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { preservadosDe } from '@/lib/domain/preservados';
import type { DataAnual, Pessoa } from '@/lib/lacos/tipos';
import { somarDias } from '@/lib/temporal/ultima-vez';
import type { Habit, RecurrenceType } from '@/types';
import type { StoreGet, StoreSet } from './types';

export interface EntradaDeBicho {
  apelido: string; especie?: Especie; raca?: string; sexo?: Sexo; castrado?: boolean; veterinario?: string; ondeFica?: string;
  nascimento?: DataAnual; chegada?: DataAnual; lembrar?: string[];
}
export interface EntradaDeRotina { tipo: TipoDaRotina; /** Obrigatório no item próprio. */ titulo?: string; vezes: number; dias?: number[]; comeco?: string; fim?: string }
export interface EntradaDeCuidadoDoBicho { titulo: string; cadaDias: number; ultimaVez?: string }
export interface EntradaDeVacina { nome: string; dia?: string; proxima?: string; lote?: string; nota?: string; valor?: number }
export interface EntradaDeConsulta { dia: string; motivo: string; aconteceu: boolean; nota?: string; valor?: number }
export interface EntradaDeFoto { foto: string; de: FotoGuardada['de']; dia?: string; nota?: string }

const BASE = 5;
/** Até quando um dia passado ainda se completa sozinho, ao juntar dois aparelhos. */
const DIAS_PARA_JUNTAR = 30;
const chaveValida = (dia: string | undefined): dia is string => !!dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) && !Number.isNaN(Date.parse(`${dia}T12:00:00Z`));
const texto = (valor: string | undefined, limite = 120) => valor?.trim().slice(0, limite) || undefined;
const hoje = () => dailyDateKey(new Date());
const meioDia = (dia: string) => new Date(`${dia}T12:00:00`);
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const feitoNoDia = (habit: Habit | undefined, dia: string) => !!habit?.completions.some(feita => feita.dateKey === dia);
/** A rotina só se conclui num dia que os registros dizem que paga, e só sai quando eles deixam de dizer. */
export const ehCicloDaRotina = (habit: Pick<Habit, 'id' | 'sourceModule'> | undefined): boolean => habit?.sourceModule === MODULO_DO_BESTIARIO && habit.id === CICLO_DA_ROTINA;

export function createBestiarioSlice(set: StoreSet, get: StoreGet) {
  const achar = <T extends ItemDoBestiario>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().bestiarioItens.find((outro): outro is T => outro.id === id && outro.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  const registro = <T extends RegistroDoBestiario>(id: string, kind: T['kind']): T => {
    const achado = get().bestiarioRegistros.find((outro): outro is T => outro.id === id && outro.kind === kind);
    if (!achado) throw new Error('Registro não encontrado.');
    return achado;
  };
  const gravarItem = (novo: ItemDoBestiario) => set(state => ({ bestiarioItens: state.bestiarioItens.some(outro => outro.id === novo.id) ? state.bestiarioItens.map(outro => outro.id === novo.id ? novo : outro) : [...state.bestiarioItens, novo] }));
  const gravarRegistro = (novo: RegistroDoBestiario) => set(state => ({ bestiarioRegistros: state.bestiarioRegistros.some(outro => outro.id === novo.id) ? state.bestiarioRegistros.map(outro => outro.id === novo.id ? novo : outro) : [...state.bestiarioRegistros, novo] }));

  const bichos = () => bichosDe(get().lacosItens, get().bestiarioItens);
  const bicho = (id: string): Bicho => {
    const achado = bichos().find(outro => outro.id === id);
    if (!achado) throw new Error('Bicho não encontrado.');
    return achado;
  };
  const presente = (id: string): Bicho => { const achado = bicho(id); if (achado.guardado) throw new Error('Este bicho está guardado.'); return achado; };
  /** O bicho que veio do Laços só ganha ficha quando a pessoa guarda algo dele aqui. */
  const garantirFicha = (id: string): FichaDoBicho => {
    const { ficha, apelido } = bicho(id);
    if (ficha) return ficha;
    const nova: FichaDoBicho = { id, kind: 'bicho', apelido, cadastro: hoje() };
    gravarItem(nova);
    return nova;
  };

  // ── ciclos ────────────────────────────────────────────────────────────────────────────────────
  const ciclo = (id: string) => get().habits.find(habit => habit.id === id);
  const criarCiclo = (id: string, dados: Partial<Habit>): Habit => {
    const criado = get().addHabit({
      sourceModule: MODULO_DO_BESTIARIO, elementId: 'agua', areaId: AREA_DO_BESTIARIO, subareaId: SUBAREA_DO_BESTIARIO, areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
      baseValue: BASE, plannedPoints: BASE, plannedTimeMinutes: 0, effortLevel: 1, ...dados,
    });
    set(state => ({ habits: state.habits.map(outro => outro.id === criado.id ? { ...outro, id } : outro) }));
    return ciclo(id)!;
  };
  const encerrar = (id: string) => {
    const habit = ciclo(id);
    if (habit && !habit.recurrenceConfig.until) get().updateHabit(id, { recurrenceConfig: { ...habit.recurrenceConfig, until: somarDias(hoje(), -1) } });
  };

  /** A linha em Ciclos aparece nos dias em que algum bicho tem algo a fazer. Sem rotina, fica encerrada. */
  const acertarAgenda = () => {
    const dias = diasComRotina(get().bestiarioItens, hoje()), habit = ciclo(CICLO_DA_ROTINA);
    if (dias && !dias.length) { encerrar(CICLO_DA_ROTINA); return; }
    const agenda = dias ? { recurrenceType: 'WEEKLY' as RecurrenceType, recurrenceConfig: { daysOfWeek: dias } } : { recurrenceType: 'DAILY' as RecurrenceType, recurrenceConfig: {} };
    if (!habit) criarCiclo(CICLO_DA_ROTINA, { ...agenda, title: 'Cuidar dos bichos', description: 'A rotina do dia dos seus bichos. Os itens ficam no Bestiário.', sourceRefId: REF_DA_ROTINA });
    else if (habit.recurrenceType !== agenda.recurrenceType || !!habit.recurrenceConfig.until || (dias && !igual(habit.recurrenceConfig.daysOfWeek, dias))) get().updateHabit(CICLO_DA_ROTINA, agenda);
  };
  const diaPaga = (dia: string) => diaDaRotina(get().bestiarioItens, get().bestiarioRegistros, dia).paga;
  /** Conclui o dia que passou a pagar. Só com `tirar` (a pessoa desmarcou um item) a conclusão pode sair. Devolve os pontos. */
  const acertarDia = (dia: string, tirar = false): number => {
    const paga = diaPaga(dia), feito = feitoNoDia(ciclo(CICLO_DA_ROTINA), dia);
    if (paga === feito || (!paga && !tirar)) return 0;
    if (!paga) { get().uncompleteHabitChild(CICLO_DA_ROTINA, meioDia(dia)); return 0; }
    // Se a pessoa apagou o ciclo, o que o dia pagou já foi guardado no personagem: não paga outra vez.
    if (preservadosDe(get().user).some(({ evento }) => evento?.subjectId === CICLO_DA_ROTINA && evento.day === dia)) return 0;
    if (!ciclo(CICLO_DA_ROTINA)) acertarAgenda();
    return ciclo(CICLO_DA_ROTINA) ? get().completeHabitChild(CICLO_DA_ROTINA, 0, dia === hoje() ? new Date() : meioDia(dia)) : 0;
  };

  /** O ciclo do cuidado acompanha o cadastro e o apelido; com o bicho guardado, para. */
  const acertarCuidado = (cuidado: CuidadoDoBicho) => {
    const dono = bichos().find(outro => outro.id === cuidado.paiId), id = idDoCicloDoBicho(cuidado.id), habit = ciclo(id);
    if (!dono || dono.guardado) { encerrar(id); return; }
    const title = `${cuidado.titulo} · ${dono.apelido}`;
    const recurrenceConfig = { everyDays: cuidado.cadaDias, fromLast: true, anchor: cuidado.ultimaVez ? somarDias(cuidado.ultimaVez, cuidado.cadaDias) : cuidado.cadastro };
    if (!habit) criarCiclo(id, { title, description: 'Cuidado do Bestiário.', sourceRefId: cuidado.id, recurrenceType: 'INTERVAL', recurrenceConfig, startDate: meioDia(cuidado.cadastro) });
    else if (habit.title !== title || !igual(habit.recurrenceConfig, recurrenceConfig)) get().updateHabit(id, { title, recurrenceType: 'INTERVAL', recurrenceConfig });
  };

  // ── encargos de vacina e consulta ─────────────────────────────────────────────────────────────
  /**
   * A próxima dose e a consulta marcada têm um encargo aberto; o que deixou de valer (bicho guardado, dose mais nova, data tirada)
   * perde o seu, se ainda não foi feito. Encargo que a pessoa apagou não volta. Data que já passou não cria encargo novo.
   */
  const acertarEncargos = (bichoId: string) => {
    const dono = bichos().find(outro => outro.id === bichoId), abertas = new Set(vacinasAbertas(get().bestiarioRegistros, bichoId).map(vacina => vacina.id));
    for (const item of get().bestiarioRegistros) {
      if (item.paiId !== bichoId || (item.kind !== 'vacina' && item.kind !== 'consulta')) continue;
      const quando = !dono || dono.guardado ? undefined : item.kind === 'vacina' ? (abertas.has(item.id) ? item.proxima : undefined) : item.situacao === 'marcada' ? item.dia : undefined;
      const tarefa = get().tasks.find(outra => outra.id === item.tarefaId);
      if (!quando) {
        if (!tarefa || tarefa.isCompleted) continue;
        get().deleteTask(tarefa.id);
        gravarRegistro(limpo({ ...item, tarefaId: undefined }));
        continue;
      }
      const title = `${item.kind === 'vacina' ? `Vacina ${item.nome}` : item.motivo} · ${dono!.apelido}`;
      if (tarefa) { if (!tarefa.isCompleted && (tarefa.title !== title || String(tarefa.dueDate ?? '').slice(0, 10) !== quando)) get().updateTask(tarefa.id, { title, dueDate: quando }); continue; }
      if (item.tarefaId || quando < hoje()) continue;
      const nova = get().addTask({ title, dueDate: quando, areaId: AREA_DO_BESTIARIO, subareaId: SUBAREA_DO_BESTIARIO, elementId: 'agua' });
      get().updateTask(nova.id, { sourceModule: MODULO_DO_BESTIARIO, sourceRefId: item.id });
      gravarRegistro({ ...item, tarefaId: nova.id });
    }
  };
  const tirarEncargo = (tarefaId: string | undefined) => { const tarefa = get().tasks.find(outra => outra.id === tarefaId); if (tarefa && !tarefa.isCompleted) get().deleteTask(tarefa.id); };
  const concluirEncargo = (tarefaId: string | undefined): number => { const tarefa = get().tasks.find(outra => outra.id === tarefaId); return tarefa && !tarefa.isCompleted ? get().completeTask(tarefa.id) : 0; };

  // ── rotina ────────────────────────────────────────────────────────────────────────────────────
  /** Fecha o item sem mexer no passado: vale até hoje se já estava resolvido hoje; senão, até ontem. O que nasceu hoje some. */
  const fechar = (item: ItemDaRotina, extra: Partial<ItemDaRotina> = {}) => {
    const dia = hoje(), linha = diaDaRotina(get().bestiarioItens, get().bestiarioRegistros, dia).linhas.find(outra => outra.item.id === item.id);
    const ate = linha?.resolvida ? dia : somarDias(dia, -1);
    if (ate >= item.desde || extra.pausado) { gravarItem({ ...item, ate, ...extra }); return; }
    set(state => ({ bestiarioItens: state.bestiarioItens.filter(outro => outro.id !== item.id), bestiarioRegistros: state.bestiarioRegistros.filter(outro => outro.kind !== 'feito' || outro.paiId !== item.id) }));
  };
  const validarRotina = (entrada: EntradaDeRotina) => {
    const doCatalogo = TIPOS_DA_ROTINA.find(tipo => tipo.id === entrada.tipo), titulo = texto(entrada.titulo) ?? doCatalogo?.titulo;
    if (!doCatalogo && entrada.tipo !== 'proprio') throw new Error('Escolha o item.');
    if (!titulo) throw new Error('Dê um nome ao item.');
    if (!Number.isInteger(entrada.vezes) || entrada.vezes < 1 || entrada.vezes > 10) throw new Error('De 1 a 10 vezes por dia.');
    const dias = entrada.dias && [...new Set(entrada.dias)].filter(dia => Number.isInteger(dia) && dia >= 0 && dia <= 6).sort();
    if (dias && !dias.length) throw new Error('Escolha ao menos um dia.');
    if ((entrada.comeco && !chaveValida(entrada.comeco)) || (entrada.fim && !chaveValida(entrada.fim))) throw new Error('Confira as datas.');
    if (entrada.comeco && entrada.fim && entrada.fim < entrada.comeco) throw new Error('O fim vem depois do começo.');
    return { tipo: entrada.tipo, titulo, vezes: entrada.vezes, dias: dias && dias.length < 7 ? dias : undefined, comeco: entrada.comeco || undefined, fim: entrada.fim || undefined };
  };
  const marcarLinhas = (ids: readonly string[], quem: RegistroDaRotina['quem'], dia: string, sessaoId?: string): number => {
    if (!chaveValida(dia) || dia > hoje()) throw new Error('Escolha um dia que já chegou.');
    const { linhas } = diaDaRotina(get().bestiarioItens, get().bestiarioRegistros, dia);
    const novos = linhas.filter(linha => ids.includes(linha.item.id)).flatMap((linha): RegistroDaRotina[] => {
      const vez = proximaVez(linha);
      return vez ? [{ id: idDoFeito(linha.item.id, dia, vez), kind: 'feito', paiId: linha.item.id, dia, vez, quem, ...(sessaoId ? { sessaoId } : {}) }] : [];
    });
    if (!novos.length) throw new Error('Este item já está resolvido.');
    set(state => ({ bestiarioRegistros: [...state.bestiarioRegistros, ...novos] }));
    return acertarDia(dia);
  };

  // ── validações ────────────────────────────────────────────────────────────────────────────────
  const validarFicha = (entrada: EntradaDeBicho) => {
    if (entrada.especie && !ESPECIES.some(item => item.id === entrada.especie)) throw new Error('Escolha a espécie.');
    return { especie: entrada.especie, raca: texto(entrada.raca, 60), sexo: entrada.sexo, castrado: entrada.castrado, veterinario: texto(entrada.veterinario, 80), ondeFica: texto(entrada.ondeFica, 120) };
  };
  /** Grava no Laços o que mora lá; o círculo e o que mais houver ficam como estão. */
  const guardarNoLacos = (id: string, entrada: EntradaDeBicho, guardada: boolean) => {
    const apelido = texto(entrada.apelido, 40);
    if (!apelido) throw new Error('Como você chama o bicho?');
    const antes = get().lacosItens.find((item): item is Pessoa => item.kind === 'pessoa' && item.id === id);
    const outras = (antes?.datas ?? []).filter(data => data.nome !== NOME_DA_CHEGADA), daChegada = antes?.datas.find(data => data.nome === NOME_DA_CHEGADA);
    get().guardarItemDoLacos({
      id, kind: 'pessoa', circulo: 'bichos', ritmo: null, guardada, ...antes, apelido, aniversario: entrada.nascimento,
      lembrar: (entrada.lembrar ?? antes?.lembrar ?? []).flatMap(linha => texto(linha, 200) ?? []),
      datas: entrada.chegada ? [...outras, { id: daChegada?.id ?? `${id}-chegada`, nome: NOME_DA_CHEGADA, dia: entrada.chegada.dia, mes: entrada.chegada.mes, ...(entrada.chegada.ano ? { ano: entrada.chegada.ano } : {}) }] : outras,
    });
  };
  const validarCuidado = (entrada: EntradaDeCuidadoDoBicho) => {
    const titulo = texto(entrada.titulo);
    if (!titulo) throw new Error('Dê um nome ao cuidado.');
    if (!Number.isInteger(entrada.cadaDias) || entrada.cadaDias < 1 || entrada.cadaDias > 1825) throw new Error('O intervalo vai de 1 a 1825 dias.');
    if (entrada.ultimaVez && (!chaveValida(entrada.ultimaVez) || entrada.ultimaVez > hoje())) throw new Error('A última vez não pode ser no futuro.');
    return { titulo, cadaDias: entrada.cadaDias, ultimaVez: entrada.ultimaVez || undefined };
  };
  const validarValor = (valor: number | undefined) => {
    if (valor !== undefined && !(Number.isInteger(valor) && valor >= 0 && valor <= 99_999_999)) throw new Error('Informe um valor válido.');
    return valor || undefined;
  };
  /** O que já foi ao Cofre se acerta lá: aqui o valor não muda. */
  const conferirNoCofre = (antes: Vacina | Consulta, valor: number | undefined) => { if (antes.noCofre && valor !== antes.valor) throw new Error('O valor já está no Cofre; acerte lá.'); };
  const validarVacina = (entrada: EntradaDeVacina) => {
    const nome = texto(entrada.nome, 80), dia = entrada.dia || undefined, proxima = entrada.proxima || undefined;
    if (!nome) throw new Error('Qual é a vacina?');
    if (!dia && !proxima) throw new Error('Diga o dia da dose ou o da próxima.');
    if (dia && (!chaveValida(dia) || dia > hoje())) throw new Error('A dose tomada não pode ser no futuro. Para marcar, use a próxima dose.');
    if (proxima && (!chaveValida(proxima) || (dia && proxima <= dia))) throw new Error('A próxima dose vem depois desta.');
    return { nome, dia, proxima, lote: texto(entrada.lote, 60), nota: texto(entrada.nota, 500), valor: validarValor(entrada.valor) };
  };
  const validarConsulta = (entrada: EntradaDeConsulta) => {
    const motivo = texto(entrada.motivo);
    if (!motivo) throw new Error('Qual é o motivo?');
    if (!chaveValida(entrada.dia)) throw new Error('Escolha o dia.');
    if (entrada.aconteceu && entrada.dia > hoje()) throw new Error('Este dia ainda não chegou.');
    return { dia: entrada.dia, motivo, situacao: entrada.aconteceu ? 'aconteceu' as const : 'marcada' as const, nota: texto(entrada.nota, 1000), valor: validarValor(entrada.valor) };
  };

  return {
    bestiarioItens: [] as ItemDoBestiario[],
    bestiarioRegistros: [] as RegistroDoBestiario[],

    /** Cria no Laços (círculo Bichos) e aqui, com a rotina que a pessoa marcou. */
    addBicho: (entrada: EntradaDeBicho, rotina: readonly EntradaDeRotina[] = []): string => {
      const id = crypto.randomUUID(), ficha = validarFicha(entrada), itens = rotina.map(validarRotina), dia = hoje();
      guardarNoLacos(id, entrada, false);
      gravarItem(limpo<FichaDoBicho>({ id, kind: 'bicho', apelido: texto(entrada.apelido, 40)!, ...ficha, cadastro: dia }));
      itens.forEach(item => gravarItem(limpo<ItemDaRotina>({ id: crypto.randomUUID(), kind: 'rotina', paiId: id, ...item, desde: dia })));
      acertarAgenda();
      return id;
    },
    /** Também traz de volta ao Laços o bicho que só tinha ficado aqui. */
    updateBicho: (id: string, entrada: EntradaDeBicho) => {
      const atual = bicho(id), ficha = validarFicha(entrada);
      guardarNoLacos(id, entrada, atual.guardado);
      const { cadastro, guardado } = garantirFicha(id);
      gravarItem(limpo<FichaDoBicho>({ id, kind: 'bicho', apelido: texto(entrada.apelido, 40)!, ...ficha, guardado, cadastro }));
    },
    /** Guardar para na hora a rotina, os cuidados e os encargos abertos; a história fica. `false` traz de volta. */
    guardarBicho: (id: string, guardado: boolean) => {
      const pessoa = get().lacosItens.find((item): item is Pessoa => item.kind === 'pessoa' && item.id === id);
      if (pessoa) { get().guardarItemDoLacos({ ...pessoa, guardada: guardado }); return; }
      const ficha = garantirFicha(id);
      if (!!ficha.guardado === guardado) return;
      gravarItem(limpo<FichaDoBicho>({ ...ficha, guardado: guardado || undefined }));
      get().aplicarGuardado(id, guardado);
    },
    /** Interno: para ou retoma a rotina, os cuidados e os encargos de um bicho. */
    aplicarGuardado: (id: string, guardado: boolean) => {
      for (const item of rotinaDe(get().bestiarioItens).filter(outro => outro.paiId === id)) {
        if (guardado && !item.ate) fechar(item, { pausado: true });
        if (!guardado && item.pausado) {
          const antigo = { ...item }, dia = hoje(); delete antigo.pausado;
          gravarItem(antigo);
          // O que ainda vale hoje (guardou e voltou no mesmo dia) só reabre; o resto recomeça agora, sem contar os dias parados.
          if (item.ate === dia || item.desde === dia) { const aberto = { ...antigo }; delete aberto.ate; gravarItem(aberto); }
          else { const novo = { ...antigo, id: crypto.randomUUID(), desde: dia }; delete novo.ate; gravarItem(novo); }
        }
      }
      cuidadosDoBicho(get().bestiarioItens, id).forEach(acertarCuidado);
      acertarEncargos(id);
      acertarAgenda();
      acertarDia(hoje());
    },
    /** O Laços mudou (nome, guardado): a ficha acompanha. */
    conferirBichos: () => {
      for (const { id, apelido, guardado, ficha } of bichos()) {
        if (!ficha || (ficha.apelido === apelido && !!ficha.guardado === guardado)) continue;
        gravarItem(limpo<FichaDoBicho>({ ...ficha, apelido, guardado: guardado || undefined }));
        if (!!ficha.guardado !== guardado) get().aplicarGuardado(id, guardado);
        else { cuidadosDoBicho(get().bestiarioItens, id).forEach(acertarCuidado); acertarEncargos(id); }
      }
    },
    /** Apaga dos dois lugares. */
    removerBicho: (id: string) => {
      if (bicho(id).noLacos) get().apagarPessoaDoLacos(id); else get().tirarDoBestiario(id);
    },
    /**
     * Tira a ficha, os cuidados, a saúde e os encargos abertos. A rotina e o que foi marcado ficam fechados, sem o nome do bicho, só
     * até `DIAS_PARA_JUNTAR`: sem eles, um dia passado incompleto pareceria completo. Os pontos já ganhos ficam.
     */
    tirarDoBestiario: (id: string) => {
      const { bestiarioItens, bestiarioRegistros } = get();
      if (!bestiarioItens.some(item => item.id === id || (item.kind !== 'bicho' && item.paiId === id)) && !bestiarioRegistros.some(item => item.paiId === id)) return;
      rotinaDe(bestiarioItens).filter(item => item.paiId === id && !item.ate).forEach(item => fechar(item));
      bestiarioRegistros.forEach(item => { if (item.paiId === id && (item.kind === 'vacina' || item.kind === 'consulta')) tirarEncargo(item.tarefaId); });
      cuidadosDoBicho(bestiarioItens, id).forEach(cuidado => { if (ciclo(idDoCicloDoBicho(cuidado.id))) get().deleteHabit(idDoCicloDoBicho(cuidado.id)); });
      set(state => ({
        bestiarioItens: state.bestiarioItens.filter(item => item.id !== id && !(item.kind === 'cuidado' && item.paiId === id))
          .map(item => item.kind === 'rotina' && item.paiId === id ? { ...item, titulo: TIPOS_DA_ROTINA.find(tipo => tipo.id === item.tipo)?.titulo ?? 'Outro' } : item),
        bestiarioRegistros: state.bestiarioRegistros.filter(item => item.kind === 'feito' || item.paiId !== id),
      }));
      acertarAgenda();
      acertarDia(hoje());
    },

    addRotinaDoBicho: (bichoId: string, entrada: EntradaDeRotina): ItemDaRotina => {
      presente(bichoId);
      const novo = limpo<ItemDaRotina>({ id: crypto.randomUUID(), kind: 'rotina', paiId: bichoId, ...validarRotina(entrada), desde: hoje() });
      garantirFicha(bichoId);
      gravarItem(novo);
      acertarAgenda();
      return novo;
    },
    /** Mudar vezes, dias ou prazo vale de hoje em diante; o que já foi marcado hoje acompanha a versão nova. */
    updateRotinaDoBicho: (id: string, entrada: EntradaDeRotina) => {
      const atual = achar<ItemDaRotina>(id, 'rotina', 'Item não encontrado.'), dia = hoje();
      if (atual.ate) throw new Error('Este item já saiu da rotina.');
      const novo = limpo<ItemDaRotina>({ ...atual, ...validarRotina(entrada) }), agenda = (item: ItemDaRotina) => [item.vezes, item.dias, item.comeco, item.fim];
      if (igual(agenda(atual), agenda(novo)) || atual.desde === dia) gravarItem(novo);
      else {
        const versao = { ...novo, id: crypto.randomUUID(), desde: dia };
        gravarItem({ ...atual, ate: somarDias(dia, -1) });
        gravarItem(versao);
        set(state => ({ bestiarioRegistros: state.bestiarioRegistros.map(item => item.kind === 'feito' && item.paiId === id && item.dia === dia ? { ...item, id: idDoFeito(versao.id, dia, item.vez), paiId: versao.id } : item) }));
      }
      acertarAgenda();
      acertarDia(dia);
    },
    removerRotinaDoBicho: (id: string) => { fechar(achar<ItemDaRotina>(id, 'rotina', 'Item não encontrado.')); acertarAgenda(); acertarDia(hoje()); },

    /** Marca a próxima vez do dia. "Outra pessoa fez" resolve o item sem dizer que foi a pessoa. Devolve os pontos do dia, se completou. */
    marcarRotina: (id: string, quem: QuemCuidou = 'eu', dia = hoje()): number => marcarLinhas([id], quem, dia),
    /** "Comida para todos": uma vez em cada item da lista que ainda falta. */
    marcarVarios: (ids: readonly string[], quem: QuemCuidou = 'eu', dia = hoje()): number => marcarLinhas(ids, quem, dia),
    /** Chamado por `contarPasseioNoTreino` (`lib/bestiario/passeio.ts`), depois que o Treinos registrou a caminhada. */
    marcarPasseioNoTreino: (ids: readonly string[], sessaoId: string): number => marcarLinhas(ids, 'treino', hoje(), sessaoId),
    desmarcarRotina: (registroId: string) => {
      const { dia } = registro<RegistroDaRotina>(registroId, 'feito');
      set(state => ({ bestiarioRegistros: state.bestiarioRegistros.filter(item => item.id !== registroId) }));
      acertarDia(dia, true);
    },

    /** Um cuidado igual para um ou mais bichos: cada um tem o seu relógio e paga por si. */
    addCuidadoDoBicho: (bichosIds: readonly string[], entrada: EntradaDeCuidadoDoBicho): CuidadoDoBicho[] => {
      if (!bichosIds.length) throw new Error('Escolha o bicho.');
      const dados = validarCuidado(entrada);
      return [...new Set(bichosIds)].map(bichoId => presente(bichoId)).map(({ id }) => {
        garantirFicha(id);
        const novo = limpo<CuidadoDoBicho>({ id: crypto.randomUUID(), kind: 'cuidado', paiId: id, ...dados, cadastro: hoje() });
        gravarItem(novo);
        acertarCuidado(novo);
        return novo;
      });
    },
    updateCuidadoDoBicho: (id: string, entrada: EntradaDeCuidadoDoBicho) => {
      const { paiId, cadastro } = achar<CuidadoDoBicho>(id, 'cuidado', 'Cuidado não encontrado.'), novo = limpo<CuidadoDoBicho>({ id, kind: 'cuidado', paiId, ...validarCuidado(entrada), cadastro });
      gravarItem(novo);
      acertarCuidado(novo);
    },
    removerCuidadoDoBicho: (id: string) => {
      if (ciclo(idDoCicloDoBicho(id))) get().deleteHabit(idDoCicloDoBicho(id));
      set(state => ({ bestiarioItens: state.bestiarioItens.filter(item => item.kind !== 'cuidado' || item.id !== id) }));
    },
    fazerCuidadoDoBicho: (id: string, dia = hoje()): number => {
      const cuidado = achar<CuidadoDoBicho>(id, 'cuidado', 'Cuidado não encontrado.');
      presente(cuidado.paiId);
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      acertarCuidado(cuidado);
      return get().completeHabitChild(idDoCicloDoBicho(id), 0, dia === hoje() ? new Date() : meioDia(dia));
    },
    desfazerCuidadoDoBicho: (id: string, dia = hoje()) => { if (feitoNoDia(ciclo(idDoCicloDoBicho(id)), dia)) get().uncompleteHabitChild(idDoCicloDoBicho(id), meioDia(dia)); },

    /** Registrar a dose conclui o encargo que a esperava; a próxima vira outro. Devolve os pontos do encargo. */
    addVacina: (bichoId: string, entrada: EntradaDeVacina): number => {
      presente(bichoId);
      const nova = limpo<Vacina>({ id: crypto.randomUUID(), kind: 'vacina', paiId: bichoId, ...validarVacina(entrada) });
      const esperada = nova.dia ? vacinasAbertas(get().bestiarioRegistros, bichoId).find(outra => chaveDoNome(outra.nome) === chaveDoNome(nova.nome) && (!outra.dia || outra.dia < nova.dia!)) : undefined;
      garantirFicha(bichoId);
      const pontos = concluirEncargo(esperada?.tarefaId);
      gravarRegistro(nova);
      // Uma dose só marcada, sem dia, cumpriu o papel dela.
      if (esperada && !esperada.dia) set(state => ({ bestiarioRegistros: state.bestiarioRegistros.filter(item => item.id !== esperada.id) }));
      acertarEncargos(bichoId);
      return pontos;
    },
    updateVacina: (id: string, entrada: EntradaDeVacina) => {
      const antes = registro<Vacina>(id, 'vacina'), { paiId, tarefaId, proxima, noCofre } = antes, dados = validarVacina(entrada);
      conferirNoCofre(antes, dados.valor);
      const feita = get().tasks.some(tarefa => tarefa.id === tarefaId && tarefa.isCompleted);
      gravarRegistro(limpo<Vacina>({ id, kind: 'vacina', paiId, ...dados, tarefaId: feita && dados.proxima !== proxima ? undefined : tarefaId, noCofre }));
      acertarEncargos(paiId);
    },
    addConsulta: (bichoId: string, entrada: EntradaDeConsulta): Consulta => {
      presente(bichoId);
      const nova = limpo<Consulta>({ id: crypto.randomUUID(), kind: 'consulta', paiId: bichoId, ...validarConsulta(entrada) });
      garantirFicha(bichoId);
      gravarRegistro(nova);
      acertarEncargos(bichoId);
      return nova;
    },
    /** Marcada que aconteceu conclui o encargo dela. Devolve os pontos. */
    updateConsulta: (id: string, entrada: EntradaDeConsulta): number => {
      const antes = registro<Consulta>(id, 'consulta'), { paiId, tarefaId, situacao, noCofre } = antes, nova = limpo<Consulta>({ id, kind: 'consulta', paiId, ...validarConsulta(entrada), tarefaId, noCofre });
      conferirNoCofre(antes, nova.valor);
      if (situacao === 'aconteceu' && nova.situacao === 'marcada') throw new Error('Esta consulta já aconteceu.');
      const pontos = situacao === 'marcada' && nova.situacao === 'aconteceu' ? concluirEncargo(tarefaId) : 0;
      gravarRegistro(nova);
      acertarEncargos(paiId);
      return pontos;
    },
    /** Um por dia: o último vale. */
    registrarPeso: (bichoId: string, gramas: number, dia = hoje()): Peso => {
      presente(bichoId);
      if (!Number.isInteger(gramas) || gramas < 1 || gramas > 2_000_000) throw new Error('Informe um peso válido.');
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      const novo: Peso = { id: idDoPeso(bichoId, dia), kind: 'peso', paiId: bichoId, dia, gramas };
      garantirFicha(bichoId);
      gravarRegistro(novo);
      return novo;
    },
    /** Manda o valor de uma vacina ou de uma consulta ao Cofre como gasto, uma vez só (fica marcado). Não paga ponto. */
    lancarDaSaudeNoCofre: (id: string): string => {
      const item = get().bestiarioRegistros.find((outro): outro is Vacina | Consulta => outro.id === id && (outro.kind === 'vacina' || outro.kind === 'consulta'));
      if (!item) throw new Error('Registro não encontrado.');
      if (!item.valor) throw new Error('Este registro não tem valor.');
      if (item.noCofre) throw new Error('Este valor já está no Cofre.');
      if (!item.dia || (item.kind === 'consulta' && item.situacao === 'marcada')) throw new Error('Lance quando já tiver acontecido.');
      const lancamento = get().anotarNoCofre({ kind: 'out', valor: item.valor, dia: item.dia, descricao: `${item.kind === 'vacina' ? `Vacina ${item.nome}` : item.motivo} · ${bicho(item.paiId).apelido}` });
      gravarRegistro({ ...item, noCofre: lancamento.id });
      return lancamento.id;
    },
    /** O cuidado (banho, antipulgas) não guarda valor: ele vai direto para o Cofre, no dia em que foi feito. Não paga ponto. */
    lancarCuidadoNoCofre: (id: string, valor: number, dia = hoje()): string => {
      const cuidado = achar<CuidadoDoBicho>(id, 'cuidado', 'Cuidado não encontrado.');
      if (!validarValor(valor)) throw new Error('Informe um valor válido.');
      return get().anotarNoCofre({ kind: 'out', valor, dia, descricao: `${cuidado.titulo} · ${bicho(cuidado.paiId).apelido}` }).id;
    },
    /** Vale também para o bicho guardado: as lembranças continuam. A foto já está no espaço privado; aqui fica o registro. */
    addFotoDoBicho: (bichoId: string, entrada: EntradaDeFoto): FotoGuardada => {
      const dia = entrada.dia ?? hoje();
      if (!ehFotoDoBicho(entrada.foto)) throw new Error('Foto inválida.');
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      garantirFicha(bichoId);
      const nova = limpo<FotoGuardada>({ id: crypto.randomUUID(), kind: 'foto', paiId: bichoId, dia, foto: entrada.foto, de: entrada.de, nota: texto(entrada.nota, 200) });
      gravarRegistro(nova);
      return nova;
    },
    updateFotoDoBicho: (id: string, mudanca: { dia: string; nota?: string }) => {
      const atual = registro<FotoGuardada>(id, 'foto');
      if (!chaveValida(mudanca.dia) || mudanca.dia > hoje()) throw new Error('A data não pode ser no futuro.');
      gravarRegistro(limpo<FotoGuardada>({ ...atual, dia: mudanca.dia, nota: texto(mudanca.nota, 200) }));
    },
    /** Devolve o arquivo, para a tela apagar do espaço privado. */
    removerFotoDoBicho: (id: string): string[] => {
      const { foto } = registro<FotoGuardada>(id, 'foto');
      set(state => ({ bestiarioRegistros: state.bestiarioRegistros.filter(outro => outro.id !== id) }));
      return [foto];
    },
    /** Apaga uma vacina, uma consulta ou um peso. O encargo aberto vai junto; o já feito fica, com os pontos. */
    removerDaSaude: (id: string) => {
      const item = get().bestiarioRegistros.find(outro => outro.id === id);
      if (!item || item.kind === 'feito' || item.kind === 'foto') return;
      if (item.kind !== 'peso') tirarEncargo(item.tarefaId);
      set(state => ({ bestiarioRegistros: state.bestiarioRegistros.filter(outro => outro.id !== id) }));
      acertarEncargos(item.paiId);
    },

    /** Depois de abrir ou de sincronizar: os dias que a união dos registros completou, a agenda e os ciclos. Nunca tira pontos. */
    acertarBestiario: () => {
      if (!get().bestiarioItens.length) return;
      get().conferirBichos();
      const limite = somarDias(hoje(), -DIAS_PARA_JUNTAR), vivos = new Set(fichasDe(get().bestiarioItens).map(ficha => ficha.id));
      const vencidos = new Set(rotinaDe(get().bestiarioItens).filter(item => item.ate && item.ate < limite && !vivos.has(item.paiId)).map(item => item.id));
      if (vencidos.size) set(state => ({ bestiarioItens: state.bestiarioItens.filter(item => !vencidos.has(item.id)), bestiarioRegistros: state.bestiarioRegistros.filter(item => item.kind !== 'feito' || !vencidos.has(item.paiId)) }));
      new Set(get().bestiarioRegistros.flatMap(item => item.kind === 'feito' && item.dia >= limite ? [item.dia] : [])).forEach(dia => acertarDia(dia));
      acertarAgenda();
    },
    /** Marcar a rotina nos Ciclos só vale se os registros já dizem que o dia está feito. */
    rotinaDosBichosPaga: (date: Date): boolean => diaPaga(dailyDateKey(date)),
    /** Leva fichas, rotina, cuidados e saúde. Os bichos continuam no Laços, e os pontos já ganhos ficam. */
    apagarTudoDoBestiario: () => {
      get().bestiarioRegistros.forEach(item => { if (item.kind === 'vacina' || item.kind === 'consulta') tirarEncargo(item.tarefaId); });
      get().habits.filter(habit => habit.sourceModule === MODULO_DO_BESTIARIO).forEach(habit => get().deleteHabit(habit.id));
      set({ bestiarioItens: [], bestiarioRegistros: [] });
    },
  };
}
