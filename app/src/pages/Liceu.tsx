import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Plus } from 'lucide-react';
import { areaHref } from '@/components/elemental/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RecurrenceEditor, resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { AppLayout } from '@/components/layout';
import { AulasDoDia } from '@/components/liceu/AulasDoDia';
import { CartaoDeCurso } from '@/components/liceu/CartaoDeCurso';
import { EstudoDoDia } from '@/components/liceu/EstudoDoDia';
import { ParaRevisar } from '@/components/liceu/Conteudos';
import { JanelaDoCurso } from '@/components/liceu/JanelaDoCurso';
import { tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { AREA_ESTUDOS, cursosDe, disciplinasDe } from '@/lib/liceu/tipos';
import { CICLO_DE_ESTUDO, cicloDoLiceu } from '@/stores/app/liceu';
import { useAppStore } from '@/stores/appStore';
import type { RecurrenceConfig, RecurrenceType } from '@/types';
import './liceu.css';

/** Cursos e estudos (ADR-018): as aulas de hoje, a sessão de estudo e os cursos. */
export function Liceu() {
  const itens = useAppStore(state => state.liceuItens), habits = useAppStore(state => state.habits);
  const [novo, setNovo] = useState(false), [plano, setPlano] = useState(false);
  const navigate = useNavigate();
  const hoje = new Date(), cursos = cursosDe(itens);
  const estudo = cicloDoLiceu(habits, CICLO_DE_ESTUDO);
  const noPlano = !!estudo && !(estudo.recurrenceConfig.until && estudo.recurrenceConfig.until < dailyDateKey(hoje));

  return <AppLayout>
    <div className="elemental-system liceu">
      <nav aria-label="Navegação do Liceu"><Link className="ds-elo" to={areaHref('ar', AREA_ESTUDOS)}><ArrowLeft size={16} aria-hidden="true" />Estudos</Link></nav>
      <header className="ds-topo-guia">
        <h1>Liceu</h1>
        <p>Cursos, escola, faculdade e pós: as aulas, as provas e o seu estudo.</p>
      </header>
      {cursos.length > 0 && <div className="liceu-acoes liceu-acoes-centro ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Novo curso</button></div>}

      {cursos.length > 0 && <>
        <section className="ds-moldura" aria-labelledby="liceu-aulas"><h2 id="liceu-aulas" className="ds-titulo-ornado">Aulas de hoje</h2>
          <AulasDoDia date={hoje} />
        </section>
        <ParaRevisar disciplinas={cursos.filter(curso => curso.situacao === 'cursando').flatMap(curso => disciplinasDe(itens, curso.id))} />
        <section className="ds-moldura" aria-labelledby="liceu-estudo"><h2 id="liceu-estudo" className="ds-titulo-ornado">Sessão de estudo</h2>
        <EstudoDoDia date={hoje} />
        <div className="liceu-acoes">
          <small>{noPlano ? `${resumoDaAgenda({ type: estudo.recurrenceType, config: estudo.recurrenceConfig })} · ${estudo.plannedTimeMinutes} min` : 'Sem dias marcados: o estudo não é cobrado em nenhum dia.'}</small>
          <button type="button" className="ds-elo" onClick={() => setPlano(true)}>{noPlano ? 'Mudar os dias' : 'Escolher os dias de estudo'}</button>
          {noPlano && <button type="button" className="ds-elo" onClick={() => useAppStore.getState().planejarEstudo(null)}>Tirar dos Ciclos</button>}
        </div>
        </section>
      </>}

      <section className="ds-moldura" aria-labelledby="liceu-cursos"><h2 id="liceu-cursos" className="ds-titulo-ornado">Seus cursos</h2>
        {cursos.length ? <ul className="liceu-lista">{cursos.map(curso => <li key={curso.id}><CartaoDeCurso curso={curso} /></li>)}</ul>
          : <div className="ds-convite">
            <i className="ds-convite-medalhao" aria-hidden="true"><GraduationCap size={28} /></i>
            <p>Nenhum curso ainda.</p>
            <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setNovo(true)}>Novo curso</button>
          </div>}
      </section>
    </div>

    <JanelaDoCurso aberta={novo} aoFechar={() => setNovo(false)} aoSalvar={id => { setNovo(false); navigate(`/liceu/${id}`); }} />
    <Dialog open={plano} onOpenChange={setPlano}>
      <DialogContent className="elemental-system liceu liceu-janela">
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
