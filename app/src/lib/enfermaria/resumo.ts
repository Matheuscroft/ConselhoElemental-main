/**
 * Enfermaria (ADR-020, fase 3): a linha do tempo de um problema e o resumo para levar ao médico. Puro.
 *
 * Nada aqui é guardado: tudo é calculado dos registros. O resumo é texto montado no aparelho, como a lista da Botica,
 * e só sai quando a pessoa pede (copiar). O app não envia nada.
 */
import { completionDay } from '../cycles/completion-day';
import { dailyDateKey } from '../cycles/daily-tracking';
import { especialidade, nomeDaEstrutura, nomeDoLocal } from './corpo';
import { resumoDoCorpo } from './corpo-de-cada-um';
import { dentesPorExtenso, resumoDaBoca } from './dentes';
import { resumoDosPlanos } from './planos';
import { cicloDoAtendimento, meioDia, situacaoDe, somarDias, tituloDoAtendimento, validadeDaReceita, type EstadoDaEnfermaria } from './regras';
import { atendimentosDe, nomeDaSituacao, notasDe, problemasDe, profissionaisDe, receitasDe, type Atendimento } from './tipos';

const br = (dia: string) => meioDia(dia).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const mes = (desde: string) => desde.length === 7 ? `${desde.slice(5, 7)}/${desde.slice(0, 4)}` : desde;

export type TipoNaLinha = 'comecou' | 'atendimento' | 'sessoes' | 'resultado' | 'receita' | 'nota';
export interface PontoNaLinha {
  /** Para ordenar: AAAA-MM-DD, AAAA-MM ou AAAA. */
  dia: string;
  tipo: TipoNaLinha;
  texto: string;
  /** O registro a abrir, quando há. */
  abre?: { tipo: 'atendimento' | 'resultado' | 'receita' | 'nota'; id: string; problemaId?: string };
}

const quemFoi = (estado: Pick<EstadoDaEnfermaria, 'itens'>, a: Pick<Atendimento, 'especialidade' | 'profissionalId'>) =>
  [especialidade(a.especialidade)?.nome, profissionaisDe(estado.itens).find(p => p.id === a.profissionalId)?.nome].filter(Boolean).join(', ');

/** Os dias em que a pessoa foi a um atendimento que se repete (as conclusões do ciclo). */
const diasFeitos = (estado: Pick<EstadoDaEnfermaria, 'habits'>, a: Atendimento) =>
  [...new Set((cicloDoAtendimento(estado.habits, a.id)?.completions ?? []).map(c => dailyDateKey(completionDay(c))))].sort();

/**
 * A linha do tempo de um problema, do mais novo para o mais antigo: quando começou, os atendimentos feitos, as sessões
 * de um tratamento que se repete (uma linha por tratamento), os resultados, as receitas e as anotações.
 * Marcados e "a marcar" não entram: a linha é do que aconteceu.
 */
export function linhaDoTempo(estado: EstadoDaEnfermaria, problemaId: string): PontoNaLinha[] {
  const problema = problemasDe(estado.itens).find(p => p.id === problemaId);
  if (!problema) return [];
  const pontos: PontoNaLinha[] = [];
  if (problema.desde) pontos.push({ dia: problema.desde, tipo: 'comecou', texto: `Começou (${mes(problema.desde)})` });
  for (const a of atendimentosDe(estado.registros).filter(item => item.problemas.includes(problemaId))) {
    const quem = quemFoi(estado, a);
    if (a.repete) {
      const dias = diasFeitos(estado, a);
      if (dias.length) pontos.push({ dia: dias[dias.length - 1], tipo: 'sessoes', abre: { tipo: 'atendimento', id: a.id },
        texto: `${tituloDoAtendimento(a)}: ${dias.length} ${dias.length === 1 ? 'dia' : 'dias'}, de ${br(dias[0])} a ${br(dias[dias.length - 1])}${quem ? ` · ${quem}` : ''}` });
      continue;
    }
    if (!a.dia || situacaoDe(estado, a) !== 'aconteceu') continue;
    pontos.push({ dia: a.dia, tipo: 'atendimento', abre: { tipo: 'atendimento', id: a.id }, texto: `${tituloDoAtendimento(a)}${a.exame && a.titulo !== a.exame ? `: ${a.exame}` : ''}${quem ? ` · ${quem}` : ''}` });
    if (a.resultado || a.arquivos?.length) {
      pontos.push({ dia: a.resultadoEm ?? a.dia, tipo: 'resultado', abre: { tipo: 'resultado', id: a.id }, texto: `Resultado: ${a.exame ?? tituloDoAtendimento(a)}` });
    }
  }
  for (const r of receitasDe(estado.registros).filter(item => item.problemas.includes(problemaId))) {
    const quem = quemFoi(estado, r);
    pontos.push({ dia: r.dia, tipo: 'receita', abre: { tipo: 'receita', id: r.id }, texto: `Receita${quem ? ` · ${quem}` : ''}` });
  }
  for (const n of notasDe(estado.registros).filter(item => item.problemaId === problemaId)) {
    const linha = n.texto.split('\n')[0].trim();
    pontos.push({ dia: n.dia, tipo: 'nota', abre: { tipo: 'nota', id: n.id, problemaId }, texto: linha.length > 90 ? `${linha.slice(0, 89)}…` : linha });
  }
  return pontos.sort((a, b) => b.dia.localeCompare(a.dia));
}

