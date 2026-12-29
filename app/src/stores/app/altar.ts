/**
 * Módulo Altar (ADR-031): caminhos, rituais, práticas, palpites e o diário. Apagar um ritual não apaga o que já foi feito com ele: o
 * diário guarda o nome.
 *
 * Pontos (fase 2): cada dia vale o que o diário diz (`lib/altar/pontos.ts`), somando a respiração e a meditação dos Chakras. Quem paga
 * são ciclos `modulo_altar`: `altar-dia`, um só e sempre fora da rotina, para o que é avulso; e um por ritual ou prática que a pessoa
 * manda repetir. Marcar esse ciclo nos Ciclos anota no diário. Ponto só sai ao desmarcar.
 */
import { ESTADOS_DO_SIGILO, LIMITES_DO_SIGILO, TIPOS_DE_ALVO, TIPOS_DE_PREPARO, TIPOS_DE_PRESENCA, idDaIntencao, limparTracos } from '@/lib/altar/camada';
import { caminhoDoCatalogo } from '@/lib/altar/caminhos';
import { ciclosDoRitual, podeLigar } from '@/lib/altar/ciclos';
import { PODERES, PRAZOS_DE_RENOVAR, TIPOS_DE_OBJETO, consagradosDe, idDoComigo } from '@/lib/altar/consagrados';
import { ehFotoDoObjeto } from '@/lib/altar/foto';
import { ehCerimonia } from '@/lib/altar/cerimonia';
import { ehCerimonial } from '@/lib/altar/cerimonial-id';
import { feiticoPorId } from '@/lib/altar/feiticos';
import { idDoMaterial, lerMaterial, limparMateriais } from '@/lib/altar/materiais';
import { lugarLivre, lugarValido } from '@/lib/altar/mesa';
import { modeloPorId } from '@/lib/altar/modelos';
import {
  BASE_DA_PRATICA, CICLO_DO_DIA, MODULO_DO_ALTAR, NOME_NEUTRO, REF_DO_DIA, REGRA_DO_ALTAR, chaveDaPratica, chaveDoFeito, chaveDoRitual, diaDoAltar, esvaziarFeito, idDoCicloDoAltar,
  naRotina, parteDoCiclo, praticasDosChakrasPagas,
} from '@/lib/altar/pontos';
import { OBSERVANCIAS, podeAnotar, proximasFestas } from '@/lib/altar/roda';
import { elementosDaPratica, praticaPorId, subareaDaPratica } from '@/lib/altar/praticas';
import { FASES_DA_OPUS, faseValida } from '@/lib/altar/opus';
import { desenhoDaMarca } from '@/lib/altar/simbolos';
import { PORTAS } from '@/lib/altar/sombras';
import {
  AREA_DO_ALTAR, LIMITES, RESPOSTAS, SENTIRES, TIPOS_DE_PASSO, elementosDosPassos, idDoCaminho, rodaDe,
  type Caminho, type Comigo, type Consagrado, type Feito, type Intencao, type ItemDoAltar, type LugarNaMesa, type Material, type Observancia, type Palpite, type Passo, type PoderId, type Preparo, type Presenca, type RegistroDoAltar, type Resposta, type Ritual, type Sentir, type Servidor,
  type FaseDaOpus, type Opus, type PortaDaSombra, type Sigilo, type Sombra, type TipoDeObjeto, type TipoDePreparo, type TipoDePresenca, type EstadoDoSigilo, type ResultadoDoSigilo } from '@/lib/altar/tipos';
import { guiaDoPasso } from '@/lib/sopro/ligacoes';
import { praticaDoSopro } from '@/lib/sopro/praticas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { fireSparkOf } from '@/lib/domain/ledger';
import { preservadosDe } from '@/lib/domain/preservados';
import { somarDias } from '@/lib/temporal/ultima-vez';
import type { ElementId, Habit, HabitCompletion, RecurrenceConfig, RecurrenceType, Task } from '@/types';
import { calculateHabitExecutedScore, getScheduledStreak } from './helpers';
import type { StoreGet, StoreSet } from './types';

export interface EntradaDeCaminho { nome: string; verbo?: string; elementos?: Partial<Record<ElementId, string>> }
export interface EntradaDeRitual { nome: string; intencao?: string; passos: readonly (Omit<Passo, 'id'> & { id?: string })[]; associacoes?: readonly string[]; plantaIds?: readonly string[]; materiais?: readonly string[]; feitico?: boolean; caminhoId?: string; modelo?: string; marca?: string }
export interface EntradaDeConsagrado {
  caminhoId?: string;
  nome: string; tipo: TipoDeObjeto; paraQue?: string; quem?: string; como?: string; dia?: string; poder?: PoderId; frase?: string; hora?: string; alvoId?: string;
  ritualId?: string; renovaEmMeses?: number; pecaId?: string; baralhoId?: string; foto?: string; marca?: string;
}
export interface EntradaDeSigilo { nome: string; frase?: string; tracos: readonly (readonly number[])[] }
export interface EntradaDeServidor { nome: string; funcao: string; ate: string; sigiloId?: string }
export interface EntradaDePresenca { nome: string; tipo: TipoDePresenca; semana?: number; data?: string; oferece?: string; oracao?: string; nota?: string; ritualIds?: readonly string[] }
export interface EntradaDeOpus { nome: string; fase: FaseDaOpus; comCitrinitas?: boolean; de?: string; para?: string; notas?: Partial<Record<FaseDaOpus, string>>; rituais?: readonly string[] }
export interface EntradaDeSombra { nome: string; porta: PortaDaSombra; pista?: string; elemento?: ElementId; luz?: boolean; vicio?: boolean; escuta?: string; protege?: string; dom?: string; gesto?: string; nota?: string }
export interface EntradaDePreparo { nome: string; tipo: TipoDePreparo; paraQue?: string; ingredientes?: string; plantaIds?: readonly string[]; feito?: string; guardarAte?: string; beber?: boolean; achou?: string }
/** Um ritual ou prática posto nos Ciclos. */
export interface EntradaDeRepeticao { nome: string; agenda: { type: RecurrenceType; config: RecurrenceConfig }; minutos?: number }
export interface DetalheDoFeito { dia?: string; /** Só no ritual: os ciclos ligados aos passos que a pessoa quis marcar. */ ciclos?: readonly string[]; minutos?: number; intencao?: string; nota?: string; sentir?: Sentir }

const ELEMENTOS: readonly ElementId[] = ['agua', 'fogo', 'ar', 'terra'];
const hoje = () => dailyDateKey(new Date());
const texto = (valor: string | undefined, limite: number) => valor?.trim().slice(0, limite) || undefined;
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia) && !Number.isNaN(Date.parse(`${dia}T12:00:00Z`));

