import { Link } from 'react-router-dom';
import { GraduationCap, Plus } from 'lucide-react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { aulasDoDia } from '@/lib/liceu/grade';
import { TIPOS, cursosDe, tipoDe, type Curso, type Disciplina, type TipoDeCurso } from '@/lib/liceu/tipos';
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { useAppStore } from '@/stores/appStore';
import { dataCurta, tempo } from './comum';
import { ICONES_DO_TIPO } from './icones';
import '@/pages/liceu.css';

const TIPOS_DE_ENCARGO: Record<string, string> = { prova: 'Prova', trabalho: 'Trabalho', tarefa: 'Tarefa', recuperacao: 'Recuperação' };
const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const diasEntre = (de: string, ate: string) => Math.round((new Date(`${ate}T12:00:00`).getTime() - new Date(`${de}T12:00:00`).getTime()) / 86400000);

/** O resumo do dia sobre a lista de aulas: "Sábado: 3 aulas, 2h 30min". Sem aula, a lista já diz. */
export function CabecaDoDia() {
  const itens = useAppStore(state => state.liceuItens);
  const hoje = new Date(), dia = dailyDateKey(hoje);
  const aulas = aulasDoDia(itens, dia).filter(aula => dia >= aula.curso.cadastro);
  if (!aulas.length) return null;
  const minutos = aulas.reduce((soma, aula) => soma + aula.minutos, 0);
  const nome = DIAS_DA_SEMANA[hoje.getDay()];
  return <p className="liceu-dia"><strong>{nome[0].toUpperCase()}{nome.slice(1)}</strong><small>{aulas.length} {aulas.length === 1 ? 'aula' : 'aulas'}, {tempo(minutos)}</small></p>;
}

/** Provas, trabalhos e tarefas abertos dos cursos, do mais próximo ao mais distante; os atrasados primeiro. */
export function ProximasAvaliacoes() {
  const tarefas = useAppStore(state => state.tasks), itens = useAppStore(state => state.liceuItens);
  const hoje = dailyDateKey(new Date());
  const porId = new Map(itens.map(item => [item.id, item]));
  const abertas = tarefas.flatMap(task => {
    const dia = operationalDateKey(task.dueDate ?? null);
    const disciplina = porId.get(task.sourceRefId ?? '');
    if (task.sourceModule !== 'modulo_liceu' || task.isCompleted || !dia || disciplina?.kind !== 'disciplina') return [];
    const curso = porId.get(disciplina.cursoId);
    return [{ task, dia, disciplina, curso: curso?.kind === 'curso' ? curso : undefined }];
  }).sort((a, b) => a.dia.localeCompare(b.dia)).slice(0, 8);
  if (!abertas.length) return null;
  const quando = (dia: string) => {
    const faltam = diasEntre(hoje, dia);
    return faltam < 0 ? `atrasada há ${-faltam} ${faltam === -1 ? 'dia' : 'dias'}` : faltam === 0 ? 'hoje' : faltam === 1 ? 'amanhã' : faltam < 7 ? `em ${faltam} dias` : dataCurta(dia).slice(0, 5);
  };
  return <section className="ds-moldura" aria-labelledby="liceu-avaliacoes">
    <h2 id="liceu-avaliacoes" className="ds-titulo-ornado">Próximas avaliações</h2>
    <ul className="liceu-avaliacoes">{abertas.map(({ task, dia, disciplina, curso }) => {
      const faltam = diasEntre(hoje, dia);
      return <li key={task.id}><Link to={curso ? `/liceu/${curso.id}${disciplina.oculta ? '' : `?disciplina=${encodeURIComponent(disciplina.id)}`}` : '/liceu'} data-urgencia={faltam < 0 ? 'atrasada' : faltam <= 3 ? 'perto' : 'longe'}>
        <small className="liceu-quando">{quando(dia)}</small>
        <strong>{semDisciplina(task.title, disciplina)}</strong>
        <small>{[TIPOS_DE_ENCARGO[task.liceu?.tipo ?? ''], nomeDaDisciplina(disciplina, curso), task.liceu?.peso ? `peso ${task.liceu.peso}` : null].filter(Boolean).join(', ')}</small>
      </Link></li>;
    })}</ul>
  </section>;
}
// O encargo guarda "Prova 1 · Geopolítica"; no cartão a disciplina já vem embaixo.
const semDisciplina = (titulo: string, disciplina: Disciplina) => titulo.endsWith(` · ${disciplina.nome}`) ? titulo.slice(0, -` · ${disciplina.nome}`.length) : titulo;
const nomeDaDisciplina = (disciplina: Disciplina, curso?: Curso) => disciplina.oculta ? curso?.nome : disciplina.nome;

/** Os títulos dos cursos concluídos, como diplomas na parede. */
export function Titulos({ aoCadastrarFeito }: { aoCadastrarFeito: () => void }) {
  const itens = useAppStore(state => state.liceuItens);
  const feitos = cursosDe(itens).filter(curso => curso.situacao === 'concluido')
    .sort((a, b) => (b.conclusao ?? b.cadastro).localeCompare(a.conclusao ?? a.cadastro));
  return <section className="ds-moldura" aria-labelledby="liceu-titulos">
    <h2 id="liceu-titulos" className="ds-titulo-ornado">Sua formação</h2>
    {!feitos.length && <p className="liceu-nota">Os títulos dos cursos que você concluiu ficam aqui: técnico, graduação, pós, idiomas.</p>}
    {feitos.length > 0 && <ul className="liceu-titulos">{feitos.map(curso => <li key={curso.id}><Link to={`/liceu/${curso.id}`} className="liceu-selo">
      <span>{curso.titulo || curso.nome}</span>
      <small>{[curso.titulo ? null : tipoDe(curso.tipo).nome, curso.instituicao, curso.conclusao?.slice(0, 4)].filter(Boolean).join(', ')}</small>
    </Link></li>)}</ul>}
    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCadastrarFeito}><Plus size={16} aria-hidden="true" />{feitos.length ? 'Outro curso que você já fez' : 'Cadastrar curso já feito'}</button>
  </section>;
}

/** Sem curso nenhum: os tipos para tocar, cada um abre o cadastro já no tipo. */
export function ConviteDoLiceu({ aoEscolher }: { aoEscolher: (tipo: TipoDeCurso) => void }) {
  return <section className="ds-moldura" aria-labelledby="liceu-convite">
    <div className="ds-convite liceu-convite">
      <i className="ds-convite-medalhao" aria-hidden="true"><GraduationCap size={28} /></i>
      <h2 id="liceu-convite">Qual curso você está fazendo?</h2>
      <p>Escolha o tipo. Cada um já vem com o formato dele: semestres, anos, módulos ou aulas em vídeo.</p>
    </div>
    <ul className="ds-fichas liceu-tipos">{TIPOS.map(item => {
      const Icone = ICONES_DO_TIPO[item.id];
      return <li key={item.id}><button type="button" onClick={() => aoEscolher(item.id)}><Icone size={22} aria-hidden="true" /><strong>{item.nome}</strong><small>{item.dica}</small></button></li>;
    })}</ul>
  </section>;
}
