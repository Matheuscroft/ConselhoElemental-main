import { useId, useState } from 'react';
import { Download } from 'lucide-react';
import { baixar } from '@/lib/mare/exportar';
import { paraCsv, paraJson, type OraculoParaExportar } from '@/lib/oraculo/exportar';

/** Exportar (ADR-014, fase 4): só por ação da pessoa; perguntas e anotações só se ela marcar. */
export function ExportarOraculo({ oraculo, hoje }: { oraculo: OraculoParaExportar; hoje: string }) {
  const id = useId();
  const [incluirPerguntas, setIncluirPerguntas] = useState(false), [incluirAnotacoes, setIncluirAnotacoes] = useState(false), [aviso, setAviso] = useState('');
  const exportar = (formato: 'csv' | 'json') => {
    const opcoes = { incluirPerguntas, incluirAnotacoes }, nome = `oraculo-${hoje}`;
    if (formato === 'csv') baixar(`${nome}.csv`, paraCsv(oraculo.leituras, opcoes), 'text/csv');
    else baixar(`${nome}.json`, paraJson(oraculo, opcoes), 'application/json');
    const levou = [incluirPerguntas && 'as perguntas', incluirAnotacoes && 'as anotações'].filter(Boolean).join(' e ');
    setAviso(`Arquivo ${formato.toUpperCase()} baixado no seu aparelho, ${levou ? `com ${levou}` : 'sem perguntas nem anotações'}. Guarde-o com cuidado.`);
  };
  return <section className="orac-exportar" aria-labelledby={`${id}-titulo`}>
    <h3 id={`${id}-titulo`}>Exportar o Oráculo</h3>
    <p className="orac-nota">Um arquivo no seu aparelho, para guardar ou abrir numa planilha. O CSV traz uma linha por carta das leituras; o JSON traz tudo: leituras, tiragens próprias, cuidados do baralho e estudo.</p>
    <label className="orac-marca"><input type="checkbox" checked={incluirPerguntas} onChange={event => setIncluirPerguntas(event.target.checked)} /> Incluir as perguntas</label>
    <label className="orac-marca"><input type="checkbox" checked={incluirAnotacoes} onChange={event => setIncluirAnotacoes(event.target.checked)} /> Incluir as anotações (das leituras, das cartas, das revisitas e dos cuidados)</label>
    <div className="orac-acoes">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => exportar('csv')}><Download size={16} aria-hidden="true" />Exportar CSV</button>
      <button type="button" className="ds-elo" onClick={() => exportar('json')}><Download size={16} aria-hidden="true" />Exportar JSON</button>
    </div>
    <p className="orac-nota" role="status">{aviso}</p>
  </section>;
}