export function createAltarSlice(set: StoreSet, get: StoreGet) {
  const gravarItem = (novo: ItemDoAltar) => set(state => ({ altarItens: state.altarItens.some(outro => outro.id === novo.id) ? state.altarItens.map(outro => outro.id === novo.id ? novo : outro) : [...state.altarItens, novo] }));
  const gravarRegistro = (novo: RegistroDoAltar) => set(state => ({ altarRegistros: state.altarRegistros.some(outro => outro.id === novo.id) ? state.altarRegistros.map(outro => outro.id === novo.id ? novo : outro) : [...state.altarRegistros, novo] }));
  const achar = <T extends ItemDoAltar>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().altarItens.find((item): item is T => item.id === id && item.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  const registro = <T extends RegistroDoAltar>(id: string, kind: T['kind']): T => {
    const achado = get().altarRegistros.find((item): item is T => item.id === id && item.kind === kind);
    if (!achado) throw new Error('Registro não encontrado.');
    return achado;
  };
  const doDia = (dia = hoje()) => { if (!chaveValida(dia) || dia > hoje()) throw new Error('Escolha um dia que já chegou.'); return dia; };

  const validarCaminho = (entrada: EntradaDeCaminho) => {
    const nome = texto(entrada.nome, LIMITES.nome);
    if (!nome) throw new Error('Dê um nome ao caminho.');
    const elementos = Object.fromEntries(ELEMENTOS.flatMap(id => { const valor = texto(entrada.elementos?.[id], LIMITES.associacao); return valor ? [[id, valor]] : []; }));
    return { nome, verbo: texto(entrada.verbo, 30), elementos: Object.keys(elementos).length ? elementos : undefined };
  };
  const plantasValidas = (ids: readonly string[] = []) => { const achadas = [...new Set(ids)].filter(id => get().jardimItens.some(item => item.kind === 'planta' && item.id === id)); return achadas.length ? achadas : undefined; };
  const marcaValida = (marca?: string) => desenhoDaMarca(marca, get().altarItens) ? marca : undefined;
  const validarRitual = (entrada: EntradaDeRitual) => {
    const nome = texto(entrada.nome, LIMITES.nome);
    if (!nome) throw new Error(`Dê um nome ao ${entrada.feitico ? 'feitiço' : 'ritual'}.`);
    const passos = entrada.passos.flatMap((passo): Passo[] => {
      const linha = texto(passo.texto, LIMITES.texto);
      if (!linha) return [];
      if (!TIPOS_DE_PASSO.some(tipo => tipo.id === passo.tipo)) throw new Error('Escolha o tipo do passo.');
      if (passo.elemento && !ELEMENTOS.includes(passo.elemento)) throw new Error('Escolha o elemento do passo.');
      if (passo.minutos !== undefined && !(Number.isInteger(passo.minutos) && passo.minutos >= 1 && passo.minutos <= LIMITES.minutos)) throw new Error(`O tempo de um passo vai de 1 a ${LIMITES.minutos} minutos.`);
      if (passo.vezes !== undefined && !(Number.isInteger(passo.vezes) && passo.vezes >= 2 && passo.vezes <= LIMITES.vezes)) throw new Error(`Um passo se repete de 2 a ${LIMITES.vezes} vezes.`);
      return [limpo<Passo>({ id: passo.id ?? crypto.randomUUID(), tipo: passo.tipo, texto: linha, elemento: passo.elemento, minutos: passo.minutos, vezes: passo.vezes, guia: guiaDoPasso(passo)?.id, cicloId: get().habits.some(habit => habit.id === passo.cicloId && podeLigar(habit, hoje())) ? passo.cicloId : undefined })];
    });
    if (!passos.length) throw new Error('Escreva ao menos um passo.');
    if (passos.length > LIMITES.passos) throw new Error(`Um ${entrada.feitico ? 'feitiço' : 'ritual'} tem até ${LIMITES.passos} passos.`);
    const associacoes = [...new Set((entrada.associacoes ?? []).flatMap(item => texto(item, LIMITES.associacao) ?? []))].slice(0, LIMITES.associacoes);
    const caminhoId = get().altarItens.some(item => item.kind === 'caminho' && item.id === entrada.caminhoId) ? entrada.caminhoId : undefined;
    return { nome, intencao: texto(entrada.intencao, LIMITES.nome), passos, associacoes: associacoes.length ? associacoes : undefined, plantaIds: plantasValidas(entrada.plantaIds), materiais: limparMateriais(entrada.materiais), feitico: entrada.feitico ? true as const : undefined, caminhoId, modelo: (modeloPorId(entrada.modelo) ?? feiticoPorId(entrada.modelo))?.id, marca: marcaValida(entrada.marca) };
  };
  /** Ligação para algo que não existe mais (peça, baralho, pessoa, meta) sai em silêncio. */
  const validarConsagrado = (entrada: EntradaDeConsagrado): Omit<Consagrado, 'id' | 'kind' | 'cadastro' | 'renovado' | 'guardado' | 'lugar'> => {
    const nome = texto(entrada.nome, LIMITES.nome), estado = get();
    if (!nome) throw new Error('Dê um nome ao objeto.');
    if (!TIPOS_DE_OBJETO.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo do objeto.');
    const poder = PODERES.find(item => item.id === entrada.poder);
    if (entrada.poder && !poder) throw new Error('Escolha o que ele faz.');
    if (entrada.renovaEmMeses !== undefined && !PRAZOS_DE_RENOVAR.some(meses => meses === entrada.renovaEmMeses)) throw new Error('Escolha de quanto em quanto tempo renovar.');
    if (entrada.foto && !ehFotoDoObjeto(entrada.foto)) throw new Error('Foto inválida.');
    const frase = poder?.pede === 'frase' ? texto(entrada.frase, LIMITES.texto) : undefined, hora = poder?.pede === 'hora' ? entrada.hora : undefined;
    if (poder?.pede === 'frase' && !frase) throw new Error(poder.id === 'foco' ? 'Escreva a intenção.' : 'Escreva a frase ou a oração.');
    if (poder?.pede === 'hora' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora ?? '')) throw new Error('Escolha a hora de desligar.');
    const alvos = poder?.pede === 'pessoa' ? estado.lacosItens.filter(item => item.kind === 'pessoa') : poder?.pede === 'meta' ? estado.cofreItens.filter(item => item.kind === 'goal') : poder?.pede === 'lembranca' ? estado.lacosMomentos : [];
    return {
      nome, tipo: entrada.tipo, paraQue: texto(entrada.paraQue, LIMITES.nome), quem: texto(entrada.quem, LIMITES.nome), como: texto(entrada.como, LIMITES.texto), caminhoId: estado.altarItens.some(item => item.kind === 'caminho' && item.id === entrada.caminhoId) ? entrada.caminhoId : undefined, dia: doDia(entrada.dia), poder: poder?.id, frase, hora,
      alvoId: alvos.some(item => item.id === entrada.alvoId) ? entrada.alvoId : undefined,
      ritualId: estado.altarItens.some(item => item.kind === 'ritual' && item.id === entrada.ritualId) ? entrada.ritualId : undefined, renovaEmMeses: entrada.renovaEmMeses,
      pecaId: estado.espelhoItens.some(item => item.kind === 'peca' && item.id === entrada.pecaId) ? entrada.pecaId : undefined,
      baralhoId: estado.baralhosDoOraculo.some(item => item.id === entrada.baralhoId) ? entrada.baralhoId : undefined, foto: entrada.foto, marca: marcaValida(entrada.marca),
    };
  };
  const validarSigilo = (entrada: EntradaDeSigilo) => {
    const nome = texto(entrada.nome, LIMITES.nome), tracos = limparTracos(entrada.tracos);
    if (!nome) throw new Error('Dê um nome ao sigilo.');
    if (!tracos.length) throw new Error('Desenhe o sigilo.');
    if (tracos.length > LIMITES_DO_SIGILO.tracos || tracos.flat().length > LIMITES_DO_SIGILO.numeros) throw new Error('O desenho ficou longo demais. Faça com menos traços.');
    return { nome, frase: texto(entrada.frase, LIMITES.texto), tracos };
  };
  const validarServidor = (entrada: EntradaDeServidor) => {
    const nome = texto(entrada.nome, LIMITES.nome), funcao = texto(entrada.funcao, LIMITES.texto);
    if (!nome) throw new Error('Dê um nome ao servidor.');
    if (!funcao) throw new Error('Escreva a função dele.');
    if (!chaveValida(entrada.ate) || entrada.ate <= hoje()) throw new Error('Escolha até que dia ele fica, a partir de amanhã.');
    return { nome, funcao, ate: entrada.ate, sigiloId: get().altarItens.some(item => item.kind === 'sigilo' && item.id === entrada.sigiloId) ? entrada.sigiloId : undefined };
  };
  const validarPresenca = (entrada: EntradaDePresenca) => {
    const nome = texto(entrada.nome, LIMITES.nome);
    if (!nome) throw new Error('Dê o nome.');
    if (!TIPOS_DE_PRESENCA.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha quem é.');
    if (entrada.semana !== undefined && !(Number.isInteger(entrada.semana) && entrada.semana >= 0 && entrada.semana <= 6)) throw new Error('Escolha o dia da semana.');
    // 2028 é bissexto: 29 de fevereiro também vale.
    if (entrada.data && !(chaveValida(`2028-${entrada.data}`) && new Date(`2028-${entrada.data}T12:00:00Z`).toISOString().slice(5, 10) === entrada.data)) throw new Error('Confira o dia e o mês.');
    const ritualIds = [...new Set(entrada.ritualIds ?? [])].filter(id => get().altarItens.some(item => item.kind === 'ritual' && item.id === id));
    return { nome, tipo: entrada.tipo, semana: entrada.semana, data: entrada.data || undefined, oferece: texto(entrada.oferece, LIMITES.texto), oracao: texto(entrada.oracao, LIMITES.nota), nota: texto(entrada.nota, LIMITES.nota), ritualIds: ritualIds.length ? ritualIds : undefined };
  };
  const validarPreparo = (entrada: EntradaDePreparo) => {
    const nome = texto(entrada.nome, LIMITES.nome), feito = doDia(entrada.feito);
    if (!nome) throw new Error('Dê um nome ao preparo.');
    if (!TIPOS_DE_PREPARO.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo do preparo.');
    if (entrada.guardarAte && (!chaveValida(entrada.guardarAte) || entrada.guardarAte < feito)) throw new Error('O prazo vem depois do dia em que foi feito.');
    return { nome, tipo: entrada.tipo, paraQue: texto(entrada.paraQue, LIMITES.nome), ingredientes: texto(entrada.ingredientes, LIMITES.nota), plantaIds: plantasValidas(entrada.plantaIds), feito, guardarAte: entrada.guardarAte || undefined, beber: entrada.beber || undefined, achou: texto(entrada.achou, LIMITES.nota) };
  };
  const minutosDe = (minutos: number | undefined) => {
    if (minutos !== undefined && !(Number.isInteger(minutos) && minutos >= 1 && minutos <= LIMITES.minutosDoFeito)) throw new Error(`O tempo vai de 1 a ${LIMITES.minutosDoFeito} minutos.`);
    return minutos;
  };
  const validarDetalhe = ({ intencao, nota, sentir }: Omit<DetalheDoFeito, 'dia' | 'minutos' | 'ciclos'>) => {
    if (sentir && !SENTIRES.some(item => item.id === sentir)) throw new Error('Escolha como se sentiu.');
    return { intencao: texto(intencao, LIMITES.nome), nota: texto(nota, LIMITES.nota), sentir };
  };

  // ---------- pontos (fase 2) ----------

  const cicloDe = (id: string) => get().habits.find(habit => habit.id === id && habit.sourceModule === MODULO_DO_ALTAR);
  const repetindo = (chave: string) => { const habit = cicloDe(idDoCicloDoAltar(chave)); return !!habit && naRotina(habit.recurrenceConfig, hoje()); };
  const carimbo = (chave: string): { paga: true; ciclo?: true } => repetindo(chave) ? { paga: true, ciclo: true } : { paga: true };
  /** O id é fixo: dois aparelhos sem rede criam o mesmo ciclo, e a junção não paga duas vezes. */
  const criarCiclo = (id: string, dados: Pick<Habit, 'title' | 'sourceRefId' | 'subareaId' | 'recurrenceType' | 'recurrenceConfig' | 'plannedTimeMinutes'>): Habit => {
    const criado = get().addHabit({
      ...dados, description: '', sourceModule: MODULO_DO_ALTAR, elementId: 'agua', areaId: AREA_DO_ALTAR,
      areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
      baseValue: BASE_DA_PRATICA, plannedPoints: BASE_DA_PRATICA, effortLevel: 1,
    });
    set(state => ({ habits: state.habits.map(outro => outro.id === criado.id ? { ...outro, id } : outro) }));
    return cicloDe(id)!;
  };

  /** Deixa a conclusão do dia de um ciclo igual ao que o diário diz: cria, troca ou tira. O XP acompanha a diferença. */
  const acertarCiclo = (id: string, ref: string, dia: string, pagos: ReturnType<typeof diaDoAltar>) => {
    // Se a pessoa apagou o ciclo, o que o dia pagou já foi guardado no personagem: não paga outra vez.
    if (preservadosDe(get().user).some(({ evento }) => evento?.subjectId === id && evento.day === dia)) return;
    const { pontos, minutos, parcelas } = parteDoCiclo(pagos, ref), achado = cicloDe(id);
    if (!achado && (!pontos || ref !== REF_DO_DIA)) return;
    const habit = achado ?? criarCiclo(id, { title: NOME_NEUTRO, sourceRefId: REF_DO_DIA, subareaId: null, recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [], until: somarDias(hoje(), -1) }, plannedTimeMinutes: 0 });
    const doDia = habit.completions.filter(feita => feita.dateKey === dia), atual = doDia[0], conclusao = `${id}:${dia}`;
    if (!pontos && !atual) return;
    if (pontos && doDia.length === 1 && atual.id === conclusao && atual.xpAwarded === pontos && atual.timeSpentMinutes === minutos && JSON.stringify(atual.xpShares) === JSON.stringify(parcelas)) return;
    const nova: HabitCompletion | null = pontos ? {
      id: conclusao, habitId: id, dateKey: dia, completionDate: atual?.completionDate ?? (dia === hoje() ? new Date() : new Date(`${dia}T12:00:00`)),
      timeSpentMinutes: minutos, scoreEarned: pontos, executedScore: pontos, plannedScoreAtCompletion: pontos, xpAwarded: pontos, xpElementId: 'agua',
      xpRuleset: REGRA_DO_ALTAR, formulaVersion: REGRA_DO_ALTAR, xpShares: parcelas, fireSpark: fireSparkOf(pontos),
    } : null;
    set(state => {
      const habits = state.habits.map(outro => {
        if (outro.id !== id) return outro;
        const completions = [...outro.completions.filter(feita => feita.dateKey !== dia), ...(nova ? [nova] : [])];
        return { ...outro, completions, ...getScheduledStreak(state, outro, completions) };
      });
      return { habits, user: applyCycleXpDelta(state.user, state.habits, habits) };
    });
    get().recomputeUserProgress();
  };
  const pagosNoDia = (dia: string) => diaDoAltar(get().altarRegistros, get().leiturasDosChakras, dia, minutos => calculateHabitExecutedScore({ plannedPoints: BASE_DA_PRATICA, baseValue: BASE_DA_PRATICA, effortLevel: 1, childHabits: [], semanticType: null } as unknown as Habit, minutos));
  const acertarDia = (dia: string) => {
    const pagos = pagosNoDia(dia);
    acertarCiclo(CICLO_DO_DIA, REF_DO_DIA, dia, pagos);
    get().habits.filter(habit => habit.sourceModule === MODULO_DO_ALTAR && habit.id !== CICLO_DO_DIA).forEach(habit => acertarCiclo(habit.id, habit.sourceRefId ?? '', dia, pagos));
  };
  /** Leva para o ciclo próprio o que já foi feito daquela prática no dia. Diz se havia algo. */
  const passarParaOCiclo = (chave: string, dia: string): boolean => {
    if (!pagosNoDia(dia).some(item => item.chave === chave)) return false;
    set(state => ({
      altarRegistros: state.altarRegistros.map(item => item.kind === 'feito' && item.paga && item.dia === dia && chaveDoFeito(item) === chave ? { ...item, ciclo: true as const } : item),
      leiturasDosChakras: state.leiturasDosChakras.map(item => praticasDosChakrasPagas([item]).some(pratica => pratica.dia === dia && chaveDaPratica(pratica.pratica) === chave) ? { ...item, ciclo: true } : item),
    }));
    return true;
  };
  const gravarFeito = (novo: Feito): Feito => { gravarRegistro(novo); acertarDia(novo.dia); return novo; };
  const pararDeRepetir = (chave: string) => {
    const habit = cicloDe(idDoCicloDoAltar(chave));
    if (habit && naRotina(habit.recurrenceConfig, hoje())) get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: somarDias(hoje(), -1) } });
  };

  return {
    altarItens: [] as ItemDoAltar[],
    altarRegistros: [] as RegistroDoAltar[],

    /** Um toque escolhe, outro tira. Os rituais ligados ao caminho ficam, sem ele. */
    alternarCaminho: (catalogo: string) => {
      const doCatalogo = caminhoDoCatalogo(catalogo), id = idDoCaminho(catalogo);
      if (!doCatalogo) throw new Error('Caminho não encontrado.');
      if (get().altarItens.some(item => item.id === id)) { get().removerCaminho(id); return; }
      gravarItem({ id, kind: 'caminho', nome: doCatalogo.nome, catalogo, cadastro: hoje() });
    },
    addCaminho: (entrada: EntradaDeCaminho): Caminho => {
      const novo = limpo<Caminho>({ id: crypto.randomUUID(), kind: 'caminho', ...validarCaminho(entrada), cadastro: hoje() });
      gravarItem(novo);
      return novo;
    },
    updateCaminho: (id: string, entrada: EntradaDeCaminho) => {
      const { catalogo, cadastro, nome } = achar<Caminho>(id, 'caminho', 'Caminho não encontrado.');
      gravarItem(limpo<Caminho>({ id, kind: 'caminho', catalogo, ...validarCaminho(catalogo ? { ...entrada, nome } : entrada), cadastro }));
    },
    removerCaminho: (id: string) => {
      achar<Caminho>(id, 'caminho', 'Caminho não encontrado.');
      set(state => ({ altarItens: state.altarItens.filter(item => item.id !== id).map(item => (item.kind === 'ritual' || item.kind === 'consagrado') && item.caminhoId === id ? limpo<typeof item>({ ...item, caminhoId: undefined }) : item) }));
    },

    /** Sabás e esbás, para quem quiser. Sem nada marcado, a Roda some; o que foi anotado fica no diário. */
    observarRoda: ({ observa, hemisferio }: { observa: readonly Observancia[]; hemisferio: 'north' | 'south' }) => {
      const validas = OBSERVANCIAS.map(item => item.id).filter(id => observa.includes(id));
      if (!validas.length) { set(state => ({ altarItens: state.altarItens.filter(item => item.kind !== 'roda') })); return; }
      if (hemisferio !== 'north' && hemisferio !== 'south') throw new Error('Escolha o hemisfério.');
      gravarItem({ id: 'roda', kind: 'roda', observa: validas, hemisferio, cadastro: rodaDe(get().altarItens)?.cadastro ?? hoje() });
    },
    registrarFesta: (chave: string): Feito => {
      const roda = rodaDe(get().altarItens), festa = roda && proximasFestas(roda, hoje(), Infinity).find(item => item.chave === chave);
      if (!festa || !podeAnotar(festa, hoje())) throw new Error('Esta festa não está perto de hoje.');
      const feita = get().altarRegistros.find((item): item is Feito => item.kind === 'feito' && item.festa === chave);
      if (feita) return feita;
      const novo: Feito = { id: crypto.randomUUID(), kind: 'feito', dia: hoje(), nome: festa.nome, pratica: 'festa-do-ano', festa: chave, elementos: ['agua'], ...carimbo(chaveDaPratica('festa-do-ano')) };
      return gravarFeito(novo);
    },

    addRitual: (entrada: EntradaDeRitual): Ritual => {
      const novo = limpo<Ritual>({ id: crypto.randomUUID(), kind: 'ritual', ...validarRitual(entrada), cadastro: hoje() });
      gravarItem(novo);
      return novo;
    },
    updateRitual: (id: string, entrada: EntradaDeRitual) => {
      const { cadastro, guardado, modelo, feitico } = achar<Ritual>(id, 'ritual', 'Ritual não encontrado.');
      gravarItem(limpo<Ritual>({ id, kind: 'ritual', ...validarRitual({ ...entrada, modelo, feitico }), guardado, cadastro }));
    },
    /** Guardado ou apagado, o ritual para de se repetir; o que já foi feito continua pago. */
    guardarRitual: (id: string, guardado: boolean) => { gravarItem(limpo<Ritual>({ ...achar<Ritual>(id, 'ritual', 'Ritual não encontrado.'), guardado: guardado || undefined })); if (guardado) pararDeRepetir(chaveDoRitual(id)); },
    removerRitual: (id: string) => { achar<Ritual>(id, 'ritual', 'Ritual não encontrado.'); pararDeRepetir(chaveDoRitual(id)); set(state => ({ altarItens: state.altarItens.filter(item => item.id !== id) })); },

    // ---------- consagrados (fase 3): nada aqui paga ----------

    /** As regras do cadastro, sem gravar: a cerimônia só começa se o objeto puder ser guardado no fim. */
    conferirConsagrado: (entrada: EntradaDeConsagrado) => { validarConsagrado(entrada); },
    addConsagrado: (entrada: EntradaDeConsagrado): Consagrado => {
      const novo = limpo<Consagrado>({ id: crypto.randomUUID(), kind: 'consagrado', ...validarConsagrado(entrada), cadastro: hoje() });
      gravarItem(novo);
      return novo;
    },
    /** Devolve as fotos que deixaram de ser usadas, para a tela apagar do espaço privado. */
    updateConsagrado: (id: string, entrada: EntradaDeConsagrado): string[] => {
      const { cadastro, guardado, renovado, foto, lugar } = achar<Consagrado>(id, 'consagrado', 'Objeto não encontrado.');
      const novo = limpo<Consagrado>({ id, kind: 'consagrado', ...validarConsagrado(entrada), renovado, lugar, guardado, cadastro });
      gravarItem(novo);
      return foto && foto !== novo.foto ? [foto] : [];
    },
    guardarConsagrado: (id: string, guardado: boolean) => gravarItem(limpo<Consagrado>({ ...achar<Consagrado>(id, 'consagrado', 'Objeto não encontrado.'), guardado: guardado || undefined })),
    /** Sai o objeto e os dias com ele. O diário e os pontos ficam. */
    removerConsagrado: (id: string): string[] => {
      const { foto } = achar<Consagrado>(id, 'consagrado', 'Objeto não encontrado.');
      set(state => ({ altarItens: state.altarItens.filter(item => item.id !== id), altarRegistros: state.altarRegistros.filter(item => item.kind !== 'comigo' || item.paiId !== id) }));
      return foto ? [foto] : [];
    },
    marcarComigo: (id: string, comigo: boolean, dia?: string) => {
      const objeto = achar<Consagrado>(id, 'consagrado', 'Objeto não encontrado.'), quando = doDia(dia), registroId = idDoComigo(id, quando);
      if (comigo && objeto.guardado) throw new Error('Este objeto está guardado.');
      if (comigo) gravarRegistro({ id: registroId, kind: 'comigo', dia: quando, paiId: id } satisfies Comigo);
      else set(state => ({ altarRegistros: state.altarRegistros.filter(item => item.id !== registroId) }));
    },
    renovarConsagrado: (id: string, dia?: string) => {
      const atual = achar<Consagrado>(id, 'consagrado', 'Objeto não encontrado.'), quando = doDia(dia);
      if (quando !== atual.dia && !atual.renovado?.includes(quando)) gravarItem({ ...atual, renovado: [...(atual.renovado ?? []), quando].sort() });
    },
    /** Arrumar o altar. Sem lugar, o app volta a escolher o do objeto, e o material sai da mesa. */
    porNaMesa: (id: string, lugar?: LugarNaMesa) => {
      const item = get().altarItens.find((outro): outro is Consagrado | Material => outro.id === id && (outro.kind === 'consagrado' || outro.kind === 'material'));
      if (!item) throw new Error('Objeto não encontrado.');
      gravarItem(limpo<Consagrado | Material>({ ...item, lugar: lugar && lugarValido(lugar) }));
    },
    materialNaMesa: (material: string) => {
      const lugar = lugarLivre(get().altarItens);
      if (!lugar) throw new Error('A mesa está cheia. Tire algo dela antes.');
      get().porNaMesa(idDoMaterial(material), lugar);
    },
    /** "Não precisa mais": o app deixa de perguntar. */
    pararDeRenovar: (id: string) => gravarItem(limpo<Consagrado>({ ...achar<Consagrado>(id, 'consagrado', 'Objeto não encontrado.'), renovaEmMeses: undefined })),

    /** O que a pessoa tem em casa. Serve para feitiço, ritual, cerimônia e para a mesa. */
    terMaterial: (material: string, tem: boolean) => {
      const certo = limparMateriais([lerMaterial(material)])?.[0], id = certo && idDoMaterial(certo);
      if (!id) throw new Error('Escreva o nome do material.');
      if (!tem) set(state => ({ altarItens: state.altarItens.filter(item => item.id !== id) }));
      else if (!get().altarItens.some(item => item.id === id)) gravarItem({ id, kind: 'material', material: certo, cadastro: hoje() });
    },

    // ---------- camada (fase 4): nada aqui paga ----------

    /** Oferece um encargo, ciclo ou treino. Sem frase, tira a intenção. Mudar a frase mantém o dia em que ela começou. */
    porIntencao: (alvo: string, nome: string, frase: string) => {
      const linha = texto(frase, LIMITES.texto), id = idDaIntencao(alvo), atual = get().altarItens.find((item): item is Intencao => item.kind === 'intencao' && item.id === id);
      if (!TIPOS_DE_ALVO.some(tipo => alvo.startsWith(`${tipo.id}:`) && alvo.length > tipo.id.length + 1)) throw new Error('Escolha onde pôr a intenção.');
      if (!linha) { set(state => ({ altarItens: state.altarItens.filter(item => item.id !== id) })); return; }
      gravarItem({ id, kind: 'intencao', alvo, nome: texto(nome, LIMITES.nome) ?? '', frase: linha, cadastro: atual?.cadastro ?? hoje() });
    },
    guardarSigilo: (entrada: EntradaDeSigilo, id?: string): Sigilo => {
      const atual = id ? achar<Sigilo>(id, 'sigilo', 'Sigilo não encontrado.') : undefined;
      const novo = limpo<Sigilo>({ id: atual?.id ?? crypto.randomUUID(), kind: 'sigilo', ...validarSigilo(entrada), resultado: atual?.resultado, cadastro: atual?.cadastro ?? hoje() });
      gravarItem(novo);
      return novo;
    },
    /** O que aconteceu com ele. Sem estado, volta a ficar em aberto. Não paga. */
    anotarSigilo: (id: string, estado?: EstadoDoSigilo, nota?: string) => {
      const atual = achar<Sigilo>(id, 'sigilo', 'Sigilo não encontrado.');
      if (estado && !ESTADOS_DO_SIGILO.some(item => item.id === estado)) throw new Error('Escolha o que aconteceu.');
      gravarItem(limpo<Sigilo>({ ...atual, resultado: estado && limpo<ResultadoDoSigilo>({ estado, nota: texto(nota, LIMITES.texto), dia: hoje() }) }));
    },
    addServidor: (entrada: EntradaDeServidor): Servidor => {
      const novo = limpo<Servidor>({ id: crypto.randomUUID(), kind: 'servidor', ...validarServidor(entrada), cadastro: hoje() });
      gravarItem(novo);
      return novo;
    },
    /** Mudar dá um prazo novo, e por isso reabre o que já tinha sido encerrado. */
    updateServidor: (id: string, entrada: EntradaDeServidor) => gravarItem(limpo<Servidor>({ id, kind: 'servidor', ...validarServidor(entrada), cadastro: achar<Servidor>(id, 'servidor', 'Servidor não encontrado.').cadastro })),
    encerrarServidor: (id: string) => gravarItem({ ...achar<Servidor>(id, 'servidor', 'Servidor não encontrado.'), encerrado: hoje() }),
    guardarPresenca: (entrada: EntradaDePresenca, id?: string): Presenca => {
      const atual = id ? achar<Presenca>(id, 'presenca', 'Presença não encontrada.') : undefined;
      const nova = limpo<Presenca>({ id: atual?.id ?? crypto.randomUUID(), kind: 'presenca', ...validarPresenca(entrada), guardada: atual?.guardada, cadastro: atual?.cadastro ?? hoje() });
      gravarItem(nova);
      return nova;
    },
    guardarPreparo: (entrada: EntradaDePreparo, id?: string): Preparo => {
      const atual = id ? achar<Preparo>(id, 'preparo', 'Preparo não encontrado.') : undefined;
      const novo = limpo<Preparo>({ id: atual?.id ?? crypto.randomUUID(), kind: 'preparo', ...validarPreparo(entrada), guardado: atual?.guardado, cadastro: atual?.cadastro ?? hoje() });
      gravarItem(novo);
      return novo;
    },
    /** Reconhecer, escutar, achar o dom: cada passo é um texto, em qualquer ordem. Não paga; quem paga é a sessão, pela prática `sombra`. */
    guardarSombra: (entrada: EntradaDeSombra, id?: string): Sombra => {
      const atual = id ? achar<Sombra>(id, 'sombra', 'Sombra não encontrada.') : undefined, nome = texto(entrada.nome, LIMITES.nome), gesto = texto(entrada.gesto, LIMITES.nome);
      if (!nome) throw new Error('Dê um nome a ela.');
      if (!PORTAS.some(porta => porta.id === entrada.porta)) throw new Error('Escolha de onde ela veio.');
      if (entrada.elemento && !ELEMENTOS.includes(entrada.elemento)) throw new Error('Escolha um dos quatro elementos.');
      const novo = limpo<Sombra>({
        id: atual?.id ?? crypto.randomUUID(), kind: 'sombra', nome, porta: entrada.porta, pista: texto(entrada.pista, LIMITES.nome), elemento: entrada.elemento, luz: entrada.luz || undefined, vicio: (entrada.vicio && !entrada.luz) || undefined,
        escuta: texto(entrada.escuta, LIMITES.nota), protege: texto(entrada.protege, LIMITES.nota), dom: texto(entrada.dom, LIMITES.nota), gesto, tarefaId: gesto && gesto === atual?.gesto ? atual.tarefaId : undefined, nota: texto(entrada.nota, LIMITES.nota),
        integrada: atual?.integrada, guardada: atual?.guardada, cadastro: atual?.cadastro ?? hoje(),
      });
      gravarItem(novo);
      return novo;
    },
    /** Só a pessoa decide que integrou, e pode voltar atrás. Não dá bônus. */
    integrarSombra: (id: string, integrada: boolean) => gravarItem(limpo<Sombra>({ ...achar<Sombra>(id, 'sombra', 'Sombra não encontrada.'), integrada: integrada ? hoje() : undefined })),
    /** O encargo leva só o gesto, nada da sombra. */
    gestoViraEncargo: (id: string): Task => {
      const atual = achar<Sombra>(id, 'sombra', 'Sombra não encontrada.');
      if (!atual.gesto) throw new Error('Escreva o gesto.');
      if (atual.tarefaId && get().tasks.some(task => task.id === atual.tarefaId)) throw new Error('Este gesto já é um encargo.');
      const tarefa = get().addTask({ title: atual.gesto, elementId: atual.elemento });
      gravarItem(limpo<Sombra>({ ...atual, tarefaId: tarefa.id }));
      return tarefa;
    },

    /** Uma Magnum Opus: não paga e não tem ligação com as Grandes Obras. O que paga são os rituais feitos. */
    guardarOpus: (entrada: EntradaDeOpus, id?: string): Opus => {
      const atual = id ? achar<Opus>(id, 'opus', 'Obra não encontrada.') : undefined, nome = texto(entrada.nome, LIMITES.nome);
      if (!nome) throw new Error('Escreva o que está mudando.');
      if (!FASES_DA_OPUS.some(fase => fase.id === entrada.fase)) throw new Error('Escolha uma das fases.');
      const notas = limpo(Object.fromEntries(FASES_DA_OPUS.map(fase => [fase.id, texto(entrada.notas?.[fase.id], LIMITES.nota)]))), rituais = [...new Set(entrada.rituais)].filter(outro => get().altarItens.some(item => item.id === outro && item.kind === 'ritual'));
      const nova = limpo<Opus>({
        id: atual?.id ?? crypto.randomUUID(), kind: 'opus', nome, fase: faseValida(entrada.fase, entrada.comCitrinitas), comCitrinitas: entrada.comCitrinitas || undefined, de: texto(entrada.de, LIMITES.associacao), para: texto(entrada.para, LIMITES.associacao),
        notas: Object.keys(notas).length ? notas : undefined, rituais: rituais.length ? rituais : undefined, completa: atual?.completa, guardada: atual?.guardada, cadastro: atual?.cadastro ?? hoje(),
      });
      gravarItem(nova);
      return nova;
    },
    /** Só a pessoa decide que completou, e pode voltar atrás. Não dá bônus. */
    completarOpus: (id: string, completa: boolean) => gravarItem(limpo<Opus>({ ...achar<Opus>(id, 'opus', 'Obra não encontrada.'), completa: completa ? hoje() : undefined })),

    /** Acabou ou não serve mais: sai da frente, sem perder a receita. */
    arquivarNoAltar: (id: string, arquivar: boolean) => {
      const item = get().altarItens.find(outro => outro.id === id);
      if (item?.kind === 'presenca') gravarItem(limpo<Presenca>({ ...item, guardada: arquivar || undefined }));
      else if (item?.kind === 'preparo') gravarItem(limpo<Preparo>({ ...item, guardado: arquivar || undefined }));
      else if (item?.kind === 'sombra') gravarItem(limpo<Sombra>({ ...item, guardada: arquivar || undefined }));
      else if (item?.kind === 'opus') gravarItem(limpo<Opus>({ ...item, guardada: arquivar || undefined }));
      else throw new Error('Não encontrado.');
    },
    /** Apaga um sigilo, servidor, presença, preparo, sombra ou obra. O diário e os pontos ficam. */
    removerDaCamada: (id: string) => set(state => ({
      altarItens: state.altarItens.filter(item => item.id !== id || !['sigilo', 'servidor', 'presenca', 'preparo', 'sombra', 'opus'].includes(item.kind)).map(item => item.kind === 'servidor' && item.sigiloId === id ? limpo<Servidor>({ ...item, sigiloId: undefined }) : item),
    })),

    /** Anota que o ritual foi feito, no todo ou em parte: passo pulado não é cobrado. */
    registrarRitual: (id: string, detalhe: DetalheDoFeito = {}): Feito => {
      const ritual = achar<Ritual>(id, 'ritual', 'Ritual não encontrado.');
      const dados = validarDetalhe({ ...detalhe, intencao: detalhe.intencao ?? ritual.intencao });
      const novo = limpo<Feito>({ id: crypto.randomUUID(), kind: 'feito', dia: doDia(detalhe.dia), nome: ritual.nome, paiId: id, elementos: elementosDosPassos(ritual.passos), minutos: minutosDe(detalhe.minutos), ...carimbo(chaveDoRitual(id)), ...dados });
      const feito = gravarFeito(novo);
      // Cada ciclo ligado se conclui como se fosse marcado nos Ciclos, com o tempo previsto dele.
      for (const ciclo of ciclosDoRitual(ritual.passos, get().habits, novo.dia)) if (!ciclo.feito && detalhe.ciclos?.includes(ciclo.id)) {
        get().completeHabit(ciclo.id, get().habits.find(habit => habit.id === ciclo.id)?.plannedTimeMinutes ?? 0, novo.dia === hoje() ? new Date() : new Date(`${novo.dia}T12:00:00`));
      }
      return feito;
    },
    /** Um feitiço pronto, a cerimônia de consagração ou um ritual cerimonial guiado, que não estão na lista da pessoa. Pagam como ritual (Matheus, 24/12/2026); os dela passam por `registrarRitual`. */
    registrarPronto: (pronto: Ritual, detalhe: Omit<DetalheDoFeito, 'ciclos'> = {}): Feito => {
      if (!pronto.feitico && !ehCerimonia(pronto) && !ehCerimonial(pronto)) throw new Error('Ritual não encontrado.');
      const dados = validarDetalhe({ ...detalhe, intencao: detalhe.intencao ?? pronto.intencao });
      return gravarFeito(limpo<Feito>({ id: crypto.randomUUID(), kind: 'feito', dia: doDia(detalhe.dia), nome: pronto.nome, paiId: pronto.id, elementos: elementosDosPassos(pronto.passos), minutos: minutosDe(detalhe.minutos), ...carimbo(chaveDoRitual(pronto.id)), ...dados }));
    },
    /** O ritual de um encontro do círculo (ADR-038). Não entra na lista de rituais; no diário e nos pontos vale como qualquer ritual, com a mesma identidade para todos. */
    registrarRitualDoCirculo: (ritual: Ritual, detalhe: Omit<DetalheDoFeito, 'ciclos'> = {}): Feito => {
      const dados = validarDetalhe({ ...detalhe, intencao: detalhe.intencao ?? ritual.intencao });
      return gravarFeito(limpo<Feito>({ id: crypto.randomUUID(), kind: 'feito', dia: doDia(detalhe.dia), nome: ritual.nome, paiId: ritual.id, elementos: elementosDosPassos(ritual.passos), minutos: minutosDe(detalhe.minutos), ...carimbo(chaveDoRitual(ritual.id)), ...dados }));
    },
    registrarPratica: (praticaId: string, detalhe: DetalheDoFeito = {}): Feito => {
      const pratica = praticaPorId(praticaId);
      if (!pratica) throw new Error('Prática não encontrada.');
      const novo = limpo<Feito>({ id: crypto.randomUUID(), kind: 'feito', dia: doDia(detalhe.dia), nome: pratica.nome, pratica: praticaId, elementos: elementosDaPratica(pratica), minutos: pratica.semTempo ? undefined : minutosDe(detalhe.minutos), ...carimbo(chaveDaPratica(praticaId)), ...validarDetalhe(detalhe) });
      return gravarFeito(novo);
    },
    /** Uma prática feita com o guia do Sopro (ADR-039). É a prática do Altar que ela `vale`, com o nome dela no diário: feita aqui, lá ou nos Chakras, paga uma vez no dia. */
    registrarSopro: (guiaId: string, detalhe: Pick<DetalheDoFeito, 'dia' | 'minutos' | 'sentir'> = {}): Feito => {
      const guia = praticaDoSopro(guiaId), pratica = praticaPorId(guia?.vale);
      if (!guia || !pratica) throw new Error('Prática não encontrada.');
      return gravarFeito(limpo<Feito>({ id: crypto.randomUUID(), kind: 'feito', dia: doDia(detalhe.dia), nome: guia.nome, pratica: pratica.id, guia: guia.id, elementos: elementosDaPratica(pratica), minutos: minutosDe(detalhe.minutos), ...carimbo(chaveDaPratica(pratica.id)), ...validarDetalhe({ sentir: detalhe.sentir }) }));
    },
    /** Muda a nota, o que sentiu e o retorno ("o que aconteceu depois"). O dia e o nome ficam. */
    updateFeito: (id: string, detalhe: Omit<DetalheDoFeito, 'dia' | 'minutos' | 'ciclos'> & { retorno?: string }) => {
      const atual = registro<Feito>(id, 'feito'), depois = texto(detalhe.retorno, LIMITES.nota);
      gravarRegistro(limpo<Feito>({ ...atual, ...validarDetalhe(detalhe), retorno: depois ? { dia: atual.retorno?.texto === depois ? atual.retorno.dia : hoje(), texto: depois } : undefined }));
    },

    addPalpite: (frase: string): Palpite => {
      const linha = texto(frase, LIMITES.texto);
      if (!linha) throw new Error('Escreva o palpite.');
      const novo: Palpite = { id: crypto.randomUUID(), kind: 'palpite', dia: hoje(), texto: linha };
      gravarRegistro(novo);
      return novo;
    },
    /** `null` volta a deixar em aberto. */
    conferirPalpite: (id: string, resposta: Resposta | null) => {
      const atual = registro<Palpite>(id, 'palpite');
      if (resposta && !RESPOSTAS.some(item => item.id === resposta)) throw new Error('Escolha uma resposta.');
      gravarRegistro(limpo<Palpite>({ ...atual, conferido: resposta ? { dia: hoje(), resposta } : undefined }));
    },
    /** Apaga do diário. Os pontos ficam: só saem ao desmarcar. */
    removerDoDiarioDoAltar: (id: string) => set(state => {
      const alvo = state.altarRegistros.find(item => item.id === id);
      return { altarRegistros: alvo?.kind === 'feito' && alvo.paga ? esvaziarFeito(alvo, state.altarRegistros, state.leiturasDosChakras) : state.altarRegistros.filter(item => item.id !== id) };
    }),
    /** "Não fiz": sai do diário e leva os pontos. */
    desmarcarNoAltar: (id: string) => {
      const { dia } = registro<Feito>(id, 'feito');
      set(state => ({ altarRegistros: state.altarRegistros.filter(item => item.id !== id) }));
      acertarDia(dia);
    },

    /** Põe um ritual ou uma prática nos Ciclos, com o nome que a pessoa escolher. Chamar de novo muda os dias e o nome. */
    repetirNoAltar: (chave: string, entrada: EntradaDeRepeticao) => {
      const [tipo, id] = [chave.slice(0, chave.indexOf(':')), chave.slice(chave.indexOf(':') + 1)], pratica = tipo === 'pratica' ? praticaPorId(id) : undefined;
      if (tipo === 'ritual') achar<Ritual>(id, 'ritual', 'Ritual não encontrado.'); else if (!pratica) throw new Error('Prática não encontrada.');
      const nome = texto(entrada.nome, LIMITES.nome), { type, config } = entrada.agenda;
      if (!nome) throw new Error('Dê um nome ao ciclo.');
      if (type === 'WEEKLY' && !config.daysOfWeek?.length) throw new Error('Escolha ao menos um dia da semana.');
      const agenda = { recurrenceType: type, recurrenceConfig: { ...config, until: config.until && config.until >= hoje() ? config.until : undefined }, plannedTimeMinutes: pratica?.semTempo ? 0 : minutosDe(entrada.minutos) ?? 0 }, ciclo = cicloDe(idDoCicloDoAltar(chave));
      if (ciclo) get().updateHabit(ciclo.id, { ...agenda, title: nome });
      else criarCiclo(idDoCicloDoAltar(chave), { ...agenda, title: nome, sourceRefId: chave, subareaId: pratica ? subareaDaPratica(pratica) : 'sub-espiritualidade-ritual' });
      // Se já foi feito hoje, o ciclo nasce marcado.
      if (passarParaOCiclo(chave, hoje())) acertarDia(hoje());
    },
    /** Sai da rotina. O histórico e os pontos ficam. */
    pararDeRepetirNoAltar: pararDeRepetir,
    carimboDoAltar: carimbo,
    acertarDiaDoAltar: acertarDia,
    /** Depois de abrir ou de sincronizar: cada dia volta a valer o que a união dos registros diz (dois aparelhos). */
    acertarAltar: () => {
      const { altarRegistros, leiturasDosChakras, habits } = get();
      new Set([
        ...altarRegistros.flatMap(item => item.kind === 'feito' && item.paga ? [item.dia] : []), ...praticasDosChakrasPagas(leiturasDosChakras).map(item => item.dia),
        ...habits.flatMap(habit => habit.sourceModule === MODULO_DO_ALTAR ? habit.completions.flatMap(feita => feita.dateKey ?? []) : []),
      ]).forEach(acertarDia);
    },
    /** Marcar nos Ciclos é anotar no diário. Devolve os pontos que o dia ganhou. */
    concluirCicloDoAltar: (habit: Habit, date: Date, minutos: number): number => {
      const dia = dailyDateKey(date), ref = habit.sourceRefId ?? '', tempo = Math.round(minutos), detalhe = { dia, minutos: tempo >= 1 ? Math.min(tempo, LIMITES.minutosDoFeito) : undefined };
      if (dia > hoje() || ref === REF_DO_DIA || pagosNoDia(dia).some(item => item.chave === ref && item.ciclo)) return 0;
      const antes = get().user.totalScore;
      const id = ref.slice(ref.indexOf(':') + 1), ritual = ref.startsWith('ritual:');
      if (ritual ? !get().altarItens.some(item => item.id === id && item.kind === 'ritual') : !praticaPorId(id)) return 0;
      // O que já estava no diário daquele dia passa a contar no ciclo; só anota de novo se não havia nada.
      if (!passarParaOCiclo(ref, dia)) { if (ritual) get().registrarRitual(id, detalhe); else get().registrarPratica(id, detalhe); passarParaOCiclo(ref, dia); }
      acertarDia(dia);
      return Math.max(0, get().user.totalScore - antes);
    },
    /** Desmarcar nos Ciclos tira os pontos. O que tem nota, intenção ou retorno fica no diário, sem pagar. */
    desfazerCicloDoAltar: (habit: Habit, date: Date) => {
      const dia = dailyDateKey(date), ref = habit.sourceRefId ?? '';
      if (ref === REF_DO_DIA) return;
      set(state => ({
        altarRegistros: state.altarRegistros.flatMap((item): RegistroDoAltar[] => {
          if (item.kind !== 'feito' || !item.paga || item.dia !== dia || chaveDoFeito(item) !== ref) return [item];
          return !item.apagado && (item.nota || item.sentir || item.retorno || (item.intencao && item.pratica)) ? [limpo<Feito>({ ...item, paga: undefined, ciclo: undefined })] : [];
        }),
        leiturasDosChakras: state.leiturasDosChakras.map(item => {
          const pratica = praticasDosChakrasPagas([item])[0];
          return pratica && pratica.dia === dia && chaveDaPratica(pratica.pratica) === ref ? limpo({ ...item, paga: undefined, ciclo: undefined }) : item;
        }),
      }));
      acertarDia(dia);
    },
    /** Caminhos, rituais, objetos, diário, palpites e os ciclos daqui. Devolve as fotos a apagar. Os pontos ficam, guardados com um nome que não diz o que foi feito. */
    apagarTudoDoAltar: (): string[] => {
      const fotos = consagradosDe(get().altarItens).flatMap(objeto => objeto.foto ?? []);
      for (const { id } of get().habits.filter(habit => habit.sourceModule === MODULO_DO_ALTAR)) { get().updateHabit(id, { title: NOME_NEUTRO }); get().deleteHabit(id); }
      set({ altarItens: [], altarRegistros: [] });
      return fotos;
    },
  };
}
