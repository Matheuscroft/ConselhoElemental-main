import { useState } from 'react';
import { Arquivos } from '@/components/documentos/Arquivos';
import { ARQUIVOS_POR_PAPEL, PAPEIS, comprovanteDe, comprovantesPorMes, type AlvoDoComprovante, type ComprovanteGuardado } from '@/lib/cofre/comprovantes';
import { emReais } from '@/lib/cofre/dinheiro';
import { monthName } from '@/lib/temporal/periodo';
import { useAppStore } from '@/stores/appStore';
import { Janela } from './Janelas';
import './comprovantes.css';

const dataDe = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;

/** A fatura e o comprovante de um pagamento. O que entrou só tem comprovante. */
export function PapeisDoPagamento({ alvo }: { alvo: AlvoDoComprovante }) {
  const registro = comprovanteDe(useAppStore(state => state.listasItens), alvo), loja = useAppStore.getState;
  return <div className="cofre-papeis">{PAPEIS.filter(papel => !alvo.entrada || papel.id === 'comprovantes').map(papel => <section key={papel.id} aria-label={papel.nome}>
    <h3>{papel.nome}</h3>
    <Arquivos arquivos={registro?.comprovante[papel.id] ?? []} nome={`${papel.nome}: ${alvo.nome}`} limite={ARQUIVOS_POR_PAPEL} rotulo={papel.juntar}
      aoJuntar={arquivo => loja().juntarNoPagamento(alvo, papel.id, arquivo)} aoTirar={arquivo => loja().tirarDoPagamento(alvo, arquivo)} />
  </section>)}</div>;
}

export function JanelaDosPapeis({ alvo, aoFechar }: { alvo: AlvoDoComprovante; aoFechar: () => void }) {
  return <Janela titulo={alvo.nome} descricao={`${alvo.entrada ? 'Entrada' : alvo.itemId ? 'Vencimento' : 'Saída'} de ${dataDe(alvo.dia)}.`} aoFechar={aoFechar}><PapeisDoPagamento alvo={alvo} /></Janela>;
}

/** Tudo o que já foi guardado, por mês: é aqui que se acha o comprovante de um mês que já passou. */
export function JanelaDosComprovantes({ oculto, aoFechar }: { oculto: boolean; aoFechar: () => void }) {
  const registros = useAppStore(state => state.listasItens), itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos);
  const [conta, setConta] = useState('');
  const meses = comprovantesPorMes(registros, itens, lancamentos), nomes = [...new Set(meses.flatMap(mes => mes.itens.filter(item => item.alvo.itemId).map(item => item.alvo.nome)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const escolhida = nomes.includes(conta) ? conta : '', vistos = meses.map(mes => ({ ...mes, itens: mes.itens.filter(item => !escolhida || item.alvo.nome === escolhida) })).filter(mes => mes.itens.length);
  const detalhe = ({ alvo, valor, pago, emAberto, arquivos }: ComprovanteGuardado) => [
    alvo.entrada ? `Entrou em ${dataDe(alvo.dia)}` : pago ? `${alvo.itemId ? 'Paga' : 'Saiu'} em ${dataDe(pago)}` : `${emAberto ? 'Ainda não paga, vence' : 'Cobrança de'} ${dataDe(alvo.dia)}`,
    valor !== undefined && emReais(valor, oculto), `${arquivos} ${arquivos === 1 ? 'arquivo' : 'arquivos'}`].filter(Boolean).join(' · ');
  return <Janela titulo="Faturas e comprovantes" aoFechar={aoFechar}>
    {!meses.length && <p className="cofre-nota">Nada guardado ainda. Em cada conta, toque em “Juntar fatura”; numa saída ou entrada, o comprovante se junta ao editar.</p>}
    {nomes.length > 1 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="De qual conta">{['', ...nomes].map(nome => <button key={nome || 'todas'} type="button" aria-pressed={escolhida === nome} onClick={() => setConta(nome)}>{nome || 'Todas'}</button>)}</div>}
    {vistos.map(({ mes, itens: doMes }) => <section key={mes} className="cofre-mes-guardado" aria-labelledby={`cofre-guardado-${mes}`}>
      <h3 id={`cofre-guardado-${mes}`}>{monthName(Number(mes.slice(5)))} de {mes.slice(0, 4)}</h3>
      {doMes.map(item => <details key={item.alvo.id} className="ds-dobra"><summary><span><strong>{item.alvo.nome}</strong><small>{detalhe(item)}</small></span></summary><PapeisDoPagamento alvo={item.alvo} /></details>)}
    </section>)}
  </Janela>;
}
