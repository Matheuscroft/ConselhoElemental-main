/**
 * Regras do nivelamento (ADR-012): um teste que começa no A1 e sobe um bloco por vez, para estimar o nível de gramática e
 * vocabulário. É só uma estimativa: ouvir, falar e escrever não entram, e nada aqui dá pontos. Só funções puras; quem
 * guarda e desenha é o store e a tela.
 */
import { ESCALAS, type Escala } from './mapa';
import type { PerguntaDeNivel } from './nivelamento-banco';

/** Perguntas sorteadas por nível. */
export const PERGUNTAS_POR_BLOCO = 6;
/** O bloco passa com 4 acertos e para com 3 erros: o que vier primeiro encerra o bloco, sem responder o resto. */
export const ACERTOS_PARA_PASSAR = 4;
export const ERROS_PARA_PARAR = 3;
/** "Não sei" conta como erro, para ninguém precisar chutar. */
export const NAO_SEI = -1;
/** Quantos nivelamentos feitos o idioma guarda. */
export const MAXIMO_DE_NIVELAMENTOS = 20;

/** Os níveis quando não se diz de qual escala: os do CEFR, que a maioria dos idiomas usa. */
const NIVEIS_CEFR: readonly string[] = ESCALAS.cefr;

/** Os níveis do banco, do mais fácil ao mais difícil: a ordem dos blocos. */
export const niveisDoBanco = (banco: readonly PerguntaDeNivel[]): string[] => [...new Set(banco.map(item => item.nivel))];

/** Como o nível aparece na tela: o TOPIK e o HSK são números, que sozinhos não dizem de qual prova. */
export const rotuloDoNivel = (escala: Escala, nivel: string): string => escala === 'topik' ? `TOPIK ${nivel}` : escala === 'hsk' ? `HSK ${nivel}` : nivel;

/** Os idiomas que já têm perguntas de nivelamento. */
const BANCOS: Record<string, () => Promise<readonly PerguntaDeNivel[]>> = {
  en: () => import('./nivelamento-ingles').then(m => m.PERGUNTAS_DE_NIVEL_INGLES),
  es: () => import('./nivelamento-espanhol').then(m => m.PERGUNTAS_DE_NIVEL_ESPANHOL),
  it: () => import('./nivelamento-italiano').then(m => m.PERGUNTAS_DE_NIVEL_ITALIANO),
  fr: () => import('./nivelamento-frances').then(m => m.PERGUNTAS_DE_NIVEL_FRANCES),
  de: () => import('./nivelamento-alemao').then(m => m.PERGUNTAS_DE_NIVEL_ALEMAO),
  ja: () => import('./nivelamento-japones').then(m => m.PERGUNTAS_DE_NIVEL_JAPONES),
  zh: () => import('./nivelamento-chines').then(m => m.PERGUNTAS_DE_NIVEL_CHINES),
  ko: () => import('./nivelamento-coreano').then(m => m.PERGUNTAS_DE_NIVEL_COREANO),
};
export const temNivelamento = (codigo: string | null) => !!codigo && !!BANCOS[codigo];
/** Baixa as perguntas do idioma; só quando a aba é aberta. */
export const carregarPerguntasDeNivel = (codigo: string | null): Promise<readonly PerguntaDeNivel[]> =>
  codigo && BANCOS[codigo] ? BANCOS[codigo]() : Promise.resolve([]);

/** O teste em andamento: o sorteio e as respostas dadas até agora. Termina em um `NivelamentoFeito`. */
export interface NivelamentoEmCurso {
  id: string;
  comecouEm: string;
  /**
   * Ids das perguntas sorteadas, do primeiro ao último nível, separados por vírgula. Vai num texto só, e não numa lista, porque a junção
   * entre aparelhos trata listas como conjuntos e perderia a ordem.
   */
  sorteio: string;
  /** Id da pergunta → posição da alternativa escolhida (0 a 3) ou `NAO_SEI`. */
  respostas: Record<string, number>;
}

export interface BlocoDoNivelamento {
  nivel: string;
  acertos: number;
  respondidas: number;
  passou: boolean;
}

/** O resumo guardado de um teste terminado. Só o resumo: as respostas não ficam. */
export interface NivelamentoFeito {
  id: string;
  dia: string;
  /** O último nível em que passou, ou `null` se não passou nem do primeiro. */
  nivel: string | null;
  /** Por nível (`A1`, `N5`, `3`...); só os blocos que chegou a fazer. */
  blocos: Record<string, Omit<BlocoDoNivelamento, 'nivel'>>;
  /** Os tópicos das perguntas que errou (ou marcou "não sei"). */
  erradas: string[];
}

