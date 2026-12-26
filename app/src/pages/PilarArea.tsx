import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { useNavegarComTransicao } from '@/components/motion/TransicaoDePagina';
import { ArrowUpRight, Plus, Search, Trash2 } from 'lucide-react';
import { DomainAreaNavigator } from '@/components/domains/DomainNavigation';
import { focusDomainSection } from '@/components/domains/navigation';
import { PILARES_HOME, areaHref, elementReturnHref, parseElement } from '@/components/elemental/navigation';
import { TrilhaPilares } from '@/components/pilares/TrilhaPilares';
import { subareasDaArea } from '@/lib/areas/subareas';
import { AppLayout } from '@/components/layout';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { DomainShowcase, DomainEmpty } from '@/components/domains/DomainPresentation';
import { useAppStore } from '@/stores/appStore';
import { AREAS, ELEMENTS } from '@/constants';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CenaDominios } from '@/components/dominios/CenaDominios';
import { SigiloSubarea } from '@/components/dominios/SigiloSubarea';
import '@/styles/elemental-design-system.css';
import '@/components/domains/domains.css';
import '@/components/dominios/dominios-uau.css';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';

/** Pilares › element › area: the area's summary and its subareas. Only module subareas open a page of their own. */
export function PilarArea() {
  const { elementId, areaId } = useParams<{ elementId: string; areaId: string }>();
  return <AppLayout><DomainWorkspace key={areaId} elementId={elementId} areaId={areaId} /></AppLayout>;
}

