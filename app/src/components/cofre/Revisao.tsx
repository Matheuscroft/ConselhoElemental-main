import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { emReais, lerCentavos, paraCampo } from '@/lib/cofre/dinheiro';
import { inicioDoMes } from '@/lib/cofre/datas';
import { hojeLocal, movimentos, proximos, saldoEm } from '@/lib/cofre/saldo';
import { REVISAO } from '@/lib/cofre/ciclos';
import { nosCiclos } from '@/stores/app/cofre';
import { useAppStore } from '@/stores/appStore';
import { CampoDeValor, Janela } from './Janelas';
import { useEscolha } from './privacidade';
import { mensagemDe } from './avisos';

const curto = (chave: string) => `${chave.slice(8, 10)}/${chave.slice(5, 7)}`;

/** O pé de cada passo: a saída à esquerda e a ação à direita, como nas outras folhas. */
const Pe = ({ sair, aoSair, children }: { sair: string; aoSair: () => void; children: ReactNode }) => <div className="ds-folha-pe cofre-pe">
  <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoSair}>{sair}</button>{children}
</div>;

/** A Revisão do Cofre em três passos: conferir o mês, acertar o saldo e olhar os próximos 7 dias. */
export function Revisao({ aoFechar }: { aoFechar: () => void }) {
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos), habits = useAppStore(state => state.habits);
  const oculto = useEscolha('cofre:ocultar-valores');
  const hoje = hojeLocal(), saldo = saldoEm(itens, lancamentos, hoje);
  const [passo, setPasso] = useState(1), [erro, setErro] = useState('');
  const [valor, setValor] = useState(saldo === null || oculto ? '' : paraCampo(saldo));
  const doMes = movimentos(itens, lancamentos, inicioDoMes(hoje), hoje).reverse();
  const vindo = proximos(itens, lancamentos, hoje);
  const ciclo = nosCiclos(habits, REVISAO);

  const acertar = () => {
    if (valor.trim()) {
      const centavos = lerCentavos(valor);
      if (centavos === null) { setErro('Informe um valor, como 99,90.'); return; }
      if (centavos !== saldo) {
        try { useAppStore.getState().acertarSaldo(centavos); } catch (falha) { setErro(mensagemDe(falha)); return; }
      }
    }
    setErro(''); setPasso(3);
  };
  const concluir = () => {
    if (ciclo) {
      useAppStore.getState().completeHabit(ciclo.id, ciclo.plannedTimeMinutes, new Date());
      toast('Revisão do Cofre feita.');
    }
    aoFechar();
  };

  return <Janela titulo="Revisão do Cofre" descricao={`Passo ${passo} de 3`} aoFechar={aoFechar}>
    <div className="cofre-form">
      {passo === 1 && <>
        <h3>O que entrou e saiu neste mês</h3>
        {doMes.length ? <ul className="cofre-linhas">{doMes.map(m => <li key={m.id}><span><strong>{m.descricao}</strong><small>{curto(m.dia)}{m.automatico ? ', sozinho' : ''}</small></span>
          <b data-sentido={m.kind}>{m.kind === 'in' ? '+' : '−'} {emReais(m.valor, oculto)}</b></li>)}</ul> : <p className="cofre-nota">Nada anotado neste mês.</p>}
        <p className="cofre-nota">Faltou algo ou veio diferente? Corrija na tela do Cofre, ou só acerte o saldo no próximo passo.</p>
        <Pe sair="Agora não" aoSair={aoFechar}><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setPasso(2)}>Continuar</button></Pe>
      </>}
      {passo === 2 && <>
        <h3>Quanto você tem hoje</h3>
        <p className="cofre-nota">{saldo === null ? 'O Cofre ainda não sabe o seu saldo.' : `O Cofre tem ${emReais(saldo, oculto)}.`}</p>
        <CampoDeValor destaque rotulo="Saldo de verdade" valor={valor} aoMudar={setValor} />
        {erro && <p className="cofre-erro" role="alert">{erro}</p>}
        <Pe sair="Voltar" aoSair={() => { setErro(''); setPasso(1); }}><button type="button" className="ds-botao" data-tipo="primario" onClick={acertar}>Continuar</button></Pe>
      </>}
      {passo === 3 && <>
        <h3>Os próximos 7 dias</h3>
        {vindo.length ? <ul className="cofre-linhas">{vindo.map(p => <li key={p.id}><span><strong>{p.nome}</strong><small>{p.atrasado ? 'atrasada, de ' : ''}{curto(p.dia)}</small></span><b>{emReais(p.valor, oculto)}</b></li>)}</ul>
          : <p className="cofre-nota">Nada vence até lá.</p>}
        <Pe sair="Voltar" aoSair={() => setPasso(2)}><button type="button" className="ds-botao" data-tipo="primario" onClick={concluir}>{ciclo ? 'Concluir' : 'Fechar'}</button></Pe>
      </>}
    </div>
  </Janela>;
}
