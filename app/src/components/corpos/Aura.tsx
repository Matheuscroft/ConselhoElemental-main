/** A cor que passa e as manchas leves (ADR-032, fase 3), em palavras. Só aparece em Corpos. */
import { Link } from 'react-router-dom';
import { dataCurta } from '@/components/liceu/comum';
import { corpoPorId } from '@/lib/corpos/corpos';
import type { CorDaMare, Mancha } from '@/lib/corpos/aura';

export function Aura({ cor, manchas, verCor, verManchas, aoSoltar }: { cor: CorDaMare | null; manchas: readonly Mancha[]; verCor: boolean; verManchas: boolean; aoSoltar: (mancha: Mancha) => void }) {
  return <section className="ds-moldura" aria-labelledby="corpos-aura">
    <h2 id="corpos-aura" className="ds-titulo-ornado">Aura</h2>
    {verCor && <p className="corpos-cor">{cor ? <><i aria-hidden="true" style={{ background: cor.cor }} /><span><strong>{cor.nome}</strong>, pela Maré de {cor.quando}. {cor.quando === 'hoje' ? 'É uma cor que passa.' : 'Já está passando.'}</span></> : <span>Sem cor agora. Ela vem da <Link to="/mare">Maré</Link> e passa sozinha.</span>}</p>}
    {manchas.length > 0 && <ul className="liceu-lista liceu-fios">{manchas.map(mancha => <li key={mancha.id} className="corpos-mancha-lida">
      <div><strong>{mancha.nome}</strong><small>{mancha.de === 'ciclo' ? `Corpo ${corpoPorId(mancha.corpo).nome.toLowerCase()} · parado desde ${dataCurta(mancha.ultima!)}` : `Corpo ${corpoPorId(mancha.corpo).nome.toLowerCase()} · marcada por você nas Sombras`}</small></div>
      <div className="liceu-acoes">{mancha.de === 'ciclo'
        ? <><Link className="ds-elo" to="/ciclos">Retomar</Link><button type="button" className="ds-elo" onClick={() => aoSoltar(mancha)}>Deixei de lado</button></>
        : <Link className="ds-elo" to="/altar?aba=diario">Abrir as Sombras</Link>}</div>
    </li>)}</ul>}
    {verManchas && <p className="liceu-nota">{manchas.length > 0 ? 'Mancha leve não é culpa: fazer uma vez já tira. Se a escolha mudou, deixe de lado e ela sai.' : 'Nenhuma mancha. Ela só viria de um cuidado que você escolheu e parou, ou do que você mesmo marcar.'}</p>}
  </section>;
}
