/**
 * A estrutura de um curso (ADR-018, telas novas de 19/12/2026): o título que ele dá, os períodos (quantos, em qual a
 * pessoa está, as datas) e a leitura de uma matriz curricular colada. Nada disso dá ponto. Puro.
 */
import type { ItemDoLiceu, Curso, Disciplina, Periodo, SituacaoDaDisciplina, TipoDeCurso } from './tipos';

// ---------- o título ----------

export type Grau = 'fundamental' | 'medio' | 'tecnico' | 'tecnologo' | 'bacharelado' | 'licenciatura' | 'especializacao' | 'mba' | 'mestrado' | 'doutorado' | 'certificado';

interface InfoDoGrau { id: Grau; nome: string; /** As formas do título; duas quando muda com o gênero da pessoa, que escolhe. */ formas: readonly string[]; /** Sem "em {curso}". */ fixo?: boolean }
export const GRAUS: readonly InfoDoGrau[] = [
  { id: 'fundamental', nome: 'Ensino fundamental', formas: ['Ensino fundamental completo'], fixo: true },
  { id: 'medio', nome: 'Ensino médio', formas: ['Ensino médio completo'], fixo: true },
  { id: 'tecnico', nome: 'Técnico', formas: ['Técnico em', 'Técnica em'] },
  { id: 'tecnologo', nome: 'Tecnólogo', formas: ['Tecnólogo em', 'Tecnóloga em'] },
  { id: 'bacharelado', nome: 'Bacharelado', formas: ['Bacharel em'] },
  { id: 'licenciatura', nome: 'Licenciatura', formas: ['Licenciado em', 'Licenciada em'] },
  { id: 'especializacao', nome: 'Especialização', formas: ['Especialista em'] },
  { id: 'mba', nome: 'MBA', formas: ['MBA em'] },
  { id: 'mestrado', nome: 'Mestrado', formas: ['Mestre em', 'Mestra em'] },
  { id: 'doutorado', nome: 'Doutorado', formas: ['Doutor em', 'Doutora em'] },
  { id: 'certificado', nome: 'Certificado', formas: ['Certificado em'] },
];
export const grauDe = (id: string | undefined) => GRAUS.find(grau => grau.id === id);

/** Os graus que cada tipo de curso costuma dar, o mais comum primeiro. */
export const GRAUS_DO_TIPO: Record<TipoDeCurso, readonly Grau[]> = {
  escola: ['medio', 'fundamental'], tecnico: ['tecnico'], graduacao: ['bacharelado', 'licenciatura', 'tecnologo'],
  especializacao: ['especializacao', 'mba'], mestrado: ['mestrado', 'doutorado'],
  livre: ['certificado'], video: ['certificado'], idiomas: ['certificado'], preparatorio: [],
};

/** "Técnico em Enfermagem" vira "Enfermagem": o nome do curso sem o grau que a pessoa já escreveu. */
export function areaDoCurso(nome: string): string {
  return nome.trim()
    .replace(/^(curso\s+(t[eé]cnico\s+)?(de|em)\s+|t[eé]cnic[oa]\s+em\s+|tecn[oó]log(o|a|ia)\s+em\s+|bacharel(ado)?\s+em\s+|licenciatura\s+em\s+|licenciad[oa]\s+em\s+|gradua[cç][aã]o\s+em\s+|especializa[cç][aã]o\s+em\s+|mba\s+em\s+|mestrado\s+(acad[eê]mico\s+|profissional\s+)?em\s+|doutorado\s+em\s+)/i, '')
    .trim();
}

/** Os títulos possíveis para o grau e o curso: um por forma. A pessoa escolhe e pode reescrever. */
export function titulosSugeridos(grau: Grau | undefined, nomeDoCurso: string): string[] {
  const info = grauDe(grau);
  if (!info) return [];
  if (info.fixo) return [...info.formas];
  const area = areaDoCurso(nomeDoCurso);
  return area ? info.formas.map(forma => `${forma} ${area}`) : [];
}

// ---------- os períodos ----------

/** Nomes da divisão que a pessoa pode escolher, com o plural e a duração de cada um. */
export const DIVISOES = [
  { id: 'Semestre', plural: 'semestres', meses: 6 },
  { id: 'Ano', plural: 'anos', meses: 12 },
  { id: 'Trimestre', plural: 'trimestres', meses: 3 },
  { id: 'Módulo', plural: 'módulos', meses: 6 },
  { id: 'Período', plural: 'períodos', meses: 6 },
  { id: 'Nível', plural: 'níveis', meses: 6 },
] as const;
export const divisaoDe = (nome: string | undefined) => DIVISOES.find(divisao => divisao.id === nome);
export const pluralDaDivisao = (nome: string) => divisaoDe(nome)?.plural ?? `${nome.toLowerCase()}s`;

/** Quantos períodos o tipo costuma ter, como ponto de partida. */
export const PERIODOS_DO_TIPO: Partial<Record<TipoDeCurso, number>> = { escola: 3, tecnico: 4, graduacao: 8, especializacao: 3, mestrado: 4, idiomas: 6 };

