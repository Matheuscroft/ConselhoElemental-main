/**
 * Módulo Jardim (ADR-029). `jardimItens` é o que a pessoa cadastra (plantas e cuidados); `jardimRegistros`, o que acontece (regas,
 * "ainda úmida" e cuidados feitos). Um ciclo só, `jardim-cuidados`, guarda uma conclusão por dia **calculada a partir dos registros**
 * (`lib/jardim/pontos.ts`): dois aparelhos chegam ao mesmo valor, e marcar o ciclo nos Ciclos não paga.
 *
 * Tirar uma planta ou um cuidado deixa os registros: são eles que sustentam os pontos já ganhos, que só saem ao desmarcar.
 */
import type { EntradaEmCasa } from '@/lib/alimentacao/em-casa';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { fireSparkOf } from '@/lib/domain/ledger';
import { preservadosDe } from '@/lib/domain/preservados';
import { diarioDe, NOTA_DO_DIARIO_MAX, marcoExiste } from '@/lib/jardim/diario';
import { faseAtual, type FaseMarcada } from '@/lib/jardim/horta';
import { passarPlantas } from '@/lib/jardim/da-morada';
import { diaDoJardim, REGRA_DO_JARDIM } from '@/lib/jardim/pontos';
import { proximoDoJardim, regaDoDia, registrarCuidado, registrarRega, registrarUmida } from '@/lib/jardim/rega';
import {
  AREA_DO_JARDIM, CICLO_DO_JARDIM, CUIDADOS, MODULO_DO_JARDIM, NIVEIS, SUBAREA_JARDINAGEM, TIPOS_DE_PLANTA, idDaRega,
  type CuidadoDaPlanta, type ItemDoJardim, type Luz, type MarcoDaPlanta, type Nivel, type Planta, type Plantio, type RegistroDeDiario, type RegistroDoJardim, type RitmoDaRega, type TipoDeCuidado, type TipoDePlanta,
} from '@/lib/jardim/tipos';
import { idDoCicloDoCuidado } from '@/lib/morada/tipos';
import { diasEntre, somarDias } from '@/lib/temporal/ultima-vez';
import type { Habit, HabitCompletion } from '@/types';
import { getScheduledStreak } from './helpers';
import type { StoreGet, StoreSet } from './types';

export interface EntradaDePlanta { nome: string; tipo?: TipoDePlanta; lugar?: string; luz?: Luz; lembrar?: string[]; rega: RitmoDaRega; ultimaRega?: string; especie?: string; plantio?: EntradaDePlantio }
/** O que vai no canteiro (Horta). A previsão de colheita é da pessoa. */
export interface EntradaDePlantio { cultura: string; pes?: number; plantadoEm: string; colherEm?: string }
export interface EntradaDaColheita { dia: string; quantidade?: number; unidade?: string; nota?: string }
/** `titulo` e `nivel` só valem no cuidado próprio; os do catálogo têm os seus. */
export interface EntradaDeCuidadoDaPlanta { tipo: TipoDeCuidado; titulo?: string; nivel?: Nivel; cadaDias: number; ultimaVez?: string }

export interface EntradaDoDiario { dia: string; marco?: MarcoDaPlanta; nota?: string; foto?: string }

const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia);
const texto = (valor: string | undefined, limite = 120) => valor?.trim().slice(0, limite) || undefined;
const hoje = () => dailyDateKey(new Date());
const meioDia = (dia: string) => new Date(`${dia}T12:00:00`);
const intervalo = (dias: unknown, maximo: number): dias is number => Number.isInteger(dias) && (dias as number) >= 1 && (dias as number) <= maximo;
/** Tira os campos vazios: o registro salvo não leva `undefined`. */
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;

const fotosEm = (registros: readonly RegistroDoJardim[]) => registros.flatMap(item => item.kind === 'diario' && item.foto ? [item.foto] : []);

