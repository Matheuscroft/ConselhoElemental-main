import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { DomainSectionJump } from '@/components/domains/DomainNavigation';
import { readDomainFilters, domainFilterSearch, type DomainFilters } from '@/components/domains/navigation';
import { focusDomainSection } from '@/components/domains/navigation';
import { AppLayout } from '@/components/layout';
import { DISCOVERY_NAVIGATION_OPTIONS } from '@/components/layout/discovery-scroll';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ElementStackSlider } from '@/components/cycles/ElementStackSlider';
import { DomainEmpty } from '@/components/domains/DomainPresentation';
import { useAppStore } from '@/stores/appStore';
import { AREAS, ELEMENTS, type ElementId } from '@/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { APP_ROUTES } from '@/lib/app-routes';
import { CenaDominios } from '@/components/dominios/CenaDominios';
import { LequeDeBrasoes } from '@/components/dominios/LequeDeBrasoes';
import { ResumoDominios } from '@/components/dominios/ResumoDominios';
import '@/styles/elemental-design-system.css';
import '@/components/domains/domains.css';
import '@/components/dominios/dominios-uau.css';

const rota = APP_ROUTES.find(r => r.id === 'dominios')!;

export function Dominios() {
  const accountId = useAppStore(state => state.currentAccountId);
  return <AppLayout><DomainsWorkspace key={accountId ?? 'local'} /></AppLayout>;
}

