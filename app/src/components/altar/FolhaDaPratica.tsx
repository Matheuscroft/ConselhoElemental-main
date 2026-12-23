import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { ELEMENTS } from '@/constants';
import { tentar } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { QUEM_FAZ, elementosDaPratica, type Pratica } from '@/lib/altar/praticas';
import { LIMITES, type Sentir } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { EscolhaDoSentir, SelosDosElementos } from './comum';

/** Uma prática do catálogo: o que é, quem faz, o cuidado e o registro. A respiração e a meditação com guia são as dos Chakras. */
export function FolhaDaPratica({ pratica, aoFechar }: { pratica: Pratica; aoFechar: () => void }) {
  const [intencao, setIntencao] = useState(''), [nota, setNota] = useState(''), [sentir, setSentir] = useState<Sentir>(), [erro, setErro] = useState('');
  const elementos = elementosDaPratica(pratica);
  const salvar = () => { const falha = tentar(() => useAppStore.getState().registrarPratica(pratica.id, { intencao, nota, sentir })); setErro(falha); if (!falha) { toast('Anotado no diário.'); aoFechar(); } };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{pratica.nome}</SheetTitle><SheetDescription>{pratica.descricao}</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <p className="altar-ficha"><SelosDosElementos elementos={elementos} /><span>{elementos.map(id => ELEMENTS[id].name).join(' e ')} · {QUEM_FAZ[pratica.quem]}</span></p>
        {pratica.aviso && <p className="liceu-nota altar-aviso">{pratica.aviso}</p>}
        {pratica.id === 'sombra' && <p className="liceu-nota">Precisa conversar? O CVV atende de graça, 24 horas, pelo telefone <a href="tel:188"><strong>188</strong></a>.</p>}
        {(pratica.id === 'respiracao' || pratica.id === 'meditacao') && <Link className="ds-elo" to="/chakras">Praticar com guia, nos Chakras</Link>}
        <label className="ds-campo"><span>Intenção (opcional)</span><input value={intencao} maxLength={LIMITES.nome} onChange={e => setIntencao(e.target.value)} /></label>
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} maxLength={LIMITES.nota} value={nota} onChange={e => setNota(e.target.value)} /></label>
        <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario"><Check size={16} aria-hidden="true" />{pratica.quem === 'sozinho' ? 'Fiz hoje' : 'Anotar hoje'}</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}
