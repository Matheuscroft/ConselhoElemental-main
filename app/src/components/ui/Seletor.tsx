import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import './seletor.css';

/** No trilho, `detalhe` vira o nome lido pelo leitor de tela (útil quando o rótulo é abreviado, como "Seg"). */
export type Opcao = { valor: string; rotulo: string; detalhe?: string };

type Props = {
  /** Nome do campo: título da folha e parte do nome lido pelo leitor de tela. */
  rotulo: string;
  opcoes: readonly Opcao[];
  value?: string;
  defaultValue?: string;
  onChange?: (valor: string) => void;
  /** Para formulários lidos com FormData: um campo escondido leva o valor. */
  name?: string;
  id?: string;
  /** Texto da ficha quando nada foi escolhido. */
  vazio?: string;
  disabled?: boolean;
  /** "lista" sobe uma folha; "trilho" mostra as opções lado a lado (até 3 ou 4 curtas). */
  forma?: 'lista' | 'trilho';
  className?: string;
};

/**
 * Escolha de uma opção no padrão do app. Substitui o `select` nativo: a ficha mostra a escolha
 * e sobe uma folha com as opções; no "trilho", as opções ficam à vista como um seletor segmentado.
 */
export function Seletor({ rotulo, opcoes, value, defaultValue, onChange, name, id, vazio = 'Escolha', disabled, forma = 'lista', className }: Props) {
  const [interno, setInterno] = useState(defaultValue ?? '');
  const [aberto, setAberto] = useState(false);
  const atual = value ?? interno;
  const escolhida = opcoes.find(opcao => opcao.valor === atual);
  const escolher = (valor: string) => { if (value === undefined) setInterno(valor); onChange?.(valor); };
  const escondido = name ? <input type="hidden" name={name} value={atual} /> : null;

  if (forma === 'trilho') return <div id={id} role="radiogroup" aria-label={rotulo} className={['seletor-trilho', className].filter(Boolean).join(' ')}>
    {opcoes.map(opcao => <button key={opcao.valor} type="button" role="radio" aria-checked={opcao.valor === atual} aria-label={opcao.detalhe} disabled={disabled}
      onClick={() => escolher(opcao.valor)}>{opcao.rotulo}</button>)}
    {escondido}
  </div>;

  return <>
    <button id={id} type="button" className={['seletor-ficha', className].filter(Boolean).join(' ')} disabled={disabled} aria-haspopup="dialog"
      aria-label={`${rotulo}: ${escolhida?.rotulo ?? vazio}`} data-vazio={escolhida ? undefined : ''} onClick={() => setAberto(true)}>
      <span>{escolhida?.rotulo ?? vazio}</span><ChevronDown size={18} aria-hidden="true" />
    </button>
    {escondido}
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetContent side="bottom" className="elemental-system seletor-folha">
        <SheetHeader><SheetTitle>{rotulo}</SheetTitle><SheetDescription>Toque para escolher.</SheetDescription></SheetHeader>
        <ul role="listbox" aria-label={rotulo} className="seletor-opcoes">
          {opcoes.map(opcao => {
            const sim = opcao.valor === atual;
            return <li key={opcao.valor} role="presentation">
              <button type="button" role="option" aria-selected={sim} autoFocus={sim} onClick={() => { escolher(opcao.valor); setAberto(false); }}>
                <span><b>{opcao.rotulo}</b>{opcao.detalhe && <small>{opcao.detalhe}</small>}</span>
                {sim && <Check size={18} aria-hidden="true" />}
              </button>
            </li>;
          })}
        </ul>
      </SheetContent>
    </Sheet>
  </>;
}
