import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { TopBar } from '@/components/layout/TopBar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ElementoCena } from '@/components/elemento/ElementoCena';
import { ElementoCabecalho } from '@/components/elemento/ElementoCabecalho';
import { ElementoPortais } from '@/components/elemento/ElementoPortais';
import { ElementoBusca } from '@/components/elemento/ElementoBusca';
import { ElementoRuna } from '@/components/elemento/ElementoRuna';
import { ElementoVazio } from '@/components/elemento/ElementoVazio';
import { ElementoForaDasAreas } from '@/components/elemento/ElementoForaDasAreas';
import { TrilhaPilares } from '@/components/pilares/TrilhaPilares';
import { PILARES_HOME, areaFilters, matchesAreaName, parseElement, updateAreaFilters } from '@/components/elemental/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AREAS, ELEMENTS, type ElementId } from '@/constants';
import { subareasDaArea } from '@/lib/areas/subareas';
import { tocarTrocaDeElemento } from '@/lib/audio';
import { useAppStore } from '@/stores/appStore';
import './elemental-preview.css';
import '@/components/elemento/elemento-uau.css';
import '@/styles/elemental-design-system.css';
import '@/components/domains/domains.css';

/** A new area is born inside the element whose page it was created on. */
function NovaArea({ id, aberta, aoMudar, aoCriar }: { id: ElementId; aberta: boolean; aoMudar: (aberta: boolean) => void; aoCriar: () => void }) {
  const { customAreas, addCustomArea } = useAppStore();
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const fechar = () => { setNome(''); setErro(''); aoMudar(false); };
  const criar = () => {
    const limpo = nome.trim();
    if (!limpo) return setErro('Informe o nome da área.');
    if ([...AREAS, ...customAreas].some((area) => area.name.toLocaleLowerCase('pt-BR') === limpo.toLocaleLowerCase('pt-BR'))) return setErro('Já existe uma área com esse nome.');
    addCustomArea(limpo, id);
    fechar();
    aoCriar();
  };
  return <Dialog open={aberta} onOpenChange={(valor) => { if (valor) aoMudar(true); else fechar(); }}>
    <DialogContent className="elemental-system domain-dialog ds-folha" aria-labelledby="pilar-area-titulo" aria-describedby="pilar-area-descricao">
      <DialogHeader><DialogTitle id="pilar-area-titulo">Uma nova área em {ELEMENTS[id].name}</DialogTitle><DialogDescription id="pilar-area-descricao">Dê um nome; ela nasce neste elemento, junto das outras áreas dele.</DialogDescription></DialogHeader>
      <form className="domain-form" onSubmit={(evento) => { evento.preventDefault(); criar(); }}>
        <label className="ds-campo" htmlFor="pilar-area-nome"><span>Nome da área</span>
        <Input id="pilar-area-nome" placeholder="Ex.: Estudo profundo" value={nome} onChange={(evento) => { setNome(evento.target.value); if (erro) setErro(''); }} autoFocus aria-invalid={!!erro} aria-describedby={erro ? 'pilar-area-erro' : undefined} /></label>
        <div className="domain-form-preview" style={{ '--preview-cor': `var(--element-${id})` } as CSSProperties}><span className="domain-form-preview-rune"><ArcaneIcon name={id} size={28} /></span><div><small>Prévia da área</small><strong>{nome.trim() || 'Nome da sua área'}</strong><span>{ELEMENTS[id].name}</span></div></div>
        {erro ? <p id="pilar-area-erro" role="alert" className="domain-error">{erro}</p> : null}
        <div className="domain-form-actions"><Button type="button" className="elemental-action elemental-action-secondary" onClick={fechar}>Cancelar</Button><Button type="submit" className="elemental-action">Criar área</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}

