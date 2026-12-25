import { useContext, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import type { RascunhoDeAlimento } from '@/lib/alimentacao/codigo';
import { IA_LIGADA, enviarRotulo } from '@/lib/alimentacao/enviar';
import { doRotulo } from '@/lib/alimentacao/ia';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { ConsentimentoDaIA } from './ConsentimentoDaIA';

/** Fotografar a tabela nutricional: os números lidos preenchem o formulário para a pessoa conferir. */
export function LerRotulo({ aoLer }: { aoLer: (rascunho: RascunhoDeAlimento) => void }) {
  const arquivo = useRef<HTMLInputElement>(null);
  const [aberto, setAberto] = useState(false);
  const [concordo, setConcordo] = useState(false);
  const [aviso, setAviso] = useState('');
  const [lendo, setLendo] = useState(false);
  const conta = useContext(AccountConnectionContext)?.account;
  // Sem a leitura por IA ligada, nada aparece: a promessa de uma função futura só atrapalhava o cadastro.
  if (!IA_LIGADA) return null;
  if (!conta) return null;

  const ler = async (foto: File | undefined) => {
    if (!foto || !concordo) return;
    setLendo(true);
    setAviso('Lendo o rótulo…');
    try {
      const rascunho = doRotulo(await enviarRotulo(conta, foto));
      if (rascunho) { aoLer(rascunho); setAberto(false); setAviso(''); }
      else setAviso('Não achei uma tabela nutricional legível. Enquadre só a tabela, com boa luz.');
    } catch (falha) { setAviso(falha instanceof Error ? falha.message : 'Não consegui ler.'); }
    finally { setLendo(false); }
  };

  if (!aberto) return <button type="button" className="ds-elo" onClick={() => setAberto(true)}><Camera size={16} aria-hidden="true" />Ler o rótulo por foto</button>;
  return <div className="caldeirao-form">
    <ConsentimentoDaIA oQue="a foto do rótulo" marcado={concordo} aoMudar={setConcordo} />
    <div className="caldeirao-acoes">
      <button type="button" className="ds-botao" data-tipo="secundario" disabled={!concordo || lendo} onClick={() => arquivo.current?.click()}>Fotografar a tabela</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAberto(false)}>Cancelar</button>
    </div>
    <p className="caldeirao-dica" role="status">{aviso}</p>
    <input ref={arquivo} type="file" accept="image/*" capture="environment" hidden onChange={event => { void ler(event.target.files?.[0]); event.target.value = ''; }} />
  </div>;
}
