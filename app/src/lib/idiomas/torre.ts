/**
 * A torre de um idioma (Fábio, 17/12/2026): cada nível é um andar e cada tópico à vista é uma janela. Aqui ficam as contas
 * que a tela e o desenho usam: os andares, o próximo tópico, a semana e as medidas. Puro; nada daqui dá pontos.
 */
import { contar, estadoDe, niveisDe, topicosDe, type EstadoDoTopico, type Idioma, type TopicoDoIdioma } from './idiomas';
import { rotuloDoNivel } from './nivelamento';

export interface Andar {
  nivel: string;
  /** Como o nível aparece na tela: `B1`, `N5`, `HSK 3`. */
  rotulo: string;
  topicos: TopicoDoIdioma[];
  janelas: EstadoDoTopico[];
  conta: ReturnType<typeof contar>;
  meta: boolean;
}

/** Do térreo ao topo, um andar por nível da escala, mesmo sem tópicos. Os escondidos não ganham janela. */
export function andaresDe(idioma: Idioma): Andar[] {
  const todos = topicosDe(idioma);
  return niveisDe(idioma).map(nivel => {
    const topicos = todos.filter(item => item.nivel === nivel && !item.oculto);
    return { nivel, rotulo: rotuloDoNivel(idioma.escala, nivel), topicos, janelas: topicos.map(item => estadoDe(idioma, item.id)), conta: contar(idioma, topicos), meta: idioma.nivelDesejado === nivel };
  });
}

/** O andar em que a pessoa está: o primeiro com tópico em estudo; sem nenhum, o primeiro que ainda tem o que dominar. */
export function andarAtual(andares: readonly Andar[]): Andar {
  return andares.find(item => item.conta.estudando > 0) ?? andares.find(item => item.conta.total > item.conta.domino) ?? andares[0];
}

/** O que sugerir para estudar: o que está em estudo há mais tempo; depois o que pede revisão; depois o primeiro que ainda não viu. */
export function proximoTopico(idioma: Idioma, andares: readonly Andar[] = andaresDe(idioma)): TopicoDoIdioma | null {
  const todos = andares.flatMap(item => item.topicos);
  const maisAntigo = (estado: EstadoDoTopico) => todos.filter(item => estadoDe(idioma, item.id) === estado)
    .sort((a, b) => idioma.marcas[a.id].desde.localeCompare(idioma.marcas[b.id].desde))[0];
  return maisAntigo('estudando') ?? maisAntigo('revisar') ?? todos.find(item => estadoDe(idioma, item.id) === 'nao-vi') ?? null;
}

/** Quantas janelas por linha, em linhas parecidas, para elas caberem num andar de largura e altura dadas. */
export function gradeDeJanelas(total: number, largura: number, altura: number): { colunas: number; linhas: number } {
  if (total <= 0) return { colunas: 1, linhas: 1 };
  const linhas = Math.ceil(total / Math.max(1, Math.ceil(Math.sqrt(total * largura / altura * 1.35))));
  return { colunas: Math.ceil(total / linhas), linhas };
}

// ---------- As medidas da torre, que o desenho em 3D e o desenho simples dividem ----------

export const CORPO_DE = .7, CORPO_ATE = 7.3;
export const RAIO_DO_PE = 2.1, RAIO_DO_TOPO = 1.62;
/** O que o quadro mostra de baixo a cima, em unidades da torre. */
export const QUADRO_DE = -.35, QUADRO_ATE = 11.5;
export const raioEm = (y: number) => RAIO_DO_PE + (RAIO_DO_TOPO - RAIO_DO_PE) * (y - CORPO_DE) / (CORPO_ATE - CORPO_DE);

/** Onde cada andar fica no quadro, de 0 (alto) a 1 (baixo): é onde a tela põe o nome e o toque. */
export function faixasDosAndares(total: number): { topo: number; altura: number }[] {
  const quadro = QUADRO_ATE - QUADRO_DE, andar = (CORPO_ATE - CORPO_DE) / total;
  return Array.from({ length: total }, (_, i) => ({ topo: (QUADRO_ATE - (CORPO_DE + (i + 1) * andar)) / quadro, altura: andar / quadro }));
}

/** Os sete dias da semana de `hoje`, de segunda a domingo: em quais houve estudo. */
export function semanaDeEstudo(dias: readonly string[], hoje: string): { dia: string; letra: string; nome: string; estudou: boolean; hoje: boolean }[] {
  const base = new Date(`${hoje}T12:00:00`);
  base.setDate(base.getDate() - (base.getDay() + 6) % 7);
  const com = new Set(dias);
  return ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'].map((nome, i) => {
    const data = new Date(base); data.setDate(base.getDate() + i);
    const dia = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
    return { dia, letra: nome[0].toUpperCase(), nome, estudou: com.has(dia), hoje: dia === hoje };
  });
}
