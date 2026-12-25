import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, PencilLine, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppLayout } from '@/components/layout';
import { BlocoDaDisciplina, Colar } from '@/components/liceu/BlocoDaDisciplina';
import { CalendarioDoCurso, Historico, RegrasDeAprovacao } from '@/components/liceu/CalendarioDoCurso';
import { CartaoDaDisciplina } from '@/components/liceu/CartaoDaDisciplina';
import { ParaRevisar } from '@/components/liceu/Conteudos';
import { EstudarAgora } from '@/components/liceu/EstudarAgora';
import { Formacao } from '@/components/liceu/Formacao';
import { GradeDaSemana } from '@/components/liceu/GradeDaSemana';
import { useDescartarFotos } from '@/components/liceu/Documentos';
import { JanelaDoCurso } from '@/components/liceu/JanelaDoCurso';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/ui/Folha';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { pluralDaDivisao, trilhaDoCurso } from '@/lib/liceu/estrutura';
import { disciplinasDeEstudo, periodoEmFoco, tempoDoPeriodo } from '@/lib/liceu/pagina';
import { SITUACOES_DA_DISCIPLINA, SITUACOES_DO_CURSO, cursosDe, disciplinasDe, periodoDoCurso, periodosDe, progressoDoCurso, tipoDe, type Curso, type Disciplina, type Periodo } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { useConfirmar } from '@/components/morada/useConfirmar';

/**
 * A página de um curso, do que importa hoje para o que se mexe pouco: onde a pessoa está, estudar, a semana, as disciplinas
 * do período atual e, recolhidos, os outros períodos e os ajustes. Tocar numa disciplina abre tudo dela numa folha. Níveis
 * sem uso não aparecem.
 */
