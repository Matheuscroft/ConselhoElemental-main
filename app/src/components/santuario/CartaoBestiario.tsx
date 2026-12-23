import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { lerNomesNoSantuario } from '@/components/lacos/comum';
import { diaDaRotina } from '@/lib/bestiario/rotina';
import { pertoDosBichos } from '@/lib/bestiario/saude';
import { bichosDe } from '@/lib/bestiario/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { useAppStore } from '@/stores/appStore';

/** O atalho do Bestiário no Santuário (ADR-030): o que falta da rotina e o próximo cuidado. Os apelidos seguem a escolha do Laços. */
export function CartaoBestiario({ tamanho }: { tamanho: TamanhoCartao }) {
  const lacos = useAppStore(state => state.lacosItens), itens = useAppStore(state => state.bestiarioItens), registros = useAppStore(state => state.bestiarioRegistros), habits = useAppStore(state => state.habits);
  const hoje = dailyDateKey(new Date()), bichos = bichosDe(lacos, itens).filter(bicho => !bicho.guardado), { linhas, faltam } = diaDaRotina(itens, registros, hoje);
  const perto = pertoDosBichos(bichos, itens, registros, habits, hoje), vazio = !bichos.length;
  const nome = vazio ? 'Nenhum bicho ainda' : faltam ? `${faltam} ${faltam === 1 ? 'item' : 'itens'} da rotina` : perto.length ? `${perto.length} ${perto.length === 1 ? 'cuidado' : 'cuidados'} por perto` : linhas.length ? 'Rotina feita hoje' : 'Nada para hoje';
  const quem = lerNomesNoSantuario() ? [...new Set((faltam ? bichos.filter(bicho => linhas.some(linha => !linha.resolvida && linha.item.paiId === bicho.id)) : perto.map(item => item.bicho)).map(bicho => bicho.apelido))] : [];
  const cabem = tamanho === '1x1' ? 1 : 3;
  const detalhe = [quem.slice(0, cabem).join(', ') + (quem.length > cabem ? ` e mais ${quem.length - cabem}` : ''), faltam && perto.length && tamanho !== '1x1' ? `${perto.length} ${perto.length === 1 ? 'cuidado' : 'cuidados'} por perto` : ''].filter(Boolean).join(' · ');

  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>
    <header className="sp-cabeca"><ArcaneIcon name="bestiario" size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/bestiario" aria-label={`Bestiário: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Bestiário</Link></h3>
    </header>
    {tamanho === '1x1' ? <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p>
      : <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div>}
  </div>;
}
