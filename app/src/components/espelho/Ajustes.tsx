import { useState } from 'react';
import { tentar } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AVISO_DA_LUA } from '@/lib/espelho/lua';
import { INTERRUPTORES, SEM_INTERRUPTORES, type AjustesDoEspelho, type InterruptorId, type Interruptores } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

/** Os interruptores: o que a pessoa liga. Sem pergunta de gênero; quem não liga um item nunca o vê. */
function Interruptor({ valor, aoMudar }: { valor: Interruptores; aoMudar: (proximo: Interruptores) => void }) {
  return <div className="ds-fichas espelho-interruptores" role="group" aria-label="O que você cuida">
    {INTERRUPTORES.map(item => <button key={item.id} type="button" aria-pressed={valor[item.id]} onClick={() => aoMudar({ ...valor, [item.id]: !valor[item.id] })}>
      <span>{item.nome}</span><small>{item.dica}</small>
    </button>)}
  </div>;
}

/** A primeira abertura: uma tela com os interruptores e mais nada. Dá para mudar depois, em Ajustes. */
export function PrimeiraAbertura() {
  const [valor, setValor] = useState<Interruptores>(SEM_INTERRUPTORES), [erro, setErro] = useState('');
  return <section className="ds-moldura" aria-labelledby="espelho-abertura">
    <h2 id="espelho-abertura" className="ds-titulo-ornado">O que você cuida?</h2>
    <p className="liceu-nota">Ligue o que você usa. O que ficar desligado não aparece. Dá para mudar depois, em Ajustes.</p>
    <Interruptor valor={valor} aoMudar={setValor} />
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setErro(tentar(() => useAppStore.getState().salvarAjustesDoEspelho({ interruptores: valor })))}>Começar</button>
    </div>
  </section>;
}

/** Ajustes depois da primeira abertura: os interruptores e a Lua (tradição popular, desligada por padrão). */
export function FolhaDeAjustes({ ajustes, aoFechar }: { ajustes: AjustesDoEspelho; aoFechar: () => void }) {
  const [valor, setValor] = useState<Interruptores>(ajustes.interruptores), [lua, setLua] = useState(ajustes.lua), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().salvarAjustesDoEspelho({ interruptores: valor as Record<InterruptorId, boolean>, lua }));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>Ajustes do Espelho</SheetTitle><SheetDescription>Desligar um item só deixa de sugeri-lo. O que você já cadastrou fica guardado.</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <Interruptor valor={valor} aoMudar={setValor} />
        <fieldset className="ds-campo"><legend>Lua e o cabelo</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Lua e o cabelo">
            <button type="button" aria-pressed={lua} onClick={() => setLua(!lua)}>Mostrar a Lua no corte de cabelo</button>
          </div>
          <small>{AVISO_DA_LUA}</small></fieldset>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
      </form>
    </SheetContent>
  </Sheet>;
}
