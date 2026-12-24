import { AchievementCompletion } from '@/components/quests/AchievementCompletion';
import { AjustarObra } from '@/components/quests/AjustarObra';
import { ProjectChapters } from '@/components/quests/ProjectChapters';
import { QuestComposer } from '@/components/quests/QuestComposer';
import { QuestRune } from '@/components/quests/QuestRune';
import { Link, useNavigate } from 'react-router-dom';
import { buildQuestTrails, trailHref, type QuestTrail } from '@/components/quests/quest-path';
import '@/components/quests/quests.css';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { MarcaElemento } from '@/components/elemental/blocos';
import { CartaDeTrilha } from '@/components/quests/CartaDeTrilha';
import { CenaConquistas } from '@/components/quests/CenaConquistas';
import { NumeroVivo } from '@/components/quests/NumeroVivo';
import { ProgressoVivo } from '@/components/quests/ProgressoVivo';
import { ResumoConquistas } from '@/components/quests/ResumoConquistas';
import React, { useMemo, useState } from 'react';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { APP_ROUTES } from '@/lib/app-routes';
import { AppLayout } from '@/components/layout';
import { CartaoDeCurso } from '@/components/liceu/CartaoDeCurso';
import { cursosDe } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { getAreaById } from '@/constants';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import type { Project } from '@/types';

const rota = APP_ROUTES.find(r => r.id === 'grandes-obras')!;

