import { useId, useState } from 'react';
import { AutoavaliacaoDaHabilidade } from '@/components/idiomas/AutoavaliacaoDaHabilidade';
import { HABILIDADES, niveisDe, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

/** Como a pessoa se avalia em ouvir, ler, conversar, falar e escrever. Só ela vê; não muda pontos. */
export function HabilidadesDoIdioma({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const niveis = niveisDe(idioma);
  const [aberta, setAberta] = useState<Habilidade | null>(null);
  /** As frases valem para os idiomas de escala CEFR; japonês, coreano e chinês têm escalas próprias. */
  const guiada = idioma.escala === 'cefr';
  const feitas = HABILIDADES.filter(item => idioma.nivelPorHabilidade?.[item.id]).length;
  return <section aria-labelledby={`${id}-hab`}>
    <div className="ds-secao"><h2 id={`${id}-hab`}>Habilidades</h2></div>
    <p className="idiomas-nota">Em que nível você está em cada habilidade. É uma avaliação sua{idioma.nivelDesejado ? `, para comparar com a meta ${rotuloDoNivel(idioma.escala, idioma.nivelDesejado)}` : ''}; não muda pontos.</p>
    <ul className="idiomas-habilidades">{HABILIDADES.map(item => <li key={item.id}>
      <label>{item.nome}{idioma.foco?.includes(item.id) ? ' · seu foco' : ''}
        <select value={idioma.nivelPorHabilidade?.[item.id] ?? ''} onChange={event => useAppStore.getState().definirNivelHabilidade(idioma.id, item.id, event.target.value)}>
          <option value="">Não avaliei</option>
          {niveis.map(nivel => <option key={nivel} value={nivel}>{rotuloDoNivel(idioma.escala, nivel)}</option>)}
        </select>
      </label>
      {guiada && <button type="button" className="ds-elo" aria-expanded={aberta === item.id} onClick={() => setAberta(aberta === item.id ? null : item.id)}>Me ajudar a avaliar</button>}
    </li>)}</ul>
    {guiada && aberta && <AutoavaliacaoDaHabilidade key={aberta} idioma={idioma} habilidade={aberta} aoFechar={() => setAberta(null)} />}
    {feitas > 0 && <p className="idiomas-nota">{feitas} de {HABILIDADES.length} avaliadas.</p>}
  </section>;
}
