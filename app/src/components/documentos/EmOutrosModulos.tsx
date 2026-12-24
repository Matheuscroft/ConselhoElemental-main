import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { guardadosEmOutros } from '@/lib/documentos/outros';
import { useAppStore } from '@/stores/appStore';

/** Os papéis que moram em outros módulos: só o caminho até eles, sem cópia. Some quando não há nenhum. */
export function EmOutrosModulos() {
  const registros = useAppStore(state => state.listasItens), saude = useAppStore(state => state.saudeRegistros), morada = useAppStore(state => state.moradaItens);
  const lugares = guardadosEmOutros({ registros, saude, morada });
  if (!lugares.length) return null;
  return <section className="ds-moldura" aria-labelledby="doc-outros"><h2 id="doc-outros" className="ds-titulo-ornado">Em outros módulos</h2>
    <ul className="liceu-lista liceu-fios">{lugares.map(lugar => <li key={lugar.id}><Link className="doc-linha" to={lugar.rota}>
      <span><strong>{lugar.nome}</strong><small>{lugar.onde} · {lugar.quantos}</small></span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}</ul>
  </section>;
}