function DomainWorkspace({ elementId, areaId }: { elementId?: string; areaId?: string }) {
  const {
    tasks,
    habits,
    customAreas,
    customSubareas,
    addCustomSubarea,
    removeCustomSubarea,
  } = useAppStore();

  const location = useLocation();
  const navegar = useNavegarComTransicao();
  // Only the element's own filters come back from router state; elementReturnHref rebuilds them from known fields.
  const returnSearch = typeof location.state?.elementoBusca === 'string' ? location.state.elementoBusca : '';
  useEffect(() => {
    const frame = requestAnimationFrame(() => focusDomainSection('domain-detail-start'));
    return () => cancelAnimationFrame(frame);
  }, [areaId]);

  const createButtonRef = useRef<HTMLButtonElement>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSubareaName, setNewSubareaName] = useState('');
  const [formError, setFormError] = useState('');

  const [search, setSearch] = useState('');
  const [removeId, setRemoveId] = useState<string | null>(null);

  const allAreas = useMemo(() => [...AREAS, ...customAreas], [customAreas]);
  const area = allAreas.find((item) => item.id === areaId);

  const subareas = useMemo(() => (area ? subareasDaArea(area, allAreas, customSubareas) : []), [allAreas, area, customSubareas]);

  // Every subarea belongs to everyone (Matheus, 01/12/2026): nothing is linked or unlinked.
  const visibleSubareas = subareas;

  const resetCreateForm = () => {
    setNewSubareaName('');
    setFormError('');
  };

  const handleCreateSubarea = () => {
    if (!area) return;

    const trimmedName = newSubareaName.trim();
    if (!trimmedName) {
      setFormError('Informe o nome da subárea.');
      return;
    }

    const alreadyExists = subareas.some(
      (subarea) => subarea.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) {
      setFormError('Já existe uma subárea com esse nome.');
      return;
    }

    addCustomSubarea(area.id, trimmedName, area.elementId, area.color);
    resetCreateForm();
    setShowCreateModal(false);
    setSearch('');
  };


  const urlElement = parseElement(elementId);
  if (!area) return <CenaDominios tela="detalhe"><DomainEmpty title="Área não encontrada"><p>Essa área não existe ou foi removida.</p><Link className="ds-botao" data-tipo="secundario" to={urlElement ? elementReturnHref(urlElement, returnSearch) : PILARES_HOME}>{urlElement ? `Voltar para ${ELEMENTS[urlElement].name}` : 'Voltar para Pilares'}</Link></DomainEmpty></CenaDominios>;
  // One address per area: an old or mistyped element in the URL moves to the area's own element.
  if (urlElement !== area.elementId) return <Navigate to={areaHref(area.elementId, area.id)} replace />;

  const element = ELEMENTS[area.elementId];
  const areaTaskCount = tasks.filter((task) => task.areaId === area.id).length;
  const areaHabitCount = habits.filter((habit) => habit.areaId === area.id).length;

  const searchedSubareas = visibleSubareas.filter(subarea => subarea.name.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')));
  const removal = subareas.find(subarea => subarea.id === removeId && subarea.isCustom);
  return <CenaDominios tela="detalhe">
    <div id="domain-detail-start" tabIndex={-1} className="domains-back"><TrilhaPilares elemento={area.elementId} area={area.name} busca={returnSearch} /></div>
    <DomainShowcase area={area} taskCount={areaTaskCount} habitCount={areaHabitCount} subareaCount={subareas.length} />
    <DomainAreaNavigator areas={allAreas} current={area} returnSearch={returnSearch} onSelect={id => { const target = allAreas.find(item => item.id === id); if (target) navegar(areaHref(target.elementId, target.id), { state: target.elementId === area.elementId ? { elementoBusca: returnSearch } : undefined }); }} />
    <section className="domains-library ds-moldura" aria-labelledby="domain-subareas-heading"><h2 id="domain-subareas-heading" className="ds-titulo-ornado" tabIndex={-1}>Subáreas</h2><p className="domains-help">Todas estão disponíveis; crie as suas quando precisar.</p>
      <div className="domains-acoes" data-curto=""><button type="button" ref={createButtonRef} className="ds-botao" data-tipo="secundario" onClick={() => { resetCreateForm(); setShowCreateModal(true); }}><Plus size={18} aria-hidden="true" />Nova subárea</button></div>
      <div className="domains-toolbar"><div className="domains-search ds-campo"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Buscar subárea" placeholder="Buscar subárea…" value={search} onChange={event => setSearch(event.target.value)} /></div></div>
      {search && <div className="domain-filter-summary"><span>Busca: {search}</span><button type="button" onClick={() => setSearch('')}>Limpar busca</button></div>}
      <p className="domains-result" role="status">{searchedSubareas.length} {searchedSubareas.length === 1 ? 'subárea encontrada' : 'subáreas encontradas'}</p>
      <div className="domains-subarea-grid">{searchedSubareas.map((subarea, position) => {
        const isYogaSubarea = subarea.id === 'sub-saude-yoga';
        const isCalisteniaSubarea = subarea.id === 'sub-saude-calistenia';
        const isHidratacaoSubarea = subarea.id === 'sub-nutricao-hidratacao' || subarea.id === 'sub-fonte-beber';
        const isBoticaSubarea = ['sub-saude-fisica-medicamentos', 'sub-nutricao-suplementacao', 'sub-saude-fisica-pele'].includes(subarea.id);
        const isLivrosSubarea = subarea.id === 'sub-leitura-livros';
        const isIdiomasSubarea = subarea.id === 'sub-comunicacao-idiomas';
        const isOraculoSubarea = subarea.id === 'sub-espiritualidade-autoconhecimento';
        const isChakrasSubarea = subarea.id === 'sub-espiritualidade-meditacao';
        const isMareSubarea = subarea.id === 'sub-emocoes-humor';
        const isOficioSubarea = subarea.id === 'sub-profissao-oficio';
        const isRepousoSubarea = subarea.id === 'sub-sono-rotina';
        const isCaldeiraoSubarea = subarea.id === 'sub-nutricao-alimentacao-saudavel';
        const isArcadiaSubarea = subarea.id.startsWith('sub-lazer-');
        const isLacosSubarea = subarea.id.startsWith('sub-relacionamentos-') || subarea.id.startsWith('sub-familia-');
        // Enfermaria (ADR-020): check-ups, exames, saúde bucal, visão, coluna e hormonal. A Botica segue com remédios e pele.
        const isEnfermariaSubarea = ['sub-saude-fisica-checkup', 'sub-saude-fisica-exames', 'sub-saude-fisica-bucal', 'sub-saude-fisica-visao', 'sub-saude-fisica-coluna', 'sub-saude-fisica-hormonal'].includes(subarea.id);
        // Ateliê (ADR-022): as artes do ateliê; Produção de conteúdo fica fora.
        const isAtelieSubarea = subarea.id.startsWith('sub-arte-') && subarea.id !== 'sub-arte-conteudo';
        // Morada (ADR-026): a limpeza e a manutenção da casa; Organização, Reforma e Decoração seguem só como áreas.
        const isMoradaSubarea = subarea.id === 'sub-casa-limpeza' || subarea.id === 'sub-casa-manutencao' || subarea.id === 'sub-veiculos-manutencao';
        // Jardim (ADR-029): as plantas.
        const isJardimSubarea = subarea.id === 'sub-casa-jardinagem';
        // Bestiário (ADR-030): os bichos; as outras subáreas de Família seguem no Laços.
        const isBestiarioSubarea = subarea.id === 'sub-familia-animal-estimacao';
        // Altar (ADR-031): oração, ritual, magia e estudo espiritual; Meditação segue nos Chakras e Autoconhecimento, no Oráculo.
        const isAltarSubarea = ['sub-espiritualidade-oracao', 'sub-espiritualidade-ritual', 'sub-espiritualidade-magia', 'sub-espiritualidade-estudo'].includes(subarea.id);
        // Sopro (ADR-039): os exercícios e a pausa; Voz e som segue só como subárea.
        const isSoproSubarea = subarea.id === 'sub-respiracao-exercicios' || subarea.id === 'sub-respiracao-pausa';
        // Espelho (ADR-024): o cuidado pessoal; Roupas e estilo abre no guarda-roupa.
        const isEspelhoSubarea = subarea.parentId === 'area-cuidado-pessoal';
        // Listas (ADR-028): a página não é de nenhuma área; Compras recebe só o encargo "Fazer compras" e leva até ela.
        const isListasSubarea = subarea.id === 'sub-logistica-compras';
        // Comunidade (ADR-019): as ações de voluntariado, numa página do Laços.
        const isComunidadeSubarea = subarea.id === 'sub-comunidade-voluntariado';
        // Carreira (ADR-034): a trajetória, as metas, as vagas e os contatos; a jornada segue no Ofício.
        const carreiraPath = subarea.parentId === 'area-carreira' ? ({ 'sub-carreira-networking': '/carreira?aba=contatos', 'sub-carreira-promocao': '/carreira?aba=vagas', 'sub-carreira-desenvolvimento': '/carreira', 'sub-carreira-desempenho': '/carreira?aba=metas' } as Record<string, string>)[subarea.id] : undefined;
        // Negócio próprio (ADR-035): a área toda abre no módulo.
        const negocioPath = subarea.parentId === 'area-empreendedorismo' ? ({ 'sub-empreendedorismo-produto': '/negocio?aba=servicos', 'sub-empreendedorismo-vendas': '/negocio', 'sub-empreendedorismo-marketing': '/negocio?aba=clientes', 'sub-empreendedorismo-estrategia': '/negocio?aba=metas', 'sub-empreendedorismo-lancamentos': '/negocio?aba=metas' } as Record<string, string>)[subarea.id] : undefined;
        // Meu diário (ADR-036).
        const isDiarioSubarea = subarea.id === 'sub-desenvolvimento-journaling';
        const dedicatedPath = isDiarioSubarea ? '/diario' : negocioPath ? negocioPath : carreiraPath ? carreiraPath : isComunidadeSubarea ? '/lacos/comunidade' : isListasSubarea ? '/listas' : isSoproSubarea ? '/sopro' : isAltarSubarea ? '/altar' : isBestiarioSubarea ? '/bestiario' : isJardimSubarea ? '/jardim' : isArcadiaSubarea ? '/arcadia' : isEspelhoSubarea ? (subarea.id === 'sub-cuidado-roupas-estilo' ? '/espelho?aba=guarda-roupa' : '/espelho') : isMoradaSubarea ? '/morada' : subarea.id === 'sub-saude-fisica-bucal' ? '/enfermaria/boca' : isEnfermariaSubarea ? '/enfermaria' : isLacosSubarea ? '/lacos' : isAtelieSubarea ? '/atelie' : isOraculoSubarea ? '/oraculo' : isChakrasSubarea ? '/chakras' : isCaldeiraoSubarea ? '/caldeirao' : isRepousoSubarea ? '/repouso' : isOficioSubarea ? '/oficio' : isMareSubarea ? '/mare' : isLivrosSubarea ? '/biblioteca' : isIdiomasSubarea ? '/idiomas' : isBoticaSubarea ? '/botica' : isYogaSubarea ? '/dominios/yoga' : isCalisteniaSubarea ? '/dominios/calistenia' : isHidratacaoSubarea ? '/hidratacao' : null;
        const linkedTaskCount = tasks.filter((task) =>
          task.subareaId === subarea.id ||
          task.subareaSecondaryId1 === subarea.id ||
          task.subareaSecondaryId2 === subarea.id
        ).length;
        const linkedHabitCount = habits.filter((habit) => habit.subareaId === subarea.id).length;
        return <article className="domain-subarea" key={subarea.id} data-ativa="" data-modulo={dedicatedPath ? '' : undefined} data-element={area.elementId} style={{ '--i': position } as CSSProperties}><div className="domain-subarea-heading"><SigiloSubarea elemento={area.elementId} nome={subarea.name} ativo /><div><h3>{subarea.name}</h3><small>{subarea.isCustom ? 'Subárea personalizada' : element.name}</small></div></div>
          <dl><div><dt>Encargos</dt><dd>{linkedTaskCount}</dd></div><div><dt>Ciclos</dt><dd>{linkedHabitCount}</dd></div></dl>
          {dedicatedPath && <Link className="domain-module-link" to={dedicatedPath}>Abrir {isDiarioSubarea ? 'Meu diário' : negocioPath ? 'Negócio próprio' : carreiraPath ? 'Carreira' : isComunidadeSubarea ? 'Comunidade' : isListasSubarea ? 'Listas' : isSoproSubarea ? 'Sopro' : isAltarSubarea ? 'Altar' : isBestiarioSubarea ? 'Bestiário' : isJardimSubarea ? 'Jardim' : isArcadiaSubarea ? 'Arcádia' : isEspelhoSubarea ? 'Espelho' : isMoradaSubarea ? 'Morada' : subarea.id === 'sub-saude-fisica-bucal' ? 'Boca' : isEnfermariaSubarea ? 'Enfermaria' : isLacosSubarea ? 'Laços' : isAtelieSubarea ? 'Ateliê' : isOraculoSubarea ? 'Oráculo' : isChakrasSubarea ? 'Chakras' : isCaldeiraoSubarea ? 'Caldeirão' : isRepousoSubarea ? 'Repouso' : isOficioSubarea ? 'Ofício' : isMareSubarea ? 'Maré' : isLivrosSubarea ? 'Biblioteca' : isIdiomasSubarea ? 'Idiomas' : isBoticaSubarea ? NOME_DA_BOTICA : isYogaSubarea ? 'Yoga' : isCalisteniaSubarea ? 'Calistenia' : 'Hidratação'}<ArrowUpRight size={18} aria-hidden="true" /></Link>}
          {subarea.isCustom && <div className="domain-subarea-actions"><button type="button" className="domain-delete" aria-label={`Remover ${subarea.name}`} onClick={() => setRemoveId(subarea.id)}><Trash2 size={18} aria-hidden="true" /></button></div>}
        </article>;
      })}</div>
      {searchedSubareas.length === 0 && <DomainEmpty title={search ? 'Nenhuma subárea encontrada' : 'Esta área ainda não tem subáreas'}><p>{search ? 'Tente outro nome ou limpe a busca.' : 'Crie uma subárea personalizada.'}</p>{search && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setSearch('')}>Limpar busca</button>}</DomainEmpty>}
    </section>
    <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}><DialogContent onCloseAutoFocus={event => { event.preventDefault(); createButtonRef.current?.focus(); }} className="elemental-system domain-dialog ds-folha" aria-labelledby="subarea-create-title" aria-describedby="subarea-create-description"><DialogHeader><DialogTitle id="subarea-create-title">Nova subárea</DialogTitle><DialogDescription id="subarea-create-description">Crie um espaço mais específico dentro de {area.name}.</DialogDescription></DialogHeader><form className="domain-form" onSubmit={event => { event.preventDefault(); handleCreateSubarea(); }}>
      <div className="domain-form-preview"><ElementIcon element={area.elementId} size={28} /><div><small>{element.name}</small><strong>{area.name}</strong></div></div>
      <label className="ds-campo" htmlFor="subarea-name"><span>Nome da subárea</span><Input id="subarea-name" placeholder="Ex.: Leitura técnica" value={newSubareaName} onChange={event => { setNewSubareaName(event.target.value); if (formError) setFormError(''); }} autoFocus aria-invalid={!!formError} aria-describedby={formError ? 'subarea-form-error' : undefined} /></label>
      {formError && <p id="subarea-form-error" role="alert" className="domain-error">{formError}</p>}
      <div className="domain-form-actions"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setShowCreateModal(false)}>Cancelar</button><button type="submit" className="ds-botao" data-tipo="primario">Criar subárea</button></div>
    </form></DialogContent></Dialog>
    <Dialog open={!!removal} onOpenChange={open => { if (!open) setRemoveId(null); }}><DialogContent onCloseAutoFocus={event => { event.preventDefault(); createButtonRef.current?.focus(); }} className="elemental-system domain-dialog ds-folha" aria-labelledby="subarea-remove-title" aria-describedby="subarea-remove-description"><DialogHeader><DialogTitle id="subarea-remove-title">Remover subárea personalizada?</DialogTitle><DialogDescription id="subarea-remove-description">Confira o nome antes de remover esta subárea de {area.name}.</DialogDescription></DialogHeader><p className="domain-removal-name">{removal?.name}</p><div className="domain-form-actions"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setRemoveId(null)}>Manter</button><button type="button" className="ds-botao" data-tipo="perigo" onClick={() => { if (!removal) return; removeCustomSubarea(area.id, removal.id); setRemoveId(null); }}>Remover</button></div></DialogContent></Dialog>
  </CenaDominios>;
}
