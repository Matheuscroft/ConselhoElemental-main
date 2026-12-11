import { Link } from 'react-router-dom';
import { leiturasNaJanela } from '@/lib/metas-do-ceu/oraculo';
import { useAppStore } from '@/stores/appStore';
import { dia } from './formato';

/**
 * As leituras do Oráculo dentro de um ciclo da Lua (ADR-015, fase 3). Só leitura: abre cada uma no Diário do Oráculo.
 * As tiragens de Lua Nova e Lua Cheia, quando existirem, aparecem aqui sem mudança.
 */
export function LeiturasDoCiclo({ inicio, fim }: { readonly inicio: string; readonly fim: string }) {
  const leituras = useAppStore(state => state.leiturasDoOraculo);
  const { tiragens, cartasDoDia } = leiturasNaJanela(leituras, inicio, fim);
  if (!tiragens.length && !cartasDoDia) return null;
  return (
    <div className="mc-oraculo">
      <p className="mc-rotulo">No Oráculo, neste ciclo</p>
      <ul>
        {tiragens.map(leitura => (
          <li key={leitura.id}>
            <Link className="mc-link" to={`/oraculo?aba=diario&leitura=${encodeURIComponent(leitura.id)}`}>
              <strong>{leitura.tiragem.nome}</strong><span>{dia(leitura.dia)}{leitura.estado === 'aberta' ? ', em andamento' : ''}</span>
            </Link>
          </li>
        ))}
        {cartasDoDia ? (
          <li><Link className="mc-link" to="/oraculo?aba=diario"><strong>{cartasDoDia === 1 ? '1 carta do dia' : `${cartasDoDia} cartas do dia`}</strong><span>no Diário</span></Link></li>
        ) : null}
      </ul>
    </div>
  );
}
