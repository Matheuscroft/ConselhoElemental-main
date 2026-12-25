import { ChevronRight } from 'lucide-react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { boletim, faltasDe, regrasDe, type Boletim } from '@/lib/liceu/notas';
import { diasEntre } from '@/lib/liceu/pagina';
import { SITUACOES_DA_DISCIPLINA, type Curso, type Disciplina } from '@/lib/liceu/tipos';
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { useAppStore } from '@/stores/appStore';
import { avaliacoesDe } from './Desempenho';
import { dataCurta, nota } from './comum';
import './pagina-do-curso.css';

const FRASES: Record<Boletim['situacao'], string> = { 'sem-nota': 'Sem nota ainda', 'em-curso': 'Média até aqui', aprovada: 'Na média', recuperacao: 'Em recuperação', abaixo: 'Abaixo da média' };
const TIPOS: Record<string, string> = { prova: 'Prova', trabalho: 'Trabalho', tarefa: 'Tarefa', recuperacao: 'Recuperação' };
const parte = (valor: number, total: number) => `${Math.min(100, Math.max(0, total > 0 ? valor / total * 100 : 0))}%`;
const quando = (dia: string, faltam: number) => faltam < 0 ? `era dia ${dataCurta(dia).slice(0, 5)}` : faltam === 0 ? 'hoje' : faltam === 1 ? 'amanhã' : faltam < 15 ? `em ${faltam} dias` : `dia ${dataCurta(dia).slice(0, 5)}`;

/** Uma casa por disciplina: a média com a marca de passar, as faltas do limite e o que vem primeiro. Tocar abre tudo dela. */
export function CartaoDaDisciplina({ curso, disciplina, aoAbrir }: { curso: Curso; disciplina: Disciplina; aoAbrir: () => void }) {
  const itens = useAppStore(state => state.liceuItens), registros = useAppStore(state => state.liceuRegistros), tarefas = useAppStore(state => state.tasks);
  const regras = regrasDe(curso, disciplina), quadro = boletim(avaliacoesDe(tarefas, disciplina.id), regras), media = quadro.final ?? quadro.media;
  const cursando = disciplina.situacao === 'cursando';
  const { faltas, limite, restam } = faltasDe(itens, registros, curso, disciplina);
  const proximo = cursando ? tarefas.flatMap(task => {
    const dia = task.sourceModule === 'modulo_liceu' && task.sourceRefId === disciplina.id && !task.isCompleted && task.liceu?.nota == null ? operationalDateKey(task.dueDate ?? null) : null;
    return dia ? [{ dia, tipo: TIPOS[task.liceu?.tipo ?? ''] ?? 'Tarefa' }] : [];
  }).sort((a, b) => a.dia.localeCompare(b.dia))[0] : undefined;
  const faltam = proximo ? diasEntre(dailyDateKey(new Date()), proximo.dia) : 0;
  const situacao = SITUACOES_DA_DISCIPLINA.find(item => item.id === disciplina.situacao)?.nome;
  const daMedia = media === null ? 'vazio' : quadro.situacao === 'recuperacao' || quadro.situacao === 'abaixo' || quadro.inalcancavel ? 'alerta' : undefined;
  const dasFaltas = restam === null ? undefined : restam < 0 ? 'alerta' : faltas > 0 && restam <= 1 ? 'atencao' : undefined;
  const textoDasFaltas = limite === null ? faltas ? `${faltas} ${faltas === 1 ? 'falta' : 'faltas'}` : 'Sem faltas'
    : `Faltas: ${faltas} de ${limite}${dasFaltas === 'alerta' ? ', passou do limite' : dasFaltas ? restam === 0 ? ', no limite' : ', resta 1' : ''}`;

  return <li><button type="button" className="liceu-casa" onClick={aoAbrir}>
    <span className="liceu-casa-nome"><strong>{disciplina.nome}</strong><ChevronRight size={16} aria-hidden="true" /></span>
    {!cursando && <small>{[situacao, disciplina.cargaHoraria ? `${disciplina.cargaHoraria} h` : null].filter(Boolean).join(' · ')}</small>}
    {(cursando || media !== null) && <span className="liceu-casa-media" data-tom={daMedia}>
      <b>{media === null ? <span aria-hidden="true">–</span> : nota(media)}</b><small>{FRASES[quadro.situacao]}</small>
      <span className="liceu-regua" aria-hidden="true"><i style={{ inlineSize: parte(media ?? 0, regras.notaMaxima) }} /><b style={{ insetInlineStart: parte(regras.mediaMinima, regras.notaMaxima) }} /></span>
    </span>}
    {cursando && <span className="liceu-casa-faltas" data-tom={dasFaltas}>
      <small>{textoDasFaltas}</small>
      {!!limite && <span className="liceu-regua" aria-hidden="true"><i style={{ inlineSize: parte(faltas, limite) }} /></span>}
    </span>}
    {proximo && <small className="liceu-casa-proximo" data-perto={faltam <= 3 || undefined}>{proximo.tipo} {quando(proximo.dia, faltam)}</small>}
  </button></li>;
}
