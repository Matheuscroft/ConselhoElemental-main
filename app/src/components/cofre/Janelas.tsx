import { useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { somarDias } from '@/lib/cofre/datas';
import { cursorDepois, digitarDinheiro, mostrarDigitado } from '@/lib/cofre/digitar';
import { paraCampo } from '@/lib/cofre/dinheiro';
import { hojeLocal } from '@/lib/cofre/saldo';
import { mensagemDe } from './avisos';
import { FalhaContext, campoDoErro, exigirValor, useFalha, type FalhaDoFormulario } from './erro-de-campo';
import './cofre.css';
import './janelas.css';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';

export function Janela({ titulo, descricao, aoFechar, children }: { titulo: string; descricao?: string; aoFechar: () => void; children: ReactNode }) {
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system cofre cofre-janela ds-folha" data-element="terra" {...(descricao ? {} : { 'aria-describedby': undefined })}>
      <DialogHeader>
        <DialogTitle>{titulo}</DialogTitle>
        {descricao && <DialogDescription>{descricao}</DialogDescription>}
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>;
}

/** Um campo da janela com o erro logo abaixo dele. */
function Campo({ nome, children }: { nome: string; children: (falha: { 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }) {
  const falha = useFalha(nome);
  return <div className="cofre-campo" data-campo={nome}>
    {children(falha ? { 'aria-invalid': true, 'aria-describedby': falha.id } : {})}
    {falha && <p className="cofre-erro" role="alert" id={falha.id}>{falha.mensagem}</p>}
  </div>;
}

export function CampoDeTexto({ nome, rotulo, aoMudar, ...resto }: { nome: string; rotulo: string; aoMudar: (texto: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'name'>) {
  return <Campo nome={nome}>{falha => <label className="ds-campo"><span>{rotulo}</span>
    <input autoComplete="off" {...resto} {...falha} onChange={event => aoMudar(event.target.value)} /></label>}</Campo>;
}

/** Dinheiro com "R$" e o ponto do milhar enquanto se digita; com `destaque`, é o número principal da janela. */
export function CampoDeValor({ rotulo, valor, aoMudar, nome = 'valor', destaque }: { rotulo: string; valor: string; aoMudar: (texto: string) => void; nome?: string; destaque?: boolean }) {
  const campo = useRef<HTMLInputElement>(null), cursor = useRef<number | null>(null);
  const [, redesenhar] = useState(0);
  const mostrado = mostrarDigitado(valor);
  // Arrumar os pontos leva o cursor para o fim; aqui ele volta para perto do algarismo que a pessoa mexeu.
  useLayoutEffect(() => {
    if (cursor.current === null) return;
    campo.current?.setSelectionRange(cursor.current, cursor.current);
    cursor.current = null;
  });
  return <Campo nome={nome}>{falha => <label className="ds-campo cofre-dinheiro" data-destaque={destaque || undefined}><span>{rotulo}</span>
    <span className="cofre-dinheiro-caixa"><span>R$</span>
      <input ref={campo} inputMode="decimal" autoComplete="off" placeholder="0,00" value={mostrado} {...falha} onChange={event => {
        const novo = event.target.value, pronto = digitarDinheiro(novo, mostrado);
        cursor.current = cursorDepois(novo, event.target.selectionStart ?? novo.length, pronto);
        aoMudar(pronto);
        redesenhar(n => n + 1);
      }} /></span>
  </label>}</Campo>;
}

/** Hoje, ontem ou outro dia: o calendário só aparece quando é preciso. */
export function CampoDoDia({ dia, aoMudar, permiteFuturo }: { dia: string; aoMudar: (dia: string) => void; permiteFuturo?: boolean }) {
  const hoje = hojeLocal(), ontem = somarDias(hoje, -1);
  const [outro, setOutro] = useState(dia !== hoje && dia !== ontem);
  return <Campo nome="dia">{() => <div className="ds-campo"><span>Dia</span>
    <Seletor forma="trilho" rotulo="Dia" value={outro ? 'outro' : dia === hoje ? 'hoje' : 'ontem'}
      onChange={valor => { setOutro(valor === 'outro'); if (valor !== 'outro') aoMudar(valor === 'hoje' ? hoje : ontem); }}
      opcoes={[{ valor: 'hoje', rotulo: 'Hoje' }, { valor: 'ontem', rotulo: 'Ontem' }, { valor: 'outro', rotulo: 'Outro dia' }]} />
    {outro && <CampoDeData rotulo="Dia" required value={dia} max={permiteFuturo ? undefined : hoje} onChange={aoMudar} />}
  </div>}</Campo>;
}

/** Um formulário de janela: o erro aparece no campo, e a frase com os botões fica presa embaixo. */
export function Formulario({ acao = 'Salvar', aoSalvar, aoFechar, children, extra, frase }: { acao?: string; aoSalvar: () => void; aoFechar: () => void; children: ReactNode; extra?: ReactNode; frase?: string | null }) {
  const id = useId(), formulario = useRef<HTMLFormElement>(null);
  const [falha, setFalha] = useState<FalhaDoFormulario | null>(null);

  const falhar = (erro: unknown) => {
    const campo = campoDoErro(erro);
    const lugar = campo ? formulario.current?.querySelector<HTMLElement>(`[data-campo="${campo}"]`) : null;
    setFalha({ mensagem: mensagemDe(erro), campo: lugar ? campo : null, id: `${id}-erro` });
    if (!lugar) return;
    const dobra = lugar.closest('details');
    if (dobra) dobra.open = true;
    lugar.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
    // Depois de a mensagem entrar, para ela também ficar à vista acima do rodapé.
    requestAnimationFrame(() => lugar.scrollIntoView({ block: 'nearest' }));
  };

  return <FalhaContext.Provider value={falha}>
    <form ref={formulario} className="cofre-form" noValidate onChange={() => setFalha(null)} onSubmit={event => {
      event.preventDefault();
      try { aoSalvar(); aoFechar(); } catch (erro) { falhar(erro); }
    }}>
      {children}
      {extra && <div className="cofre-extra">{extra}</div>}
      <div className="ds-folha-pe cofre-pe">
        <p className="cofre-frase" role="status">{frase}</p>
        {falha && !falha.campo && <p className="cofre-erro" role="alert">{falha.mensagem}</p>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button>
        <button type="submit" className="ds-botao" data-tipo="primario">{acao}</button>
      </div>
    </form>
  </FalhaContext.Provider>;
}

/** Valor e dia: serve para "Paguei", para corrigir um pagamento e para ajustar o que entra ou sai sozinho. */
export function JanelaValorEDia({ titulo, descricao, acao, valorInicial, diaInicial, permiteFuturo, aoSalvar, aoFechar, extra }: {
  titulo: string; descricao?: string; acao?: string; valorInicial: number; diaInicial: string; permiteFuturo?: boolean;
  aoSalvar: (valor: number, dia: string) => void; aoFechar: () => void; extra?: ReactNode;
}) {
  const [valor, setValor] = useState(paraCampo(valorInicial)), [dia, setDia] = useState(diaInicial);
  return <Janela titulo={titulo} descricao={descricao} aoFechar={aoFechar}>
    <Formulario acao={acao} aoFechar={aoFechar} aoSalvar={() => aoSalvar(exigirValor(valor), dia)} extra={extra}>
      <CampoDeValor destaque rotulo="Valor" valor={valor} aoMudar={setValor} />
      <CampoDoDia dia={dia} aoMudar={setDia} permiteFuturo={permiteFuturo} />
    </Formulario>
  </Janela>;
}
