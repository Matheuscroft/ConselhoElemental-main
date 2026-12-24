import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { OBSERVANCIAS, SABAS, distancia, festaAnotada, podeAnotar, proximasFestas, proximoDia } from '@/lib/altar/roda';
import { rodaDe, type Observancia, type Roda } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { fazer } from './fazer';

/** A Roda do Ano na aba Hoje: um convite para quem não escolheu, as próximas festas para quem escolheu. */
export function RodaDoAno({ hoje }: { hoje: string }) {
  const itens = useAppStore(state => state.altarItens), registros = useAppStore(state => state.altarRegistros), [aberta, setAberta] = useState(false);
  const roda = rodaDe(itens), festas = useMemo(() => roda ? proximasFestas(roda, hoje) : [], [roda, hoje]);
  return <section className="ds-moldura" aria-labelledby="altar-roda">
    <h2 id="altar-roda" className="ds-titulo-ornado">Roda do ano</h2>
    {roda ? <ul className="liceu-lista liceu-fios">{festas.map(festa => <li key={festa.chave} className="altar-linha">
      <div><strong>{festa.nome}</strong><small>{[festa.detalhe, dataCurta(festa.dia), distancia(hoje, festa.dia)].filter(Boolean).join(' · ')}</small></div>
      {festaAnotada(registros, festa.chave) ? <span className="altar-anotado"><Check size={16} aria-hidden="true" />Anotado</span>
        : podeAnotar(festa, hoje) && <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Celebrei: ${festa.nome}`} onClick={() => { if (fazer(() => useAppStore.getState().registrarFesta(festa.chave))) toast('Anotado no diário.'); }}>Celebrei</button>}
    </li>)}</ul> : <p className="liceu-nota altar-quieto">Sabás, das estações, e esbás, da Lua. Para quem quiser observar, com qualquer caminho.</p>}
    <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?roda=">Abrir a roda</Link><button type="button" className="ds-elo" onClick={() => setAberta(true)}>{roda ? 'Ajustar' : 'Escolher o que observar'}</button></div>
    {aberta && <FolhaDaRoda roda={roda} hoje={hoje} aoFechar={() => setAberta(false)} />}
  </section>;
}

export function FolhaDaRoda({ roda, hoje, aoFechar }: { roda?: Roda; hoje: string; aoFechar: () => void }) {
  const [observa, setObserva] = useState<readonly Observancia[]>(roda?.observa ?? []), [hemisferio, setHemisferio] = useState(() => roda?.hemisferio ?? savedHemisphere()), [erro, setErro] = useState('');
  const proximo = (saba: typeof SABAS[number]) => proximoDia(saba, hoje, hemisferio);
  const salvar = () => { const falha = tentar(() => useAppStore.getState().observarRoda({ observa, hemisferio })); setErro(falha); if (!falha) aoFechar(); };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>Roda do ano</SheetTitle><SheetDescription>Escolha o que você quer observar. Sem escolha, nada aparece.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <fieldset className="ds-campo"><legend>Observar</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Observar">{OBSERVANCIAS.map(item => <button key={item.id} type="button" aria-pressed={observa.includes(item.id)} onClick={() => setObserva(atual => atual.includes(item.id) ? atual.filter(outro => outro !== item.id) : [...atual, item.id])}>{item.nome}</button>)}</div>
        </fieldset>
        <fieldset className="ds-campo"><legend>Estações</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Estações">{([['south', 'Hemisfério Sul'], ['north', 'Hemisfério Norte']] as const).map(([id, nome]) => <button key={id} type="button" aria-pressed={hemisferio === id} onClick={() => setHemisferio(id)}>{nome}</button>)}</div>
        </fieldset>
        <p className="liceu-nota">No Sul, a roda gira seis meses para acompanhar as estações daqui. Há quem siga as datas do Norte: escolha a sua.</p>
        {observa.includes('sabas') && <ul className="liceu-lista liceu-fios" aria-label="Os oito sabás">{[...SABAS].sort((a, b) => proximo(a).localeCompare(proximo(b))).map(saba => <li key={saba.id} className="altar-linha">
          <div><strong>{saba.nome}</strong><small>{saba.quando}. {saba.sentido}</small></div><small>{dataCurta(proximo(saba))}</small>
        </li>)}</ul>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}
