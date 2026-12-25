import { type CSSProperties } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { EntryArtwork, EntryBrand } from '@/components/entry/EntryVisuals';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENTS, getAreasByElement } from '@/constants';
import type { ElementId } from '@/types';
import { useAppStore } from '@/stores/appStore';

const ELEMENT_ORDER: ElementId[] = ['terra', 'fogo', 'agua', 'ar'];
const examples = { terra: 'Corpo, saúde, casa e recursos.', fogo: 'Trabalho, iniciativa e projetos.', agua: 'Relações, emoções e cuidado.', ar: 'Estudo, ideias e conhecimento.' };

export function Onboarding() {
  const onboarding = useAppStore(state => state.onboarding);
  const hasDomainData = useAppStore(state => state.tasks.length + state.habits.length + state.projects.length + state.quests.length + state.drafts.length + state.cycleSequences.length > 0);
  const setOnboardingStep = useAppStore(state => state.setOnboardingStep);
  const completeOnboarding = useAppStore(state => state.completeOnboarding);
  const temPersonagem = useAppStore(state => Boolean(state.user?.personagem));
  const navigate = useNavigate();
  // The first time, the mage is created right after the onboarding; a mage that exists goes home.
  const concluir = () => { completeOnboarding(); navigate(temPersonagem ? '/santuario' : '/criar-personagem', { replace: true }); };

  if (onboarding.isComplete || hasDomainData) return <Navigate to="/santuario" replace />;
  // Every area belongs to everyone (Matheus, 01/12/2026): the second step presents them; nothing is chosen.
  const choosing = onboarding.step >= 1;

  return <div className="entry-shell entry-onboarding">
    <a className="entry-skip" href="#onboarding-title">Ir para seu primeiro passo</a>
    <div className="entry-masthead"><EntryBrand /><a className="entry-top-link" href="/santuario">Fazer isso depois</a></div>
    <div className="entry-layout"><EntryArtwork />
      <main className="restore-workspace entry-main" aria-labelledby="onboarding-title">
        <ol className="entry-steps" aria-label="Apresentação do app"><li aria-current={!choosing ? 'step' : undefined}>Conhecer os elementos</li><li aria-current={choosing ? 'step' : undefined}>Conhecer suas áreas</li></ol>
        <header><h1 id="onboarding-title">{choosing ? 'Todas as áreas já são suas' : 'Quatro elementos. Sua vida.'}</h1></header>
        <p>{choosing ? 'Cada elemento reúne áreas da sua vida. Seus encargos e ciclos podem pertencer a qualquer uma delas, e você pode criar as suas.' : 'Os elementos ajudam a organizar o que faz parte do seu dia. Cada atividade pode contribuir com um deles.'}</p>
        {!choosing ? <>
          <div className="entry-element-stories">
            {ELEMENT_ORDER.map(id => <article key={id} style={{ '--onboarding-element': `var(--element-${id})` } as CSSProperties}>
              <ElementIcon element={id} size={30} /><div><h2>{ELEMENTS[id].name}</h2><p>{examples[id]}</p></div>
            </article>)}
          </div>
          <button className="ds-botao entry-next" data-tipo="primario" type="button" onClick={() => setOnboardingStep(1)}>Conhecer as áreas <ArrowRight size={18} aria-hidden="true" /></button>
        </> : <>
          <div className="entry-area-groups">
            {ELEMENT_ORDER.map((id, index) => {
              const areas = getAreasByElement(id);
              return <details key={id} name="onboarding-areas" open={index === 0} style={{ '--onboarding-element': `var(--element-${id})` } as CSSProperties}>
                <summary><ElementIcon element={id} size={24} /><span>{ELEMENTS[id].name}</span><small>{`${areas.length} áreas`}</small></summary>
                <ul className="entry-area-list">{areas.map(area => <li key={area.id}><span>{area.name}</span></li>)}</ul>
              </details>;
            })}
          </div>
          <div className="entry-onboarding-actions"><button className="ds-botao" data-tipo="fantasma" type="button" onClick={() => setOnboardingStep(0)}><ArrowLeft size={17} aria-hidden="true" />Voltar</button><button className="ds-botao" data-tipo="primario" type="button" onClick={concluir}>{temPersonagem ? 'Abrir meu Santuário' : 'Criar meu mago'} <ArrowRight size={17} aria-hidden="true" /></button></div>
        </>}
      </main>
    </div>
  </div>;
}

export default Onboarding;
