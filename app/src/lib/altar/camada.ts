/**
 * A camada do Altar no resto do app (ADR-031, fase 4): intenção num encargo, ciclo ou treino; sigilo desenhado; servidor (um lembrete
 * com nome, função e prazo); Presenças (quem a pessoa cultua) e Preparos (o que ela faz e guarda). Nada aqui paga, e tudo mora no
 * Altar: a intenção só aparece fora dele na tela em que a própria pessoa executa o que ofereceu. Puro.
 */
import type { Habit, Task } from '@/types';
import type { NativeWorkoutSession } from '@/types/workout';
import type { ItemBotica } from '../botica/itens';
import type { EstadoDoSigilo, Intencao, ItemDoAltar, Preparo, Presenca, Servidor, Sigilo, TipoDePreparo, TipoDePresenca } from './tipos';

const doTipo = <T extends ItemDoAltar>(kind: T['kind']) => (itens: readonly ItemDoAltar[]) => itens.filter((item): item is T => item.kind === kind);
export const intencoesDe = doTipo<Intencao>('intencao'), sigilosDe = doTipo<Sigilo>('sigilo'), servidoresDe = doTipo<Servidor>('servidor'), presencasDe = doTipo<Presenca>('presenca'), preparosDe = doTipo<Preparo>('preparo');

// ---------- intenção ----------

export type TipoDeAlvo = 'encargo' | 'ciclo' | 'treino';
export const TIPOS_DE_ALVO: readonly { id: TipoDeAlvo; nome: string }[] = [{ id: 'encargo', nome: 'Encargo' }, { id: 'ciclo', nome: 'Ciclo' }, { id: 'treino', nome: 'Treino' }];
export const alvoDe = (tipo: TipoDeAlvo, id: string) => `${tipo}:${id}`;
export const idDaIntencao = (alvo: string) => `intencao:${alvo}`;
/** A frase do primeiro alvo que tiver uma: o treino de um ciclo pode ter a dele ou a do ciclo. */
export const fraseDe = (itens: readonly ItemDoAltar[], alvos: readonly (string | undefined)[]) =>
  alvos.flatMap(alvo => itens.find((item): item is Intencao => !!alvo && item.kind === 'intencao' && item.id === idDaIntencao(alvo))?.frase ?? [])[0];

