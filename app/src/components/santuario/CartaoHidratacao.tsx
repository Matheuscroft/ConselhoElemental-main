import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Droplet, Plus } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { findHydrationHabit } from '@/stores/app/hydration';
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, calcularMetaDiaria, metaAlcancada, passouDoLimiteNaHora, readHydrationSettings, recipientesRapidos, type Recipiente } from '@/lib/hidratacao/meta';
import type { TamanhoCartao } from '@/lib/santuario/painel';

const numero = (valor: number) => valor.toLocaleString('pt-BR');
const BOTOES: Record<TamanhoCartao, number> = { '1x1': 1, '2x1': 1, '1x2': 2, '2x2': 4 };

/** O cartão da água no painel do Santuário. O menor mostra o nível do dia; os maiores registram com um toque. */
export function CartaoHidratacao({ tamanho }: { tamanho: TamanhoCartao }) {
  const hydration = useAppStore(state => state.user.hydration), habits = useAppStore(state => state.habits);
  const drinkWater = useAppStore(state => state.drinkWater), undoWater = useAppStore(state => state.undoWater);
  const [feito, setFeito] = useState<{ id: string; texto: string } | null>(null);
  const [erro, setErro] = useState('');

  const settings = readHydrationSettings(hydration), habit = findHydrationHabit(habits), agora = new Date();
  const alvo = habit?.dailyTracking?.target ?? calcularMetaDiaria(settings.perfil).metaMl;
  const { items, total } = dailyQuantity(habit?.dailyEntries ?? [], agora, UNIDADE_AGUA);
  const nivel = alvo ? Math.min(1, total / alvo) : 0;
  const alcance = metaAlcancada(items, alvo);
  const situacao = !alcance ? `Faltam ${numero(Math.max(0, alvo - total))} ml`
    : alcance.excedenteMl > 0 ? `Meta alcançada, +${numero(alcance.excedenteMl)} ml` : 'Meta alcançada';
  const excesso = passouDoLimiteNaHora(items, agora);
  const rapidos = recipientesRapidos(settings.recipientes, habit?.dailyEntries ?? [], BOTOES[tamanho]);

  const beber = (recipiente: Recipiente) => {
    try { setFeito({ id: drinkWater(recipiente.id), texto: `+${numero(recipiente.volumeMl)} ml` }); setErro(''); }
    catch { setErro('Não foi possível registrar agora.'); }
  };
  // Só desfaz o que foi registrado por este cartão e ainda existe.
  const desfazivel = feito && items.some(item => item.id === feito.id) ? feito : null;

  const cabeca = <header className="sp-cabeca">
    <Droplet size={22} className="sp-sigilo" aria-hidden="true" />
    <h3><Link className="sp-esticado" to="/hidratacao" aria-label={`Hidratação: ${numero(total)} de ${numero(alvo)} ml hoje. ${situacao}.`}>Hidratação</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const quantidade = <p className="sp-agua-total"><strong>{numero(total)}</strong> <small>de {numero(alvo)} ml</small></p>;
  const retorno = <>
    {desfazivel
      ? <p className="sp-agua-retorno" role="status"><span>{desfazivel.texto}</span>
        <button type="button" className="ds-elo" onClick={() => { undoWater(desfazivel.id); setFeito(null); }}>Desfazer</button></p>
      : <p className="sp-nota" role="status">{situacao}</p>}
    {erro && <p className="sp-erro" role="alert">{erro}</p>}
  </>;
  const botoes = <div className="sp-goles">{rapidos.map(recipiente =>
    <button key={recipiente.id} type="button" className="ds-botao sp-marcar" data-tipo="secundario" data-curto="" aria-label={`Beber ${recipiente.nome}, ${numero(recipiente.volumeMl)} ml`} onClick={() => beber(recipiente)}>
      <Plus size={16} aria-hidden="true" /><span><strong>{numero(recipiente.volumeMl)} ml</strong><small>{recipiente.nome}</small></span>
    </button>)}</div>;
  const aviso = excesso && <p className="sp-agua-alerta" role="alert">Mais de 1 L em uma hora: vá com calma.</p>;

  const onda = <span className="sp-onda" data-cheia={nivel >= 1 ? '' : undefined} style={{ '--nivel': nivel } as CSSProperties} aria-hidden="true" />;
  // O menor é o próprio copo: a água sobe no cartão até o nível do dia, e o botão redondo registra o recipiente de sempre.
  if (tamanho === '1x1') {
    const gole = rapidos[0];
    return <div className="sp-corpo" data-tamanho={tamanho}>{onda}{cabeca}
      <p className="sp-valor"><strong>{numero(total)}</strong>
        <small role="status">{desfazivel ? <><b>{desfazivel.texto}</b> · <button type="button" className="sp-desfazer" onClick={() => { undoWater(desfazivel.id); setFeito(null); }}>Desfazer</button></> : `de ${numero(alvo)} ml`}</small></p>
      {erro && <p className="sp-erro" role="alert">{erro}</p>}
      {gole && <button type="button" className="ds-botao sp-acao" data-tipo="secundario" data-icone="" aria-label={`Beber ${gole.nome}, ${numero(gole.volumeMl)} ml`} onClick={() => beber(gole)}><Plus size={22} aria-hidden="true" /></button>}
    </div>;
  }

  // Nos maiores a água sobe do mesmo jeito; o total e os goles ficam por cima.
  if (tamanho === '2x1') return <div className="sp-corpo" data-tamanho={tamanho}>{onda}{cabeca}
    <div className="sp-linha-larga">
      {/* Só cabem duas linhas sob o total: com o aviso de saúde, ele toma o lugar da situação. */}
      <div className="sp-proxima">{quantidade}{(!excesso || desfazivel || erro) && retorno}{aviso}</div>{botoes}</div></div>;

  return <div className="sp-corpo" data-tamanho={tamanho}>{onda}{cabeca}
    <div className="sp-agua-topo"><div>{quantidade}{retorno}</div></div>
    {botoes}{aviso}</div>;
}