export interface Andamento {
  blocos: BlocoDoNivelamento[];
  /** A pergunta da vez, ou `null` quando acabou. */
  proxima: PerguntaDeNivel | null;
  terminou: boolean;
  nivel: string | null;
  respondidas: number;
  /** Tópicos das perguntas erradas até aqui. */
  erradas: string[];
}

/** Embaralha uma cópia (Fisher-Yates) com o sorteio dado, para o teste poder ser reproduzido. */
function embaralhar<T>(lista: readonly T[], aleatorio: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(aleatorio() * (i + 1)));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Seis perguntas de cada nível, em ordem de nível e embaralhadas dentro dele. */
export function sortear(banco: readonly PerguntaDeNivel[], aleatorio: () => number = Math.random): string[] {
  return niveisDoBanco(banco).flatMap(nivel => {
    const doNivel = banco.filter(item => item.nivel === nivel);
    if (doNivel.length < PERGUNTAS_POR_BLOCO) throw new Error(`Faltam perguntas no nível ${nivel}.`);
    return embaralhar(doNivel, aleatorio).slice(0, PERGUNTAS_POR_BLOCO).map(item => item.id);
  });
}

export function novoNivelamento(banco: readonly PerguntaDeNivel[], id: string, hoje: string, aleatorio?: () => number): NivelamentoEmCurso {
  return { id, comecouEm: hoje, sorteio: sortear(banco, aleatorio).join(','), respostas: {} };
}

/** Onde o teste está: os blocos já decididos, a pergunta da vez e o nível estimado até aqui. */
export function avaliar(banco: readonly PerguntaDeNivel[], curso: Pick<NivelamentoEmCurso, 'sorteio' | 'respostas'>): Andamento {
  const porId = new Map(banco.map(item => [item.id, item]));
  const sorteadas = curso.sorteio.split(',').map(id => porId.get(id)).filter((item): item is PerguntaDeNivel => !!item);
  const blocos: BlocoDoNivelamento[] = [], erradas: string[] = [];
  let nivel: string | null = null, respondidas = 0;

  for (const nome of niveisDoBanco(banco)) {
    let acertos = 0, erros = 0, dadas = 0;
    for (const pergunta of sorteadas.filter(item => item.nivel === nome)) {
      const resposta = curso.respostas[pergunta.id];
      if (resposta === undefined) return { blocos, proxima: pergunta, terminou: false, nivel, respondidas, erradas };
      dadas++; respondidas++;
      if (resposta === pergunta.certa) acertos++;
      else { erros++; erradas.push(pergunta.topicoId); }
      if (acertos >= ACERTOS_PARA_PASSAR || erros >= ERROS_PARA_PARAR) break;
    }
    const passou = acertos >= ACERTOS_PARA_PASSAR;
    blocos.push({ nivel: nome, acertos, respondidas: dadas, passou });
    if (!passou) return { blocos, proxima: null, terminou: true, nivel, respondidas, erradas };
    nivel = nome;
  }
  return { blocos, proxima: null, terminou: true, nivel, respondidas, erradas };
}

/** Registra a resposta da pergunta da vez. Só a pergunta da vez pode ser respondida. */
export function responder(banco: readonly PerguntaDeNivel[], curso: NivelamentoEmCurso, perguntaId: string, resposta: number): NivelamentoEmCurso {
  const andamento = avaliar(banco, curso);
  if (andamento.terminou) throw new Error('O nivelamento já terminou.');
  if (andamento.proxima?.id !== perguntaId) throw new Error('Essa não é a pergunta da vez.');
  if (!Number.isInteger(resposta) || resposta < NAO_SEI || resposta > 3) throw new Error('Escolha uma das alternativas.');
  return { ...curso, respostas: { ...curso.respostas, [perguntaId]: resposta } };
}

/** O resumo do teste terminado, pronto para guardar. */
export function concluir(banco: readonly PerguntaDeNivel[], curso: NivelamentoEmCurso, hoje: string): NivelamentoFeito {
  const andamento = avaliar(banco, curso);
  if (!andamento.terminou) throw new Error('O nivelamento ainda não terminou.');
  const blocos = Object.fromEntries(andamento.blocos.map(({ nivel, ...resto }) => [nivel, resto]));
  return { id: curso.id, dia: hoje, nivel: andamento.nivel, blocos, erradas: [...new Set(andamento.erradas)] };
}

