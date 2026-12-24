/**
 * Ayahuasca e remédio em uso (ADR-031, fase 4). Só aparece quando a pessoa diz que houve ou vai haver; nada é guardado. O app reconhece
 * alguns remédios pelo nome e nunca sugere parar nenhum.
 */
import { useState } from 'react';
import { remediosSensiveis } from '@/lib/altar/camada';
import { NA_BOTICA } from '@/lib/botica/nome';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

export function AvisoDaAyahuasca() {
  const [houve, setHouve] = useState(false), remedios = houve ? remediosSensiveis(useAppStore.getState().boticaSettings().itens, dailyDateKey(new Date())) : [];
  return <>
    <label className="altar-marcar"><input type="checkbox" checked={houve} onChange={e => setHouve(e.target.checked)} /><span>Com ayahuasca, ou penso em participar de uma</span></label>
    {houve && <div className="liceu-nota altar-aviso" role="note">
      {remedios.length > 0 && <p><strong>{NA_BOTICA.replace(/^n/, 'N')} você tem {new Intl.ListFormat('pt-BR').format(remedios)}.</strong></p>}
      <p>A ayahuasca pode causar uma reação grave com antidepressivos e com alguns remédios para dor, tosse, enxaqueca e atenção. Fale antes com quem receitou. O app não reconhece todos os remédios.</p>
      <p>Não pare nem pule um remédio por conta própria: parar de repente também faz mal, e muitos continuam no corpo por semanas.</p>
      <p>Agitação, febre, tremor, coração disparado ou confusão depois da cerimônia: ligue 192 ou vá ao pronto-socorro e conte o que tomou.</p>
    </div>}
  </>;
}
