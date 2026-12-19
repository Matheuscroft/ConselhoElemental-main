import { useState } from 'react';
import { tempo, tentar } from '@/components/liceu/comum';
import { sessoesDoDia } from '@/lib/atelie/registros';
import { secundariaSugerida } from '@/lib/atelie/pontos';
import { SECUNDARIAS, TIPOS_DE_SESSAO, eventosDe, obrasDe, tipoDe, topicosDe, type TipoDeSessao } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { Seletor } from '@/components/ui/Seletor';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

const NOMES = new Map(TIPOS_DE_SESSAO.map(tipo => [tipo.id, tipo.nome]));

/** As sessões de uma arte num dia e o formulário para registrar outra. O ciclo da arte é um só: os pontos saem da soma do dia. */
export function SessoesDoDia({ arteId, date }: { arteId: string; date: Date }) {
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const [tipo, setTipo] = useState<TipoDeSessao>('pratica'), [minutos, setMinutos] = useState('30'), [obraId, setObraId] = useState(''), [topicoId, setTopicoId] = useState(''), [eventoId, setEventoId] = useState('');
  const [secundaria, setSecundaria] = useState(''), [foco, setFoco] = useState(''), [erro, setErro] = useState('');
  const dia = dailyDateKey(date), arte = itens.find(item => item.id === arteId && item.kind === 'arte');
  if (!arte || arte.kind !== 'arte') return null;
  if (dia > dailyDateKey(new Date())) return <p className="liceu liceu-nota">A sessão se registra no dia, ou depois.</p>;
  const feitas = sessoesDoDia(registros, arteId, dia), obras = obrasDe(itens, arteId);
  const sugerida = secundariaSugerida(tipo, tipoDe(arte.tipo).pratica);
  const nomeDaObra = new Map(obras.map(obra => [obra.id, obra.titulo]));
  const proximos = eventosDe(itens, arteId).filter(item => item.dia >= dailyDateKey(new Date()) && !item.foiTrabalho);
  const topicos = topicosDe(itens, arteId).filter(item => !item.oculto && item.estado !== 'domino');

  return <div className="liceu atelie liceu-form">
    {feitas.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }}>{feitas.map(item => <li key={item.id} className="liceu-linha">
      <span>{NOMES.get(item.tipo)} · {tempo(item.minutos)}{item.obraId && nomeDaObra.get(item.obraId) ? ` · ${nomeDaObra.get(item.obraId)}` : ''}{item.foco ? ` · ${item.foco}` : ''}</span>
      <button type="button" className="ds-elo" aria-label={`Apagar ${NOMES.get(item.tipo)} de ${tempo(item.minutos)}`} onClick={() => useAppStore.getState().removerSessao(item.id)}>Apagar</button>
    </li>)}</ul>}
    <form className="liceu-form" onSubmit={evento => {
      evento.preventDefault();
      setErro(tentar(() => useAppStore.getState().registrarSessao(arteId, { dia, tipo, minutos: Number(minutos), obraId: obraId || undefined, topicoId: topicoId || undefined, eventoId: tipo === 'ensaio' && eventoId ? eventoId : undefined, foco, secundaria: secundaria || undefined })));
    }}>
      <div className="liceu-duas">
        <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo" value={tipo} onChange={valor => setTipo(valor as TipoDeSessao)} opcoes={TIPOS_DE_SESSAO.map(item => ({ valor: item.id, rotulo: item.nome }))} />
          <small>{TIPOS_DE_SESSAO.find(item => item.id === tipo)?.dica}</small></label>
        <label className="ds-campo"><span>Minutos</span><input type="number" inputMode="numeric" min={1} max={1440} value={minutos} onChange={e => setMinutos(e.target.value)} /></label>
      </div>
      {obras.length > 0 && <label className="ds-campo"><span>Obra (opcional)</span><Seletor rotulo="Obra (opcional)" value={obraId} onChange={setObraId}
        opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...obras.map(obra => ({ valor: obra.id, rotulo: obra.titulo }))]} /></label>}
      {tipo === 'ensaio' && proximos.length > 0 && <label className="ds-campo"><span>Ensaio para o evento (opcional)</span><Seletor rotulo="Ensaio para o evento (opcional)" value={eventoId} onChange={setEventoId}
        opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...proximos.map(evento => ({ valor: evento.id, rotulo: evento.titulo }))]} /></label>}
      {topicos.length > 0 && <label className="ds-campo"><span>Tópico do plano (opcional)</span><Seletor rotulo="Tópico do plano (opcional)" value={topicoId} onChange={setTopicoId}
        opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...topicos.map(topico => ({ valor: topico.id, rotulo: topico.titulo }))]} /></label>}
      <label className="ds-campo"><span>Foco (opcional)</span><input value={foco} onChange={e => setFoco(e.target.value)} maxLength={200} placeholder="Escalas, sombra, cena 3…" /></label>
      {tipo !== 'ensaio' && <label className="ds-campo"><span>Os 30% de fora de Fogo</span><Seletor rotulo="Os 30% de fora de Fogo" value={secundaria} onChange={setSecundaria}
        opcoes={[{ valor: '', rotulo: `Sugerida: ${SECUNDARIAS.find(item => item.id === sugerida)?.nome}` }, ...SECUNDARIAS.filter(item => item.id !== sugerida).map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>}
      <button type="submit" className="ds-botao" data-tipo="secundario">Registrar sessão</button>
    </form>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
