import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useChegadaGrimorio } from '@/components/grimorio/useChegadaGrimorio';
import { useNaTela } from '@/components/ui/useNaTela';
import { prazoFalado, type AlimentoEmCasa } from '@/lib/alimentacao/em-casa';
import { maiuscula, type Prateleiras } from '@/lib/alimentacao/prateleira';
import { FiguraDaComida } from './FiguraDaComida';

/** Quantas figuras cabem num lugar sem virar pilha; o resto vira número. */
const NO_DIA = 2, NO_CANTO = 2, NO_DEPOIS = 6;

function Pilha({ itens, cabem, saindo, atraso }: { itens: readonly AlimentoEmCasa[]; cabem: number; saindo?: string; atraso: number }) {
  const vistos = itens.slice(0, cabem), sobra = itens.length - vistos.length;
  return <><span className="casa-pilha" data-duas={vistos.length > 1 ? '' : undefined}>{vistos.map((item, i) => <i key={item.id} data-saindo={item.id === saindo ? '' : undefined} style={{ '--i': i, '--atraso': atraso + i } as CSSProperties}><FiguraDaComida nome={item.nome} /></i>)}</span>
    {sobra > 0 && <b>+{sobra}</b>}</>;
}

/**
 * O guarda-comida: as portas se abrem quando a pessoa chega e cada alimento está no dia em que vence. `saindo` é o que acabou de ser usado
 * e ainda sobe da prateleira. A lista embaixo diz tudo de novo em texto.
 */
export function Armario({ lugares, saindo, aoSaiu, aoTocar, aoAnotar }: { lugares: Prateleiras; saindo?: string; aoSaiu: () => void; aoTocar: (titulo: string, itens: readonly AlimentoEmCasa[]) => void; /** Um lugar vazio: a pessoa anota algo já com aquele dia. */ aoAnotar: (dia: string) => void }) {
  const palco = useRef<HTMLDivElement>(null), aberto = useChegadaGrimorio(palco, 'caldeirao-em-casa'), naTela = useNaTela(palco), [assentado, setAssentado] = useState(aberto);
  useEffect(() => { if (!aberto || assentado) return; const espera = setTimeout(() => setAssentado(true), 2200); return () => clearTimeout(espera); }, [aberto, assentado]);
  const { semana, vencidos, depois } = lugares, nomes = (itens: readonly AlimentoEmCasa[]) => itens.map(item => item.nome).join(', '), quando = (dia: string) => prazoFalado(dia, semana[0].dia), diz = (lugar: Prateleiras['semana'][number], i: number) => i < 7 ? lugar.rotulo : `${lugar.rotulo}, daqui a uma semana`;
  const canto = (id: 'vencidos' | 'depois', titulo: string, itens: readonly AlimentoEmCasa[], cabem: number) => itens.length > 0 && <button type="button" data-canto={id} aria-label={`${titulo}: ${nomes(itens)}`} onClick={() => aoTocar(titulo, itens)}>
    <Pilha itens={itens} cabem={cabem} saindo={saindo} atraso={id === 'vencidos' ? 7 : 9} /><small>{titulo}</small></button>;
  return <div ref={palco} className="casa-armario" data-aberto={aberto ? '' : undefined} data-assentado={assentado ? '' : undefined} data-fora={naTela ? undefined : ''} onAnimationEnd={evento => { if (evento.animationName === 'casa-sobe') aoSaiu(); }}>
    <span className="casa-lume" aria-hidden="true" />
    <ol className="casa-semana" aria-label="Hoje e os próximos sete dias">{semana.map((lugar, i) => <li key={lugar.dia} data-hoje={i ? undefined : ''}>
      {lugar.itens.length ? <button type="button" aria-label={`${diz(lugar, i)}: ${nomes(lugar.itens)}`} onClick={() => aoTocar(maiuscula(quando(lugar.dia)), lugar.itens)}><Pilha itens={lugar.itens} cabem={NO_DIA} saindo={saindo} atraso={i} /><small>{lugar.rotulo}</small></button>
        : <button type="button" data-livre="" aria-label={`${diz(lugar, i)}: nada. Anotar um alimento para esse dia`} onClick={() => aoAnotar(lugar.dia)}><small>{lugar.rotulo}</small></button>}
    </li>)}</ol>
    <div className="casa-embaixo">{canto('vencidos', 'Já passou', vencidos, NO_CANTO)}
      {canto('depois', 'Depois', depois, vencidos.length ? NO_DEPOIS - 3 : NO_DEPOIS) || <button type="button" data-canto="depois" data-livre="" aria-label="Depois: nada. Anotar um alimento" onClick={() => aoAnotar('')}><small>Depois</small></button>}</div>
    <Portas /><Gato festa={Boolean(saindo)} />
  </div>;
}
const Portas = () => <span className="casa-portas" aria-hidden="true"><i /><i /></span>;
/** O gato espia de cima; quando algo é usado, ele se abaixa e volta. */
const Gato = ({ festa }: { festa?: boolean }) => <span className="casa-gato" data-festa={festa ? '' : undefined} aria-hidden="true"><i /></span>;

/** Sem nada anotado: o armário pequeno, de portas fechadas. */
export const ArmarioFechado = () => <div className="casa-armario" data-vazio="" aria-hidden="true"><Portas /><Gato /></div>;