export const GrandesObras: React.FC = () => {
  const { projects: storedProjects, tasks, habits, quests, addProject, addMissionToProject } = useAppStore();
  const { projects, trilhas } = useMemo(() => {
    const trails = buildQuestTrails({ projects: storedProjects, tasks, habits, quests });
    const lista = storedProjects.map(p => {
      const trail = trails.find(t => t.kind === 'project' && t.id === p.id)!;
      return { ...p, status: trail.completed ? 'completed' as const : p.status,
        progress: trail.completed ? 100 : trail.total ? Math.round(100 * trail.done / trail.total) : 0 };
    });
    return { projects: lista, trilhas: new Map(trails.filter(t => t.kind === 'project').map(t => [t.id, t])) };
  }, [storedProjects, tasks, habits, quests]);
  const navigate = useNavigate();
  const [selection, setSelection] = useState<string | null>(null);
  const selectedProject = selection ? projects.find(project => project.id === selection) ?? null : null;
  const selectedTrail = useMemo(() => selectedProject
    ? buildQuestTrails({ tasks, habits, quests, projects: [selectedProject] }).find(trail => trail.kind === 'project')
    : undefined, [selectedProject, tasks, habits, quests]);
  const [showDetail, setShowDetail] = useState(false);
  const [showAddMission, setShowAddMission] = useState(false);
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');

  // Liceu (ADR-018): as Grandes Obras só listam os cursos; nenhuma obra é criada para eles.
  const liceuItens = useAppStore(state => state.liceuItens);
  const cursos = cursosDe(liceuItens);
  const activeProjects = projects.filter(p => p.status === 'active');
  const completedProjects = projects.filter(p => p.status === 'completed');
  const archivedProjects = projects.filter(p => p.status === 'archived');

  // Open project detail
  const openProjectDetail = (project: Project) => {
    setSelection(project.id);
    setShowAddMission(false);
    setNewMissionTitle('');
    setShowDetail(true);
  };

  // Add mission to project
  const handleAddMission = () => {
    if (!selectedProject || !newMissionTitle.trim()) return;
    
    addMissionToProject(selectedProject.id, {
      title: newMissionTitle.trim(),
      elementId: selectedProject.elementId,
      areaId: selectedProject.areaId,
    });
    
    setNewMissionTitle('');
    setShowAddMission(false);
  };

  // Create new project
  const handleCreateProject = () => {
    if (!newProjectTitle.trim()) return;
    
    addProject({ title: newProjectTitle.trim() });
    
    setNewProjectTitle('');
    setShowCreateProject(false);
  };

  const vazio = projects.length === 0;
  const media = Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / (projects.length || 1));

  const acoes = (
    <div className="quest-catalog-actions">
      <QuestComposer initialKind="project" triggerLabel="Nova Grande Obra" onCreated={key => navigate(trailHref(key))} />
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setShowCreateProject(true)}>Criar só com nome</button>
    </div>
  );

  return (
    <AppLayout>
      <CapaDeAba capa="grandes_obras" variante="difusa" titulo={rota.label} subtitulo="Fases, jornadas e ações" />
      <CenaConquistas tela="obras" className="quest-catalog">
        <ResumoConquistas total={projects.length} ativas={activeProjects.length} media={media}
          unidade={{ um: 'obra', varios: 'obras', ativa: 'ativa', ativas: 'ativas', construcao: 'catedral em construção' }}
          convite="A catedral espera a primeira pedra. Comece uma Grande Obra."
          acao={vazio ? acoes : undefined} />

        {!vazio && acoes}

        {!vazio && <section className="ds-moldura" aria-labelledby="obras-ativas">
          <h2 id="obras-ativas" className="ds-titulo-ornado">Ativas <small>({activeProjects.length})</small></h2>
          <ProjectList projects={activeProjects} trilhas={trilhas} onSelect={openProjectDetail} />
        </section>}

        {cursos.length > 0 && <section className="liceu ds-moldura" aria-labelledby="obras-cursos">
          <h2 id="obras-cursos" className="ds-titulo-ornado">Cursos do Liceu <small>({cursos.length})</small></h2>
          <ul className="liceu-lista">{cursos.map(curso => <li key={curso.id}><CartaoDeCurso curso={curso} /></li>)}</ul>
        </section>}

        {!vazio && <details className="ds-grupo ds-moldura cq-grupo">
          <summary>
            <span>Selados</span>
            <small>({completedProjects.length})</small>
            <ArcaneIcon name="chevron" size={16} />
          </summary>
          <ProjectList projects={completedProjects} trilhas={trilhas} completed onSelect={openProjectDetail} />
        </details>}

        {!vazio && <details className="ds-grupo ds-moldura cq-grupo">
          <summary>
            <span>Arquivadas</span>
            <small>({archivedProjects.length})</small>
            <ArcaneIcon name="chevron" size={16} />
          </summary>
          <ProjectList projects={archivedProjects} trilhas={trilhas} archived onSelect={openProjectDetail} />
        </details>}

        {/* Detalhe da obra */}
        <Dialog open={showDetail && !!selectedProject} onOpenChange={setShowDetail}>
          <DialogContent className="ds-folha quest-dialog quest-catalog-detail" data-element={selectedProject?.elementId} aria-labelledby="project-detail-title" aria-describedby="project-detail-description">
            {selectedProject && (
              <>
                <DialogHeader>
                  <div className="quest-catalog-rune"><QuestRune element={selectedProject.elementId} size={64} /></div>
                  <DialogTitle id="project-detail-title">{selectedProject.title}</DialogTitle>
                  <DialogDescription id="project-detail-description">Consulte a composição e abra a trilha para continuar.</DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 pt-4 cq-folha-corpo">
                  <Link className="ds-botao w-full" data-tipo="primario" to={trailHref(`project:${selectedProject.id}`)}><ArcaneIcon name="jornada" size={20} />Explorar trilha de quests</Link>
                  {selectedProject.description && <p className="ds-nota">{selectedProject.description}</p>}

                  <div className="ds-meta">
                    <MarcaElemento elemento={selectedProject.elementId} />
                    {selectedProject.areaId && <span>{getAreaById(selectedProject.areaId)?.name}</span>}
                    {selectedProject.dueDate && <span>Até {new Date(selectedProject.dueDate).toLocaleDateString('pt-BR')}</span>}
                  </div>

                  <ProgressoVivo titulo="Progresso registrado da obra" valor={selectedProject.progress} conquista={selectedProject.status === 'completed'} rotulo={`Progresso de ${selectedProject.title}`} />

                  <div className="ds-cifras">
                    <div className="ds-cifra"><NumeroVivo sempre valor={selectedProject.missions.length} /><small>Capítulos</small></div>
                    <div className="ds-cifra"><NumeroVivo sempre valor={selectedProject.quests.length} /><small>Jornadas</small></div>
                    <div className="ds-cifra"><NumeroVivo sempre valor={selectedProject.tasks.length} /><small>Encargos</small></div>
                    <div className="ds-cifra"><NumeroVivo sempre valor={selectedProject.habits.length} /><small>Ciclos</small></div>
                  </div>

                  <section>
                    <div className="ds-secao" data-nivel="2" style={{ marginTop: 0 }}>
                      <h3>Capítulos da obra</h3>
                      <button type="button" className="ds-elo" onClick={() => setShowAddMission(true)}>
                        <ArcaneIcon name="criar" size={14} />
                        Adicionar
                      </button>
                    </div>

                    {showAddMission && (
                      <div className="quest-chapter-create">
                        <label className="ds-campo flex-1">
                          <span className="sr-only">Nome do capítulo</span>
                          <input
                            type="text"
                            value={newMissionTitle}
                            onChange={(e) => setNewMissionTitle(e.target.value)}
                            aria-label="Nome do capítulo"
                            placeholder="Nome do capítulo..."
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleAddMission();
                              if (e.key === 'Escape') setShowAddMission(false);
                            }}
                          />
                        </label>
                        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { setShowAddMission(false); setNewMissionTitle(''); }}>Cancelar</button>
                        <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Adicionar capítulo" disabled={!newMissionTitle.trim()} onClick={handleAddMission}>
                          <ArcaneIcon name="criar" size={18} />
                        </button>
                      </div>
                    )}

                    {selectedTrail && <ProjectChapters trail={selectedTrail} />}
                  </section>

                  {selectedProject.reward && (
                    <div className="grid gap-2">
                      <span className="ds-marca" data-tom="ouro"><ArcaneIcon name="conquista" size={14} />Recompensa</span>
                      <p className="ds-nota">{selectedProject.reward}</p>
                    </div>
                  )}

                  <AchievementCompletion kind="project" id={selectedProject.id} />
                  {selectedTrail && <AjustarObra key={selectedProject.id} obra={selectedProject} trilha={selectedTrail} aoApagar={() => setShowDetail(false)} />}
                </div>
              </>
            )}
            {/* Apagada, a janela ainda leva um instante para sair: sem isto ficaria sem nome. */}
            {!selectedProject && <DialogTitle id="project-detail-title" className="sr-only">Grande Obra apagada</DialogTitle>}
          </DialogContent>
        </Dialog>

        {/* Criar só com nome */}
        <Dialog open={showCreateProject} onOpenChange={setShowCreateProject}>
          <DialogContent className="ds-folha quest-dialog quest-quick-create" aria-labelledby="project-quick-title" aria-describedby="project-quick-description">
            <DialogHeader>
              <DialogTitle id="project-quick-title">Nova Grande Obra</DialogTitle>
              <DialogDescription id="project-quick-description">Comece pelo nome. Você pode organizar as etapas depois.</DialogDescription>
            </DialogHeader>
            <label className="ds-campo my-4">
              <span>Nome da Grande Obra</span>
              <input
                type="text"
                value={newProjectTitle}
                onChange={(e) => setNewProjectTitle(e.target.value)}
                aria-label="Nome da Grande Obra"
                placeholder="Nome da Grande Obra..."
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateProject();
                  if (e.key === 'Escape') setShowCreateProject(false);
                }}
              />
            </label>
            <div className="ds-folha-pe">
              <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setShowCreateProject(false)}>Cancelar</button>
              <button type="button" className="ds-botao" data-tipo="primario" onClick={handleCreateProject} disabled={!newProjectTitle.trim()}>Criar</button>
            </div>
          </DialogContent>
        </Dialog>
      </CenaConquistas>
    </AppLayout>
  );
};

