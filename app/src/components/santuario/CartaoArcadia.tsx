import { Link } from 'react-router-dom';
import { diasDeLazer, useSemana } from '@/components/arcadia/Semana';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { horas } from '@/lib/arcadia/regras';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/** O atalho da Arcádia no Santuário: os dias com lazer da semana e, nos maiores, as horas ao lado do trabalho. Sem títulos nem notas. */
export function CartaoArcadia({ tamanho }: { tamanho: TamanhoCartao }) {
  const { diasComLazer, lazer, trabalho } = useSemana();
  const usa = useAppStore(state => state.arcadiaItens.length > 0 || state.arcadiaRegistros.length > 0);
  const vazio = !usa && !diasComLazer;
  const nome = diasComLazer ? `${diasDeLazer(diasComLazer)} de lazer` : vazio ? 'Um tempo pra você' : 'Semana em aberto';
  const detalhe = diasComLazer ? 'nesta semana' : vazio ? '' : 'Sem lazer ainda';
  const lado = [lazer !== null && `Lazer ${horas(lazer)}`, trabalho !== null && `Trabalho ${horas(trabalho)}`].filter(Boolean).join(' · ');

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="arcadia" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/arcadia" aria-label={`Arcádia: ${[nome, detalhe].filter(Boolean).join(' ')}.`}>Arcádia</Link></h3>
  </header>;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}{!vazio && lado && <small>{lado}</small>}</div></div>;
}