/** Acrescenta um teste terminado ao histórico, do mais recente para o mais antigo, sem passar do limite. */
export const guardarNivelamento = (historico: readonly NivelamentoFeito[] | undefined, feito: NivelamentoFeito): NivelamentoFeito[] =>
  [feito, ...(historico ?? []).filter(item => item.id !== feito.id)].slice(0, MAXIMO_DE_NIVELAMENTOS);

/**
 * Os tópicos de gramática, vocabulário e escrita dos níveis abaixo do estimado, menos os que a pessoa errou no teste: os que
 * o app oferece para marcar como "domino" de uma vez. Nada é marcado sozinho.
 */
export function topicosParaMarcar(topicos: readonly { id: string; trilha: string; nivel: string }[], nivel: string | null, erradas: readonly string[], niveis: readonly string[] = NIVEIS_CEFR): string[] {
  const limite = nivel ? niveis.indexOf(nivel) : -1;
  if (limite < 0) return [];
  return topicos
    .filter(item => ['gramatica', 'vocabulario', 'escrita'].includes(item.trilha) && niveis.indexOf(item.nivel) >= 0 && niveis.indexOf(item.nivel) < limite && !erradas.includes(item.id))
    .map(item => item.id);
}

// ---------- Ler o que veio guardado ----------

const texto = (valor: unknown, limite: number) => typeof valor === 'string' ? valor.slice(0, limite) : '';
const dia = (valor: unknown) => typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : '';
const inteiro = (valor: unknown, de: number, ate: number) => typeof valor === 'number' && Number.isInteger(valor) && valor >= de && valor <= ate ? valor : null;

/** O teste em andamento como veio do armazenamento, ou `null` se estiver estragado. Veio de outro aparelho: não se confia. */
export function lerEmCurso(valor: unknown, niveis: readonly string[] = NIVEIS_CEFR): NivelamentoEmCurso | null {
  if (!valor || typeof valor !== 'object') return null;
  const bruto = valor as Record<string, unknown>;
  const id = texto(bruto.id, 80), comecouEm = dia(bruto.comecouEm), sorteio = texto(bruto.sorteio, 2000);
  const ids = sorteio.split(',').filter(Boolean);
  if (!id || !comecouEm || ids.length !== PERGUNTAS_POR_BLOCO * niveis.length || new Set(ids).size !== ids.length) return null;
  const respostas: Record<string, number> = {};
  if (bruto.respostas && typeof bruto.respostas === 'object') {
    for (const [chave, resposta] of Object.entries(bruto.respostas as Record<string, unknown>)) {
      const certa = inteiro(resposta, NAO_SEI, 3);
      if (ids.includes(chave) && certa !== null) respostas[chave] = certa;
    }
  }
  return { id, comecouEm, sorteio: ids.join(','), respostas };
}

/** O histórico como veio do armazenamento: só os testes inteiros, sem repetir, no máximo `MAXIMO_DE_NIVELAMENTOS`. */
export function lerNivelamentos(valor: unknown, niveis: readonly string[] = NIVEIS_CEFR): NivelamentoFeito[] {
  if (!Array.isArray(valor)) return [];
  const vistos = new Set<string>(), lidos: NivelamentoFeito[] = [];
  for (const item of valor) {
    if (!item || typeof item !== 'object') continue;
    const bruto = item as Record<string, unknown>;
    const id = texto(bruto.id, 80), data = dia(bruto.dia);
    if (!id || !data || vistos.has(id)) continue;
    const nivel = typeof bruto.nivel === 'string' && niveis.includes(bruto.nivel) ? bruto.nivel : null;
    const blocos: NivelamentoFeito['blocos'] = {};
    if (bruto.blocos && typeof bruto.blocos === 'object') {
      for (const [chave, bloco] of Object.entries(bruto.blocos as Record<string, unknown>)) {
        const dados = bloco && typeof bloco === 'object' ? bloco as Record<string, unknown> : null;
        const acertos = inteiro(dados?.acertos, 0, PERGUNTAS_POR_BLOCO), respondidas = inteiro(dados?.respondidas, 0, PERGUNTAS_POR_BLOCO);
        if (niveis.includes(chave) && acertos !== null && respondidas !== null) blocos[chave] = { acertos, respondidas, passou: dados?.passou === true };
      }
    }
    const erradas = Array.isArray(bruto.erradas) ? [...new Set(bruto.erradas.filter((erro): erro is string => typeof erro === 'string').map(erro => erro.slice(0, 120)))].slice(0, 60) : [];
    vistos.add(id);
    lidos.push({ id, dia: data, nivel, blocos, erradas });
  }
  return lidos.sort((a, b) => b.dia.localeCompare(a.dia)).slice(0, MAXIMO_DE_NIVELAMENTOS);
}
