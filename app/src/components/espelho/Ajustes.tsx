import { useState } from 'react';
import { tentar } from '@/components/liceu/comum';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ferramentaDoInterruptor } from '@/lib/espelho/ferramentas';
import { AVISO_DA_LUA } from '@/lib/espelho/lua';
import { INTERRUPTORES, SEM_INTERRUPTORES, type AjustesDoEspelho, type InterruptorId, type Interruptores } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { ApagarTudo } from './ApagarTudo';
import { EspelhoVivo } from './EspelhoVivo';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';
import '@/pages/espelho.css';

/** Os interruptores: o que a pessoa liga. Sem pergunta de gênero; quem não liga um item nunca o vê. */
function Interruptor({ valor, aoMudar }: { valor: Interruptores; aoMudar: (proximo: Interruptores, tocado: InterruptorId) => void }) {
  return <div className="ds-fichas ev-escolha ev-interruptores" role="group" aria-label="O que você cuida">
    {INTERRUPTORES.map(item => <button key={item.id} type="button" aria-pressed={valor[item.id]} onClick={() => aoMudar({ ...valor, [item.id]: !valor[item.id] }, item.id)}>
      <Retrato ferramenta={ferramentaDoInterruptor(item.id)} /><span>{item.nome}</span><small>{item.dica}</small>
    </button>)}
  </div>;
}

/** A primeira abertura: só os interruptores. O espelho mostra a ferramenta do último que a pessoa tocou, e limpa um pouco a cada um. */
export function PrimeiraAbertura() {
  const [valor, setValor] = useState<Interruptores>(SEM_INTERRUPTORES), [tocado, setTocado] = useState<InterruptorId>('cabelo'), [erro, setErro] = useState('');
  const ligados = Object.values(valor).filter(Boolean).length;
  return <><EspelhoVivo ferramenta={ferramentaDoInterruptor(tocado)} fracao={Math.max(0, .9 - ligados * .3)} rotulo="Espelho" />
  <section className="ds-moldura" aria-labelledby="espelho-abertura">
    <h2 id="espelho-abertura" className="ds-titulo-ornado">O que você cuida?</h2>
    <p className="liceu-nota ev-centro">Ligue o que você usa. O resto não aparece, e dá para mudar depois em Ajustes.</p>
    <Interruptor valor={valor} aoMudar={(proximo, qual) => { setValor(proximo); setTocado(qual); }} />
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setErro(tentar(() => useAppStore.getState().salvarAjustesDoEspelho({ interruptores: valor })))}>Começar</button>
    </div>
  </section></>;
}

/** Ajustes depois da primeira abertura: os interruptores e a Lua (tradição popular, desligada por padrão). */
export function FolhaDeAjustes({ ajustes, aoFechar }: { ajustes: AjustesDoEspelho; aoFechar: () => void }) {
  const [valor, setValor] = useState<Interruptores>(ajustes.interruptores), [lua, setLua] = useState(ajustes.lua), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().salvarAjustesDoEspelho({ interruptores: valor as Record<InterruptorId, boolean>, lua }));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Dialog open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha">
      <DialogHeader><DialogTitle>Ajustes do Espelho</DialogTitle><DialogDescription>Desligar um item só deixa de sugeri-lo. O que você já cadastrou fica guardado.</DialogDescription></DialogHeader>
      <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <Interruptor valor={valor} aoMudar={proximo => setValor(proximo)} />
        <fieldset className="ds-campo"><legend>Lua e o cabelo</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Lua e o cabelo">
            <button type="button" aria-pressed={lua} onClick={() => setLua(!lua)}>Mostrar a Lua no corte de cabelo</button>
          </div>
          <small>{AVISO_DA_LUA}</small></fieldset>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="ds-folha-pe liceu-pe"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div>
      </form>
      <ApagarTudo />
    </DialogContent>
  </Dialog>;
}
