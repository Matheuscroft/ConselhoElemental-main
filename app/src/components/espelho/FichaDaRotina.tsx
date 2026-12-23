import { ArrowUpRight, Check, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { tempo } from '@/components/liceu/comum';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { tempoDaRotina } from '@/lib/espelho/catalogo';
import { ferramentaDaSubarea, type FerramentaId } from '@/lib/espelho/ferramentas';
import { textoDaAgenda } from '@/lib/espelho/rotinas';
import type { Rotina } from '@/lib/espelho/tipos';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import { cicloDaRotina } from '@/stores/app/espelho';
import { isHabitCompletedOnDate } from '@/stores/app/helpers';
import { useAppStore } from '@/stores/appStore';
import { Retrato } from './Retrato';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

const INICIAIS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'], NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** A ficha de uma rotina: os sete últimos dias, os passos na ordem e o ajuste. */
export function FichaDaRotina({ rotina, passos, deHoje, aoFechar, aoAjustar, aoFazer }: {
  rotina: Rotina; passos: readonly { id: string; titulo: string; minutos?: number; feito: boolean; ferramenta: FerramentaId }[]; deHoje: boolean; aoFechar: () => void; aoAjustar: () => void; /** Traz a rotina para o espelho. */ aoFazer?: () => void;
}) {
  const ciclo = cicloDaRotina(useAppStore(state => state.habits), rotina.id), minutos = tempoDaRotina(passos), feitos = passos.filter(passo => passo.feito).length;
  const semana = ciclo ? Array.from({ length: 7 }, (_, i) => { const dia = new Date(); dia.setHours(12, 0, 0, 0); dia.setDate(dia.getDate() - 6 + i); return { dia, hoje: i === 6, feito: isHabitCompletedOnDate(ciclo, dia), devido: habitMatchesDate(ciclo, dia) }; }) : [];
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha ev-ficha">
      <DialogHeader className="ev-ficha-topo">
        <Retrato ferramenta={passos[0]?.ferramenta ?? ferramentaDaSubarea(rotina.subarea)} fracao={deHoje ? feitos / passos.length : undefined} tamanho="grande" />
        <DialogTitle>{rotina.titulo}</DialogTitle>
        <DialogDescription>{textoDaAgenda(rotina)}{minutos ? ` · ${tempo(minutos)}` : ''}</DialogDescription>
      </DialogHeader>
      {semana.length > 0 && <ol className="ev-semana" aria-label="Os sete últimos dias">{semana.map(({ dia, hoje, feito, devido }) => <li key={dia.toDateString()} data-feito={feito || undefined} data-hoje={hoje || undefined} data-folga={!devido || undefined}
        aria-label={`${hoje ? 'Hoje' : NOMES[dia.getDay()]}: ${feito ? 'feita' : devido ? hoje ? 'ainda não' : 'não marcada' : 'sem rotina'}`}><i aria-hidden="true">{feito && <Check size={16} />}</i><span aria-hidden="true">{hoje ? 'Hoje' : INICIAIS[dia.getDay()]}</span></li>)}</ol>}
      <div className="ev-ficha-acoes">
        {aoFazer && <button type="button" className="ds-botao ev-larga" data-tipo="primario" onClick={aoFazer}>Abrir no espelho</button>}
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoAjustar}><Pencil size={16} aria-hidden="true" />Ajustar</button>
        <Link className="ds-botao" data-tipo="fantasma" to="/ciclos">Ver em Ciclos<ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <section className="ev-vezes" aria-labelledby="rotina-passos">
        <h3 id="rotina-passos">{passos.length === 1 ? 'O passo' : 'Os passos'}</h3>
        {passos.length ? <ol className="ev-ordem">{passos.map(passo => <li key={passo.id} data-feito={passo.feito || undefined}><Retrato ferramenta={passo.ferramenta} /><span><strong>{passo.titulo}</strong><small>{passo.feito ? 'Feito hoje' : passo.minutos ? tempo(passo.minutos) : 'Sem tempo previsto'}</small></span></li>)}</ol>
          : <p className="liceu-nota">Esta rotina está sem passos. Toque em Ajustar para pôr o primeiro.</p>}
      </section>
    </DialogContent>
  </Dialog>;
}