export function LiceuCurso() {
  const { cursoId } = useParams();
  const itens = useAppStore(state => state.liceuItens);
  const curso = itens.find((item): item is Curso => item.kind === 'curso' && item.id === cursoId);
  const [editando, setEditando] = useState(false), [estudar, setEstudar] = useState<{ chave: string; disciplinaId: string } | null>(null), [pedir, confirmacao] = useConfirmar();
  const navigate = useNavigate(), { key } = useLocation(), [params, setParams] = useSearchParams();
  const descartarFotos = useDescartarFotos();
  const loja = useAppStore.getState();

  const volta = <nav aria-label="Navegação do Liceu"><Link className="ds-elo" to="/liceu"><ArrowLeft size={16} aria-hidden="true" />Liceu</Link></nav>;
  if (!curso) return <AppLayout><div className="elemental-system liceu">{volta}<p className="liceu-nota">Curso não encontrado.</p></div></AppLayout>;

  const tipo = tipoDe(curso.tipo), progresso = progressoDoCurso(itens, curso), divisao = periodoDoCurso(curso), hoje = dailyDateKey(new Date());
  const periodos = periodosDe(itens, curso.id), disciplinas = disciplinasDe(itens, curso.id), concluido = curso.situacao === 'concluido';
  const unica = disciplinas.length === 1 && disciplinas[0].oculta ? disciplinas[0] : null;
  const soltas = disciplinas.filter(item => !periodos.some(periodo => periodo.id === item.paiId));
  const trilha = trilhaDoCurso(itens, curso, hoje), emFoco = concluido ? null : periodoEmFoco(trilha, hoje), outros = trilha.filter(item => item.periodo.id !== emFoco?.id);
  const plural = pluralDaDivisao(divisao ?? 'Período');

  const mudar = (chave: string, valor: string | null) => {
    const novos = new URLSearchParams(params);
    if (valor) novos.set(chave, valor); else novos.delete(chave);
    setParams(novos, { replace: true, preventScrollReset: true });
  };
  const abrir = (disciplinaId: string) => mudar('disciplina', disciplinaId);
  const aberta = unica ? undefined : disciplinas.find(item => item.id === params.get('disciplina'));
  const temEstudo = !!aberta && disciplinasDeEstudo(itens, curso.id).some(grupo => grupo.disciplinas.some(item => item.id === aberta.id));

  const casas = (lista: readonly Disciplina[]) => lista.length > 0 && <ul className="liceu-casas">{lista.map(item => <CartaoDaDisciplina key={item.id} curso={curso} disciplina={item} aoAbrir={() => abrir(item.id)} />)}</ul>;
  const colar = (periodoId: string | null) => <Colar rotulo="Disciplinas, uma por linha" botao="Adicionar disciplinas" aoColar={linhas => loja.addDisciplinas(curso.id, periodoId, linhas)} />;
  const doPeriodo = (periodo: Periodo) => {
    const delas = disciplinas.filter(item => item.paiId === periodo.id);
    return <>
      {casas(delas)}
      <details open={!delas.length && periodo.id === emFoco?.id}><summary>Adicionar disciplinas</summary>{colar(periodo.id)}</details>
      <details><summary>Nome e datas</summary><AjustesDoPeriodo periodo={periodo} /></details>
    </>;
  };
  const resumo = [
    curso.titulo && !concluido ? `Vai dar o título de ${curso.titulo}.` : null,
    curso.previsao && !concluido ? `Termina em ${dataCurta(curso.previsao)}.` : null,
    trilha.length && progresso && !concluido ? `${progresso.parte}% concluído.` : null,
    curso.resumoAnterior ? `Antes do cadastro: ${curso.resumoAnterior}` : null,
  ].filter(Boolean).join(' ');

  return <AppLayout>
    <div className="elemental-system liceu">
      {volta}
      <header className="ds-topo-guia">
        <h1>{curso.nome}</h1>
        <p>{[tipo.nome, curso.instituicao, curso.situacao === 'cursando' ? null : SITUACOES_DO_CURSO.find(item => item.id === curso.situacao)?.nome].filter(Boolean).join(' · ')}</p>
        {trilha.length > 0 && <div className="liceu-onde">
          <ol className="liceu-trilha liceu-trilha-fina" aria-hidden="true">{trilha.map(item => <li key={item.periodo.id} data-estado={item.situacao} />)}</ol>
          {emFoco && <strong>{trilha.findIndex(item => item.periodo.id === emFoco.id) + 1}º de {trilha.length} {plural}</strong>}
          {emFoco && tempoDoPeriodo(emFoco, hoje) && <small>{tempoDoPeriodo(emFoco, hoje)}</small>}
        </div>}
        {!trilha.length && progresso && <><span className="liceu-barra" aria-hidden="true"><i style={{ width: `${progresso.parte}%` }} /></span><p>{progresso.parte}% concluído</p></>}
        {curso.titulo && concluido && <p className="liceu-curso-titulo">Título: {curso.titulo}{curso.conclusao ? `, ${dataCurta(curso.conclusao)}` : ''}</p>}
      </header>
      <EstudarAgora cursoId={curso.id} pedido={estudar ?? (params.get('estudar') ? { chave: key } : null)} aoFechar={() => { setEstudar(null); if (params.get('estudar')) mudar('estudar', null); }} />
      <GradeDaSemana curso={curso} aoAbrir={unica ? undefined : abrir} />
      <ParaRevisar disciplinas={disciplinas} />

      {unica ? <section className="ds-moldura" aria-labelledby="liceu-aulas-e-tarefas"><h2 id="liceu-aulas-e-tarefas" className="ds-titulo-ornado">Aulas e tarefas</h2><BlocoDaDisciplina curso={curso} disciplina={unica} /></section> : <>
        {emFoco && <section className="ds-moldura" aria-labelledby="liceu-em-foco"><h2 id="liceu-em-foco" className="ds-titulo-ornado">{emFoco.nome}</h2>{doPeriodo(emFoco)}</section>}
        {(soltas.length > 0 || !periodos.length) && <section className="ds-moldura" aria-labelledby="liceu-soltas">
          <h2 id="liceu-soltas" className="ds-titulo-ornado">{periodos.length ? 'Sem período' : 'Disciplinas'}</h2>
          {!divisao && !disciplinas.length && <p className="liceu-nota">Adicione ao menos uma disciplina para montar a grade.</p>}
          {casas(soltas)}
          <details open={!disciplinas.length}><summary>Adicionar disciplinas</summary>{colar(null)}</details>
        </section>}
        {(outros.length > 0 || divisao) && <section className="ds-moldura liceu-fios" aria-labelledby="liceu-outros">
          <h2 id="liceu-outros" className="ds-titulo-ornado">{emFoco ? `Mais ${plural}` : plural}</h2>
          {outros.map(({ periodo, situacao }) => {
            const quantas = disciplinas.filter(item => item.paiId === periodo.id).length;
            return <details key={periodo.id} className="liceu-periodo">
              <summary><strong>{periodo.nome}</strong><small>{[quantas ? `${quantas} ${quantas === 1 ? 'disciplina' : 'disciplinas'}` : 'sem disciplinas', situacao === 'feito' ? 'feito' : null].filter(Boolean).join(' · ')}</small></summary>
              {doPeriodo(periodo)}
            </details>;
          })}
          {divisao && <details><summary>Adicionar {divisao.toLowerCase()}</summary><NovoPeriodo curso={curso} exemplo={`${periodos.length + 1}º ${divisao.toLowerCase()}`} /></details>}
          <Aproveitar curso={curso} />
        </section>}
        {!outros.length && !divisao && <Aproveitar curso={curso} />}
      </>}

      <section className="ds-moldura liceu-fios" aria-labelledby="liceu-do-curso">
        <h2 id="liceu-do-curso" className="ds-titulo-ornado">Do curso</h2>
        {resumo && <p className="liceu-nota">{resumo}</p>}
        <CalendarioDoCurso curso={curso} />
        <RegrasDeAprovacao curso={curso} />
        <Historico curso={curso} />
        <Formacao curso={curso} />
        <div className="liceu-acoes liceu-acoes-centro liceu-fim">
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando(true)}><PencilLine size={16} aria-hidden="true" />Editar o curso</button>
          {concluido
            ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja.reabrirCurso(curso.id); toast('Curso reaberto.'); }}>Reabrir</button>
            : <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
              titulo: `Concluir ${curso.nome}?`, texto: 'Dá para reabrir depois, mas isso tira o bônus de Terra, e ele não entra de novo.', acao: 'Concluir curso', tipo: 'primario',
              aoConfirmar: () => { const pontos = loja.concluirCurso(curso.id); toast(pontos ? `Curso concluído: +${pontos.toLocaleString('pt-BR')} em Terra.` : 'Curso concluído.'); },
            })}>Concluir curso</button>}
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
            titulo: `Apagar ${curso.nome}?`, texto: 'As disciplinas e a grade saem junto. Os pontos já ganhos ficam e os encargos continuam na lista.', acao: 'Apagar o curso',
            aoConfirmar: () => { loja.removerCurso(curso.id); descartarFotos(curso.documentos ?? []); navigate('/liceu'); },
          })}><Trash2 size={16} aria-hidden="true" />Apagar o curso</button>
        </div>
      </section>
    </div>
    {aberta && <Folha titulo={aberta.nome} aoFechar={() => mudar('disciplina', null)}
      descricao={[periodos.find(item => item.id === aberta.paiId)?.nome, SITUACOES_DA_DISCIPLINA.find(item => item.id === aberta.situacao)?.nome, aberta.cargaHoraria ? `${aberta.cargaHoraria} h` : null].filter(Boolean).join(' · ')}>
      <div className="liceu liceu-aberta">
        {temEstudo && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { mudar('disciplina', null); setEstudar({ chave: `${aberta.id}:${Date.now()}`, disciplinaId: aberta.id }); }}><Play size={16} aria-hidden="true" />Estudar esta disciplina</button>}
        <BlocoDaDisciplina curso={curso} disciplina={aberta} />
      </div>
    </Folha>}
    <JanelaDoCurso aberta={editando} curso={curso} aoFechar={() => setEditando(false)} aoSalvar={() => setEditando(false)} />
    {confirmacao}
  </AppLayout>;
}

