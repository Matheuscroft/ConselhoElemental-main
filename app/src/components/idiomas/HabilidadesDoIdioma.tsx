import { useId } from 'react';
import { HABILIDADES, niveisDe, type Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

/** Como a pessoa se avalia em ouvir, ler, conversar, falar e escrever. Só ela vê; não muda pontos. */
export function HabilidadesDoIdioma({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const niveis = niveisDe(idioma);
  const feitas = HABILIDADES.filter(item => idioma.nivelPorHabilidade?.[item.id]).length;
  return <section aria-labelledby={`${id}-hab`}>
    <div className="ds-secao"><h2 id={`${id}-hab`}>Habilidades</h2></div>
    <p className="idiomas-nota">Em que nível você está em cada habilidade. É uma avaliação sua{idioma.nivelDesejado ? `, para comparar com a meta ${idioma.nivelDesejado}` : ''}; não muda pontos.</p>
    <ul className="idiomas-habilidades">{HABILIDADES.map(item => <li key={item.id}>
      <label>{item.nome}{idioma.foco?.includes(item.id) ? ' · seu foco' : ''}
        <select value={idioma.nivelPorHabilidade?.[item.id] ?? ''} onChange={event => useAppStore.getState().definirNivelHabilidade(idioma.id, item.id, event.target.value)}>
          <option value="">Não avaliei</option>
          {niveis.map(nivel => <option key={nivel} value={nivel}>{nivel}</option>)}
        </select>
      </label>
    </li>)}</ul>
    {feitas > 0 && <p className="idiomas-nota">{feitas} de {HABILIDADES.length} avaliadas.</p>}
  </section>;
}
