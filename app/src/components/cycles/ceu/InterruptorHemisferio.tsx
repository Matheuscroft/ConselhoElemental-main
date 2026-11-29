import { useRef, type KeyboardEvent } from 'react';

type Hemisferio = 'north' | 'south';
const OPCOES: ReadonlyArray<{ valor: Hemisferio; nome: string }> = [
  { valor: 'south', nome: 'Sul' },
  { valor: 'north', nome: 'Norte' },
];

/** Interruptor de dois estados para o hemisfério da visualização (não grava nada). */
export function InterruptorHemisferio({ valor, onChange }: { readonly valor: Hemisferio; readonly onChange: (valor: Hemisferio) => void }) {
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const indice = valor === 'north' ? 1 : 0;

  const aoTeclar = (evento: KeyboardEvent) => {
    let destino: number | null = null;
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') destino = (indice + 1) % 2;
    else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') destino = (indice + 1) % 2;
    else if (evento.key === 'Home') destino = 0;
    else if (evento.key === 'End') destino = 1;
    if (destino === null) return;
    evento.preventDefault();
    onChange(OPCOES[destino].valor);
    botoes.current[destino]?.focus();
  };

  return (
    <div className="est-hemisferio">
      <span className="est-hemisferio-rotulo" id="est-hemisferio-rotulo">Hemisfério</span>
      <div className="ih" role="radiogroup" aria-labelledby="est-hemisferio-rotulo" onKeyDown={aoTeclar} style={{ '--ih-pos': indice } as React.CSSProperties}>
        <span className="ih-marca" aria-hidden="true" />
        {OPCOES.map((opcao, i) => (
          <button
            key={opcao.valor}
            ref={(no) => { botoes.current[i] = no; }}
            type="button"
            role="radio"
            aria-checked={opcao.valor === valor}
            tabIndex={opcao.valor === valor ? 0 : -1}
            className="ih-opcao"
            onClick={() => onChange(opcao.valor)}
          >{opcao.nome}</button>
        ))}
      </div>
    </div>
  );
}
