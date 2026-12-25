import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { BlocoDaDisciplina, Colar } from '@/components/liceu/BlocoDaDisciplina';
import { CalendarioDoCurso, Historico, RegrasDeAprovacao } from '@/components/liceu/CalendarioDoCurso';
import { ParaRevisar } from '@/components/liceu/Conteudos';
import { Formacao } from '@/components/liceu/Formacao';
import { useDescartarFotos } from '@/components/liceu/Documentos';
import { JanelaDoCurso } from '@/components/liceu/JanelaDoCurso';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { SITUACOES_DA_DISCIPLINA, SITUACOES_DO_CURSO, cursosDe, disciplinasDe, periodoDoCurso, periodosDe, progressoDoCurso, tipoDe, type Curso, type Disciplina, type Periodo } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { useConfirmar } from '@/components/morada/useConfirmar';

/** A página de um curso: períodos, disciplinas, recessos e a conclusão. Níveis sem uso não aparecem. */
export function LiceuCurso() {
  const { cursoId } = useParams();
  const itens = useAppStore(state => state.liceuItens);
  const curso = itens.find((item): item is Curso => item.kind === 'curso' && item.id === cursoId);
  const [editando, setEditando] = useState(false), [mensagem, setMensagem] = useState(''), [pedir, confirmacao] = useConfirmar();
  const navigate = useNavigate();
  const descartarFotos = useDescartarFotos();
  const loja = useAppStore.getState();

  const volta = <nav aria-label="Navegação do Liceu"><Link className="ds-elo" to="/liceu"><ArrowLeft size={16} aria-hidden="true" />Liceu</Link></nav>;
  if (!curso) return <AppLayout><div className="elemental-system liceu">{volta}<p className="liceu-nota">Curso não encontrado.</p></div></AppLayout>;

  const tipo = tipoDe(curso.tipo), progresso = progressoDoCurso(itens, curso), divisao = periodoDoCurso(curso);
  const periodos = periodosDe(itens, curso.id), disciplinas = disciplinasDe(itens, curso.id);
  const unica = disciplinas.length === 1 && disciplinas[0].oculta ? disciplinas[0] : null;
  const soltas = disciplinas.filter(item => !periodos.some(periodo => periodo.id === item.paiId));

  const bloco = (disciplina: Disciplina) => <li key={disciplina.id}><details className="liceu-cartao">
    <summary><strong>{disciplina.nome}</strong><small>{[disciplina.cargaHoraria ? `${disciplina.cargaHoraria} h` : null, SITUACOES_DA_DISCIPLINA.find(item => item.id === disciplina.situacao)?.nome].filter(Boolean).join(' · ')}</small></summary>
    <BlocoDaDisciplina curso={curso} disciplina={disciplina} />
  </details></li>;
  const colar = (periodoId: string | null) => <Colar rotulo="Disciplinas, uma por linha" botao="Adicionar disciplinas" aoColar={linhas => loja.addDisciplinas(curso.id, periodoId, linhas)} />;

  return <AppLayout>
    <div className="elemental-system liceu">
      {volta}
      <header className="ds-topo-guia">
        <h1>{curso.nome}</h1>
        <p>{[tipo.nome, curso.instituicao, SITUACOES_DO_CURSO.find(item => item.id === curso.situacao)?.nome, curso.previsao ? `previsão ${dataCurta(curso.previsao)}` : null].filter(Boolean).join(' · ')}</p>
        {progresso && <><span className="liceu-barra" aria-hidden="true"><i style={{ width: `${progresso.parte}%` }} /></span><p>{progresso.parte}% concluído</p></>}
        {curso.titulo && <p className="liceu-curso-titulo">{curso.situacao === 'concluido' ? `Título: ${curso.titulo}${curso.conclusao ? `, ${dataCurta(curso.conclusao)}` : ''}` : `Vai dar o título de ${curso.titulo}`}</p>}
        {curso.resumoAnterior && <p>Antes do cadastro: {curso.resumoAnterior}</p>}
      </header>
      <div className="liceu-acoes liceu-acoes-centro ds-topo-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando(true)}>Editar</button>
        {curso.situacao === 'concluido'
          ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja.reabrirCurso(curso.id); setMensagem('Curso reaberto.'); }}>Reabrir</button>
          : <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
            titulo: `Concluir ${curso.nome}?`, texto: 'Dá para reabrir depois, mas isso tira o bônus de Terra, e ele não entra de novo.', acao: 'Concluir curso', tipo: 'primario',
            aoConfirmar: () => { const pontos = loja.concluirCurso(curso.id); setMensagem(pontos ? `Curso concluído: +${pontos.toLocaleString('pt-BR')} em Terra.` : 'Curso concluído.'); },
          })}>Concluir curso</button>}
      </div>
      <p className="liceu-nota" role="status">{mensagem}</p>
      <ParaRevisar disciplinas={disciplinas} />

      {unica ? <section className="ds-moldura" aria-labelledby="liceu-aulas-e-tarefas"><h2 id="liceu-aulas-e-tarefas" className="ds-titulo-ornado">Aulas e tarefas</h2><BlocoDaDisciplina curso={curso} disciplina={unica} /></section> : <>
        {periodos.map(periodo => <section key={periodo.id} className="ds-moldura" aria-labelledby={`liceu-periodo-${periodo.id}`}>
          <TituloDoPeriodo periodo={periodo} />
          <ul className="liceu-lista liceu-fios">{disciplinas.filter(item => item.paiId === periodo.id).map(bloco)}</ul>
          <details><summary>Adicionar disciplinas</summary>{colar(periodo.id)}</details>
        </section>)}
        {(soltas.length > 0 || !periodos.length) && <section className="ds-moldura" aria-labelledby="liceu-soltas">
          <h2 id="liceu-soltas" className="ds-titulo-ornado">{periodos.length ? 'Sem período' : 'Disciplinas'}</h2>
          <ul className="liceu-lista liceu-fios">{soltas.map(bloco)}</ul>
          <details open={!disciplinas.length}><summary>Adicionar disciplinas</summary>{colar(null)}</details>
        </section>}
      </>}

      {divisao && <details>
        <summary>Novo período ({divisao.toLowerCase()})</summary>
        <NovoPeriodo curso={curso} exemplo={`${periodos.length + 1}º ${divisao.toLowerCase()}`} />
      </details>}
      {!unica && <Aproveitar curso={curso} />}
      {!unica && !divisao && disciplinas.length === 0 && <p className="liceu-nota">Adicione ao menos uma disciplina para montar a grade.</p>}

      <section className="ds-moldura liceu-fios" aria-labelledby="liceu-do-curso">
        <h2 id="liceu-do-curso" className="ds-titulo-ornado">Do curso</h2>
        <CalendarioDoCurso curso={curso} />
        <RegrasDeAprovacao curso={curso} />
        <Historico curso={curso} />
        <Formacao curso={curso} />
      </section>

      <button type="button" className="ds-elo" onClick={() => pedir({
        titulo: `Apagar ${curso.nome}?`, texto: 'As disciplinas e a grade saem junto. Os pontos já ganhos ficam e os encargos continuam na lista.', acao: 'Apagar o curso',
        aoConfirmar: () => { loja.removerCurso(curso.id); descartarFotos(curso.documentos ?? []); navigate('/liceu'); },
      })}>Apagar o curso</button>
    </div>
    <JanelaDoCurso aberta={editando} curso={curso} aoFechar={() => setEditando(false)} aoSalvar={() => setEditando(false)} />
    {confirmacao}
  </AppLayout>;
}