/** O nome e as datas de um período, e apagar. */
function AjustesDoPeriodo({ periodo }: { periodo: Periodo }) {
  const [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
  const loja = useAppStore.getState();
  const datas = (inicio: string, fim: string) => setErro(tentar(() => loja.datasDoPeriodo(periodo.id, inicio, fim)));
  return <div className="liceu-form">
    <label className="ds-campo"><span>Nome</span><input key={periodo.nome} defaultValue={periodo.nome} maxLength={120} onBlur={evento => {
      const campo = evento.target;
      if (campo.value.trim() === periodo.nome) return;
      const falha = tentar(() => loja.renomearPeriodo(periodo.id, campo.value));
      setErro(falha); if (falha) campo.value = periodo.nome;
    }} /></label>
    <div className="liceu-duas">
      <label className="ds-campo"><span>Começa</span><CampoDeData rotulo="Começa" value={periodo.inicio ?? ''} onChange={valor => { if (valor !== (periodo.inicio ?? '')) datas(valor, periodo.fim ?? ''); }} /></label>
      <label className="ds-campo"><span>Termina</span><CampoDeData rotulo="Termina" value={periodo.fim ?? ''} onChange={valor => { if (valor !== (periodo.fim ?? '')) datas(periodo.inicio ?? '', valor); }} /></label>
    </div>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="button" className="ds-elo" onClick={() => pedir({ titulo: `Apagar ${periodo.nome}?`, texto: 'As disciplinas ficam no curso.', acao: 'Apagar período', aoConfirmar: () => loja.removerPeriodo(periodo.id) })}>Apagar {periodo.nome}</button>
    {confirmacao}
  </div>;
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
