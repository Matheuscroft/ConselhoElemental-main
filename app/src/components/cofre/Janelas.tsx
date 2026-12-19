import { useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { lerCentavos, paraCampo } from '@/lib/cofre/dinheiro';
import { hojeLocal } from '@/lib/cofre/saldo';
import { mensagemDe } from './avisos';
import './cofre.css';
import { CampoDeData } from '@/components/ui/CampoDeData';

export function Janela({ titulo, descricao, aoFechar, children }: { titulo: string; descricao?: string; aoFechar: () => void; children: ReactNode }) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system cofre cofre-janela ds-folha" data-element="terra">
      <DialogHeader>
        <DialogTitle>{titulo}</DialogTitle>
        {descricao && <DialogDescription>{descricao}</DialogDescription>}
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>;
}

export function CampoDeValor({ rotulo, valor, aoMudar, autoFocus }: { rotulo: string; valor: string; aoMudar: (texto: string) => void; autoFocus?: boolean }) {
  return <label className="ds-campo"><span>{rotulo}</span>
    <input inputMode="decimal" autoComplete="off" placeholder="0,00" value={valor} autoFocus={autoFocus} onChange={event => aoMudar(event.target.value)} />
  </label>;
}

/** O valor digitado em centavos, ou um erro que a janela mostra. */
export function exigirValor(texto: string): number {
  const valor = lerCentavos(texto);
  if (valor === null) throw new Error('Informe um valor, como 99,90.');
  return valor;
}

/** Um formulário de janela: salvar, cancelar e o erro no mesmo lugar. */
export function Formulario({ acao = 'Salvar', aoSalvar, aoFechar, children, extra }: { acao?: string; aoSalvar: () => void; aoFechar: () => void; children: ReactNode; extra?: ReactNode }) {
  const [erro, setErro] = useState('');
  return <form className="cofre-form" noValidate onSubmit={event => {
    event.preventDefault();
    try { aoSalvar(); aoFechar(); } catch (falha) { setErro(mensagemDe(falha)); }
  }}>
    {children}
    {erro && <p className="cofre-erro" role="alert">{erro}</p>}
    <div className="cofre-acoes">
      <button type="submit" className="ds-botao" data-tipo="primario">{acao}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button>
      {extra}
    </div>
  </form>;
}

/** Valor e dia: serve para "Paguei", para corrigir um pagamento e para ajustar o que entra ou sai sozinho. */
export function JanelaValorEDia({ titulo, descricao, acao, valorInicial, diaInicial, permiteFuturo, aoSalvar, aoFechar, extra }: {
  titulo: string; descricao?: string; acao?: string; valorInicial: number; diaInicial: string; permiteFuturo?: boolean;
  aoSalvar: (valor: number, dia: string) => void; aoFechar: () => void; extra?: ReactNode;
}) {
  const [valor, setValor] = useState(paraCampo(valorInicial)), [dia, setDia] = useState(diaInicial);
  return <Janela titulo={titulo} descricao={descricao} aoFechar={aoFechar}>
    <Formulario acao={acao} aoFechar={aoFechar} aoSalvar={() => aoSalvar(exigirValor(valor), dia)} extra={extra}>
      <CampoDeValor rotulo="Valor (R$)" valor={valor} aoMudar={setValor} />
      <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required value={dia} max={permiteFuturo ? undefined : hojeLocal()} onChange={setDia} /></label>
    </Formulario>
  </Janela>;
}
