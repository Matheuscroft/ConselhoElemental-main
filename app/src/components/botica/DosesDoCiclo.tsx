import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { momentoDaDose, readBoticaSettings, unidadeDe, verboDe, doseAindaNaoChegou } from '@/lib/botica/itens';
import { horariosNoDia } from '@/lib/botica/fases';
import { PilulaIcone } from './PilulaIcone';
import { BoticaCycleLink } from './BoticaCycleLink';
import './doses-do-ciclo.css';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';
import { useConfirmar } from '@/components/morada/useConfirmar';

const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/**
 * No cartão do ciclo, as doses do dia como uma cartela: cada horário é um alvéolo. Marcar é "furar" o alvéolo;
 * a dose que ainda não chegou fica apagada (e pede um sim se a pessoa quiser marcar antes). Os registros são os da Botica.
 */
export function DosesDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const botica = useAppStore(state => state.user.botica);
  const take = useAppStore(state => state.takeBoticaDose), undo = useAppStore(state => state.undoBoticaDose);
  const [erro, setErro] = useState('');
  const [pedir, confirmacao] = useConfirmar();
  const settings = readBoticaSettings(botica);
  const item = settings.itens.find(entry => entry.id === habit.sourceRefId);
  if (!item) return <BoticaCycleLink habit={habit} date={date} />;

  const dia = dailyDateKey(date), agora = new Date(), verbo = verboDe(item.forma);
  const horarios = horariosNoDia(item, dia), quantidades = [...new Set(horarios.map(h => h.dose))];
  const comum = quantidades.length === 1 ? `${quantidades[0].toLocaleString('pt-BR')} ${unidadeDe(item.forma, quantidades[0])} por vez` : null;
  const legenda = [comum, item.instrucoes].filter(Boolean).join(', ');

  const agir = (acao: () => void) => {
    try { acao(); setErro(''); }
    catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível marcar.'); }
  };

  return <div className="doses-ciclo botica" onClick={event => event.stopPropagation()}>
    <ul className="doses-cartela">
      {horarios.map(horario => {
        const registro = (habit.dailyEntries ?? []).find(entry => entry.dateKey === dia && entry.doseId === horario.id);
        const pulada = !registro && settings.pulos.some(p => p.itemId === item.id && p.doseId === horario.id && p.dateKey === dia);
        const cedo = !registro && !pulada && momentoDaDose(date, horario.hora) > agora;
        const estado = registro ? 'tomada' : pulada ? 'pulada' : cedo ? 'depois' : 'agora';
        const rotulo = registro ? `${verbo.passado} ${hora(registro.recordedAt)}` : pulada ? 'pulada' : cedo ? 'mais tarde' : verbo.infinitivo;
        const marcar = () => {
          if (registro) { agir(() => undo(item.id, horario.id, date)); return; }
          const tomar = () => agir(() => { take(item.id, horario.id, date); });
          if (doseAindaNaoChegou(date, horario.hora, new Date())) pedir({ titulo: `Ainda não são ${horario.hora}`, texto: 'Quer marcar essa dose agora?', acao: 'Marcar agora', tipo: 'primario', aoConfirmar: tomar });
          else tomar();
        };
        const quantidade = `${horario.dose.toLocaleString('pt-BR')} ${unidadeDe(item.forma, horario.dose)}`;
        return <li key={horario.id}>
          <button type="button" role="checkbox" aria-checked={!!registro} className="doses-alveolo" data-estado={estado} onClick={marcar}
            aria-label={`Dose das ${horario.hora}, ${quantidade}: ${rotulo}`}>
            <span className="doses-bolha" aria-hidden="true">
              {registro ? <Check size={22} strokeWidth={2.6} /> : <PilulaIcone forma={item.forma} aparencia={item.aparencia} nome={item.nome} tamanho={26} />}
            </span>
            <span className="doses-texto"><strong>{horario.hora}</strong><small>{comum ? rotulo : `${quantidade}, ${rotulo}`}</small></span>
          </button>
        </li>;
      })}
    </ul>
    {erro && <p className="doses-erro" role="alert">{erro}</p>}
    <div className="doses-rodape">
      <span>{legenda}</span>
      <Link className="doses-elo" to="/botica" aria-label={`Abrir ${NOME_DA_BOTICA}`}>{NOME_DA_BOTICA}<ArrowUpRight size={14} aria-hidden="true" /></Link>
    </div>
    {confirmacao}
  </div>;
}
