import { Link } from 'react-router-dom';
import { ArrowUpRight, Waves } from 'lucide-react';
import { AguaDoHumor } from '@/components/mare/AguaDoHumor';
import { Semana } from '@/components/mare/Semana';
import { chaveDoDia, degrauDe, emocoesDoDia, valorDoDia } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/**
 * O atalho da Maré no painel do Santuário. 1×1: a água de hoje (ou um convite); 2×1: soma a semana; 2×2: soma as emoções do dia.
 * Um toque abre o registro. Mostra só humor e emoções: a nota e os motivos ficam dentro do módulo.
 */
export function CartaoMare({ tamanho }: { tamanho: TamanhoCartao }) {
  const mares = useAppStore(state => state.mares);
  const hoje = chaveDoDia(new Date()), valor = valorDoDia(mares, hoje), registrosHoje = mares.filter(item => item.dia === hoje).length;
  const nome = valor === null ? 'Como você está?' : degrauDe(valor).nome;
  const emocoes = emocoesDoDia(mares, hoje);
  const resumo = valor === null ? 'Toque para registrar' : `${registrosHoje} ${registrosHoje === 1 ? 'registro' : 'registros'} hoje`;

  const cabeca = <header className="sp-cabeca"><Waves size={22} className="sp-sigilo" aria-hidden="true" />
    <h3><Link className="sp-esticado" to="/mare?registrar=1" aria-label={`Maré: ${nome}. ${resumo}.`}>Maré</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const agua = (px: number) => <AguaDoHumor valor={valor} tamanho={px} titulo={valor === null ? 'Água em repouso' : `Água: ${nome}`} />;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong><small>{resumo}</small></div>;

  if (tamanho === '1x1') return <div className="sp-corpo sp-mare" data-tamanho={tamanho}>{cabeca}
    <span className="sp-canto-baixo sp-mare-flor">{agua(64)}</span>
    <p className="sp-valor" data-texto><strong>{nome}</strong><small>{valor === null ? 'Registrar' : resumo}</small></p></div>;

  if (tamanho === '2x1') return <div className="sp-corpo sp-mare" data-tamanho={tamanho}>{cabeca}
    <div className="sp-linha-larga">{agua(48)}{texto}</div><Semana registros={mares} /></div>;

  return <div className="sp-corpo sp-mare" data-tamanho={tamanho}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}>{agua(tamanho === '1x2' ? 84 : 92)}{texto}</div>
    {tamanho === '2x2' && <Semana registros={mares} />}
    <p className="sp-treino-mais">{emocoes.length > 0 ? emocoes.map(item => item.nome).join(', ') : 'Sem emoções hoje.'}</p></div>;
}
