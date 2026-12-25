import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { AnelDoCiclo } from '@/components/enfermaria/AnelDoCiclo';
import { useEnfermaria } from '@/components/enfermaria/comum';
import { ROTA_DO_CICLO, estadoDoCiclo, previsaoCurta } from '@/lib/enfermaria/ciclo-menstrual';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/** Só existe para quem ligou o ciclo (ADR-037). Diz o dia e a data provável, sem fluxo, sintoma ou nota: a tela pode estar à vista. */
export function CartaoCiclo({ tamanho }: { tamanho: TamanhoCartao }) {
  const { registros, hoje } = useEnfermaria(), { diaDoCiclo, previsao, tamanho: ciclo } = estadoDoCiclo(registros, hoje);
  const nome = diaDoCiclo ? `Dia ${diaDoCiclo}` : 'Anotar o primeiro dia', detalhe = previsao ? previsaoCurta(previsao, hoje) : '';
  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="enfermaria" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to={ROTA_DO_CICLO} aria-label={`Meu ciclo: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Meu ciclo</Link></h3>
  </header>;
  const mini = <AnelDoCiclo dia={diaDoCiclo} tamanho={ciclo} menstruada={false} />, vazio = diaDoCiclo ? undefined : '';
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio}>{cabeca}
    <span className="sp-canto-baixo sp-mini-canto">{mini}</span>
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini">{mini}</span><div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div></div></div>;
}
