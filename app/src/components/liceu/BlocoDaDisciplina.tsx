import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import { SITUACOES_DA_DISCIPLINA, horariosDe, periodosDe, type Curso, type Disciplina, type Esforco, type Horario, type Licao, type SituacaoDaDisciplina } from '@/lib/liceu/tipos';
import type { TipoDeEncargo } from '@/lib/liceu/registros';
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { minutosDaSemana } from '@/components/atelie/CartaoDaArte';
import { minutosNaSemana } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import { DIAS, dataCurta, tempo, tentar } from './comum';
import { ESFORCOS } from './JanelaDoCurso';
import { Desempenho, NotaDoEncargo } from './Desempenho';
import { Anotacoes, Conteudos } from './Conteudos';
import { Bibliografia } from './Formacao';

const ELEMENTOS = { ar: 'Ar', terra: 'Terra', agua: 'Água', fogo: 'Fogo' } as const;

/** Tudo de uma disciplina: área do tema, grade, provas e tarefas e, nos cursos em vídeo, a lista de aulas. */
export function BlocoDaDisciplina({ curso, disciplina }: { curso: Curso; disciplina: Disciplina }) {
  const itens = useAppStore(state => state.liceuItens), tarefas = useAppStore(state => state.tasks);
  const idiomas = useAppStore(state => state.idiomas), habits = useAppStore(state => state.habits);
  const [erro, setErro] = useState('');
  const rodar = (acao: () => unknown) => setErro(tentar(acao));
  const loja = useAppStore.getState();
  const horarios = horariosDe(itens, disciplina.id), periodos = periodosDe(itens, curso.id);
  const [editado, setEditado] = useState('');
  const licoes = itens.filter((item): item is Licao => item.kind === 'licao' && item.paiId === disciplina.id).sort((a, b) => a.ordem - b.ordem);
  const quando = (task: (typeof tarefas)[number]) => operationalDateKey(task.dueDate ?? null) ?? '9999';
  // Por data; sem data, no fim.
  const encargos = tarefas.filter(task => task.sourceModule === 'modulo_liceu' && task.sourceRefId === disciplina.id)
    .sort((a, b) => quando(a).localeCompare(quando(b)) || a.title.localeCompare(b.title));
  const proxima = licoes.find(item => !item.assistidaEm);
  const idioma = idiomas.find(item => item.id === disciplina.idiomaId);
  const artes = useAppStore(state => state.atelieItens).filter(item => item.kind === 'arte');
  const arte = artes.find(item => item.id === disciplina.arteId);
  const sessoesDaArte = useAppStore(state => state.atelieRegistros);

  return <div className="liceu-form">
    <div className="liceu-duas">
      {!disciplina.oculta && <label>Nome<input key={disciplina.nome} defaultValue={disciplina.nome} maxLength={120}
        onBlur={e => { const campo = e.target; if (campo.value.trim() === disciplina.nome) return; const falha = tentar(() => loja.updateDisciplina(disciplina.id, { nome: campo.value })); setErro(falha); if (falha) campo.value = disciplina.nome; }} /></label>}
      {!disciplina.oculta && periodos.length > 0 && <label>Período<select value={periodos.some(item => item.id === disciplina.paiId) ? disciplina.paiId : curso.id}
        onChange={e => rodar(() => loja.updateDisciplina(disciplina.id, { paiId: e.target.value }))}>
        <option value={curso.id}>Sem período</option>
        {periodos.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
      </select></label>}
      <label>Área do tema<select value={disciplina.areaTema} onChange={e => rodar(() => loja.updateDisciplina(disciplina.id, { areaTema: e.target.value }))}>
        {AREAS_WITH_SUBAREAS.filter(area => !area.parentId).map(area => <option key={area.id} value={area.id}>{area.name} ({ELEMENTOS[area.elementId]})</option>)}
      </select></label>
      <label>Situação<select value={disciplina.situacao} onChange={e => rodar(() => loja.updateDisciplina(disciplina.id, { situacao: e.target.value as SituacaoDaDisciplina }))}>
        {SITUACOES_DA_DISCIPLINA.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
      </select></label>
      <label>Esforço da aula<select value={disciplina.esforco ?? ''} onChange={e => rodar(() => loja.updateDisciplina(disciplina.id, { esforco: e.target.value ? Number(e.target.value) as Esforco : undefined }))}>
        <option value="">O do curso</option>
        {ESFORCOS.map((rotulo, i) => <option key={rotulo} value={i + 1}>{rotulo}</option>)}
      </select></label>
      {artes.length > 0 && !disciplina.idiomaId && <label>Ligar a uma arte do Ateliê<select value={arte ? disciplina.arteId : ''} onChange={e => rodar(() => loja.updateDisciplina(disciplina.id, { arteId: e.target.value || undefined }))}>
        <option value="">Sem ligação</option>
        {artes.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
      </select></label>}
      {curso.tipo === 'idiomas' && idiomas.length > 0 && <label>Ligar a Idiomas<select value={disciplina.idiomaId ?? ''} onChange={e => rodar(() => loja.updateDisciplina(disciplina.id, { idiomaId: e.target.value || undefined }))}>
        <option value="">Sem ligação</option>
        {idiomas.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
      </select></label>}
    </div>
    {arte && <small>As aulas dessa disciplina pagam aqui, 70% em Fogo › {arte.nome} e 30% em Estudos. O estudo e a prática se registram em <Link className="ds-elo" to={`/atelie/${arte.id}`}>{arte.nome}</Link>, que paga uma vez só. Nesta semana: {tempo(minutosDaSemana(sessoesDaArte, arte.id))}.</small>}
    {idioma && <small>O estudo de {idioma.nome} se registra em <Link className="ds-elo" to={`/idiomas/${idioma.id}`}>Idiomas</Link>, que paga uma vez só. Nesta semana: {tempo(minutosNaSemana(habits, idioma.id))}.</small>}

    <details open={horarios.length === 0 && !licoes.length}>
      <summary>Grade ({horarios.filter(item => !item.ate).length})</summary>
      <div className="liceu-form">
        {horarios.map(horario => editado === horario.id && !horario.ate
          ? <FormDeHorario key={horario.id} inicial={horario} botao="Salvar horário" aoCancelar={() => setEditado('')}
            aoSalvar={entrada => { const falha = tentar(() => loja.updateHorario(horario.id, entrada)); setErro(falha); if (!falha) setEditado(''); }} />
          : <div key={horario.id} className="liceu-linha">
            <span>{DIAS[horario.diaDaSemana]} · {horario.inicio}–{horario.fim}{horario.sala ? ` · ${horario.sala}` : ''}{horario.ate ? ` · até ${dataCurta(horario.ate)}` : ''}</span>
            {!horario.ate && <span className="liceu-acoes">
              <button type="button" className="ds-elo" onClick={() => setEditado(horario.id)}>Editar</button>
              <button type="button" className="ds-elo" onClick={() => rodar(() => loja.removerHorario(horario.id))}>Tirar</button>
            </span>}
          </div>)}
        {!horarios.some(item => item.id === editado && !item.ate) && <FormDeHorario botao="Pôr na grade" aoSalvar={entrada => rodar(() => loja.addHorario(disciplina.id, entrada))} />}
      </div>
    </details>

    <details open={encargos.some(task => !task.isCompleted)}>
      <summary>Provas, trabalhos e tarefas ({encargos.filter(task => !task.isCompleted).length})</summary>
      <div className="liceu-form">
        {encargos.map(task => { const dia = operationalDateKey(task.dueDate ?? null); return <div key={task.id}>
          <div className="liceu-linha">
            <label><input type="checkbox" checked={task.isCompleted} onChange={() => rodar(() => task.isCompleted ? loja.uncompleteTask(task.id) : loja.completeTask(task.id))} />
              <span>{task.title}{dia ? ` · ${dataCurta(dia)}` : ''}</span></label>
          </div>
          {task.liceu && <NotaDoEncargo task={task} comEtapa={curso.tipo === 'escola'} aoErro={setErro} />}
        </div>; })}
        <form className="liceu-duas" onSubmit={evento => {
          evento.preventDefault();
          const formulario = evento.currentTarget, dados = new FormData(formulario);
          const falha = tentar(() => loja.addEncargoDoLiceu(disciplina.id, { tipo: String(dados.get('tipo')) as TipoDeEncargo, titulo: String(dados.get('titulo')), dia: String(dados.get('data')) || undefined }));
          setErro(falha); if (!falha) formulario.reset();
        }}>
          <label>O quê<input name="titulo" required maxLength={120} placeholder="Prova 1, resumo do cap. 3…" /></label>
          <label>Tipo<select name="tipo" defaultValue="prova"><option value="prova">Prova</option><option value="trabalho">Trabalho</option><option value="tarefa">Tarefa de casa</option><option value="recuperacao">Recuperação</option></select></label>
          <label>Data<input name="data" type="date" /></label>
          <button type="submit" className="ds-botao" data-tipo="secundario">Criar encargo</button>
        </form>
      </div>
    </details>

    <Desempenho curso={curso} disciplina={disciplina} />
    <Conteudos disciplina={disciplina} />
    <Anotacoes disciplina={disciplina} />
    <Bibliografia disciplina={disciplina} />

    {(curso.tipo === 'video' || curso.modalidade === 'gravado' || licoes.length > 0) && <details open={!!proxima}>
      <summary>Videoaulas ({licoes.filter(item => item.assistidaEm).length} de {licoes.length})</summary>
      <div className="liceu-form">
        {proxima && <p className="liceu-nota">Próxima aula: <strong>{proxima.titulo}</strong>. O que pontua é o tempo registrado na sessão de estudo.</p>}
        {licoes.map(licao => <div key={licao.id} className="liceu-linha">
          <label><input type="checkbox" checked={!!licao.assistidaEm} onChange={e => loja.marcarLicao(licao.id, e.target.checked)} /><span>{licao.titulo}</span></label>
          <button type="button" className="ds-elo" aria-label={`Apagar ${licao.titulo}`} onClick={() => loja.removerLicao(licao.id)}>Apagar</button>
        </div>)}
        <Colar rotulo="Aulas, uma por linha" botao="Adicionar aulas" aoColar={linhas => loja.addLicoes(disciplina.id, linhas)} />
      </div>
    </details>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {!disciplina.oculta && <button type="button" className="ds-elo" onClick={() => { if (window.confirm(`Apagar ${disciplina.nome}? As aulas já marcadas continuam valendo.`)) loja.removerDisciplina(disciplina.id); }}>Apagar a disciplina</button>}
  </div>;
}

function FormDeHorario({ inicial, botao, aoSalvar, aoCancelar }: {
  inicial?: Horario; botao: string; aoSalvar: (entrada: { diaDaSemana: number; inicio: string; fim: string; sala: string }) => void; aoCancelar?: () => void;
}) {
  return <form className="liceu-duas" onSubmit={evento => {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    aoSalvar({ diaDaSemana: Number(dados.get('dia')), inicio: String(dados.get('inicio')), fim: String(dados.get('fim')), sala: String(dados.get('sala')) });
  }}>
    <label>Dia<select name="dia" defaultValue={inicial?.diaDaSemana ?? 1}>{DIAS.map((dia, i) => <option key={dia} value={i}>{dia}</option>)}</select></label>
    <label>Começa<input name="inicio" type="time" defaultValue={inicial?.inicio} required /></label>
    <label>Termina<input name="fim" type="time" defaultValue={inicial?.fim} required /></label>
    <label>Sala<input name="sala" defaultValue={inicial?.sala} maxLength={60} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario">{botao}</button>
    {aoCancelar && <button type="button" className="ds-elo" onClick={aoCancelar}>Cancelar</button>}
  </form>;
}

/** Uma caixa para digitar ou colar uma lista, uma por linha. */
export function Colar({ rotulo, botao, aoColar }: { rotulo: string; botao: string; aoColar: (linhas: string[]) => unknown }) {
  const [texto, setTexto] = useState(''), [erro, setErro] = useState('');
  return <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => aoColar(texto.split('\n'))); setErro(falha); if (!falha) setTexto(''); }}>
    <label>{rotulo}<textarea value={texto} onChange={e => setTexto(e.target.value)} /></label>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="secundario">{botao}</button>
  </form>;
}
