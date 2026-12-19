import { useState } from 'react';
import { Plus } from 'lucide-react';
import { tempo } from '@/components/liceu/comum';
import { atividadeDe } from '@/lib/atelie/atividades';
import { sessoesDoDia } from '@/lib/atelie/registros';
import { TIPOS_DE_SESSAO, obrasDe, type Arte, type RegistroDeSessao } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { FolhaDaSessao } from './FolhaDaSessao';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

const NOMES = new Map(TIPOS_DE_SESSAO.map(tipo => [tipo.id, tipo.nome]));

/** O nome de uma sessão: a atividade, ou o tipo nas sessões de antes da fase 5. */
export const nomeDaSessao = (arte: Arte, sessao: RegistroDeSessao) => atividadeDe(arte.tipo, sessao.atividade)?.nome ?? NOMES.get(sessao.tipo) ?? 'Sessão';

/** As sessões de uma arte num dia e o botão que abre a folha para registrar outra. O ciclo da arte é um só: os pontos saem da soma do dia. */
export function SessoesDoDia({ arteId, date, botao = true }: { arteId: string; date: Date; botao?: boolean }) {
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const [aberta, setAberta] = useState(false);
  const dia = dailyDateKey(date), arte = itens.find((item): item is Arte => item.id === arteId && item.kind === 'arte');
  if (!arte) return null;
  if (dia > dailyDateKey(new Date())) return <p className="liceu liceu-nota">A sessão se registra no dia, ou depois.</p>;
  const feitas = sessoesDoDia(registros, arteId, dia);
  const nomeDaObra = new Map(obrasDe(itens, arteId).map(obra => [obra.id, obra.titulo]));

  return <div className="liceu atelie liceu-form">
    {feitas.length > 0 ? <ul className="liceu-lista" style={{ gap: 0 }}>{feitas.map(item => <li key={item.id} className="liceu-linha">
      <span>{nomeDaSessao(arte, item)} · {tempo(item.minutos)}{item.obraId && nomeDaObra.get(item.obraId) ? ` · ${nomeDaObra.get(item.obraId)}` : ''}{item.foco ? ` · ${item.foco}` : ''}</span>
      <button type="button" className="ds-elo" aria-label={`Apagar ${nomeDaSessao(arte, item)} de ${tempo(item.minutos)}`} onClick={() => useAppStore.getState().removerSessao(item.id)}>Apagar</button>
    </li>)}</ul> : <p className="liceu-nota">Nenhuma sessão {dia === dailyDateKey(new Date()) ? 'hoje' : 'neste dia'}.</p>}
    {botao && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberta(true)}><Plus size={16} aria-hidden="true" />Registrar sessão</button>}
    <FolhaDaSessao arte={arte} dia={dia} aberta={aberta} aoFechar={() => setAberta(false)} />
  </div>;
}
