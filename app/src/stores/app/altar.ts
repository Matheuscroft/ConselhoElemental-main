/**
 * Módulo Altar (ADR-031), fase 1: caminhos, rituais, práticas, palpites e o diário. Nada aqui cria ciclo nem dá pontos; isso é a
 * fase 2, com os valores aprovados por Matheus. Apagar um ritual não apaga o que já foi feito com ele: o diário guarda o nome.
 */
import { caminhoDoCatalogo } from '@/lib/altar/caminhos';
import { MODELOS } from '@/lib/altar/modelos';
import { OBSERVANCIAS, podeAnotar, proximasFestas } from '@/lib/altar/roda';
import { elementosDaPratica, praticaPorId } from '@/lib/altar/praticas';
import {
  LIMITES, RESPOSTAS, SENTIRES, TIPOS_DE_PASSO, elementosDosPassos, idDoCaminho, rodaDe,
  type Caminho, type Feito, type ItemDoAltar, type Observancia, type Palpite, type Passo, type RegistroDoAltar, type Resposta, type Ritual, type Sentir,
} from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { ElementId } from '@/types';
import type { StoreGet, StoreSet } from './types';

export interface EntradaDeCaminho { nome: string; verbo?: string; elementos?: Partial<Record<ElementId, string>> }
export interface EntradaDeRitual { nome: string; intencao?: string; passos: readonly (Omit<Passo, 'id'> & { id?: string })[]; associacoes?: readonly string[]; caminhoId?: string; modelo?: string }
export interface DetalheDoFeito { dia?: string; intencao?: string; nota?: string; sentir?: Sentir }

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
  const validarRitual = (entrada: EntradaDeRitual) => {
    const nome = texto(entrada.nome, LIMITES.nome);
    if (!nome) throw new Error('Dê um nome ao ritual.');
    const passos = entrada.passos.flatMap((passo): Passo[] => {
      const linha = texto(passo.texto, LIMITES.texto);
      if (!linha) return [];
      if (!TIPOS_DE_PASSO.some(tipo => tipo.id === passo.tipo)) throw new Error('Escolha o tipo do passo.');
      if (passo.elemento && !ELEMENTOS.includes(passo.elemento)) throw new Error('Escolha o elemento do passo.');
      if (passo.minutos !== undefined && !(Number.isInteger(passo.minutos) && passo.minutos >= 1 && passo.minutos <= LIMITES.minutos)) throw new Error(`O tempo de um passo vai de 1 a ${LIMITES.minutos} minutos.`);
      return [limpo<Passo>({ id: passo.id ?? crypto.randomUUID(), tipo: passo.tipo, texto: linha, elemento: passo.elemento, minutos: passo.minutos })];
    });
    if (!passos.length) throw new Error('Escreva ao menos um passo.');
    if (passos.length > LIMITES.passos) throw new Error(`Um ritual tem até ${LIMITES.passos} passos.`);
    const associacoes = [...new Set((entrada.associacoes ?? []).flatMap(item => texto(item, LIMITES.associacao) ?? []))].slice(0, LIMITES.associacoes);
    const caminhoId = get().altarItens.some(item => item.kind === 'caminho' && item.id === entrada.caminhoId) ? entrada.caminhoId : undefined;
    return { nome, intencao: texto(entrada.intencao, LIMITES.nome), passos, associacoes: associacoes.length ? associacoes : undefined, caminhoId, modelo: MODELOS.some(modelo => modelo.id === entrada.modelo) ? entrada.modelo : undefined };
  };
  const validarDetalhe = ({ intencao, nota, sentir }: DetalheDoFeito) => {
    if (sentir && !SENTIRES.some(item => item.id === sentir)) throw new Error('Escolha como se sentiu.');
    return { intencao: texto(intencao, LIMITES.nome), nota: texto(nota, LIMITES.nota), sentir };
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
      set(state => ({ altarItens: state.altarItens.filter(item => item.id !== id).map(item => item.kind === 'ritual' && item.caminhoId === id ? limpo<Ritual>({ ...item, caminhoId: undefined }) : item) }));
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
      const novo: Feito = { id: crypto.randomUUID(), kind: 'feito', dia: hoje(), nome: festa.nome, pratica: 'festa-do-ano', festa: chave, elementos: ['agua'] };
      gravarRegistro(novo);
      return novo;
    },

    addRitual: (entrada: EntradaDeRitual): Ritual => {
      const novo = limpo<Ritual>({ id: crypto.randomUUID(), kind: 'ritual', ...validarRitual(entrada), cadastro: hoje() });
      gravarItem(novo);
      return novo;
    },
    updateRitual: (id: string, entrada: EntradaDeRitual) => {
      const { cadastro, guardado, modelo } = achar<Ritual>(id, 'ritual', 'Ritual não encontrado.');
      gravarItem(limpo<Ritual>({ id, kind: 'ritual', ...validarRitual({ ...entrada, modelo }), guardado, cadastro }));
    },
    guardarRitual: (id: string, guardado: boolean) => gravarItem(limpo<Ritual>({ ...achar<Ritual>(id, 'ritual', 'Ritual não encontrado.'), guardado: guardado || undefined })),
    removerRitual: (id: string) => { achar<Ritual>(id, 'ritual', 'Ritual não encontrado.'); set(state => ({ altarItens: state.altarItens.filter(item => item.id !== id) })); },

    /** Anota que o ritual foi feito, no todo ou em parte: passo pulado não é cobrado. */
    registrarRitual: (id: string, detalhe: DetalheDoFeito = {}): Feito => {
      const ritual = achar<Ritual>(id, 'ritual', 'Ritual não encontrado.'), dados = validarDetalhe({ ...detalhe, intencao: detalhe.intencao ?? ritual.intencao });
      const novo = limpo<Feito>({ id: crypto.randomUUID(), kind: 'feito', dia: doDia(detalhe.dia), nome: ritual.nome, paiId: id, elementos: elementosDosPassos(ritual.passos), ...dados });
      gravarRegistro(novo);
      return novo;
    },
    registrarPratica: (praticaId: string, detalhe: DetalheDoFeito = {}): Feito => {
      const pratica = praticaPorId(praticaId);
      if (!pratica) throw new Error('Prática não encontrada.');
      const novo = limpo<Feito>({ id: crypto.randomUUID(), kind: 'feito', dia: doDia(detalhe.dia), nome: pratica.nome, pratica: praticaId, elementos: elementosDaPratica(pratica), ...validarDetalhe(detalhe) });
      gravarRegistro(novo);
      return novo;
    },
    /** Muda a nota, o que sentiu e o retorno ("o que aconteceu depois"). O dia e o nome ficam. */
    updateFeito: (id: string, detalhe: Omit<DetalheDoFeito, 'dia'> & { retorno?: string }) => {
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
    removerDoDiarioDoAltar: (id: string) => set(state => ({ altarRegistros: state.altarRegistros.filter(item => item.id !== id) })),
    /** Caminhos, rituais, diário e palpites. Nada mais no app depende deles. */
    apagarTudoDoAltar: () => set({ altarItens: [], altarRegistros: [] }),
  };
}
