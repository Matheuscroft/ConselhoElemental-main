import { useId, useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { Mapa } from '@/lib/astrologia/mapa';
import { textoDoGrau } from '@/lib/astrologia/zodiaco';
import { cartasDoMapa, decanatoDoSol, FONTE_DAS_CORRESPONDENCIAS } from '@/lib/oraculo/astrologia';

/**
 * O Astrolábio no Oráculo (ADR-014, fase 3): a carta do decanato em que o Sol está hoje e as cartas do Sol, da Lua e
 * do Ascendente da pessoa. Fechado por padrão no alto da aba Cartas; só lê o mapa, que já é calculado no aparelho.
 */
export function CartasDoCeu({ mapa, hoje }: { mapa: Mapa | null; hoje: string }) {
  const id = useId();
  // Recalcula quando o dia muda; dentro do dia, o Sol anda menos de um grau.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sol = useMemo(() => decanatoDoSol(new Date()), [hoje]);
  const pontos = useMemo(() => mapa ? cartasDoMapa(mapa) : [], [mapa]);
  const semHora = !!mapa && !mapa.instante;
  return <details className="orac-tempo orac-ceu">
    <summary><span>As cartas no céu</span><small>{sol.carta.nome}</small></summary>
    <div className="orac-tempo-corpo">
      <section aria-labelledby={`${id}-hoje`}>
        <h4 id={`${id}-hoje`}>O Sol hoje</h4>
        <p>Em {textoDoGrau(sol.longitude)} de {sol.nomeDoSigno}, no {sol.decanato}º decanato: <strong>{sol.carta.nome}</strong>, {sol.planeta} em {sol.nomeDoSigno}. O Sol fica nele até os {sol.ate}° do signo, uns dez dias por decanato.</p>
      </section>

      <section aria-labelledby={`${id}-mapa`}>
        <h4 id={`${id}-mapa`}>No seu mapa</h4>
        {mapa ? <>
          <ul className="orac-tempo-lista orac-ceu-lista">
            {pontos.map(ponto => <li key={ponto.ponto}>
              <span><strong>{ponto.nome}</strong> em {ponto.signo}</span>
              <small>{[ponto.trunfos.map(carta => carta.nome).join(' ou '), ponto.decanatos.map(d => d.carta.nome).join(' ou ')].filter(Boolean).join(' · ')}</small>
            </li>)}
          </ul>
          {semHora && <p className="orac-nota">Sem a hora de nascimento, o mapa é do meio-dia: não há Ascendente, a Lua fica só no signo e, perto de uma troca, o Sol mostra os dois decanatos possíveis.</p>}
        </> : <p className="orac-nota">Com o seu mapa no <Link to="/astrolabio">Astrolábio</Link>, aparecem aqui as cartas do seu Sol, da sua Lua e do seu Ascendente.</p>}
      </section>

      <p className="orac-nota">Correspondências da {FONTE_DAS_CORRESPONDENCIAS}: o trunfo do signo e a carta do decanato, a fatia de 10° em que o astro está. Outras tradições usam outras tabelas. Nada aqui prevê nem soma pontos.</p>
    </div>
  </details>;
}