export interface OpcoesDoResumo {
  /** Quantos meses de atendimentos e exames. */
  meses: number;
  /** As partes ausentes, próteses e órgãos retirados. */
  corpo: boolean;
  /** O texto da lista dos Elixires, já montado, quando a pessoa quer levar os remédios em uso. */
  remedios?: string;
}

/**
 * O resumo para o médico: problemas em aberto, o corpo de cada um, atendimentos e exames do período (com o que veio no
 * resultado), receitas válidas e, se a pessoa quiser, os remédios em uso. Sem as anotações: são dela.
 */
export function resumoParaMedico(estado: EstadoDaEnfermaria, hoje: string, opcoes: OpcoesDoResumo): string {
  const desde = somarDias(hoje, -Math.round(opcoes.meses * 30.44));
  const saida = [`Resumo de saúde — ${br(hoje)}`, 'Anotado por mim no aplicativo. Não substitui prontuário, laudo nem receita.', ''];
  const secao = (titulo: string, linhas: string[]) => { if (linhas.length) saida.push(titulo, ...linhas, ''); };

  const abertos = problemasDe(estado.itens).filter(p => p.situacao !== 'resolvido')
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  secao('PROBLEMAS EM ABERTO', abertos.map(p => {
    const onde = [nomeDoLocal(p.local), p.dentes?.length ? dentesPorExtenso(p.dentes) : undefined, nomeDaEstrutura(p.estrutura) && p.estrutura !== 'nao_sei' ? nomeDaEstrutura(p.estrutura)!.toLowerCase() : undefined].filter(Boolean).join(', ');
    const afeta = p.afeta.length ? `; afeta ${p.afeta.map(a => nomeDoLocal(a).toLowerCase()).join(', ')}` : '';
    return `- ${p.nome} (${onde}${afeta}) · ${nomeDaSituacao(p.situacao).toLowerCase()}${p.desde ? ` · desde ${mes(p.desde)}` : ''}`;
  }));

  if (opcoes.corpo) secao('CORPO', resumoDoCorpo(estado.itens).map(l => `- ${l.texto}${l.desde ? ` (${mes(l.desde)})` : ''}`));
  if (opcoes.corpo) secao('BOCA', [...resumoDaBoca(estado.itens), ...resumoDosPlanos(estado)]);

  const nomesDos = (ids: readonly string[]) => ids.map(id => problemasDe(estado.itens).find(p => p.id === id)?.nome).filter(Boolean).join(', ');
  const atendimentos = atendimentosDe(estado.registros);
  const feitos = atendimentos.filter(a => !a.repete && a.tipo !== 'exame' && a.dia && a.dia >= desde && a.dia <= hoje && situacaoDe(estado, a) === 'aconteceu')
    .sort((a, b) => b.dia!.localeCompare(a.dia!));
  const linhasDeAtendimento = feitos.map(a => {
    const quem = quemFoi(estado, a), para = nomesDos(a.problemas);
    return `- ${br(a.dia!)} · ${tituloDoAtendimento(a)}${quem ? ` · ${quem}` : ''}${para ? ` · ${para}` : ''}`;
  });
  for (const a of atendimentos.filter(item => item.repete)) {
    const dias = diasFeitos(estado, a).filter(dia => dia >= desde && dia <= hoje);
    if (!dias.length) continue;
    const quem = quemFoi(estado, a), para = nomesDos(a.problemas);
    linhasDeAtendimento.push(`- ${tituloDoAtendimento(a)}: ${dias.length} ${dias.length === 1 ? 'dia' : 'dias'}, de ${br(dias[0])} a ${br(dias[dias.length - 1])}${quem ? ` · ${quem}` : ''}${para ? ` · ${para}` : ''}`);
  }
  const periodo = opcoes.meses === 12 ? 'no último ano' : `nos últimos ${opcoes.meses} meses`;
  secao(`ATENDIMENTOS ${periodo.toUpperCase()}`, linhasDeAtendimento);

  const exames = atendimentos.filter(a => a.tipo === 'exame' && !a.repete && a.dia && a.dia >= desde && a.dia <= hoje && situacaoDe(estado, a) === 'aconteceu')
    .sort((a, b) => b.dia!.localeCompare(a.dia!));
  secao(`EXAMES ${periodo.toUpperCase()}`, exames.flatMap(a => {
    const linhas = [`- ${br(a.dia!)} · ${a.exame ?? tituloDoAtendimento(a)}${a.resultadoEm ? ` · resultado de ${br(a.resultadoEm)}` : ''}`];
    if (a.resultado?.trim()) linhas.push(...a.resultado.trim().split('\n').map(linha => `    ${linha}`));
    else if (a.arquivos?.length) linhas.push('    Resultado em arquivo, no aplicativo.');
    return linhas;
  }));

  const receitas = receitasDe(estado.registros).filter(r => !validadeDaReceita(r, hoje)?.vencida && r.dia >= desde)
    .sort((a, b) => b.dia.localeCompare(a.dia));
  secao('RECEITAS EM VALIDADE', receitas.map(r => {
    const quem = quemFoi(estado, r), para = nomesDos(r.problemas), validade = validadeDaReceita(r, hoje);
    return `- ${br(r.dia)}${quem ? ` · ${quem}` : ''}${para ? ` · ${para}` : ''}${validade ? ` · ${validade.texto}` : ''}`;
  }));

  if (opcoes.remedios?.trim()) saida.push(opcoes.remedios.trim(), '');
  if (saida.length === 3) saida.push('Nada registrado ainda.');
  return saida.join('\n').trimEnd();
}
