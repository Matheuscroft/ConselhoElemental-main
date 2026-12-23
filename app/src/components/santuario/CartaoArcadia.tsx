import { Link } from 'react-router-dom';
import { diasDeLazer, useSemana } from '@/components/arcadia/Semana';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { horas } from '@/lib/arcadia/regras';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';
import { MiniArcadia } from './miniaturas/MiniArcadia';

/** O atalho da Arcádia no Santuário: os dias com lazer da semana e, nos maiores, as horas ao lado do trabalho. Sem títulos nem notas. */
export function CartaoArcadia({ tamanho }: { tamanho: TamanhoCartao }) {
  const { dias, diasComLazer, lazer, trabalho } = useSemana();
  const usa = useAppStore(state => state.arcadiaItens.length > 0 || state.arcadiaRegistros.length > 0);
  const vazio = !usa && !diasComLazer;
  const nome = diasComLazer ? `${diasDeLazer(diasComLazer)} de lazer` : vazio ? 'Um tempo pra você' : 'Semana em aberto';
  const detalhe = diasComLazer ? 'nesta semana' : vazio ? '' : 'Sem lazer ainda';
  const lado = [lazer !== null && `Lazer ${horas(lazer)}`, trabalho !== null && `Trabalho ${horas(trabalho)}`].filter(Boolean).join(' · ');

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="arcadia" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/arcadia" aria-label={`Arcádia: ${[nome, detalhe].filter(Boolean).join(' ')}.`}>Arcádia</Link></h3>
  </header>;
  const mini = <MiniArcadia dias={dias.map(dia => dia.lazer)} />, corpo = { className: 'sp-corpo sp-arcadia', 'data-tamanho': tamanho, 'data-vazio': vazio ? '' : undefined };
  if (tamanho === '1x1') return <div {...corpo}>{cabeca}
    <span className="sp-canto-baixo sp-arcadia-canto">{mini}</span>
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div {...corpo}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini">{mini}</span>
      <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}{!vazio && lado && <small>{lado}</small>}</div></div></div>;
}