/** O nome do período, com renomear e apagar. */
function TituloDoPeriodo({ periodo }: { periodo: Periodo }) {
  const [editando, setEditando] = useState(false), [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
  const loja = useAppStore.getState();
  if (editando) return <><h2 id={`liceu-periodo-${periodo.id}`} className="ds-titulo-ornado">{periodo.nome}</h2><form className="liceu-duas" onSubmit={evento => {
    evento.preventDefault();
    const falha = tentar(() => loja.renomearPeriodo(periodo.id, String(new FormData(evento.currentTarget).get('nome'))));
    setErro(falha); if (!falha) setEditando(false);
  }}>
    <label className="liceu-form ds-campo"><span>Nome do período</span><input name="nome" defaultValue={periodo.nome} required maxLength={120} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario">Salvar nome</button>
    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEditando(false)}>Cancelar</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </form></>;
  const datas = (inicio: string, fim: string) => setErro(tentar(() => loja.datasDoPeriodo(periodo.id, inicio, fim)));
  return <><h2 id={`liceu-periodo-${periodo.id}`} className="ds-titulo-ornado">{periodo.nome}</h2>
  <div className="liceu-acoes liceu-acoes-centro">
    <button type="button" className="ds-elo" onClick={() => setEditando(true)}>Renomear</button>
    <button type="button" className="ds-elo" onClick={() => pedir({ titulo: `Apagar ${periodo.nome}?`, texto: 'As disciplinas ficam no curso.', acao: 'Apagar período', aoConfirmar: () => loja.removerPeriodo(periodo.id) })}>Apagar período</button>
    {confirmacao}
  </div>
  <details>
    <summary>{periodo.inicio || periodo.fim ? `De ${periodo.inicio ? dataCurta(periodo.inicio) : '…'} a ${periodo.fim ? dataCurta(periodo.fim) : '…'}` : 'Datas do período'}</summary>
    <div className="liceu-duas">
      <label className="liceu-form ds-campo"><span>Começa</span><CampoDeData rotulo="Começa" value={periodo.inicio ?? ''} onChange={valor => { if (valor !== (periodo.inicio ?? '')) datas(valor, periodo.fim ?? ''); }} /></label>
      <label className="liceu-form ds-campo"><span>Termina</span><CampoDeData rotulo="Termina" value={periodo.fim ?? ''} onChange={valor => { if (valor !== (periodo.fim ?? '')) datas(periodo.inicio ?? '', valor); }} /></label>
    </div>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </details></>;
}

