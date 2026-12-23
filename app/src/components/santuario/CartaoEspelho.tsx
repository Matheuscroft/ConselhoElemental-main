import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { manutencoesDoEspelho } from '@/lib/espelho/catalogo';
import { produtoVisivel, proximoAAcabar } from '@/lib/espelho/prateleira';
import { diasDoCiclo, proximaManutencao, relogioDaManutencao } from '@/lib/espelho/relogio';
import { SEM_INTERRUPTORES, produtosDe } from '@/lib/espelho/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { distanciaCurta } from '@/lib/temporal/ultima-vez';
import { ajustesDoEspelho } from '@/stores/app/espelho';
import { useAppStore } from '@/stores/appStore';

/** O atalho do Espelho no Santuário: a próxima manutenção ("Corte de cabelo em 6 dias"). Sem nota, sem foto, sem profissional. */
export function CartaoEspelho({ tamanho }: { tamanho: TamanhoCartao }) {
  const itens = useAppStore(state => state.espelhoItens), habits = useAppStore(state => state.habits);
  const hoje = dailyDateKey(new Date());
  const proxima = proximaManutencao(manutencoesDoEspelho(itens)
    .map(manutencao => ({ manutencao, relogio: relogioDaManutencao(manutencao, diasDoCiclo(habits, manutencao.id), hoje) })));
  const interruptores = ajustesDoEspelho(itens)?.interruptores ?? SEM_INTERRUPTORES;
  const pote = proximoAAcabar(produtosDe(itens).filter(produto => produtoVisivel(produto, interruptores)), hoje);
  const acabando = pote?.situacao.perto ? `${pote.produto.nome} ${(pote.situacao.faltam as number) < 0 ? 'deve estar acabando' : `acaba ${distanciaCurta(pote.situacao.faltam)}`}` : '';
  const vazio = !proxima && !acabando;
  const nome = proxima ? `${proxima.manutencao.titulo} ${distanciaCurta(proxima.relogio.emDias)}` : acabando || (ajustesDoEspelho(itens) ? 'Nenhum cuidado ainda' : 'Escolha o que cuidar');
  const detalhe = proxima ? acabando || proxima.relogio.texto : '';

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="espelho" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/espelho" aria-label={`Espelho: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Espelho</Link></h3>
  </header>;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div></div>;
}