function ElementComposition({ id }: { id: ElementId }) {
  const [params, setParams] = useSearchParams();
  const { query, activeOnly } = areaFilters(params);
  const updateFilters = (patch: { query?: string; activeOnly?: boolean }) => setParams((current) => updateAreaFilters(current, patch), { replace: true, state: { elementalFilter: true } });
  const { customAreas, customSubareas, getAreaScores, getElementScores, getOutsideAreaScores } = useAppStore();
  const [criando, setCriando] = useState(false);
  const element = ELEMENTS[id];
  const todas = [...AREAS, ...customAreas];
  const areas = todas.filter((area) => area.elementId === id);
  const scores = getAreaScores();
  // Every area belongs to everyone (01/12/2026): the filter keeps the ones where something was recorded.
  const recorded = new Set(scores.filter((entry) => entry.score > 0).map((entry) => entry.areaId));
  const activeCount = areas.filter((area) => recorded.has(area.id)).length;
  const filtered = areas.filter((area) => matchesAreaName(`${area.name} ${area.description ?? ''}`, query) && (!activeOnly || recorded.has(area.id)));
  const elementScore = getElementScores().find((entry) => entry.elementId === id);
  // Each rune's ring is its share of the strongest area of this element.
  const strongest = Math.max(0, ...areas.map((area) => scores.find((entry) => entry.areaId === area.id)?.score ?? 0));
  const searching = query.trim().length > 0;
  const busca = params.toString();
  // The scene stays mounted while the person moves between elements: the light, the colour and the art
  // change in place. Only the list of areas is replaced, so it arrives again, element by element.
  return <ElementoCena id={id} topo={<TrilhaPilares elemento={id} />}>
    <ElementoCabecalho nome={element.name} lema={element.description} pontos={elementScore?.score ?? 0} areas={areas.length} percentual={elementScore?.percentage ?? 0} />
    <ElementoPortais id={id} />
    <section className="elemento-areas ds-moldura" aria-labelledby="ep-areas-title">
      <h2 id="ep-areas-title" className="ds-titulo-ornado">Áreas de {element.name}</h2>
      <div className="elemento-areas-acoes">
        <button type="button" className="ds-botao elemento-nova-area" data-tipo="secundario" onClick={() => setCriando(true)}><Plus size={18} aria-hidden="true" />Nova área</button>
      </div>
      <ElementoBusca nomeDoElemento={element.name} valor={query} aoMudar={(value) => updateFilters({ query: value })} />
      <div className="abas-pagina elemento-filtros" role="group" aria-label="Filtrar áreas de vida">
        <button type="button" aria-pressed={!activeOnly} onClick={() => updateFilters({ activeOnly: false })}>Todas as áreas <span>{areas.length}</span></button>
        <button type="button" aria-pressed={activeOnly} onClick={() => updateFilters({ activeOnly: true })}>Com registros <span>{activeCount}</span></button>
      </div>
      <p className="ds-nota elemento-contagem" role="status">{filtered.length} de {areas.length} áreas{activeOnly ? ', só as com registros' : ''}</p>
      <div className="elemento-lista" key={id}>{filtered.map((area, ordem) => {
        const score = scores.find((entry) => entry.areaId === area.id);
        return <ElementoRuna
          key={area.id}
          elemento={id}
          nomeDoElemento={element.name}
          areaId={area.id}
          nome={area.name}
          descricao={area.description}
          ativa={recorded.has(area.id)}
          pontos={score?.score ?? 0}
          rituais={score?.taskCount ?? 0}
          subareas={subareasDaArea(area, todas, customSubareas).length}
          fracao={strongest > 0 ? (score?.score ?? 0) / strongest : 0}
          ordem={ordem}
          busca={busca}
        />;
      })}</div>
      {filtered.length === 0 && <ElementoVazio
        elemento={id}
        titulo={searching ? 'Nenhuma área encontrada' : 'Nenhuma área com registros'}
        texto={searching ? `Nada para “${query}”${activeOnly ? ' entre as áreas com registros' : ''}.` : `Nenhuma área de ${element.name} recebeu registros ainda. Veja todas e escolha por onde começar.`}
        acoes={<button type="button" className="ds-botao" data-tipo="secundario" onClick={() => updateFilters({ query: '', activeOnly: false })}>Mostrar todas as áreas</button>}
      />}
    </section>
    <ElementoForaDasAreas elemento={id} entradas={getOutsideAreaScores()} />
    <NovaArea id={id} aberta={criando} aoMudar={setCriando} aoCriar={() => updateFilters({ query: '', activeOnly: false })} />
  </ElementoCena>;
}

/** Pilares › an element: its scene, its numbers, the other elements one touch away and its areas as runes. */
export default function PilarElemento() {
  const timerRunning = useAppStore((state) => state.timer.isRunning);
  const tickTimer = useAppStore((state) => state.tickTimer);
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(tickTimer, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, tickTimer]);

  const { elementId } = useParams<{ elementId: string }>();
  const id = parseElement(elementId);
  const elementoAnterior = useRef<ElementId | undefined>(undefined);
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const anterior = elementoAnterior.current;
    elementoAnterior.current = id;
    if (anterior && id && anterior !== id) tocarTrocaDeElemento(anterior, id);
    mainRef.current?.focus({ preventScroll: true });
  }, [id]);

  if (!id) return <Navigate to={PILARES_HOME} replace />;
  return <div className="elemental-preview ep-page">
    <a className="ep-skip" href="#ep-main">Ir para o conteúdo</a>
    <TopBar />
    <main id="ep-main" ref={mainRef} tabIndex={-1} className="ep-main" aria-label={`Elemento ${ELEMENTS[id].name}`}>
      <ElementComposition id={id} />
    </main>
    <MobileBottomNav />
  </div>;
}
