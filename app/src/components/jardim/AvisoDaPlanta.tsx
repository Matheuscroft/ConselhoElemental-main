import { TriangleAlert } from 'lucide-react';
import { avisoPara, FONTES, type PlantaToxica } from '@/lib/jardim/toxicas';
import type { Especie } from '@/lib/bestiario/tipos';

/** O aviso de planta que faz mal aos bichos da casa, com o que fazer e de onde veio. */
export function AvisoDaPlanta({ toxica, especies }: { toxica: PlantaToxica; especies: readonly Especie[] }) {
  const aviso = avisoPara(toxica, especies);
  if (!aviso) return null;
  return <div className="jardim-aviso" data-nivel={aviso.nivel} role="note" aria-label={`${toxica.nome}: ${aviso.titulo}`}>
    <strong><TriangleAlert size={16} aria-hidden="true" />{aviso.titulo}</strong>
    {aviso.linhas.map(linha => <p key={linha}>{linha}</p>)}
    <details>
      <summary>Se o bicho comeu</summary>
      <p>{aviso.nivel === 'mal' ? 'Fale com o veterinário. Boca inchada, vômito que não para ou falta de ar: vá na hora.' : 'Vá ao veterinário agora, sem esperar os sintomas.'} Leve um pedaço da planta ou uma foto. Não provoque vômito nem dê remédio por conta própria.</p>
      <p>{toxica.nome} (<i>{toxica.cientifico}</i>). Resumo nosso, a partir de {toxica.fontes.map((fonte, indice) => <span key={fonte}>{indice > 0 && ' e '}<a href={FONTES[fonte].url} target="_blank" rel="noreferrer">{FONTES[fonte].autoria}</a></span>)}, licença <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noreferrer">CC BY 4.0</a>. Não substitui o veterinário.</p>
    </details>
  </div>;
}
