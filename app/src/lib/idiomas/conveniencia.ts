/**
 * Fase 3 dos Idiomas (ADR-012): o que a pessoa guarda além do mapa. Nível por habilidade, provas, palavras e frases com
 * revisão espaçada, livros ligados e a exportação. Tudo mora dentro do registro de cada idioma (o sync já junta por `id`),
 * nada disso dá pontos. Puro: sem loja, armazenamento ou rede.
 */
import type { Habilidade, Idioma, TopicoDoIdioma } from './idiomas';
import { HABILIDADES, estadoDe, niveisDe } from './idiomas';

export interface Palavra {
  id: string;
  /** A palavra ou frase no idioma estudado. */
  termo: string;
  traducao: string;
  exemplo: string;
  /** Dia (AAAA-MM-DD) em que entrou. */
  criadaEm: string;
  /** 0: nova ou esquecida; 1 a 6: quantas vezes seguidas lembrou, até o teto. */
  caixa: number;
  /** Dia da próxima revisão. */
  proxima: string;
  acertos: number;
  erros: number;
}

export interface Prova { id: string; nome: string; data: string; resultado: string; feita: boolean }

export const MAXIMO_DE_PALAVRAS = 3000;
export const MAXIMO_DE_PROVAS = 100;
/** Dias até a próxima revisão depois de lembrar, por caixa (1 a 6): a palavra espaça cada vez mais. */
export const INTERVALOS_DE_REVISAO = [1, 3, 7, 14, 30, 60] as const;