function DomainsWorkspace() {
  const {
    getAreaScores,
    customAreas,
    addCustomArea,
  } = useAppStore();
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const filters = readDomainFilters(searchParams.toString());
  const { element: selectedElement, query: search } = filters;
  const updateFilters = (patch: Partial<DomainFilters>) => setSearchParams(domainFilterSearch({ ...filters, ...patch }), DISCOVERY_NAVIGATION_OPTIONS);
  const setSelectedElement = (element: ElementId | null) => updateFilters({ element });
  const setSearch = (query: string) => updateFilters({ query });
  useEffect(() => {
    if (location.hash !== '#domains-areas-heading') return;
    const frame = requestAnimationFrame(() => focusDomainSection('domains-areas-heading'));
    return () => cancelAnimationFrame(frame);
  }, [location.hash]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaElement, setNewAreaElement] = useState<ElementId>('terra');
  const [formError, setFormError] = useState('');


  const areaScores = getAreaScores();
  const allAreas = [...AREAS, ...customAreas];
  const elementOrder: ElementId[] = ['terra', 'fogo', 'agua', 'ar'];

  const getOrderedAreasForElement = (elementId: ElementId) => {
    const builtInAreas = AREAS.filter((area) => area.elementId === elementId);
    const customAreasForElement = customAreas.filter((area) => area.elementId === elementId);
    return [...builtInAreas, ...customAreasForElement];
  };

  const filteredAreas = selectedElement
    ? getOrderedAreasForElement(selectedElement)
    : elementOrder.flatMap((elementId) => getOrderedAreasForElement(elementId));

  const resetCreateForm = () => {
    setNewAreaName('');
    setNewAreaElement('terra');
    setFormError('');
  };

  const handleCreateArea = () => {
    const trimmedName = newAreaName.trim();
    if (!trimmedName) {
      setFormError('Informe o nome da área.');
      return;
    }

    const alreadyExists = allAreas.some(
      (area) => area.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) {
      setFormError('Já existe uma área com esse nome.');
      return;
    }

    addCustomArea(trimmedName, newAreaElement);
    resetCreateForm();
    setShowCreateModal(false);
    updateFilters({ element: newAreaElement, query: '' });
  };

  // Every area belongs to everyone (Matheus, 01/12/2026): nothing is linked or unlinked.
  const visibleAreas = filteredAreas;


  const searchedAreas = visibleAreas.filter(area => `${area.name} ${area.description}`.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')));
  return <>
  <CapaDeAba capa="dominios" variante="difusa" titulo={rota.label} subtitulo="Organize as áreas da sua vida" acao={
    <Button ref={createButtonRef} className="elemental-action" onClick={() => { resetCreateForm(); setShowCreateModal(true); }}><Plus size={19} />Nova área</Button>
  } />
  <CenaDominios tela="lista">
    <ResumoDominios total={allAreas.length} proprias={customAreas.length} />
    <nav className="domain-section-nav" aria-label="Atalhos de Domínios"><DomainSectionJump target="domains-areas-heading">Ir às áreas</DomainSectionJump><button type="button" onClick={() => { focusDomainSection('domains-areas-heading'); document.getElementById('domains-area-search')?.focus({ preventScroll: true }); }}><Search size={16} aria-hidden="true" />Buscar uma área</button></nav>
    <section className="domains-library" aria-labelledby="domains-areas-heading">
      <div className="domains-section-heading"><h2 id="domains-areas-heading" tabIndex={-1}>{selectedElement ? `Áreas de ${ELEMENTS[selectedElement].name}` : 'Todas as áreas'}</h2>{selectedElement && <button type="button" onClick={() => updateFilters({ element: null, expanded: null })}>Trocar elemento</button>}</div>
      <div className="domains-toolbar"><div className="domains-search"><Search size={18} aria-hidden="true" /><Input id="domains-area-search" type="search" aria-label="Buscar área por nome ou descrição" placeholder="Buscar área…" value={search} onChange={event => setSearch(event.target.value)} /></div></div>
      {(selectedElement || search) && <div className="domain-filter-summary" aria-label="Filtros aplicados">{selectedElement && <button type="button" onClick={() => setSelectedElement(null)} aria-label={`Remover filtro ${ELEMENTS[selectedElement].name}`}>{ELEMENTS[selectedElement].name}<X size={14} aria-hidden="true" /></button>}{search && <button type="button" onClick={() => setSearch('')} aria-label="Limpar busca">Busca: {search}<X size={14} aria-hidden="true" /></button>}<button type="button" onClick={() => updateFilters({ element: null, query: '', expanded: null })}>Limpar filtros</button></div>}
      <p className="domains-result" role="status">{searchedAreas.length} {searchedAreas.length === 1 ? 'área encontrada' : 'áreas encontradas'}</p>
      <LequeDeBrasoes areas={searchedAreas} scores={areaScores} selectedElement={selectedElement} expanded={filters.expanded} searching={!!search.trim()} returnSearch={domainFilterSearch(filters)} onExpand={element => updateFilters({ element, expanded: element })} />
      {searchedAreas.length === 0 && <DomainEmpty title={search ? 'Nenhuma área encontrada' : 'Nenhuma área neste elemento'}><p>{search ? 'Tente outra palavra ou limpe a busca.' : 'Explore outro elemento ou crie uma área.'}</p><button type="button" className="elemental-action elemental-action-secondary" onClick={() => { if (search) setSearch(''); else setSelectedElement(null); }}>{search ? 'Limpar busca' : 'Ver todos os elementos'}</button></DomainEmpty>}
    </section>
    <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}><DialogContent onCloseAutoFocus={event => { event.preventDefault(); createButtonRef.current?.focus(); }} className="elemental-system domain-dialog" aria-labelledby="domain-create-title" aria-describedby="domain-create-description"><DialogHeader><DialogTitle id="domain-create-title">Uma nova área para sua vida</DialogTitle><DialogDescription id="domain-create-description">Dê um nome e escolha o elemento. Sua nova área será vinculada automaticamente.</DialogDescription></DialogHeader>
      <form className="domain-form" onSubmit={event => { event.preventDefault(); handleCreateArea(); }}>
        <label htmlFor="domain-name">Nome da área</label><Input id="domain-name" placeholder="Ex.: Estudo profundo" value={newAreaName} onChange={event => { setNewAreaName(event.target.value); if (formError) setFormError(''); }} autoFocus aria-invalid={!!formError} aria-describedby={formError ? 'domain-form-error' : undefined} />
        <fieldset className="domain-element-field"><legend>Elemento da área</legend><ElementStackSlider rotulo="Elemento da área" elemento={newAreaElement} onElemento={value => { if (value) { setNewAreaElement(value); if (formError) setFormError(''); } }} semConfirmar permitirLimpar={false} /></fieldset>
        <div className="domain-form-preview" style={{ '--preview-cor': `var(--element-${newAreaElement})` } as CSSProperties}><span className="domain-form-preview-rune"><ArcaneIcon name={newAreaElement} size={28} /></span><div><small>Prévia da área</small><strong>{newAreaName.trim() || 'Nome da sua área'}</strong><span>{ELEMENTS[newAreaElement].name}</span></div></div>
        {formError && <p id="domain-form-error" role="alert" className="domain-error">{formError}</p>}
        <div className="domain-form-actions"><Button type="button" className="elemental-action elemental-action-secondary" onClick={() => setShowCreateModal(false)}>Cancelar</Button><Button type="submit" className="elemental-action">Criar área</Button></div>
      </form>
    </DialogContent></Dialog>
  </CenaDominios>
  </>;
}
