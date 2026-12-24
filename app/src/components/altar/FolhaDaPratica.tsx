import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { ELEMENTS } from '@/constants';
import { numero, tentar } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { PODE_TER_AYAHUASCA } from '@/lib/altar/camada';
import { QUEM_FAZ, elementosDaPratica, type Pratica } from '@/lib/altar/praticas';
import { chaveDaPratica, jaFoiPaga } from '@/lib/altar/pontos';
import { LIMITES, type Sentir } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { AvisoDaAyahuasca } from './AvisoDaAyahuasca';
import { ApoioDoCvv, CampoDeMinutos, EscolhaDoSentir, SelosDosElementos } from './comum';
import { RepetirNosCiclos } from './RepetirNosCiclos';

/** Uma prática do catálogo: o que é, quem faz, o cuidado e o registro. A respiração e a meditação com guia são as dos Chakras. */
export function FolhaDaPratica({ pratica, aoFechar }: { pratica: Pratica; aoFechar: () => void }) {
  const [intencao, setIntencao] = useState(''), [nota, setNota] = useState(''), [sentir, setSentir] = useState<Sentir>(), [erro, setErro] = useState(''), [dia, setDia] = useState(() => dailyDateKey(new Date())), [minutos, setMinutos] = useState('');
  const elementos = elementosDaPratica(pratica), ehHoje = dia === dailyDateKey(new Date());
  const repetida = useAppStore(state => jaFoiPaga(state.altarRegistros, state.leiturasDosChakras, chaveDaPratica(pratica.id), dia));
  const salvar = () => { const falha = tentar(() => useAppStore.getState().registrarPratica(pratica.id, { dia, intencao, nota, sentir, minutos: numero(minutos) })); setErro(falha); if (!falha) { toast('Anotado no diário.'); aoFechar(); } };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{pratica.nome}</SheetTitle><SheetDescription>{pratica.descricao}</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <p className="altar-ficha"><SelosDosElementos elementos={elementos} /><span>{elementos.map(id => ELEMENTS[id].name).join(' e ')} · {QUEM_FAZ[pratica.quem]}</span></p>
        {pratica.aviso && <p className="liceu-nota altar-aviso">{pratica.aviso}</p>}
        {PODE_TER_AYAHUASCA.includes(pratica.id) && <AvisoDaAyahuasca />}
        {pratica.id === 'sombra' && <><ApoioDoCvv /><Link className="ds-elo" to="/altar?aba=diario" onClick={aoFechar}>Seguir os quatro passos, em Sombras</Link></>}
        {(pratica.id === 'respiracao' || pratica.id === 'meditacao') && <Link className="ds-elo" to="/chakras">Praticar com guia, nos Chakras</Link>}
        <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required max={dailyDateKey(new Date())} value={dia} onChange={setDia} /></label>
        {repetida && <p className="liceu-nota" role="status">{pratica.semTempo ? 'Já anotada neste dia. Anotar de novo não paga outra vez.' : 'Já anotada neste dia. Anotar de novo soma o tempo, mas não paga outra vez.'}</p>}
        {!pratica.semTempo && <CampoDeMinutos valor={minutos} aoMudar={setMinutos} />}
        <label className="ds-campo"><span>Intenção (opcional)</span><input value={intencao} maxLength={LIMITES.nome} onChange={e => setIntencao(e.target.value)} /></label>
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} maxLength={LIMITES.nota} value={nota} onChange={e => setNota(e.target.value)} /></label>
        <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario"><Check size={16} aria-hidden="true" />{!ehHoje ? 'Anotar neste dia' : pratica.quem === 'sozinho' ? 'Fiz hoje' : 'Anotar hoje'}</button></div>
        <RepetirNosCiclos chave={chaveDaPratica(pratica.id)} nomeSugerido={pratica.nome} semTempo={pratica.semTempo} />
      </form>
    </SheetContent>
  </Sheet>;
}
