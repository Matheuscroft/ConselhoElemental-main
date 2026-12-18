import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { FrenteDaCarta, VersoDaCarta } from '@/components/oraculo/Carta';
import { chaveDoDia } from '@/lib/mare/registros';
import { cartaPorId } from '@/lib/oraculo/cartas';
import { cartaDoDia, lerLeituras } from '@/lib/oraculo/leitura';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/** O atalho do Oráculo no painel do Santuário: só a carta do dia. Perguntas, anotações e outras leituras ficam dentro do módulo. */
export function CartaoOraculo({ tamanho }: { tamanho: TamanhoCartao }) {
  const guardadas = useAppStore(state => state.leiturasDoOraculo);
  const leitura = cartaDoDia(lerLeituras(guardadas), chaveDoDia(new Date()));
  const item = leitura?.mesa.find(carta => carta.virada), carta = item && cartaPorId(item.carta);
  const nome = carta ? carta.nome : leitura ? 'Sua carta está fechada' : 'Tirar a carta do dia';
  const sentido = item?.invertida ? 'Invertida' : '', palavras = carta?.palavras.join(', ') ?? '';

  return <div className="sp-corpo" data-tamanho={tamanho}>
    <header className="sp-cabeca"><ArcaneIcon name="oraculo" size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to={leitura ? `/oraculo?leitura=${encodeURIComponent(leitura.id)}` : '/oraculo'}
        aria-label={[`Oráculo: ${nome}`, sentido, palavras].filter(Boolean).join('. ') + '.'}>Oráculo</Link></h3>
      {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
    </header>
    {tamanho === '1x1' ? <><span className="sp-canto-baixo sp-oraculo-carta">{carta ? <FrenteDaCarta carta={carta} invertida={item.invertida} /> : <VersoDaCarta />}</span>
      <p className="sp-valor" data-texto><strong>{nome}</strong>{sentido && <small>{sentido}</small>}</p></> : <div className="sp-oraculo">
      <span className="sp-oraculo-carta">{carta ? <FrenteDaCarta carta={carta} invertida={item.invertida} /> : <VersoDaCarta />}</span>
      <div className="sp-treino-texto"><strong>{nome}</strong>{sentido && <small>{sentido}</small>}{palavras && <small>{palavras}</small>}</div>
    </div>}
  </div>;
}