/** Soma meses a uma data; o dia que não existe no mês de chegada vira o último dia dele. */
export function somarMeses(dia: string, meses: number): string {
  const [ano, mes, d] = dia.split('-').map(Number);
  const alvo = new Date(ano, mes - 1 + meses, 1, 12);
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0, 12).getDate();
  alvo.setDate(Math.min(d, ultimo));
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${alvo.getFullYear()}-${dois(alvo.getMonth() + 1)}-${dois(alvo.getDate())}`;
}

export interface PlanoDePeriodo { numero: number; nome: string; situacao: SituacaoDaDisciplina; inicio?: string; fim?: string }

/**
 * Os períodos de um curso novo. `atual` é o número do período em curso (0: nenhum começou; acima do total: todos
 * feitos). Com as datas do atual, os outros seguem a duração da divisão para trás e para a frente.
 */
export function planejarPeriodos(entrada: { divisao: string; total: number; atual: number; inicioDoAtual?: string; fimDoAtual?: string }): PlanoDePeriodo[] {
  const total = Math.max(1, Math.min(30, Math.round(entrada.total)));
  const meses = divisaoDe(entrada.divisao)?.meses ?? 6;
  return Array.from({ length: total }, (_, i) => {
    const numero = i + 1, passo = (numero - entrada.atual) * meses;
    const situacao: SituacaoDaDisciplina = numero < entrada.atual ? 'concluida' : numero === entrada.atual ? 'cursando' : 'pretendo';
    // Sem período atual (curso que não começou ou já acabou), as datas partem do primeiro.
    const base = entrada.atual >= 1 && entrada.atual <= total ? passo : (numero - 1) * meses;
    return {
      numero, nome: `${numero}º ${entrada.divisao.toLowerCase()}`, situacao,
      ...(entrada.inicioDoAtual ? { inicio: somarMeses(entrada.inicioDoAtual, base) } : {}),
      ...(entrada.fimDoAtual ? { fim: somarMeses(entrada.fimDoAtual, base) } : {}),
    };
  });
}

// ---------- a matriz curricular colada ----------

export interface DisciplinaLida { nome: string; cargaHoraria?: number; optativa?: boolean }
export interface MatrizLida { periodos: { numero: number; disciplinas: DisciplinaLida[] }[]; soltas: DisciplinaLida[]; optativas: DisciplinaLida[] }

const ORDINAIS = ['primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono', 'décimo', 'décimo primeiro', 'décimo segundo'];
const NOMES_DE_PERIODO = 'semestre|per[ií]odo|ano|m[oó]dulo|n[ií]vel|trimestre|bimestre|etapa|fase|s[eé]rie|termo|ciclo';
const ROMANOS: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 };

/** O número do período de uma linha de título ("3º semestre", "Semestre 3", "Terceiro período", "Módulo IV"); `null` se não for título. */
export function numeroDoPeriodo(linha: string): number | null {
  const texto = linha.trim().toLowerCase().replace(/[:\-–—.]+$/, '').trim();
  if (texto.length > 40) return null;
  let achado = texto.match(new RegExp(`^(\\d{1,2})\\s*(º|°|o|ª|a)?\\.?\\s*(${NOMES_DE_PERIODO})$`));
  if (achado) return Number(achado[1]);
  achado = texto.match(new RegExp(`^(${NOMES_DE_PERIODO})\\s*(\\d{1,2}|[ivx]{1,4})(º|°|o)?$`));
  if (achado) return /\d/.test(achado[2]) ? Number(achado[2]) : ROMANOS[achado[2]] ?? null;
  const ordinal = ORDINAIS.findIndex(palavra => new RegExp(`^${palavra}\\s+(${NOMES_DE_PERIODO})$`).test(texto));
  return ordinal >= 0 ? ordinal + 1 : null;
}

const OPTATIVAS = /^(disciplinas?\s+)?(optativas?|eletivas?|complementares?)(\s+.*)?$/i;
const IGNORAR = /^(total|carga\s+hor[aá]ria|ch\s+total|c[oó]digo|disciplina|componente|nome|cr[eé]ditos?|pr[eé]-?requisito)/i;

const HORAS_NO_FIM = /[\s(,\-–—·|]*(\d{2,4})\s*(h|hs|horas?|h\/a)\.?\)?\s*$/i;
const cargaPlausivel = (horas: number) => horas >= 10 && horas <= 2000;

/** "Cartografia · 60h" vira nome e carga horária. Só mexe quando sobra nome e a carga é plausível; no resto, o nome fica como veio. */
export function separarHoras(linha: string): DisciplinaLida {
  const achado = linha.match(HORAS_NO_FIM);
  const nome = achado ? linha.slice(0, achado.index).trim() : '';
  return achado && /\p{L}/u.test(nome) && cargaPlausivel(Number(achado[1])) ? { nome, cargaHoraria: Number(achado[1]) } : { nome: linha.trim() };
}

/** Uma linha de disciplina: sem marcador, sem código no começo e com a carga horária separada. `null` se não sobra nome. */
export function lerDisciplina(linha: string): DisciplinaLida | null {
  let texto = linha.replace(/\s+$/, '');
  let cargaHoraria: number | undefined;
  // Tabela copiada: colunas por tabulação ou por ponto e vírgula. O nome é a coluna com mais letras.
  const colunas = texto.split(/\t|;|\s{3,}/).map(coluna => coluna.trim()).filter(Boolean);
  if (colunas.length > 1) {
    const numeros = colunas.map(coluna => coluna.match(/^(\d{2,4})\s*(h|hs|horas?|h\/a)?$/i)).filter(Boolean) as RegExpMatchArray[];
    const horas = numeros.map(achado => Number(achado[1])).filter(cargaPlausivel);
    if (horas.length) cargaHoraria = Math.max(...horas);
    const letras = (valor: string) => (valor.match(/\p{L}/gu) ?? []).length;
    texto = colunas.reduce((melhor, coluna) => letras(coluna) > letras(melhor) ? coluna : melhor, '');
  }
  texto = texto.replace(/^\s*([-–—•·*▪◦]|\d{1,3}[.)])\s+/, '');
  // Código da disciplina no começo: "GEO101 - Cartografia", "MAT 1023 Cálculo".
  texto = texto.replace(/^[A-Z]{2,6}\s?\d{2,5}[A-Z]?\s*[-–—:]?\s+/, '');
  const horas = texto.match(HORAS_NO_FIM);
  if (horas) { cargaHoraria ??= Number(horas[1]); texto = texto.slice(0, horas.index).trim(); }
  texto = texto.replace(/[\s(,\-–—·|]*\d{1,2}\s*(cr|cr[eé]ditos?)\.?\)?\s*$/i, '').replace(/[\s\-–—:,·|]+$/, '').trim();
  if (!/\p{L}/u.test(texto) || IGNORAR.test(texto)) return null;
  return { nome: texto.slice(0, 120), ...(cargaHoraria && cargaPlausivel(cargaHoraria) ? { cargaHoraria } : {}) };
}

/**
 * Lê a matriz colada do site ou do PDF da instituição. Linhas como "1º semestre" abrem um período; "Optativas" abre
 * a lista das optativas; o resto é disciplina. Sem nenhum título, tudo vai para `soltas`.
 */
export function lerMatriz(texto: string): MatrizLida {
  const matriz: MatrizLida = { periodos: [], soltas: [], optativas: [] };
  let destino: DisciplinaLida[] = matriz.soltas, vistos = new Set<string>();
  for (const linha of texto.split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const numero = numeroDoPeriodo(linha);
    if (numero) {
      let periodo = matriz.periodos.find(outro => outro.numero === numero);
      if (!periodo) matriz.periodos.push(periodo = { numero, disciplinas: [] });
      destino = periodo.disciplinas; vistos = new Set(periodo.disciplinas.map(item => item.nome.toLowerCase()));
      continue;
    }
    if (OPTATIVAS.test(linha.trim()) && linha.trim().length <= 40) { destino = matriz.optativas; vistos = new Set(matriz.optativas.map(item => item.nome.toLowerCase())); continue; }
    const disciplina = lerDisciplina(linha);
    if (!disciplina || vistos.has(disciplina.nome.toLowerCase())) continue;
    vistos.add(disciplina.nome.toLowerCase());
    destino.push(destino === matriz.optativas ? { ...disciplina, optativa: true } : disciplina);
  }
  matriz.periodos.sort((a, b) => a.numero - b.numero);
  return matriz;
}

export const totalDaMatriz = (matriz: MatrizLida) =>
  matriz.periodos.reduce((soma, periodo) => soma + periodo.disciplinas.length, 0) + matriz.soltas.length + matriz.optativas.length;

// ---------- onde o curso está ----------

export type SituacaoDoPeriodo = 'feito' | 'atual' | 'futuro';

/**
 * A situação de cada período, para a trilha do cartão: feito quando acabou ou tem todas as disciplinas concluídas;
 * atual quando hoje cai nele ou tem disciplina em curso; futuro no resto.
 */
export function trilhaDoCurso(itens: readonly ItemDoLiceu[], curso: Curso, hoje: string): { periodo: Periodo; situacao: SituacaoDoPeriodo }[] {
  const periodos = itens.filter((item): item is Periodo => item.kind === 'periodo' && item.paiId === curso.id).sort((a, b) => a.ordem - b.ordem);
  const disciplinas = itens.filter((item): item is Disciplina => item.kind === 'disciplina' && item.cursoId === curso.id && !item.optativa);
  return periodos.map(periodo => {
    if (curso.situacao === 'concluido') return { periodo, situacao: 'feito' as const };
    const delas = disciplinas.filter(item => item.paiId === periodo.id);
    if ((periodo.fim && periodo.fim < hoje) || (delas.length > 0 && delas.every(item => item.situacao === 'concluida'))) return { periodo, situacao: 'feito' as const };
    if ((periodo.inicio && periodo.inicio <= hoje && (!periodo.fim || hoje <= periodo.fim)) || delas.some(item => item.situacao === 'cursando')) return { periodo, situacao: 'atual' as const };
    return { periodo, situacao: 'futuro' as const };
  });
}
