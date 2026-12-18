import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { tempoRestante } from '@/components/metas-do-ceu/formato';
import { useContagem } from '@/components/metas-do-ceu/Contar';
import { frase, perdida } from '@/lib/metas-do-ceu/contagem';
import { SIGNOS } from '@/lib/astrologia/zodiaco';
import { metaDe, paraFechar } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia, momentoEm, momentosDaLua, nomeDaEstacao, periodoEm } from '@/lib/metas-do-ceu/periodos';
import { TEXTOS_DOS_MOMENTOS, TEXTOS_DOS_SIGNOS } from '@/lib/metas-do-ceu/textos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/**
 * As metas no painel do Santuário. 1×1: a etapa do signo; 2×1 e 1×2: soma a meta da estação; 2×2: soma o momento da Lua.
 * O texto da intenção da Lua nunca aparece aqui: é pessoal, e o Santuário fica à vista.
 */
export function CartaoMetas({ tamanho }: { tamanho: TamanhoCartao }) {
  const { now } = useLiveDate();
  const hoje = chaveDoDia(now);
  const metas = useAppStore(state => state.metasDoCeu);
  const { estacao, signo, momento } = useMemo(() => {
    const ciclo = periodoEm('moon', hoje);
    return { estacao: periodoEm('season', hoje), signo: periodoEm('sign', hoje), momento: momentoEm(momentosDaLua(ciclo), hoje) };
  }, [hoje]);
  const metaDaEstacao = metaDe(metas, estacao), etapa = metaDe(metas, signo), esperando = paraFechar(metas, hoje).length;
  const nomeDoSigno = SIGNOS[signo.signo ?? 0], textos = TEXTOS_DOS_SIGNOS[signo.signo ?? 0];
  const nome = nomeDaEstacao(estacao.inicio, metaDaEstacao?.hemisferio ?? savedHemisphere());
  const principal = etapa?.texto ?? metaDaEstacao?.texto ?? textos.verbo;
  // A contagem da que está à mostra (a etapa, senão a estação). A da Lua nunca aparece aqui.
  const contagem = useContagem(etapa ?? metaDaEstacao), conta = contagem && !perdida(contagem) ? frase(contagem) : null;
  const resumo = esperando ? (esperando === 1 ? 'Uma meta para fechar' : `${esperando} metas para fechar`) : conta ? `${conta}, ${tempoRestante(hoje, (etapa ?? metaDaEstacao)?.fim ?? signo.fim)}` : `${nomeDoSigno}, ${tempoRestante(hoje, signo.fim)}`;
  const grande = tamanho !== '1x1';

  return <div className="sp-corpo sp-metas" data-tamanho={tamanho}>
    <header className="sp-cabeca"><GlifoCeu signo={nomeDoSigno} size={20} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/estacoes" aria-label={`Metas: ${principal}. ${resumo}.`}>Metas</Link></h3>
      {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
    </header>
    {tamanho === '1x1' ? <p className="sp-valor" data-texto><strong>{principal}</strong><small>{resumo}</small></p>
      : <div className="sp-treino-texto"><strong>{principal}</strong><small>{resumo}</small></div>}
    {grande && etapa && <p className="sp-nota">{nome}: {metaDaEstacao?.texto ?? 'sem meta ainda'}</p>}
    {tamanho === '2x2' && <p className="sp-nota">Lua: {TEXTOS_DOS_MOMENTOS[momento.id].verbo}. {TEXTOS_DOS_MOMENTOS[momento.id].convite}</p>}
  </div>;
}
