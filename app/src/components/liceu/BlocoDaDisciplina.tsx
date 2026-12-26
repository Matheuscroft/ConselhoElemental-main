import { useState } from 'react';
import { Trash2 } from 'lucide-react';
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
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { Adicionar } from './Adicionar';
import { Campo, type Falha } from './Campo';
import { Bibliografia } from './Formacao';
import { Fichas } from './Titulo';
import { useConfirmar } from '@/components/morada/useConfirmar';
import './carteirinha.css';

const ELEMENTOS = { ar: 'Ar', terra: 'Terra', agua: 'Água', fogo: 'Fogo' } as const;

/** Tudo de uma disciplina: primeiro a grade, as provas e as notas; os dados dela ficam no fim, recolhidos. */
export function BlocoDaDisciplina({ curso, disciplina }: { curso: Curso; disciplina: Disciplina }) {
  const itens = useAppStore(state => state.liceuItens), tarefas = useAppStore(state => state.tasks);
  const idiomas = useAppStore(state => state.idiomas), habits = useAppStore(state => state.habits);
  const [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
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
    {arte && <small>As aulas dessa disciplina pagam aqui, 70% em Fogo › {arte.nome} e 30% em Estudos. O estudo e a prática se registram em <Link className="ds-elo" to={`/atelie/${arte.id}`}>{arte.nome}</Link>, que paga uma vez só. Nesta semana: {tempo(minutosDaSemana(sessoesDaArte, arte.id))}.</small>}
    {idioma && <small>O estudo de {idioma.nome} se registra em <Link className="ds-elo" to={`/idiomas/${idioma.id}`}>Idiomas</Link>, que paga uma vez só. Nesta semana: {tempo(minutosNaSemana(habits, idioma.id))}.</small>}

    <details open={!licoes.length}>
      <summary>Grade ({horarios.filter(item => !item.ate).length})</summary>
      <div className="liceu-form">
        {horarios.map(horario => editado === horario.id && !horario.ate
          ? <div key={horario.id} className="liceu-novo" role="group" aria-label="Editar o horário"><FormDeHorario inicial={horario} aoCancelar={() => setEditado('')}
            aoSalvar={([entrada]) => { const falha = tentar(() => loja.updateHorario(horario.id, entrada)); if (!falha) setEditado(''); return falha; }} /></div>
          : <div key={horario.id} className="liceu-linha">
            <span>{DIAS[horario.diaDaSemana]} · {horario.inicio}–{horario.fim}{horario.sala ? ` · ${horario.sala}` : ''}{horario.ate ? ` · até ${dataCurta(horario.ate)}` : ''}</span>
            {!horario.ate && <span className="liceu-acoes">
              <button type="button" className="ds-elo" onClick={() => setEditado(horario.id)}>Editar</button>
              <button type="button" className="ds-elo" onClick={() => rodar(() => loja.removerHorario(horario.id))}>Tirar</button>
            </span>}
          </div>)}
        {!horarios.some(item => item.id === editado && !item.ate) && <Adicionar rotulo="Adicionar aulas na grade">{fechar => <FormDeHorario
          aoSalvar={entradas => { const falha = tentar(() => entradas.forEach(entrada => loja.addHorario(disciplina.id, entrada))); if (!falha) fechar(); return falha; }} />}</Adicionar>}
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
        <Adicionar rotulo="Adicionar prova ou tarefa">{fechar => <FormDeEncargo disciplinaId={disciplina.id} aoCriar={fechar} />}</Adicionar>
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
        <Adicionar rotulo="Adicionar videoaulas">{fechar => <Colar rotulo="Aulas, uma por linha" botao="Adicionar aulas" aoColar={linhas => { loja.addLicoes(disciplina.id, linhas); fechar(); }} />}</Adicionar>
      </div>
    </details>}
    <details>
      <summary>{disciplina.oculta ? 'Área, situação e esforço' : 'Nome, área e situação'}</summary>
      <div className="liceu-duas">
        {!disciplina.oculta && <label className="liceu-inteira ds-campo"><span>Nome</span><input key={disciplina.nome} defaultValue={disciplina.nome} maxLength={120}
          onBlur={e => { const campo = e.target; if (campo.value.trim() === disciplina.nome) return; const falha = tentar(() => loja.updateDisciplina(disciplina.id, { nome: campo.value })); setErro(falha); if (falha) campo.value = disciplina.nome; }} /></label>}
        {!disciplina.oculta && periodos.length > 0 && <label className="ds-campo"><span>Período</span><Seletor rotulo="Período" value={periodos.some(item => item.id === disciplina.paiId) ? disciplina.paiId : curso.id}
          onChange={valor => rodar(() => loja.updateDisciplina(disciplina.id, { paiId: valor }))}
          opcoes={[{ valor: curso.id, rotulo: 'Sem período' }, ...periodos.map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>}
        <label className="liceu-inteira ds-campo"><span>Área do tema</span><Seletor rotulo="Área do tema" value={disciplina.areaTema} onChange={valor => rodar(() => loja.updateDisciplina(disciplina.id, { areaTema: valor }))}
          opcoes={AREAS_WITH_SUBAREAS.filter(area => !area.parentId).map(area => ({ valor: area.id, rotulo: area.name, detalhe: ELEMENTOS[area.elementId] }))} /></label>
        <label className="ds-campo"><span>Situação</span><Seletor rotulo="Situação" value={disciplina.situacao} onChange={valor => rodar(() => loja.updateDisciplina(disciplina.id, { situacao: valor as SituacaoDaDisciplina }))}
          opcoes={SITUACOES_DA_DISCIPLINA.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
        <label className="ds-campo"><span>Esforço da aula</span><Seletor rotulo="Esforço da aula" value={disciplina.esforco ? String(disciplina.esforco) : ''} onChange={valor => rodar(() => loja.updateDisciplina(disciplina.id, { esforco: valor ? Number(valor) as Esforco : undefined }))}
          opcoes={[{ valor: '', rotulo: 'O do curso' }, ...ESFORCOS.map((rotulo, i) => ({ valor: String(i + 1), rotulo }))]} /></label>
        {artes.length > 0 && !disciplina.idiomaId && <label className="ds-campo"><span>Ligar a uma arte do Ateliê</span><Seletor rotulo="Ligar a uma arte do Ateliê" value={arte ? disciplina.arteId ?? '' : ''} onChange={valor => rodar(() => loja.updateDisciplina(disciplina.id, { arteId: valor || undefined }))}
          opcoes={[{ valor: '', rotulo: 'Sem ligação' }, ...artes.map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>}
        {curso.tipo === 'idiomas' && idiomas.length > 0 && <label className="ds-campo"><span>Ligar a Idiomas</span><Seletor rotulo="Ligar a Idiomas" value={disciplina.idiomaId ?? ''} onChange={valor => rodar(() => loja.updateDisciplina(disciplina.id, { idiomaId: valor || undefined }))}
          opcoes={[{ valor: '', rotulo: 'Sem ligação' }, ...idiomas.map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>}
      </div>
    </details>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {!disciplina.oculta && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar ${disciplina.nome}?`, texto: 'As aulas já marcadas continuam valendo.', acao: 'Apagar a disciplina', aoConfirmar: () => loja.removerDisciplina(disciplina.id) })}><Trash2 size={16} aria-hidden="true" />Apagar a disciplina</button>}
    {confirmacao}
  </div>;
}

type EntradaDeHorario = { diaDaSemana: number; inicio: string; fim: string; sala: string };
const lista = (nomes: string[]) => nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0] ?? '';

/** Um horário da grade. Novo, aceita vários dias de uma vez: cada dia marcado vira um horário. `aoSalvar` devolve o erro, ou vazio. */
function FormDeHorario({ inicial, aoSalvar, aoCancelar }: { inicial?: Horario; aoSalvar: (entradas: EntradaDeHorario[]) => string; aoCancelar?: () => void }) {
  const [dias, setDias] = useState<number[]>(inicial ? [inicial.diaDaSemana] : []);
  const [inicio, setInicio] = useState(inicial?.inicio ?? ''), [fim, setFim] = useState(inicial?.fim ?? ''), [sala, setSala] = useState(inicial?.sala ?? '');
  const [falha, setFalha] = useState<Falha | null>(null);
  const escolhidos = [...dias].sort((a, b) => a - b);
  const salvar = () => {
    if (!dias.length) return setFalha({ campo: 'dias', mensagem: 'Marque pelo menos um dia.' });
    if (!inicio || !fim) return setFalha({ campo: 'horas', mensagem: 'Escolha a hora de começo e de fim.' });
    if (inicio === fim) return setFalha({ campo: 'horas', mensagem: 'O fim está igual ao começo.' });
    const erro = aoSalvar(escolhidos.map(diaDaSemana => ({ diaDaSemana, inicio, fim, sala })));
    setFalha(erro ? { campo: 'horas', mensagem: erro } : null);
  };
  return <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    <Campo nome="dias" falha={falha}>{() => <div className="ds-campo liceu-campo"><span>{inicial ? 'Dia' : 'Dias (marque todos)'}</span>
      <div className="liceu-dias" role="group" aria-label={inicial ? 'Dia da aula' : 'Dias da aula'}>{DIAS.map((dia, i) => <button key={dia} type="button" aria-label={dia} aria-pressed={dias.includes(i)}
        onClick={() => { setFalha(null); setDias(atuais => inicial ? [i] : atuais.includes(i) ? atuais.filter(outro => outro !== i) : [...atuais, i]); }}>{dia.slice(0, 3)}</button>)}</div></div>}</Campo>
    <Campo nome="horas" falha={falha}>{() => <div className="liceu-horas">
      <div className="ds-campo liceu-campo"><span>Começa</span><CarrosselDeHora rotulo="Começa" value={inicio} onChange={valor => { setInicio(valor); setFalha(null); }} /></div>
      <div className="ds-campo liceu-campo"><span>Termina</span><CarrosselDeHora rotulo="Termina" value={fim} onChange={valor => { setFim(valor); setFalha(null); }} /></div>
    </div>}</Campo>
    <label className="ds-campo"><span>Sala (opcional)</span><input value={sala} onChange={e => setSala(e.target.value)} maxLength={60} autoComplete="off" /></label>
    {!inicial && <p className="liceu-nota" role="status">{dias.length > 0 && inicio && fim ? `${lista(escolhidos.map((dia, i) => i ? DIAS[dia].toLowerCase() : DIAS[dia]))}, das ${inicio} às ${fim}.` : ''}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">{inicial ? 'Salvar horário' : dias.length > 1 ? `Adicionar ${dias.length} aulas` : 'Adicionar aula'}</button>
    {aoCancelar && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button>}
  </form>;
}

const TIPOS_DE_ENCARGO: { id: TipoDeEncargo; nome: string; exemplo: string }[] = [
  { id: 'prova', nome: 'Prova', exemplo: 'Prova 1' }, { id: 'trabalho', nome: 'Trabalho', exemplo: 'Seminário em grupo' },
  { id: 'tarefa', nome: 'Tarefa de casa', exemplo: 'Resumo do capítulo 3' }, { id: 'recuperacao', nome: 'Recuperação', exemplo: 'Prova de recuperação' },
];

function FormDeEncargo({ disciplinaId, aoCriar }: { disciplinaId: string; aoCriar: () => void }) {
  const [tipo, setTipo] = useState<TipoDeEncargo>('prova'), [titulo, setTitulo] = useState(''), [data, setData] = useState('');
  const [falha, setFalha] = useState<Falha | null>(null);
  return <form className="liceu-form" noValidate onSubmit={evento => {
    evento.preventDefault();
    if (!titulo.trim()) return setFalha({ campo: 'titulo', mensagem: 'Escreva o que é.' });
    const erro = tentar(() => useAppStore.getState().addEncargoDoLiceu(disciplinaId, { tipo, titulo, dia: data || undefined }));
    if (erro) setFalha({ campo: 'titulo', mensagem: erro }); else aoCriar();
  }}>
    <div className="ds-campo"><span>Tipo</span><Fichas rotulo="Tipo" valor={tipo} aoEscolher={setTipo} opcoes={TIPOS_DE_ENCARGO} /></div>
    <Campo nome="titulo" falha={falha}>{marca => <label className="ds-campo"><span>O quê</span><input value={titulo} onChange={e => { setTitulo(e.target.value); setFalha(null); }} maxLength={120} autoComplete="off"
      placeholder={`Ex.: ${TIPOS_DE_ENCARGO.find(item => item.id === tipo)?.exemplo}`} {...marca} /></label>}</Campo>
    <label className="ds-campo"><span>Data (opcional)</span><CampoDeData rotulo="Data" value={data} onChange={setData} /></label>
    <button type="submit" className="ds-botao" data-tipo="primario">Adicionar</button>
  </form>;
}

/** Uma caixa para digitar ou colar uma lista, uma por linha. */
export function Colar({ rotulo, botao, aoColar }: { rotulo: string; botao: string; aoColar: (linhas: string[]) => unknown }) {
  const [texto, setTexto] = useState(''), [erro, setErro] = useState('');
  return <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => aoColar(texto.split('\n'))); setErro(falha); if (!falha) setTexto(''); }}>
    <label className="ds-campo"><span>{rotulo}</span><textarea value={texto} onChange={e => setTexto(e.target.value)} /></label>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="secundario">{botao}</button>
  </form>;
}
