import { useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CupSoda, GlassWater, Milk, Plus, Undo2 } from 'lucide-react';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { dailyDateKey, dailyQuantity } from '@/lib/cycles/daily-tracking';
import {
  LIMITES, UNIDADE_AGUA, metaDoDia, passouDoLimiteNaHora, readHydrationSettings, recipientesRapidos, type TipoRecipiente,
} from '@/lib/hidratacao/meta';
import './agua-do-ciclo.css';

const numero = (valor: number) => valor.toLocaleString('pt-BR');
const ICONE: Record<TipoRecipiente, typeof GlassWater> = { copo: GlassWater, caneca: CupSoda, garrafa: Milk, squeeze: Milk };

/** A água do dia deste ciclo: o que foi registrado, a meta que vale na data e o nível de 0 a 1. */
function aguaDoDia(habit: Habit, date: Date) {
  const meta = metaDoDia(habit.dailyEntries ?? [], dailyDateKey(date)) ?? habit.dailyTracking?.target ?? 0;
  const { items, total } = dailyQuantity(habit.dailyEntries ?? [], date, UNIDADE_AGUA);
  return { items, total, meta, nivel: meta > 0 ? Math.min(1, total / meta) : 0 };
}

/** O fundo do cartão: a água sobe com o que já foi bebido no dia. Só desenho. */
export function FundoDeAgua({ habit, date }: { habit: Habit; date: Date }) {
  const { nivel } = aguaDoDia(habit, date);
  return <span className="agua-fundo" aria-hidden="true" data-cheio={nivel >= 1 ? '' : undefined} data-vazio={nivel === 0 ? '' : undefined}
    style={{ '--nivel': nivel } as CSSProperties}><span className="agua-massa" /></span>;
}

/** Os controles de encher: recipientes de um toque, valor livre e desfazer o último. Os registros são os do módulo. `soSomar` tira a leitura e o rodapé, onde a tela já os mostra. */
export function AguaDoCiclo({ habit, date, soSomar }: { habit: Habit; date: Date; soSomar?: boolean }) {
  const hydration = useAppStore(state => state.user.hydration);
  const drinkWater = useAppStore(state => state.drinkWater), drinkWaterAmount = useAppStore(state => state.drinkWaterAmount);
  const undoWater = useAppStore(state => state.undoWater);
  const [outro, setOutro] = useState(false);
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');

  const { items, total, meta } = aguaDoDia(habit, date);
  const rapidos = recipientesRapidos(readHydrationSettings(hydration).recipientes, habit.dailyEntries ?? [], 3);
  const ultimo = items.length ? items.reduce((a, b) => Date.parse(b.recordedAt) >= Date.parse(a.recordedAt) ? b : a) : null;
  const situacao = total >= meta ? total > meta ? `Meta alcançada, +${numero(total - meta)} ml` : 'Meta alcançada' : `Faltam ${numero(meta - total)} ml`;
  const excesso = date.toDateString() === new Date().toDateString() && passouDoLimiteNaHora(items, new Date());

  const agir = (acao: () => void) => {
    try { acao(); setErro(''); return true; }
    catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível registrar.'); return false; }
  };
  const somarOutro = (event: FormEvent) => {
    event.preventDefault();
    if (agir(() => { drinkWaterAmount(Number(valor), date); })) { setValor(''); setOutro(false); }
  };

  return <div className="agua-ciclo" onClick={event => event.stopPropagation()}>
    {!soSomar && <p className="agua-leitura" role="status">
      <strong>{numero(total)}</strong><span>de {numero(meta)} ml</span><em>{situacao}</em>
    </p>}
    <div className="agua-goles" data-curto="">
      {rapidos.map(recipiente => {
        const Icone = ICONE[recipiente.tipo] ?? GlassWater;
        return <button key={recipiente.id} type="button" className="ds-botao" data-tipo="secundario" title={recipiente.nome} aria-label={`Somar ${recipiente.nome}, ${numero(recipiente.volumeMl)} ml`}
          onClick={() => agir(() => { drinkWater(recipiente.id, date); })}>
          <Icone size={16} strokeWidth={1.7} aria-hidden="true" />
          +{numero(recipiente.volumeMl)}
        </button>;
      })}
      <button type="button" className="ds-botao" data-tipo="secundario" aria-expanded={outro} aria-label="Somar outra quantidade" onClick={() => setOutro(!outro)}>
        <Plus size={16} strokeWidth={1.7} aria-hidden="true" />Outro
      </button>
    </div>
    {outro && <form className="agua-outro" onSubmit={somarOutro}>
      <label><span className="sr-only">Quantidade em ml</span>
        <input type="number" inputMode="numeric" min={LIMITES.volumeMinMl} max={LIMITES.volumeMaxMl} step={1} required autoFocus
          placeholder="ml" value={valor} onChange={event => setValor(event.target.value)} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario" data-curto="">Somar</button>
    </form>}
    {excesso && <p className="agua-alerta" role="alert">Mais de 1 L em uma hora: vá com calma.</p>}
    {erro && <p className="agua-alerta" role="alert">{erro}</p>}
    {!soSomar && <div className="agua-rodape">
      {ultimo ? <button type="button" className="agua-elo" onClick={() => agir(() => undoWater(ultimo.id))}>
        <Undo2 size={15} aria-hidden="true" />Desfazer {numero(ultimo.quantity)} ml</button> : <span />}
      <Link className="agua-elo" to="/hidratacao">Abrir Hidratação<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>}
  </div>;
}
