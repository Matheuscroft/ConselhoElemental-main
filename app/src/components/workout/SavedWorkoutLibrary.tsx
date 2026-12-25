import { useId, useMemo, useRef, useState } from 'react';
import { ChevronRight, type LucideIcon, Plus, Search, X } from 'lucide-react';
import type { Exercise, WorkoutTemplate } from '@/types/workout';
import { CATEGORY_LABELS } from '@/lib/workout/workout-labels';
import { getWorkoutPresentation } from '@/lib/workout/workout-focus';
import { FITNESS_ICONS } from '@/components/fitness-kit/FitnessGlyph';

const PAGE_SIZE = 6;
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
const modifiedAt = (template: WorkoutTemplate) => Date.parse(template.updatedAt || template.createdAt) || 0;

/** Uma linha da lista: casa de ícone, nome, subtítulo e seta. */
function LinhaDeTreino({ icon: Icone, title, subtitle, ariaLabel, onClick }: { icon: LucideIcon; title: string; subtitle: string; ariaLabel: string; onClick: () => void }) {
  return <button type="button" className="tg-item" aria-label={ariaLabel} onClick={onClick}>
    <span className="ds-slot" aria-hidden="true"><Icone size={24} /></span>
    <span className="tg-item-texto"><span title={title} className="tg-item-nome">{title}</span><span title={subtitle} className="tg-item-sub">{subtitle}</span></span>
    <ChevronRight size={18} aria-hidden="true" className="tg-item-seta" />
  </button>;
}

/** Read-only entry to existing templates; opening a row never starts a session. */
export function SavedWorkoutLibrary({ templates, catalog, onOpen, onExplore }: {
  templates: WorkoutTemplate[]; catalog: Exercise[]; onOpen: (id: string) => void; onExplore: () => void;
}) {
  const id = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const matches = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return templates.filter((template) => {
      const text = normalize(`${template.name} ${CATEGORY_LABELS[template.modality] ?? ''}`);
      return words.every((word) => text.includes(word));
    }).sort((a, b) => modifiedAt(b) - modifiedAt(a));
  }, [templates, query]);
  const clearSearch = () => { setQuery(''); setLimit(PAGE_SIZE); searchRef.current?.focus(); };

  return <section aria-labelledby={`${id}-heading`} className="tr-meus ds-moldura">
    <h2 id={`${id}-heading`} className="ds-titulo-ornado">Meus treinos <span className="tr-meus-contagem">{templates.length}</span></h2>
    {templates.length > 0 && <div className="tg-acoes-secao"><button type="button" onClick={onExplore} className="ds-botao" data-tipo="secundario"><Plus size={18} aria-hidden="true" />Novo treino</button></div>}
    {templates.length > 0 ? <>
      <div className="relative">
        <label className="ds-campo" data-tipo="busca">
          <span>Buscar treino ou modalidade</span>
          <Search aria-hidden="true" />
          <input ref={searchRef} id={`${id}-search`} type="search" className="min-h-12" aria-label="Buscar treinos pelo nome ou modalidade" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} placeholder="Nome ou modalidade" />
        </label>
        {query && <button type="button" aria-label="Limpar busca de treinos" onClick={clearSearch} className="absolute bottom-0 right-0 grid h-12 w-12 place-items-center rounded-xl text-fitness-muted outline-none focus-visible:ring-2 focus-visible:ring-fitness-primary"><X size={18} aria-hidden="true" /></button>}
      </div>
      <p role="status" className="tg-contagem">{Math.min(limit, matches.length)} de {matches.length} {matches.length === 1 ? 'treino encontrado' : 'treinos encontrados'}</p>
      <ul className="tg-lista">
        {matches.slice(0, limit).map((template) => {
          const presentation = getWorkoutPresentation(template, catalog);
          const subtitulo = `${CATEGORY_LABELS[template.modality] ?? 'Misto'} · ${template.exercises.length} ${template.exercises.length === 1 ? 'exercício' : 'exercícios'}`;
          return <li key={template.id}><LinhaDeTreino icon={FITNESS_ICONS[presentation.icon]} title={template.name} subtitle={subtitulo} ariaLabel={`Ver treino ${template.name}`} onClick={() => onOpen(template.id)} /></li>;
        })}
      </ul>
      {matches.length === 0 && <div className="ds-convite"><p>Nenhum treino corresponde à busca.</p><button type="button" onClick={clearSearch} className="ds-botao" data-tipo="secundario">Mostrar todos os treinos</button></div>}
      {matches.length > PAGE_SIZE && <button type="button" onClick={() => setLimit((current) => current >= matches.length ? PAGE_SIZE : current + PAGE_SIZE)} className="ds-botao w-full" data-tipo="secundario">{limit >= matches.length ? 'Mostrar menos' : `Mostrar mais ${Math.min(PAGE_SIZE, matches.length - limit)} treinos`}</button>}
    </> : <div className="ds-convite" role="group" aria-label="Seu primeiro treino começa aqui">
      <span className="ds-convite-medalhao" aria-hidden="true"><FITNESS_ICONS.strength /></span>
      <h3>Seu primeiro treino começa aqui</h3>
      <p>Seus treinos salvos aparecerão aqui, e cada série que você fizer fica selada só para você. Escolha uma modalidade abaixo para montar o primeiro.</p>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={onExplore}><Plus size={18} aria-hidden="true" />Novo treino</button>
    </div>}
  </section>;
}
