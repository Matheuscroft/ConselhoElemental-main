import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { areaHref } from '@/components/elemental/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RecurrenceEditor, resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { AppLayout } from '@/components/layout';
import { AulasDoDia } from '@/components/liceu/AulasDoDia';
import { Estante } from '@/components/liceu/Estante';
import { SemanaDeEstudo } from '@/components/liceu/SemanaDeEstudo';
import { EstudarAgora } from '@/components/liceu/EstudarAgora';
import { EstudoDoDia } from '@/components/liceu/EstudoDoDia';
import { ParaRevisar } from '@/components/liceu/Conteudos';
import { NovoCurso } from '@/components/liceu/NovoCurso';
import { CabecaDoDia, ConviteDoLiceu, ProximasAvaliacoes, Titulos } from '@/components/liceu/Inicio';
import { tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { AREA_ESTUDOS, cursosDe, disciplinasDe, type SituacaoDoCurso, type TipoDeCurso } from '@/lib/liceu/tipos';
import { CICLO_DE_ESTUDO, cicloDoLiceu } from '@/stores/app/liceu';
import { useAppStore } from '@/stores/appStore';
import type { RecurrenceConfig, RecurrenceType } from '@/types';
import './liceu.css';

/**
 * Cursos e estudos (ADR-018): o dia (aulas, avaliações, revisão e estudo), os cursos em andamento com a trilha dos
 * períodos e a formação, com os títulos dos cursos já feitos. Sem curso, os tipos para começar.
 */
export function Liceu() {
  const itens = useAppStore(state => state.liceuItens), habits = useAppStore(state => state.habits);
  const [novo, setNovo] = useState<{ tipo?: TipoDeCurso; situacao?: SituacaoDoCurso } | null>(null), [plano, setPlano] = useState(false);
  const navigate = useNavigate(), { key } = useLocation(), [params, setParams] = useSearchParams();
  const hoje = new Date(), cursos = cursosDe(itens);
  const emAndamento = cursos.filter(curso => curso.situacao === 'cursando' || curso.situacao === 'pretendo')
    .sort((a, b) => (a.situacao === b.situacao ? 0 : a.situacao === 'cursando' ? -1 : 1) || a.nome.localeCompare(b.nome));
  const parados = cursos.filter(curso => curso.situacao === 'trancado' || curso.situacao === 'interrompido');
  const cursando = cursos.some(curso => curso.situacao === 'cursando');
  const ativos = emAndamento.length + parados.length > 0;
  const estudo = cicloDoLiceu(habits, CICLO_DE_ESTUDO);
  const noPlano = !!estudo && !(estudo.recurrenceConfig.until && estudo.recurrenceConfig.until < dailyDateKey(hoje));

  return <AppLayout>
    <div className="elemental-system liceu">
      <nav aria-label="Navegação do Liceu"><Link className="ds-elo" to={areaHref('ar', AREA_ESTUDOS)}><ArrowLeft size={16} aria-hidden="true" />Estudos</Link></nav>
      <header className="ds-topo-guia">
        <h1>Liceu</h1>
        <p>Cursos, escola, faculdade e pós: as aulas, as provas e o seu estudo.</p>
      </header>
      {ativos && <div className="liceu-acoes liceu-acoes-centro ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setNovo({})}><Plus size={16} aria-hidden="true" />Novo curso</button></div>}

      <section className="ds-moldura" aria-labelledby="liceu-cursos"><h2 id="liceu-cursos" className="ds-titulo-ornado">Seus cursos</h2>
        <Estante cursos={[...emAndamento, ...parados]} aoNovo={() => setNovo({})} />
      </section>

      {!ativos && <ConviteDoLiceu aoEscolher={tipo => setNovo({ tipo })} />}
      {cursando && <section className="ds-moldura" aria-labelledby="liceu-aulas"><h2 id="liceu-aulas" className="ds-titulo-ornado">Aulas de hoje</h2>
        <CabecaDoDia />
        <AulasDoDia date={hoje} />
      </section>}
      <ProximasAvaliacoes />
      <ParaRevisar disciplinas={cursos.filter(curso => curso.situacao === 'cursando').flatMap(curso => disciplinasDe(itens, curso.id))} />
      {cursando && <section className="ds-moldura" aria-labelledby="liceu-estudo"><h2 id="liceu-estudo" className="ds-titulo-ornado">Sessão de estudo</h2>
        <EstudarAgora pedido={params.get('estudar') ? { chave: key } : null} aoFechar={() => { if (params.get('estudar')) setParams({}, { replace: true, preventScrollReset: true }); }} />
        <EstudoDoDia date={hoje} />
        <SemanaDeEstudo />
        <div className="liceu-acoes">
          <small>{noPlano ? `${resumoDaAgenda({ type: estudo.recurrenceType, config: estudo.recurrenceConfig })} · ${estudo.plannedTimeMinutes} min` : 'Sem dias marcados: o estudo não é cobrado em nenhum dia.'}</small>
          <button type="button" className="ds-elo" onClick={() => setPlano(true)}>{noPlano ? 'Mudar os dias' : 'Escolher os dias de estudo'}</button>
          {noPlano && <button type="button" className="ds-elo" onClick={() => useAppStore.getState().planejarEstudo(null)}>Tirar dos Ciclos</button>}
        </div>
      </section>}

      <Titulos aoCadastrarFeito={() => setNovo({ situacao: 'concluido' })} />
    </div>

    <NovoCurso aberta={!!novo} inicial={novo ?? undefined} aoFechar={() => setNovo(null)} aoSalvar={id => { setNovo(null); navigate(`/liceu/${id}`); }} />
    <Dialog open={plano} onOpenChange={setPlano}>
      <DialogContent className="elemental-system liceu liceu-janela ds-folha">
        <DialogHeader><DialogTitle>Dias de estudo</DialogTitle><DialogDescription>Um ciclo só para todos os cursos.</DialogDescription></DialogHeader>
        {plano && <Plano inicial={noPlano ? { type: estudo.recurrenceType, config: estudo.recurrenceConfig, minutos: estudo.plannedTimeMinutes } : undefined} aoSalvar={() => setPlano(false)} />}
      </DialogContent>
    </Dialog>
  </AppLayout>;
}

function Plano({ inicial, aoSalvar }: { inicial?: { type: RecurrenceType; config: RecurrenceConfig; minutos: number }; aoSalvar: () => void }) {
  const [agenda, setAgenda] = useState<{ type: RecurrenceType; config: RecurrenceConfig }>(inicial ?? { type: 'WEEKLY', config: { daysOfWeek: [1, 2, 3, 4, 5] } });
  const [minutos, setMinutos] = useState(String(inicial?.minutos ?? 60)), [erro, setErro] = useState('');
  return <form className="liceu-form" onSubmit={evento => {
    evento.preventDefault();
    const falha = tentar(() => useAppStore.getState().planejarEstudo({ recurrenceType: agenda.type, recurrenceConfig: agenda.config, minutos: Number(minutos) }));
    if (falha) setErro(falha); else aoSalvar();
  }}>
    <RecurrenceEditor value={agenda} onChange={setAgenda} />
    <label className="ds-campo"><span>Minutos por dia</span><input type="number" inputMode="numeric" min={1} max={600} value={minutos} onChange={e => setMinutos(e.target.value)} /></label>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
  </form>;
}

export default Liceu;
