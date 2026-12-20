import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { lerNomesNoSantuario, useLacos } from '@/components/lacos/comum';
import { quandoSera } from '@/lib/lacos/datas';
import { proximasDatas, proximosRoles } from '@/lib/lacos/regras';
import { TIPOS_DE_MOMENTO } from '@/lib/lacos/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { MiniLeque } from './miniaturas/Miniaturas';

/** O atalho do Laços no Santuário. Sem nomes por padrão: a tela pode estar à vista de outras pessoas. */
export function CartaoLacos({ tamanho }: { tamanho: TamanhoCartao }) {
  const lacos = useLacos();
  const nomes = lerNomesNoSantuario();
  const aniversarios = proximasDatas(lacos, lacos.hoje, 7).filter(d => d.aniversario);
  const role = proximosRoles(lacos, lacos.hoje)[0];

  const proximo = aniversarios[0];
  const nome = proximo
    ? nomes ? `${proximo.pessoa.apelido}, ${quandoSera(proximo.quando, lacos.hoje)}`
      : `${aniversarios.length} ${aniversarios.length === 1 ? 'aniversário' : 'aniversários'} esta semana`
    : role ? `${TIPOS_DE_MOMENTO[role.tipo]} ${quandoSera(role.dia, lacos.hoje)}` : lacos.itens.length ? 'Semana calma' : 'Ninguém guardado ainda';
  const detalhe = proximo && role ? `${TIPOS_DE_MOMENTO[role.tipo]} ${quandoSera(role.dia, lacos.hoje)}` : '';

  /** Sem ninguém guardado, o cartão vira um convite: texto quieto e um sinal de mais. */
  const vazio = !proximo && !role && !lacos.itens.length;

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="lacos" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/lacos" aria-label={`Laços: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Laços</Link></h3>
  </header>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div>;

  const mini = <MiniLeque />;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <span className="sp-canto-baixo sp-mini-canto">{mini}</span>
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini">{mini}</span>{texto}</div></div>;
}
