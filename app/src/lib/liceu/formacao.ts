/**
 * Formação (ADR-018, fase 4): marcos (TCC, qualificação, defesa), horas complementares, certificados e diplomas e a
 * exportação. As listas moram no registro do curso (a junção entre aparelhos é por `id`). Nada dá pontos.
 * Puro: sem loja, armazenamento ou rede.
 */
import { boletim, faltasDe, regrasDe, type Avaliacao } from './notas';
import { disciplinasDe, periodosDe, tipoDe, type Curso, type ItemDoLiceu, type RegistroDoLiceu, type TipoDeCurso } from './tipos';

export interface Marco { id: string; nome: string; data?: string; feito?: boolean }
export interface HoraComplementar { id: string; nome: string; horas: number; dia: string }
export interface Documento { id: string; nome: string; data?: string; /** `foto:<pasta>/<arquivo>` no espaço privado. */ foto?: string }

/** Os marcos que cada tipo de curso costuma ter; a pessoa escreve os que quiser. */
const SUGERIDOS: Partial<Record<TipoDeCurso, readonly string[]>> = {
  tecnico: ['Estágio obrigatório'],
  graduacao: ['Projeto do TCC', 'Entrega do TCC', 'Defesa do TCC', 'Estágio obrigatório'],
  especializacao: ['Entrega do trabalho final'],
  mestrado: ['Créditos concluídos', 'Qualificação', 'Artigo enviado', 'Defesa'],
  preparatorio: ['Simulado', 'Dia da prova'],
};
export const marcosSugeridos = (tipo: TipoDeCurso, jaTem: readonly Marco[]) => {
  const nomes = new Set(jaTem.map(item => item.nome.toLowerCase()));
  return (SUGERIDOS[tipo] ?? []).filter(nome => !nomes.has(nome.toLowerCase()));
};

export const horasFeitas = (curso: Curso) => Math.round((curso.horas ?? []).reduce((soma, item) => soma + item.horas, 0) * 100) / 100;

/** Tudo do curso em linguagem de gente (nomes, não ids). `avaliacoes` traz as notas, que moram nos encargos. */
export function exportarCurso(itens: readonly ItemDoLiceu[], registros: readonly RegistroDoLiceu[], curso: Curso,
  avaliacoes: (disciplinaId: string) => (Avaliacao & { titulo?: string })[], livros: readonly { id: string; titulo: string }[], hoje: string) {
  const periodos = new Map(periodosDe(itens, curso.id).map(item => [item.id, item.nome]));
  const titulo = (id: string) => livros.find(item => item.id === id)?.titulo;
  return {
    exportadoEm: hoje,
    curso: curso.nome, tipo: tipoDe(curso.tipo).nome, instituicao: curso.instituicao ?? null, situacao: curso.situacao,
    inicio: curso.inicio ?? null, previsao: curso.previsao ?? null, orientador: curso.orientador ?? null, resumoAnterior: curso.resumoAnterior ?? null,
    disciplinas: disciplinasDe(itens, curso.id).map(disciplina => {
      const notas = avaliacoes(disciplina.id);
      const quadro = boletim(notas, regrasDe(curso, disciplina));
      return {
        nome: disciplina.nome, periodo: periodos.get(disciplina.paiId) ?? null, situacao: disciplina.situacao,
        media: quadro.final ?? quadro.media, faltas: faltasDe(itens, registros, curso, disciplina).faltas,
        notas: notas.map(item => ({ titulo: item.titulo ?? item.tipo, tipo: item.tipo, nota: item.nota ?? null, peso: item.peso ?? null })),
        conteudos: itens.flatMap(item => item.kind === 'conteudo' && item.paiId === disciplina.id ? [{ titulo: item.titulo, estado: item.estado }] : []),
        anotacoes: itens.flatMap(item => item.kind === 'anotacao' && item.paiId === disciplina.id ? [{ dia: item.dia, texto: item.texto }] : []),
        livros: (disciplina.livros ?? []).map(titulo).filter(Boolean),
      };
    }),
    marcos: (curso.marcos ?? []).map(({ nome, data, feito }) => ({ nome, data: data ?? null, feito: !!feito })),
    horasComplementares: (curso.horas ?? []).map(({ nome, horas, dia }) => ({ nome, horas, dia })),
    documentos: (curso.documentos ?? []).map(({ nome, data }) => ({ nome, data: data ?? null })),
  };
}

/** Uma célula de CSV; texto que começaria como fórmula de planilha ganha uma aspa simples na frente. */
const celula = (valor: string | number | null) => {
  const dado = String(valor ?? ''), seguro = /^[=+\-@\t\r]/.test(dado) ? `'${dado}` : dado;
  return /[";,\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

/** O histórico para planilha: com a marca de UTF-8 e `;`, para o Excel em português. */
export function historicoEmCsv(dados: ReturnType<typeof exportarCurso>): string {
  const linhas = [['periodo', 'disciplina', 'situacao', 'media', 'faltas'],
    ...dados.disciplinas.map(item => [item.periodo, item.nome, item.situacao, item.media === null ? null : String(Math.round(item.media * 100) / 100).replace('.', ','), item.faltas])];
  return `\uFEFF${linhas.map(linha => linha.map(celula).join(';')).join('\r\n')}\r\n`;
}
