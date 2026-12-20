import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { useEnfermaria } from '@/components/enfermaria/comum';
import { aMarcarPerto, emAberto, esperandoResposta, proximos, quando } from '@/lib/enfermaria/regras';
import { TIPOS_DE_ATENDIMENTO, problemasDe } from '@/lib/enfermaria/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { MiniPergaminho } from './miniaturas/Miniaturas';

/**
 * O atalho da Enfermaria no Santuário. Sem detalhe de saúde: só o tipo e o dia do próximo atendimento, e quantos
 * problemas estão em aberto. Nada de nome, parte do corpo ou especialidade, porque a tela pode estar à vista.
 */
export function CartaoEnfermaria({ tamanho }: { tamanho: TamanhoCartao }) {
  const estado = useEnfermaria();
  const proximo = proximos(estado, estado.hoje)[0];
  const perguntas = esperandoResposta(estado, estado.hoje).length, retornos = aMarcarPerto(estado, estado.hoje).length;
  const abertos = emAberto(problemasDe(estado.itens)).length;
  const nome = proximo ? `${TIPOS_DE_ATENDIMENTO[proximo.atendimento.tipo]} ${quando(proximo.dia, estado.hoje, proximo.hora)}`
    : perguntas ? 'Uma pergunta esperando' : retornos ? `${retornos} para marcar` : estado.itens.length || estado.registros.length ? 'Nada marcado' : 'Comece pelo corpo';
  const detalhe = [abertos ? `${abertos} em aberto` : '', proximo && retornos ? `${retornos} para marcar` : ''].filter(Boolean).join(' · ');

  /** Sem nada cadastrado nem marcado, o cartão vira um convite: texto quieto e um sinal de mais. */
  const vazio = !proximo && !perguntas && !retornos && !estado.itens.length && !estado.registros.length;

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="enfermaria" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/enfermaria" aria-label={`Enfermaria: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Enfermaria</Link></h3>
  </header>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div>;

  const mini = <MiniPergaminho />;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <span className="sp-canto-baixo sp-mini-canto">{mini}</span>
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini">{mini}</span>{texto}</div></div>;
}
