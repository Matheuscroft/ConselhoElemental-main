import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { manutencoesDoEspelho } from '@/lib/espelho/catalogo';
import { ferramentaDoCuidado } from '@/lib/espelho/ferramentas';
import { noEspelho } from '@/lib/espelho/no-espelho';
import { produtoVisivel, proximoAAcabar } from '@/lib/espelho/prateleira';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import { SEM_INTERRUPTORES, produtosDe } from '@/lib/espelho/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { distanciaCurta } from '@/lib/temporal/ultima-vez';
import { ajustesDoEspelho } from '@/stores/app/espelho';
import { useAppStore } from '@/stores/appStore';
import { MiniEspelho } from './miniaturas/MiniEspelho';

/** O atalho do Espelho no Santuário: o cuidado mais próximo ("Corte de cabelo. Faltam 6 dias"). Sem nota, sem foto, sem profissional. */
export function CartaoEspelho({ tamanho }: { tamanho: TamanhoCartao }) {
  const itens = useAppStore(state => state.espelhoItens), habits = useAppStore(state => state.habits);
  const hoje = dailyDateKey(new Date()), ajustes = ajustesDoEspelho(itens);
  const cuidados = manutencoesDoEspelho(itens).filter(item => !item.arquivado)
    .map(cuidado => { const relogio = relogioDaManutencao(cuidado, diasDoCiclo(habits, cuidado.id), hoje); return { cuidado, relogio, vidro: noEspelho(relogio, cuidado.cadaDias) }; })
    .sort((a, b) => (a.relogio.emDias ?? 0) - (b.relogio.emDias ?? 0) || a.cuidado.titulo.localeCompare(b.cuidado.titulo));
  const proximo = cuidados[0], depois = cuidados.slice(1, 4);
  const pote = proximoAAcabar(produtosDe(itens).filter(produto => produtoVisivel(produto, ajustes?.interruptores ?? SEM_INTERRUPTORES)), hoje);
  const acabando = pote?.situacao.perto ? `${pote.produto.nome} ${(pote.situacao.faltam as number) < 0 ? 'deve estar acabando' : `acaba ${distanciaCurta(pote.situacao.faltam)}`}` : '';
  /** Sem nenhum cuidado, o cartão vira um convite: texto quieto e um sinal de mais. */
  const vazio = !proximo && !acabando;
  const nome = proximo?.cuidado.titulo ?? (acabando || (ajustes ? 'Nenhum cuidado ainda' : 'Escolha o que cuidar'));
  const detalhe = proximo?.vidro.curto ?? '', tarde = proximo?.vidro.fracao === 1 ? '' : undefined;

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="espelho" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/espelho" aria-label={`Espelho: ${[nome, detalhe, proximo && acabando].filter(Boolean).join('. ')}.`}>Espelho</Link></h3>
  </header>;
  const mini = <MiniEspelho ferramenta={proximo ? ferramentaDoCuidado(proximo.cuidado) : 'pente'} fracao={proximo?.vidro.fracao ?? 0} />;
  const corpo = { className: 'sp-corpo sp-espelho', 'data-tamanho': tamanho, 'data-vazio': vazio ? '' : undefined };
  if (tamanho === '1x1') return <div {...corpo}>{cabeca}
    <span className="sp-canto-baixo sp-espelho-canto">{mini}</span>
    <p className="sp-valor" data-texto data-tarde={tarde}><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div {...corpo}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini">{mini}</span>
      <div className="sp-treino-texto" data-tarde={tarde}><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}{proximo && acabando && <small>{acabando}</small>}
        {tamanho === '2x2' && depois.length > 0 && <ul className="sp-proximos">{depois.map(item => <li key={item.cuidado.id}>{item.cuidado.titulo}<small>{item.vidro.curto}</small></li>)}</ul>}
      </div></div></div>;
}