const texto = (valor: unknown, max: number) => typeof valor === 'string' ? valor.trim().slice(0, max) : '';
const chave = (dia: Date) => `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
const dataValida = (valor: string) => /^\d{4}-\d{2}-\d{2}$/.test(valor) && chave(new Date(`${valor}T12:00:00`)) === valor;

/** O dia `dias` depois de `dia` (AAAA-MM-DD). */
export function somarDias(dia: string, dias: number): string {
  const data = new Date(`${dia}T12:00:00`); data.setDate(data.getDate() + dias);
  return chave(data);
}
export const diasEntre = (de: string, ate: string) => Math.round((new Date(`${ate}T12:00:00`).getTime() - new Date(`${de}T12:00:00`).getTime()) / 86400000);

// ---------- Nível por habilidade ----------

/** Como a pessoa se avalia em cada habilidade, numa das notas da escala do idioma; `''` tira a avaliação. */
export function definirNivelDaHabilidade(idioma: Idioma, habilidade: Habilidade, nivel: string): Idioma {
  if (!HABILIDADES.some(item => item.id === habilidade)) throw new Error('Habilidade desconhecida.');
  const niveis = { ...(idioma.nivelPorHabilidade ?? {}) };
  if (!nivel) delete niveis[habilidade];
  else if (niveisDe(idioma).includes(nivel)) niveis[habilidade] = nivel;
  else throw new Error('Nível fora da escala deste idioma.');
  return { ...idioma, nivelPorHabilidade: niveis };
}

// ---------- Palavras e frases ----------

export function novaPalavra(idioma: Idioma, entrada: { termo: string; traducao?: string; exemplo?: string }, id: string, hoje: string): Idioma {
  const termo = texto(entrada.termo, 120);
  if (!termo) throw new Error('Escreva a palavra ou a frase.');
  const palavras = idioma.palavras ?? [];
  if (palavras.length >= MAXIMO_DE_PALAVRAS) throw new Error(`O máximo é ${MAXIMO_DE_PALAVRAS} palavras por idioma.`);
  if (palavras.some(item => item.termo.toLowerCase() === termo.toLowerCase())) throw new Error('Essa palavra já está na sua lista.');
  const palavra: Palavra = { id, termo, traducao: texto(entrada.traducao, 200), exemplo: texto(entrada.exemplo, 300), criadaEm: hoje, caixa: 0, proxima: hoje, acertos: 0, erros: 0 };
  return { ...idioma, palavras: [...palavras, palavra] };
}

/** Corrige uma palavra sem mexer na revisão dela: a caixa, os acertos e o dia da volta ficam. */
export function mudarPalavra(idioma: Idioma, id: string, entrada: { termo: string; traducao?: string; exemplo?: string }): Idioma {
  const termo = texto(entrada.termo, 120), palavras = idioma.palavras ?? [];
  if (!termo) throw new Error('Escreva a palavra ou a frase.');
  if (!palavras.some(item => item.id === id)) throw new Error('Palavra não encontrada.');
  if (palavras.some(item => item.id !== id && item.termo.toLowerCase() === termo.toLowerCase())) throw new Error('Essa palavra já está na sua lista.');
  return { ...idioma, palavras: palavras.map(item => item.id === id ? { ...item, termo, traducao: texto(entrada.traducao, 200), exemplo: texto(entrada.exemplo, 300) } : item) };
}

export const tirarPalavra = (idioma: Idioma, id: string): Idioma => ({ ...idioma, palavras: (idioma.palavras ?? []).filter(item => item.id !== id) });

/** O que vence hoje ou antes, o mais atrasado primeiro. */
export const palavrasParaRevisar = (idioma: Idioma, hoje: string): Palavra[] => (idioma.palavras ?? []).filter(item => item.proxima <= hoje)
  .sort((a, b) => a.proxima.localeCompare(b.proxima) || a.criadaEm.localeCompare(b.criadaEm));

/** Lembrou: sobe uma caixa e espaça mais. Não lembrou: volta ao começo e reaparece amanhã. */
export function revisarPalavra(idioma: Idioma, id: string, lembrou: boolean, hoje: string): Idioma {
  const palavras = (idioma.palavras ?? []).map(item => {
    if (item.id !== id) return item;
    const caixa = lembrou ? Math.min(item.caixa + 1, INTERVALOS_DE_REVISAO.length) : 0;
    return { ...item, caixa, proxima: somarDias(hoje, lembrou ? INTERVALOS_DE_REVISAO[caixa - 1] : 1), acertos: item.acertos + (lembrou ? 1 : 0), erros: item.erros + (lembrou ? 0 : 1) };
  });
  return { ...idioma, palavras };
}

// ---------- Provas e certificados ----------

export interface EntradaDeProva { nome: string; data: string; resultado?: string; feita?: boolean }

function conferirProva(entrada: EntradaDeProva) {
  const nome = texto(entrada.nome, 80);
  if (!nome) throw new Error('Informe o nome da prova.');
  if (!dataValida(entrada.data)) throw new Error('Informe a data da prova.');
  return { nome, data: entrada.data, resultado: texto(entrada.resultado, 80), feita: !!entrada.feita };
}

export function novaProva(idioma: Idioma, entrada: EntradaDeProva, id: string): Idioma {
  const provas = idioma.provas ?? [];
  if (provas.length >= MAXIMO_DE_PROVAS) throw new Error(`O máximo é ${MAXIMO_DE_PROVAS} provas por idioma.`);
  return { ...idioma, provas: [...provas, { id, ...conferirProva(entrada) }] };
}

export function mudarProva(idioma: Idioma, id: string, entrada: EntradaDeProva): Idioma {
  if (!(idioma.provas ?? []).some(item => item.id === id)) throw new Error('Prova não encontrada.');
  const nova = conferirProva(entrada);
  return { ...idioma, provas: (idioma.provas ?? []).map(item => item.id === id ? { id, ...nova } : item) };
}

export const tirarProva = (idioma: Idioma, id: string): Idioma => ({ ...idioma, provas: (idioma.provas ?? []).filter(item => item.id !== id) });

/** As provas por data: as que vêm primeiro, depois as já feitas, da mais recente à mais antiga. */
export function provasEmOrdem(idioma: Idioma, hoje: string): Prova[] {
  const provas = idioma.provas ?? [];
  const adiante = provas.filter(item => !item.feita && item.data >= hoje).sort((a, b) => a.data.localeCompare(b.data));
  const resto = provas.filter(item => !adiante.includes(item)).sort((a, b) => b.data.localeCompare(a.data));
  return [...adiante, ...resto];
}

// ---------- Livros ligados ----------

/** Liga ou desliga um livro da Biblioteca ao idioma. Só guarda o id: a leitura e os pontos seguem na Leitura. */
export function ligarLivro(idioma: Idioma, livroId: string, ligado: boolean): Idioma {
  const atuais = (idioma.livros ?? []).filter(item => item !== livroId);
  return { ...idioma, livros: ligado ? [...atuais, livroId] : atuais };
}

// ---------- Exportar ----------

/** Tudo que a pessoa guardou de um idioma, em linguagem de gente (nomes dos tópicos, não ids). */
export function exportarIdioma(idioma: Idioma, topicos: readonly TopicoDoIdioma[], livros: readonly { id: string; titulo: string }[], hoje: string) {
  return {
    exportadoEm: hoje,
    idioma: idioma.nome,
    motivo: idioma.motivo,
    nivelDesejado: idioma.nivelDesejado,
    foco: idioma.foco ?? [],
    nivelPorHabilidade: idioma.nivelPorHabilidade ?? {},
    topicos: topicos.filter(item => !item.oculto).map(item => ({ nivel: item.nivel, trilha: item.trilha, nome: item.nome, estado: estadoDe(idioma, item.id), desde: idioma.marcas[item.id]?.desde ?? null })),
    palavras: (idioma.palavras ?? []).map(({ termo, traducao, exemplo, criadaEm, caixa, proxima, acertos, erros }) => ({ termo, traducao, exemplo, criadaEm, caixa, proxima, acertos, erros })),
    provas: (idioma.provas ?? []).map(({ nome, data, resultado, feita }) => ({ nome, data, resultado, feita })),
    livros: (idioma.livros ?? []).map(id => livros.find(item => item.id === id)?.titulo).filter(Boolean),
  };
}

/** Uma célula de CSV; texto que começaria como fórmula de planilha ganha uma aspa simples na frente. */
const celula = (valor: string | number) => {
  const dado = String(valor), seguro = /^[=+\-@\t\r]/.test(dado) ? `'${dado}` : dado;
  return /[";,\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

/** Com a marca de UTF-8 e `;` entre as colunas, para o Excel em português abrir com acentos e em colunas. */
export function palavrasEmCsv(idioma: Idioma): string {
  const linhas = [['palavra', 'traducao', 'exemplo', 'entrou_em', 'proxima_revisao', 'acertos', 'erros'],
    ...(idioma.palavras ?? []).map(item => [item.termo, item.traducao, item.exemplo, item.criadaEm, item.proxima, item.acertos, item.erros])];
  return `\uFEFF${linhas.map(linha => linha.map(celula).join(';')).join('\r\n')}\r\n`;
}
