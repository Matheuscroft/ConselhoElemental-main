import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { ceuEm, proximasMudancas } from '@/lib/astrologia/ceu';
import { grauNoSigno } from '@/lib/astrologia/zodiaco';
import type { TamanhoCartao } from '@/lib/santuario/painel';

const dia = (data: Date) => data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });

/**
 * O Astrolábio no painel do Santuário: o céu de hoje. 1×1: a Lua em que signo está; 2×1 e 1×2: soma os astros retrógrados;
 * 2×2: soma a próxima mudança de signo. Não usa dado de nascimento: o Santuário fica à vista.
 */
export function CartaoAstrolabio({ tamanho }: { tamanho: TamanhoCartao }) {
  const { now } = useLiveDate();
  const hora = Math.floor(now.getTime() / 3_600_000);
  const { signo, fase, retrogrados, mudanca } = useMemo(() => {
    const agora = new Date(hora * 3_600_000 + 1_800_000);
    const ceu = ceuEm(agora);
    const proxima = proximasMudancas(agora)[0];
    return {
      signo: grauNoSigno(ceu.posicoes.find(posicao => posicao.id === 'lua')!.longitude).nome,
      fase: lunarSnapshot(agora).name,
      retrogrados: ceu.posicoes.filter(posicao => posicao.retrogrado).map(posicao => posicao.nome),
      mudanca: proxima ? `${proxima.name.replace('Entrada de ', '').replace(' em ', ' entra em ')}, ${dia(proxima.date)}` : null,
    };
  }, [hora]);
  const retro = retrogrados.length ? `Retrógrados: ${retrogrados.join(', ')}` : 'Nenhum astro retrógrado';

  return <div className="sp-corpo sp-astrolabio" data-tamanho={tamanho}>
    <header className="sp-cabeca"><GlifoCeu fase={fase} size={20} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/astrolabio?aba=ceu" aria-label={`Astrolábio: Lua em ${signo}, ${fase}. ${retro}.`}>Astrolábio</Link></h3>
      {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
    </header>
    {tamanho === '1x1' ? <p className="sp-valor" data-texto><strong>Lua em {signo}</strong><small>{fase}</small></p>
      : <div className="sp-treino-texto"><strong>Lua em {signo}</strong><small>{fase}</small></div>}
    {tamanho !== '1x1' && <p className="sp-nota">{retro}</p>}
    {tamanho === '2x2' && mudanca && <p className="sp-nota">{mudanca}</p>}
  </div>;
}
