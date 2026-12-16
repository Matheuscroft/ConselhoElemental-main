import { useId, useState } from 'react';
import { Check, Clock, RotateCcw } from 'lucide-react';
import { DIAS_PARA_CONFIRMAR, paraConfirmar, topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

const semanasDesde = (desde: string, hoje: string) => Math.max(1, Math.floor((new Date(`${hoje}T12:00:00`).getTime() - new Date(`${desde}T12:00:00`).getTime()) / 604800000));

/** "Continua firme?": tópicos marcados "domino" há um mês ou mais. Sem cobrança, sem pontos; "Depois" só esconde até a próxima visita. */
export function PerguntaFirme({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const [depois, setDepois] = useState<readonly string[]>([]);
  const hoje = dailyDateKey(new Date());
  const lista = paraConfirmar(idioma, topicosDe(idioma), hoje).filter(item => !depois.includes(item.id));
  if (!lista.length) return null;
  const { confirmarFirmeza, marcarTopicos } = useAppStore.getState();

  return <section aria-labelledby={`${id}-firme`}>
    <div className="ds-secao"><h2 id={`${id}-firme`}>Continua firme?</h2></div>
    <p className="idiomas-nota">Você marcou como dominados há mais de {DIAS_PARA_CONFIRMAR} dias. Confirme ou volte para revisar; não muda pontos.</p>
    <ul className="idiomas-topicos idiomas-firme">{lista.slice(0, 5).map(topico => <li key={topico.id}>
      <div className="idiomas-dados">
        <strong>{topico.nome}</strong>
        <small>{rotuloDoNivel(idioma.escala, topico.nivel)} · domina há {semanasDesde(idioma.marcas[topico.id].desde, hoje)} semanas</small>
      </div>
      <div className="idiomas-acoes">
        <button type="button" className="ds-elo" aria-label={`${topico.nome}: continua firme`} onClick={() => confirmarFirmeza(idioma.id, topico.id)}><Check size={16} aria-hidden="true" />Firme</button>
        <button type="button" className="ds-elo" aria-label={`${topico.nome}: preciso revisar`} onClick={() => marcarTopicos(idioma.id, [topico.id], 'revisar')}><RotateCcw size={16} aria-hidden="true" />Revisar</button>
        <button type="button" className="ds-elo" aria-label={`${topico.nome}: perguntar depois`} onClick={() => setDepois(atual => [...atual, topico.id])}><Clock size={16} aria-hidden="true" />Depois</button>
      </div>
    </li>)}</ul>
    {lista.length > 5 && <p className="idiomas-nota">E mais {lista.length - 5} para confirmar.</p>}
  </section>;
}
