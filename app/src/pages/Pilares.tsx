import { AppLayout } from '@/components/layout';
import { PalcoPilares, type PilarPalco } from '@/components/pilares/PalcoPilares';
import { ELEMENT_ORDER } from '@/components/elemental/navigation';
import { useAppStore } from '@/stores/appStore';
import { AREAS, ELEMENTS } from '@/constants';
import './pilares.css';
import '@/components/elemental/element-discovery.css';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { EquilibrioElemental } from '@/components/pilares/EquilibrioElemental';

export const Pilares = () => {
  const { getElementScores, getAreaScores, getOficioElementScores, customAreas } = useAppStore();
  const doOficio = getOficioElementScores();
  const scores = getElementScores();
  const areas = [...AREAS, ...customAreas];
  const total = scores.reduce((sum, score) => sum + score.score, 0);
  // Every area belongs to everyone (01/12/2026); "ativas" are the areas where something was already recorded.
  const recorded = new Set(getAreaScores().filter((score) => score.score > 0).map((score) => score.areaId));
  const activeCount = areas.filter((area) => recorded.has(area.id)).length;
  const itens: PilarPalco[] = ELEMENT_ORDER.map((id) => {
    const score = scores.find((entry) => entry.elementId === id);
    const elementAreas = areas.filter((area) => area.elementId === id);
    const ativas = elementAreas.filter((area) => recorded.has(area.id)).length;
    return { id, nome: ELEMENTS[id].name, dominio: ELEMENTS[id].domain, descricao: ELEMENTS[id].description, pontos: score?.score ?? 0, porcentagem: score?.percentage ?? 0, areas: elementAreas.length, ativas };
  });

  return <AppLayout>
    <div className="elemental-pillars">
      <h1 className="sr-only">Pilares Elementais</h1>
      <CapaDeAba capa="pilares" variante="difusa" titulo="Pilares Elementais" subtitulo="Escolha um elemento, depois uma área" />
      <section className="pillars-explore" aria-labelledby="pillars-explore-title">
        <h3 id="pillars-explore-title" className="sr-only">Explore um elemento</h3>
        <PalcoPilares itens={itens} />
      </section>
      <EquilibrioElemental
        fatias={itens.map(({ id, pontos, porcentagem }) => ({ id, pontos, porcentagem, doOficio: pontos > 0 ? Math.min(100, Math.round(doOficio[id] / pontos * 100)) : 0 }))}
        total={total}
        areasAtivas={activeCount}
        className="ds-moldura"
      />
    </div>
  </AppLayout>;
};