interface ProjectListProps {
  projects: Project[];
  trilhas: Map<string, QuestTrail>;
  completed?: boolean;
  archived?: boolean;
  onSelect: (project: Project) => void;
}

const ProjectList: React.FC<ProjectListProps> = ({ projects, trilhas, completed, archived, onSelect }) => {
  if (projects.length === 0) {
    return (
      <p className="ds-nota">
        {archived
          ? 'Nenhuma obra arquivada. As obras arquivadas aparecem aqui.'
          : completed
            ? 'Nenhuma obra selada ainda. As obras concluídas aparecem aqui.'
            : 'Nenhuma obra em construção. Uma Grande Obra reúne capítulos e jornadas de longo prazo.'}
      </p>
    );
  }

  return (
    <div className="cq-lista">
      {projects.map((project, index) => (
        <ProjectCard key={project.id} project={project} trail={trilhas.get(project.id)} ordem={index} completed={completed} archived={archived} onClick={() => onSelect(project)} />
      ))}
    </div>
  );
};

interface ProjectCardProps {
  project: Project;
  trail?: QuestTrail;
  completed?: boolean;
  archived?: boolean;
  ordem?: number;
  onClick?: () => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, trail, completed, archived, ordem, onClick }) => (
  <CartaDeTrilha tipo="obra" title={project.title} element={project.elementId} done={trail?.done ?? 0} total={trail?.total ?? 0}
    proxima={trail?.next?.title} capitulo={project.missions.length > 1 ? trail?.next?.chapter : undefined}
    selada={completed} arquivada={archived} ordem={ordem} href={trailHref(`project:${project.id}`)} onDetalhes={() => onClick?.()} />
);
