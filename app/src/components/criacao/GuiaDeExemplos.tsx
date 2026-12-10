import { useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { EXEMPLOS_DE_CRIACAO, nomeDaArea, type ExemploDeCriacao } from './exemplos-de-criacao';
import './guia-de-exemplos.css';

const COLUNAS = [
  { tipo: 'ACTION', titulo: 'Encargo', apoio: 'feito uma vez', icone: 'ritual' },
  { tipo: 'HABIT', titulo: 'Ciclo', apoio: 'se repete', icone: 'ciclo' },
] as const;

/** "Saúde Física · Saúde bucal (dentes)", or "Sem área". */
export const areaDoExemplo = (exemplo: Pick<ExemploDeCriacao, 'areaId' | 'subareaId'>): string => nomeDaArea(exemplo.areaId, exemplo.subareaId);

/** The two columns of examples, each with its "Criar assim". */
export function GuiaDeExemplos({ aoCriar, rotuloDoItem = 'Criar assim' }: { aoCriar: (id: string) => void; rotuloDoItem?: string }) {
  const id = useId();
  return (
    <div className="cr-guia-colunas">
      {COLUNAS.map((coluna) => (
        <section key={coluna.tipo} className="cr-guia-coluna" data-tipo={coluna.tipo} aria-labelledby={`${id}-${coluna.tipo}`}>
          <h3 id={`${id}-${coluna.tipo}`} className="cr-guia-coluna-titulo">
            <ArcaneIcon name={coluna.icone} size={18} />{coluna.titulo} <small>({coluna.apoio})</small>
          </h3>
          <ul>
            {EXEMPLOS_DE_CRIACAO.filter((exemplo) => exemplo.tipo === coluna.tipo).map((exemplo) => (
              <li key={exemplo.id} className="cr-guia-item">
                <strong>{exemplo.titulo}</strong>
                <span>{exemplo.comoFica}</span>
                <small>Área sugerida: {areaDoExemplo(exemplo)}</small>
                <button type="button" className="ds-botao cr-guia-criar" data-tipo="secundario" data-exemplo={exemplo.id} onClick={() => aoCriar(exemplo.id)}>
                  {rotuloDoItem}<span className="sr-only">: {exemplo.titulo}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * The "Exemplos" button and the window it opens (Radix dialog: focus kept inside, Escape and the veil close it, and the
 * focus returns to the button). Choosing an example closes the window and hands its id to the caller, which opens the
 * creation already filled in.
 */
export function BotaoDeExemplos({ aoCriar, rotulo = 'Exemplos: o que criar?', rotuloDoItem, apoio }: {
  aoCriar: (id: string) => void; rotulo?: string;
  /** The button of each example ("Criar assim"; "Usar este" in the Forja) and the sentence under the title. */
  rotuloDoItem?: string; apoio?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const escolhido = useRef(false);
  const gatilho = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <Dialog open={aberto} onOpenChange={(abrir) => { if (abrir) escolhido.current = false; setAberto(abrir); }}>
      <DialogTrigger asChild>
        <button ref={gatilho} type="button" className="ds-elo cr-guia-botao"><span className="cr-guia-interrogacao" aria-hidden="true">?</span>{rotulo}</button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="cr-guia" aria-labelledby={`${id}-titulo`} aria-describedby={`${id}-apoio`}
        // after "Criar assim" the creation takes the focus when the button is gone (a new sheet, another page); otherwise it returns to the button
        onCloseAutoFocus={(evento) => { if (escolhido.current && !gatilho.current?.isConnected) evento.preventDefault(); }}>
        <header className="cr-guia-cabeca">
          <DialogTitle id={`${id}-titulo`} className="cr-guia-titulo">O que criar em cada caso</DialogTitle>
          <DialogClose className="ds-botao cr-guia-fechar" data-tipo="fantasma" data-icone="" aria-label="Fechar os exemplos">
            <X size={18} aria-hidden="true" />
          </DialogClose>
        </header>
        <DialogDescription id={`${id}-apoio`} className="ds-nota cr-guia-apoio">
          {apoio ?? 'Feito uma vez só, mesmo com prazo de semana, mês ou ano, é Encargo. O que volta é Ciclo. Toque em Criar assim: a criação já vem preenchida e você só confere.'}
        </DialogDescription>
        <GuiaDeExemplos rotuloDoItem={rotuloDoItem} aoCriar={(exemplo) => { escolhido.current = true; setAberto(false); aoCriar(exemplo); }} />
      </DialogContent>
    </Dialog>
  );
}