/** Disciplinas concluídas em outros cursos, para trazer a este. Sem nenhuma, não aparece. */
function Aproveitar({ curso }: { curso: Curso }) {
  const itens = useAppStore(state => state.liceuItens);
  const [marcadas, setMarcadas] = useState<string[]>([]), [erro, setErro] = useState('');
  const jaTem = new Set(disciplinasDe(itens, curso.id).map(item => item.aproveitadaDe));
  const grupos = cursosDe(itens).filter(outro => outro.id !== curso.id)
    .map(outro => ({ curso: outro, disciplinas: disciplinasDe(itens, outro.id).filter(item => item.situacao === 'concluida' && !item.oculta && !jaTem.has(item.id)) }))
    .filter(grupo => grupo.disciplinas.length);
  if (!grupos.length) return null;
  return <details>
    <summary>Aproveitar disciplinas de outro curso</summary>
    <form className="liceu-form" onSubmit={evento => {
      evento.preventDefault();
      const falha = tentar(() => useAppStore.getState().aproveitarDisciplinas(curso.id, marcadas));
      setErro(falha); if (!falha) setMarcadas([]);
    }}>
      {grupos.map(grupo => <fieldset key={grupo.curso.id}><legend>{grupo.curso.nome}</legend>
        {grupo.disciplinas.map(item => <div key={item.id} className="liceu-linha"><label>
          <input type="checkbox" checked={marcadas.includes(item.id)} onChange={e => setMarcadas(atual => e.target.checked ? [...atual, item.id] : atual.filter(id => id !== item.id))} />
          <span>{item.nome}</span></label></div>)}
      </fieldset>)}
      <p className="liceu-nota">Entram como concluídas e não pontuam de novo.</p>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="secundario">Aproveitar</button>
    </form>
  </details>;
}

function NovoPeriodo({ curso, exemplo }: { curso: Curso; exemplo: string }) {
  const [erro, setErro] = useState('');
  return <form className="liceu-duas" onSubmit={evento => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const falha = tentar(() => useAppStore.getState().addPeriodo(curso.id, String(new FormData(formulario).get('nome'))));
    setErro(falha); if (!falha) formulario.reset();
  }}>
    <label className="liceu-form ds-campo"><span>Nome</span><input name="nome" required maxLength={120} placeholder={exemplo} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario">Criar período</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </form>;
}

export default LiceuCurso;