export function createJardimSlice(set: StoreSet, get: StoreGet) {
  const achar = <T extends ItemDoJardim>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().jardimItens.find((outro): outro is T => outro.id === id && outro.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  const planta = (id: string) => achar<Planta>(id, 'planta', 'Planta não encontrada.');
  const cuidado = (id: string) => achar<CuidadoDaPlanta>(id, 'cuidado', 'Cuidado não encontrado.');
  const trocar = (novo: ItemDoJardim) => set(state => ({ jardimItens: state.jardimItens.map(outro => outro.id === novo.id ? novo : outro) }));

  const cicloDoJardim = (): Habit | undefined => get().habits.find(habit => habit.id === CICLO_DO_JARDIM);
  /** Nasce parado (a agenda já terminou); quem o põe na rotina é `acertarAgenda`. */
  const garantirCiclo = (): Habit => {
    const atual = cicloDoJardim();
    if (atual) return atual;
    const criado = get().addHabit({
      title: 'Cuidar do jardim', description: 'As regas e os cuidados das plantas.', sourceModule: MODULO_DO_JARDIM, sourceRefId: 'cuidados', elementId: 'terra',
      areaId: AREA_DO_JARDIM, subareaId: SUBAREA_JARDINAGEM, areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
      recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [], until: somarDias(hoje(), -1) }, baseValue: 5, plannedPoints: 5, plannedTimeMinutes: 0, effortLevel: 1,
    });
    set(state => ({ habits: state.habits.map(outro => outro.id === criado.id ? { ...outro, id: CICLO_DO_JARDIM } : outro) }));
    return cicloDoJardim()!;
  };

  /**
   * O ciclo aparece em Ciclos no dia em que alguma planta pede água ou cuidado, "da última vez" (fora da Harmonia e dos marcos,
   * ADR-009 §8). Só escreve se a agenda mudou. Sem `criar`, respeita quem tirou o ciclo.
   */
  const acertarAgenda = (criar = true) => {
    const dia = hoje(), proximo = proximoDoJardim(get().jardimItens, get().jardimRegistros, dia);
    if (!cicloDoJardim() && (!criar || !proximo)) return;
    const { recurrenceType, recurrenceConfig: atual, completions } = garantirCiclo();
    if (!proximo) {
      if (!atual.until) get().updateHabit(CICLO_DO_JARDIM, { recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [], until: somarDias(dia, -1) } });
      return;
    }
    // Se ainda falta planta de hoje, ou de antes, a linha volta no dia seguinte ao último cuidado.
    const ultima = completions.flatMap(feita => feita.dateKey && feita.dateKey <= dia ? [feita.dateKey] : []).sort().at(-1);
    const dueBy = ultima && proximo <= ultima ? somarDias(ultima, 1) : proximo, everyDays = ultima ? Math.min(365, Math.max(2, diasEntre(ultima, dueBy))) : 7;
    if (recurrenceType === 'INTERVAL' && !atual.until && atual.fromLast && atual.everyDays === everyDays && atual.anchor === proximo && atual.dueBy === dueBy) return;
    get().updateHabit(CICLO_DO_JARDIM, { recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays, fromLast: true, anchor: proximo, dueBy } });
  };

  /** Deixa a conclusão do dia igual ao que os registros dizem: cria, troca ou tira. O XP acompanha a diferença. */
  const acertarDia = (dia: string) => {
    // Se a pessoa apagou o ciclo, o que o dia pagou já foi guardado no personagem: não paga outra vez.
    if (preservadosDe(get().user).some(({ evento }) => evento?.subjectId === CICLO_DO_JARDIM && evento.day === dia)) return;
    const parcelas = diaDoJardim(get().jardimRegistros, dia).filter(item => item.pontos > 0), pontos = parcelas.reduce((soma, item) => soma + item.pontos, 0);
    if (!pontos && !cicloDoJardim()) return;
    const habit = garantirCiclo(), id = `${CICLO_DO_JARDIM}:${dia}`, doDia = habit.completions.filter(feita => feita.dateKey === dia), atual = doDia[0];
    if (!pontos && !atual) return;
    if (pontos && doDia.length === 1 && atual.id === id && atual.xpAwarded === pontos) return;
    const nova: HabitCompletion | null = pontos ? {
      id, habitId: CICLO_DO_JARDIM, dateKey: dia, completionDate: atual?.completionDate ?? (dia === hoje() ? new Date() : meioDia(dia)),
      timeSpentMinutes: 0, scoreEarned: pontos, executedScore: pontos, plannedScoreAtCompletion: pontos, xpAwarded: pontos, xpElementId: 'terra',
      xpRuleset: REGRA_DO_JARDIM, formulaVersion: REGRA_DO_JARDIM, xpShares: [{ areaId: AREA_DO_JARDIM, subareaId: SUBAREA_JARDINAGEM, elementId: 'terra', xp: pontos }],
      fireSpark: fireSparkOf(pontos),
    } : null;
    set(state => {
      const habits = state.habits.map(outro => {
        if (outro.id !== CICLO_DO_JARDIM) return outro;
        const completions = [...outro.completions.filter(feita => feita.dateKey !== dia), ...(nova ? [nova] : [])];
        return { ...outro, completions, ...getScheduledStreak(state, outro, completions) };
      });
      return { habits, user: applyCycleXpDelta(state.user, state.habits, habits) };
    });
    get().recomputeUserProgress();
  };
  /** Grava os registros (um por planta ou cuidado e dia: o novo troca o de mesmo id) e devolve o que o dia passou a pagar a mais. */
  const gravar = (novos: RegistroDoJardim[], dia: string): number => {
    const antes = pontosDoDia(dia), ids = new Set(novos.map(item => item.id));
    set(state => ({ jardimRegistros: [...state.jardimRegistros.filter(item => !ids.has(item.id)), ...novos] }));
    acertarDia(dia);
    acertarAgenda();
    return pontosDoDia(dia) - antes;
  };
  const pontosDoDia = (dia: string) => diaDoJardim(get().jardimRegistros, dia).reduce((soma, item) => soma + item.pontos, 0);
  const conferirDia = (dia: string) => { if (!chaveValida(dia) || dia > hoje()) throw new Error('Escolha um dia que já chegou.'); };

  const validarPlantio = (entrada: EntradaDePlantio, id: string): Plantio => {
    const cultura = texto(entrada.cultura, 60);
    if (!cultura) throw new Error('Diga o que está plantado.');
    if (entrada.pes !== undefined && !intervalo(entrada.pes, 100000)) throw new Error('Os pés vão de 1 a 100 mil.');
    if (!chaveValida(entrada.plantadoEm) || entrada.plantadoEm > hoje()) throw new Error('O plantio não pode ser no futuro.');
    if (entrada.colherEm && (!chaveValida(entrada.colherEm) || entrada.colherEm <= entrada.plantadoEm)) throw new Error('A colheita vem depois do plantio.');
    return limpo<Plantio>({ id, cultura, pes: entrada.pes, plantadoEm: entrada.plantadoEm, colherEm: entrada.colherEm || undefined });
  };
  /** Os plantios que já acabaram, com o de agora no fim, se houver. */
  const encerrados = (atual: Planta): Plantio[] | undefined => atual.plantio ? [...(atual.plantiosAntigos ?? []), { ...atual.plantio, ate: hoje() }].slice(-60) : atual.plantiosAntigos;
  const validarPlanta = (entrada: EntradaDePlanta) => {
    const nome = texto(entrada.nome);
    if (!nome) throw new Error('Dê um nome à planta.');
    if (entrada.tipo && !TIPOS_DE_PLANTA.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo da planta.');
    if (!intervalo(entrada.rega.cadaDias, 365)) throw new Error('A rega vai de 1 a 365 dias.');
    const meses = [...new Set(entrada.rega.frio?.meses ?? [])].filter(mes => Number.isInteger(mes) && mes >= 1 && mes <= 12).sort((a, b) => a - b);
    if (entrada.rega.frio && !meses.length) throw new Error('Escolha os meses frios.');
    if (entrada.rega.frio && !intervalo(entrada.rega.frio.cadaDias, 365)) throw new Error('A rega dos meses frios vai de 1 a 365 dias.');
    if (entrada.ultimaRega && (!chaveValida(entrada.ultimaRega) || entrada.ultimaRega > hoje())) throw new Error('A última rega não pode ser no futuro.');
    const lembrar = (entrada.lembrar ?? []).flatMap(linha => texto(linha, 1000) ?? []).slice(0, 100);
    return {
      // Um id que esta versão não conhece passa: pode ter vindo de um aparelho mais novo.
      nome, tipo: entrada.tipo, especie: texto(entrada.especie, 40), lugar: texto(entrada.lugar, 60), luz: entrada.luz, lembrar: lembrar.length ? lembrar : undefined, ultimaRega: entrada.ultimaRega || undefined,
      rega: { cadaDias: entrada.rega.cadaDias, ...(entrada.rega.frio ? { frio: { cadaDias: entrada.rega.frio.cadaDias, meses } } : {}) },
    };
  };
  const validarCuidado = (entrada: EntradaDeCuidadoDaPlanta) => {
    const doCatalogo = CUIDADOS.find(item => item.id === entrada.tipo), titulo = doCatalogo?.titulo ?? texto(entrada.titulo);
    if (!doCatalogo && entrada.tipo !== 'proprio') throw new Error('Escolha o cuidado.');
    if (!titulo) throw new Error('Dê um nome ao cuidado.');
    const nivel = doCatalogo?.nivel ?? entrada.nivel ?? 'leve';
    if (!NIVEIS.some(item => item.id === nivel)) throw new Error('Escolha quanto trabalho o cuidado dá.');
    if (!intervalo(entrada.cadaDias, 1825)) throw new Error('O intervalo vai de 1 a 1825 dias.');
    if (entrada.ultimaVez && (!chaveValida(entrada.ultimaVez) || entrada.ultimaVez > hoje())) throw new Error('A última vez não pode ser no futuro.');
    return { tipo: entrada.tipo, titulo, nivel, cadaDias: entrada.cadaDias, ultimaVez: entrada.ultimaVez || undefined };
  };

  const anotacao = (id: string): RegistroDeDiario => {
    const achada = get().jardimRegistros.find((item): item is RegistroDeDiario => item.kind === 'diario' && item.id === id);
    if (!achada) throw new Error('Anotação não encontrada.');
    return achada;
  };
  const trocarAnotacao = (nova: RegistroDeDiario) => set(state => ({ jardimRegistros: state.jardimRegistros.map(item => item.id === nova.id ? nova : item) }));
  const validarDiario = (entrada: Omit<EntradaDoDiario, 'foto'>, foto?: string) => {
    conferirDia(entrada.dia);
    if (entrada.marco && !marcoExiste(entrada.marco)) throw new Error('Escolha o marco.');
    const nota = texto(entrada.nota, NOTA_DO_DIARIO_MAX);
    if (!entrada.marco && !nota && !foto) throw new Error('Escolha um marco ou escreva uma nota.');
    return { dia: entrada.dia, marco: entrada.marco, nota };
  };

  return {
    jardimItens: [] as ItemDoJardim[],
    jardimRegistros: [] as RegistroDoJardim[],

    addPlanta: (entrada: EntradaDePlanta): Planta => {
      const nova = limpo<Planta>({ id: crypto.randomUUID(), kind: 'planta', ...validarPlanta(entrada), plantio: entrada.plantio && validarPlantio(entrada.plantio, crypto.randomUUID()), cadastro: hoje() });
      set(state => ({ jardimItens: [...state.jardimItens, nova] }));
      acertarAgenda();
      return nova;
    },
    /** O plantio não muda por aqui: quem cuida dele é a Horta. */
    updatePlanta: (id: string, entrada: EntradaDePlanta) => { trocar(limpo<Planta>({ ...planta(id), ...validarPlanta(entrada) })); acertarAgenda(); },
    /** Morreu, foi doada: o histórico fica e a planta sai da rega. `false` traz de volta. */
    guardarPlanta: (id: string, guardada: boolean) => { trocar(limpo<Planta>({ ...planta(id), guardada: guardada || undefined })); acertarAgenda(); },
    /** Tira a planta, os cuidados e o diário dela. Regas e cuidados feitos ficam: sustentam os pontos. Devolve os arquivos (fotos e notas) a apagar do servidor. */
    removerPlanta: (id: string): string[] => {
      const arquivos = [...(planta(id).daMorada?.ficha?.notas ?? []), ...fotosEm(get().jardimRegistros.filter(item => item.paiId === id))];
      set(state => ({ jardimItens: state.jardimItens.filter(item => item.id !== id && !(item.kind === 'cuidado' && item.paiId === id)), jardimRegistros: state.jardimRegistros.filter(item => !(item.kind === 'diario' && item.paiId === id)) }));
      acertarAgenda(false);
      return arquivos;
    },

    // A Horta (24/12/2026): o plantio, as fases e a colheita. Nada disto paga pontos nem mexe no relógio da rega.
    /** Planta no canteiro. Com um plantio em andamento, ele acaba hoje e fica no histórico. */
    plantarNoCanteiro: (id: string, entrada: EntradaDePlantio) => {
      const atual = planta(id), plantio = validarPlantio(entrada, crypto.randomUUID());
      trocar(limpo<Planta>({ ...atual, tipo: atual.tipo ?? 'horta', plantio, plantiosAntigos: encerrados(atual) }));
      acertarAgenda();
    },
    /** Corrige o plantio de agora. As colheitas dele acompanham o nome certo da cultura. */
    ajustarPlantio: (id: string, entrada: EntradaDePlantio) => {
      const atual = planta(id);
      if (!atual.plantio) throw new Error('Este canteiro está vazio.');
      const plantio = validarPlantio(entrada, atual.plantio.id);
      trocar({ ...atual, plantio });
      if (plantio.cultura !== atual.plantio.cultura) set(state => ({ jardimRegistros: state.jardimRegistros.map(item => item.kind === 'diario' && item.colheu && item.plantioId === plantio.id ? { ...item, colheu: { ...item.colheu, cultura: plantio.cultura } } : item) }));
    },
    /** O plantio acabou: o canteiro fica vazio e descansa, sem pedir água, até o próximo. */
    encerrarPlantio: (id: string) => {
      const atual = planta(id);
      if (!atual.plantio) return;
      trocar(limpo<Planta>({ ...atual, plantio: undefined, plantiosAntigos: encerrados(atual) }));
      acertarAgenda(false);
    },
    /** Marca a fase de hoje. Trocar de ideia no mesmo dia corrige a marcação, em vez de guardar duas. */
    marcarFase: (id: string, fase: FaseMarcada) => {
      const atual = planta(id), { registro } = faseAtual(atual, get().jardimRegistros);
      if (!atual.plantio) throw new Error('Este canteiro está vazio.');
      if (registro?.marco === fase) return;
      if (registro?.dia === hoje() && !registro.colheu && !registro.foto && !registro.nota && registro.marco !== 'colheita') { trocarAnotacao({ ...registro, marco: fase }); return; }
      get().anotarNoDiario(id, { dia: hoje(), marco: fase });
    },
    /** Uma colheita, com quanto rendeu se a pessoa souber. Entra no diário; ir para o Caldeirão é outro passo. */
    colher: (id: string, entrada: EntradaDaColheita): RegistroDeDiario => {
      const { plantio } = planta(id);
      if (!plantio) throw new Error('Este canteiro está vazio.');
      if (entrada.dia < plantio.plantadoEm) throw new Error('A colheita não pode ser antes do plantio.');
      if (entrada.quantidade !== undefined && !(entrada.quantidade > 0 && entrada.quantidade <= 1000000)) throw new Error('Informe uma quantidade válida.');
      const registro = get().anotarNoDiario(id, { dia: entrada.dia, marco: 'colheita', nota: entrada.nota });
      const completo: RegistroDeDiario = { ...registro, colheu: limpo({ cultura: plantio.cultura, quantidade: entrada.quantidade, unidade: entrada.quantidade ? texto(entrada.unidade, 20) : undefined }) };
      trocarAnotacao(completo);
      return completo;
    },

    /** "Reguei". Sem dia, é hoje. Devolve os pontos que o dia ganhou. */
    regarPlantas: (ids: readonly string[], dia = hoje()): number => {
      conferirDia(dia);
      return gravar([...new Set(ids)].map(id => registrarRega(planta(id), get().jardimRegistros, dia)), dia);
    },
    /** Rega todas as que ainda faltam hoje. */
    regarTodas: (): number => get().regarPlantas(regaDoDia(get().jardimItens, get().jardimRegistros, hoje()).faltam.map(linha => linha.planta.id)),
    /** "Ainda úmida": a planta volta em `dias` e o relógio não recomeça. */
    plantaUmida: (id: string, dias?: number) => { gravar([registrarUmida(planta(id), hoje(), dias)], hoje()); },
    /** Desmarca a resposta de um dia (rega ou "ainda úmida"). */
    desfazerRega: (id: string, dia = hoje()) => {
      set(state => ({ jardimRegistros: state.jardimRegistros.filter(item => item.id !== idDaRega(id, dia)) }));
      acertarDia(dia);
      acertarAgenda(false);
    },

    addCuidadoDaPlanta: (plantaId: string, entrada: EntradaDeCuidadoDaPlanta): CuidadoDaPlanta => {
      planta(plantaId);
      const dados = validarCuidado(entrada);
      if (dados.tipo !== 'proprio' && get().jardimItens.some(item => item.kind === 'cuidado' && item.paiId === plantaId && item.tipo === dados.tipo)) throw new Error('Esta planta já tem esse cuidado.');
      const novo = limpo<CuidadoDaPlanta>({ id: crypto.randomUUID(), kind: 'cuidado', paiId: plantaId, ...dados, cadastro: hoje() });
      set(state => ({ jardimItens: [...state.jardimItens, novo] }));
      acertarAgenda();
      return novo;
    },
    updateCuidadoDaPlanta: (id: string, entrada: Omit<EntradaDeCuidadoDaPlanta, 'tipo'>) => { const atual = cuidado(id); trocar(limpo<CuidadoDaPlanta>({ ...atual, ...validarCuidado({ ...entrada, tipo: atual.tipo }) })); acertarAgenda(); },
    removerCuidadoDaPlanta: (id: string) => { set(state => ({ jardimItens: state.jardimItens.filter(item => item.kind !== 'cuidado' || item.id !== id) })); acertarAgenda(false); },
    fazerCuidadoDaPlanta: (id: string, nota?: string, dia = hoje()): number => {
      conferirDia(dia);
      return gravar([registrarCuidado(cuidado(id), get().jardimRegistros, dia, texto(nota, 500))], dia);
    },
    desfazerCuidadoDaPlanta: (registroId: string) => {
      const registro = get().jardimRegistros.find(item => item.id === registroId);
      if (registro?.kind !== 'feito') return;
      set(state => ({ jardimRegistros: state.jardimRegistros.filter(item => item !== registro) }));
      // Pago na Morada, desmarcado na Morada: a conclusão e os pontos daquele dia estão no ciclo antigo.
      const antigo = idDoCicloDoCuidado(registro.paiId);
      if (registro.daMorada && get().habits.some(habit => habit.id === antigo)) get().uncompleteHabitChild(antigo, meioDia(registro.dia));
      acertarDia(registro.dia);
      acertarAgenda(false);
    },

    /** O diário (fase 2): marco, nota ou foto de um dia. Não paga e não mexe no relógio. */
    anotarNoDiario: (plantaId: string, entrada: EntradaDoDiario): RegistroDeDiario => {
      const { plantio } = planta(plantaId), plantioId = plantio && entrada.dia >= plantio.plantadoEm ? plantio.id : undefined;
      // Sempre depois da última anotação do dia: duas no mesmo instante não podem deixar em dúvida qual é a fase atual.
      const doDia = diarioDe(get().jardimRegistros, plantaId).find(item => item.dia === entrada.dia), criadoEm = new Date(Math.max(Date.now(), doDia ? Date.parse(doDia.criadoEm) + 1 : 0)).toISOString();
      const novo = limpo<RegistroDeDiario>({ id: crypto.randomUUID(), kind: 'diario', paiId: plantaId, ...validarDiario(entrada, entrada.foto), foto: entrada.foto, plantioId, criadoEm });
      set(state => ({ jardimRegistros: [...state.jardimRegistros, novo] }));
      return novo;
    },
    /** A foto não muda: para trocar, apaga-se a anotação. */
    updateDiario: (id: string, entrada: Omit<EntradaDoDiario, 'foto'>) => { const atual = anotacao(id); trocarAnotacao(limpo<RegistroDeDiario>({ ...atual, ...validarDiario(entrada, atual.foto), colheu: entrada.marco === 'colheita' ? atual.colheu : undefined })); },
    /** Devolve o arquivo da foto, para quem chama apagar do servidor. */
    removerDoDiario: (id: string): string[] => {
      const { foto } = anotacao(id);
      set(state => ({ jardimRegistros: state.jardimRegistros.filter(item => item.id !== id) }));
      return foto ? [foto] : [];
    },
    /** A colheita entra em "Em casa", no Caldeirão, uma vez por anotação. */
    guardarColheita: (id: string, entrada: EntradaEmCasa) => {
      const atual = anotacao(id);
      if (atual.marco !== 'colheita') throw new Error('Só a colheita vai para o Caldeirão.');
      if (atual.emCasa) throw new Error('Esta colheita já está em casa.');
      get().porEmCasa(entrada);
      trocarAnotacao({ ...atual, emCasa: true });
    },

    /** Depois de abrir ou de sincronizar: cada dia volta a valer o que a união dos registros diz (dois aparelhos). */
    acertarJardim: () => {
      const dias = new Set([...get().jardimRegistros.map(item => item.dia), ...(cicloDoJardim()?.completions ?? []).flatMap(feita => feita.dateKey ?? [])]);
      dias.forEach(acertarDia);
      acertarAgenda(false);
    },
    /** Ao abrir: as plantas que estavam na Morada passam para cá, e os ciclos delas saem da rotina com os pontos que já pagaram. */
    trazerPlantasDaMorada: () => {
      const { moradaItens, moradaRegistros, jardimItens, jardimRegistros, habits } = get(), passagem = passarPlantas(moradaItens, moradaRegistros, jardimItens, jardimRegistros, habits);
      if (!passagem) return;
      const { encerrar, ...listas } = passagem;
      set(listas);
      for (const habit of encerrar.flatMap(id => habits.find(outro => outro.id === idDoCicloDoCuidado(id)) ?? [])) {
        if (!habit.recurrenceConfig.until) get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: somarDias(hoje(), -1) } });
      }
      acertarAgenda();
    },
    /** Marcar ou desmarcar o ciclo nos Ciclos não paga nem tira: quem diz é o Jardim. Só confere o dia. */
    conferirCicloDoJardim: (date: Date): number => { acertarDia(dailyDateKey(date)); return 0; },
    /** Leva plantas, cuidados e registros. O ciclo sai pelo caminho comum, que guarda os pontos já ganhos. Devolve os arquivos a apagar. */
    apagarTudoDoJardim: (): string[] => {
      const arquivos = [...get().jardimItens.flatMap(item => item.kind === 'planta' ? item.daMorada?.ficha?.notas ?? [] : []), ...fotosEm(get().jardimRegistros)];
      if (cicloDoJardim()) get().deleteHabit(CICLO_DO_JARDIM);
      set({ jardimItens: [], jardimRegistros: [] });
      return arquivos;
    },
  };
}