export interface Oferecido { dia: string; nome: string; frase: string }
/** O que foi feito com uma intenção, lido do próprio encargo, ciclo ou treino, desde o dia em que ela foi posta. */
export function oferecidos(itens: readonly ItemDoAltar[], fonte: { tasks: readonly Pick<Task, 'id' | 'isCompleted' | 'completedAt'>[]; habits: readonly Pick<Habit, 'id' | 'completions'>[]; treinos: readonly Pick<NativeWorkoutSession, 'templateId' | 'status' | 'completedAt'>[] }, diaDe: (data: Date) => string): Oferecido[] {
  return intencoesDe(itens).flatMap(({ alvo, nome, frase, cadastro }) => {
    const tipo = alvo.slice(0, alvo.indexOf(':')), id = alvo.slice(alvo.indexOf(':') + 1);
    const dias = tipo === 'encargo' ? fonte.tasks.flatMap(item => item.id === id && item.isCompleted && item.completedAt ? [diaDe(new Date(item.completedAt))] : [])
      : tipo === 'ciclo' ? fonte.habits.flatMap(item => item.id === id ? item.completions.flatMap(feita => feita.dateKey ?? []) : [])
        : fonte.treinos.flatMap(item => item.templateId === id && item.status === 'completed' && item.completedAt ? [diaDe(new Date(item.completedAt))] : []);
    return [...new Set(dias)].filter(dia => dia >= cadastro).map(dia => ({ dia, nome, frase }));
  }).sort((a, b) => b.dia.localeCompare(a.dia) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

// ---------- sigilo ----------

/** O quadro é um quadrado de 0 a 1000. Cada traço é uma lista de x, y inteiros. */
export const LADO_DO_SIGILO = 1000;
export const LIMITES_DO_SIGILO = { tracos: 240, numeros: 12000 } as const;
export const limparTracos = (tracos: readonly (readonly number[])[]): number[][] => {
  const dentro = (valor: number) => Math.max(0, Math.min(LADO_DO_SIGILO, Math.round(valor)));
  return tracos.map(traco => traco.slice(0, traco.length - traco.length % 2).map(dentro)).filter(traco => traco.length >= 2 && traco.every(Number.isFinite));
};
/** Um toque sem arrastar vira um ponto visível: a linha de tamanho zero com ponta redonda. */
export const caminhoDoTraco = (traco: readonly number[]) => traco.length < 2 ? '' : `M${traco[0]} ${traco[1]}${traco.length === 2 ? `L${traco[0]} ${traco[1]}` : traco.slice(2).reduce((texto, valor, i) => texto + (i % 2 ? ` ${valor}` : `L${valor}`), '')}`;
/** O arquivo que a pessoa guarda: um desenho que abre em qualquer navegador. */
export const svgDoSigilo = (tracos: readonly (readonly number[])[], cor = '#c9a24b', fundo = '#0b1020') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LADO_DO_SIGILO} ${LADO_DO_SIGILO}" width="${LADO_DO_SIGILO}" height="${LADO_DO_SIGILO}"><rect width="100%" height="100%" fill="${fundo}"/><g fill="none" stroke="${cor}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">${tracos.map(traco => `<path d="${caminhoDoTraco(traco)}"/>`).join('')}</g></svg>`;
/** O jeito de Spare: tirar as letras repetidas da frase. As que sobram viram o desenho. */
export const letrasDoSigilo = (frase: string) => [...new Set(frase.normalize('NFD').replace(/[^a-zA-Z]/g, '').toUpperCase())].join(' ');

export const ESTADOS_DO_SIGILO: readonly { id: EstadoDoSigilo; nome: string; /** Na conta: "3 vieram". */ um: string; varios: string }[] = [{ id: 'veio', nome: 'Veio', um: 'veio', varios: 'vieram' }, { id: 'parte', nome: 'Em parte', um: 'veio em parte', varios: 'vieram em parte' }, { id: 'nao', nome: 'Não veio', um: 'não veio', varios: 'não vieram' }];
/** A conta honesta: o que não veio entra igual. Vazia enquanto nada foi respondido. */
export const contaDosSigilos = (sigilos: readonly Sigilo[]) => ESTADOS_DO_SIGILO.flatMap(({ id, um, varios }) => { const n = sigilos.filter(item => item.resultado?.estado === id).length; return n ? [`${n} ${n === 1 ? um : varios}`] : []; });

// ---------- servidor ----------

export type EstadoDoServidor = 'ativo' | 'encerrar' | 'encerrado';
/** No dia do prazo ele pede para ser encerrado. Nada acontece sozinho. */
export const estadoDoServidor = (servidor: Servidor, hoje: string): EstadoDoServidor => servidor.encerrado ? 'encerrado' : servidor.ate <= hoje ? 'encerrar' : 'ativo';

// ---------- presenças ----------

export const TIPOS_DE_PRESENCA: readonly { id: TipoDePresenca; nome: string }[] = [
  { id: 'divindade', nome: 'Divindade' }, { id: 'santo', nome: 'Santo ou santa' }, { id: 'orixa', nome: 'Orixá, vodum ou nkisi' }, { id: 'guia', nome: 'Guia ou mentor' }, { id: 'anjo', nome: 'Anjo' }, { id: 'antepassado', nome: 'Antepassado' }, { id: 'outro', nome: 'Outra presença' },
];
/** O dia da semana dela, ou a data dela no ano (dia e mês). */
export const ehDiaDela = (presenca: Presenca, dia: string) => presenca.data === dia.slice(5) || (presenca.semana !== undefined && new Date(`${dia}T12:00:00Z`).getUTCDay() === presenca.semana);

// ---------- preparos ----------

export const TIPOS_DE_PREPARO: readonly { id: TipoDePreparo; nome: string; /** De beber ou de comer: leva o aviso próprio. */ ingere?: true }[] = [
  { id: 'banho', nome: 'Banho' }, { id: 'oleo', nome: 'Óleo' }, { id: 'agua', nome: 'Água consagrada' }, { id: 'sache', nome: 'Sachê' }, { id: 'defumacao', nome: 'Defumação' },
  { id: 'pocao', nome: 'Poção', ingere: true }, { id: 'garrafada', nome: 'Garrafada', ingere: true }, { id: 'tintura', nome: 'Tintura', ingere: true }, { id: 'outro', nome: 'Outro' },
];
export const ingere = (preparo: Pick<Preparo, 'tipo' | 'beber'>) => !!preparo.beber || !!TIPOS_DE_PREPARO.find(tipo => tipo.id === preparo.tipo)?.ingere;
export const AVISO_DE_BEBER = 'O app guarda a sua receita, mas não sabe se ela é segura. Natural também faz mal: há planta tóxica, planta que muda o efeito de remédio e bebida com álcool. Na gravidez, na amamentação, para crianças ou com remédio em uso, fale antes com um profissional de saúde.';
export const passouDoPrazo = (preparo: Preparo, hoje: string) => !!preparo.guardarAte && preparo.guardarAte < hoje;

// ---------- ayahuasca e remédios ----------

/**
 * A ayahuasca tem inibidores da MAO (harmina, harmalina). Com remédios que mexem na serotonina, o risco é uma reação grave. A lista não é
 * completa: serve para dar o nome quando o app reconhece, e o aviso aparece de qualquer jeito.
 */
const SENSIVEIS = [
  'fluoxetina', 'sertralina', 'paroxetina', 'citalopram', 'fluvoxamina', 'venlafaxina', 'duloxetina', 'amitriptilina', 'nortriptilina', 'clomipramina', 'imipramina', 'tranilcipromina', 'moclobemida', 'selegilina', 'rasagilina',
  'bupropiona', 'trazodona', 'mirtazapina', 'vortioxetina', 'vilazodona', 'litio', 'tramadol', 'metadona', 'meperidina', 'petidina', 'dextrometorfano', 'metilfenidato', 'lisdexanfetamina', 'anfetamina', 'buspirona', 'linezolida', 'triptana', 'sumatriptan', 'naratriptan', 'zolmitriptan', 'rizatriptan',
  'hiperico', 'erva de sao joao', '5-htp', 'triptofano', 'prozac', 'zoloft', 'lexapro', 'exodus', 'effexor', 'pristiq', 'cymbalta', 'velija', 'anafranil', 'tofranil', 'pamelor', 'tryptanol', 'wellbutrin', 'donaren', 'brintellix', 'carbolitium', 'ritalina', 'concerta', 'venvanse', 'aurorix', 'luvox', 'paxil', 'pondera', 'tramal',
];
const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function remediosSensiveis(itens: readonly Pick<ItemBotica, 'nome' | 'principioAtivo' | 'compostos' | 'inicio' | 'fim'>[], hoje: string): string[] {
  // Muitos destes remédios continuam no corpo por semanas depois de parar: o que terminou há até 60 dias também conta.
  const limite = new Date(Date.parse(`${hoje}T12:00:00Z`) - 60 * 864e5).toISOString().slice(0, 10);
  return [...new Set(itens.filter(item => !item.fim || item.fim >= limite).filter(item => {
    const texto = semAcento([item.nome, item.principioAtivo, ...(item.compostos ?? []).map(composto => composto.nome)].filter(Boolean).join(' '));
    return SENSIVEIS.some(nome => texto.includes(nome));
  }).map(item => item.nome))];
}
/** As práticas em que uma cerimônia com ayahuasca seria anotada. */
export const PODE_TER_AYAHUASCA: readonly string[] = ['celebracao', 'transe'];
