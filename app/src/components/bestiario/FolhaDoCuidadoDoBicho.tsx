import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { diasDoCuidado, relogioDoCuidado } from '@/lib/bestiario/saude';
import { CUIDADOS_COMUNS, bichosDe, type Bicho, type CuidadoDoBicho } from '@/lib/bestiario/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

/** Um cuidado "a cada N dias", contado da última vez. Ao criar, pode valer para vários bichos: cada um tem o seu. */
export function FolhaDoCuidadoDoBicho({ bicho, cuidado, aoFechar }: { bicho: Bicho; cuidado: CuidadoDoBicho | null; aoFechar: () => void }) {
  const lacos = useAppStore(state => state.lacosItens), itens = useAppStore(state => state.bestiarioItens), habits = useAppStore(state => state.habits), hoje = dailyDateKey(new Date()), [pedir, confirmacao] = useConfirmar();
  const outros = cuidado ? [] : bichosDe(lacos, itens).filter(outro => !outro.guardado), feitos = cuidado ? diasDoCuidado(habits, cuidado.id).reverse() : [];
  const [titulo, setTitulo] = useState(cuidado?.titulo ?? ''), [dias, setDias] = useState(cuidado ? String(cuidado.cadaDias) : ''), [ultima, setUltima] = useState(cuidado?.ultimaVez ?? ''), [quem, setQuem] = useState([bicho.id]), [erro, setErro] = useState('');
  const concluir = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); if (!falha) aoFechar(); };
  const salvar = () => concluir(() => {
    const entrada = { titulo, cadaDias: numero(dias) ?? 0, ultimaVez: ultima || undefined };
    if (cuidado) useAppStore.getState().updateCuidadoDoBicho(cuidado.id, entrada); else useAppStore.getState().addCuidadoDoBicho(quem, entrada);
  });
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>{cuidado ? `${cuidado.titulo}, ${bicho.apelido}` : 'Novo cuidado'}</SheetTitle><SheetDescription>{cuidado ? relogioDoCuidado(cuidado, habits, hoje).texto : 'O prazo conta da última vez. Use o intervalo que o veterinário passou.'}</SheetDescription></SheetHeader>
      <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Cuidado</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder="Antipulgas" /></label>
        {!cuidado && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Cuidados comuns">{CUIDADOS_COMUNS.map(nome => <button key={nome} type="button" aria-pressed={titulo === nome} onClick={() => setTitulo(titulo === nome ? '' : nome)}>{nome}</button>)}</div>}
        <div className="liceu-duas">
          <label className="ds-campo"><span>A cada (dias)</span><input inputMode="numeric" value={dias} onChange={e => setDias(e.target.value)} placeholder="30" /></label>
          <label className="ds-campo"><span>Última vez (opcional)</span><CampoDeData rotulo="Última vez" value={ultima} max={hoje} onChange={setUltima} vazio="Não lembro" /></label>
        </div>
        {outros.length > 1 && <fieldset className="ds-campo"><legend>Para quem</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Para quem">{outros.map(outro => <button key={outro.id} type="button" aria-pressed={quem.includes(outro.id)} onClick={() => setQuem(quem.includes(outro.id) ? quem.filter(id => id !== outro.id) : [...quem, outro.id])}>{outro.apelido}</button>)}</div></fieldset>}
        <p className="liceu-nota">Rende 5 pontos em Água cada vez, por bicho.</p>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {cuidado && !bicho.guardado && !feitos.includes(hoje) && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => concluir(() => useAppStore.getState().fazerCuidadoDoBicho(cuidado.id))}><Check size={16} aria-hidden="true" />Fiz hoje</button>}
          {cuidado && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
            titulo: `Tirar "${cuidado.titulo}"?`, texto: 'Sai o cuidado e as vezes em que foi feito. Os pontos já ganhos ficam.', acao: 'Tirar', aoConfirmar: () => { useAppStore.getState().removerCuidadoDoBicho(cuidado.id); aoFechar(); },
          })}><Trash2 size={16} aria-hidden="true" />Tirar</button>}
        </div>
      </form>
      {cuidado && feitos.length > 0 && <GastoDoCuidado cuidado={cuidado} dia={feitos[0]} />}
      {cuidado && feitos.length > 0 && <section className="bestiario-historico" aria-label="Vezes feitas"><h3>Vezes feitas</h3>
        <ul className="liceu-lista liceu-fios">{feitos.slice(0, 12).map(dia => <li key={dia} className="bestiario-linha">
          <div><span>{dataCurta(dia)}</span></div>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer o de ${dataCurta(dia)}`} onClick={() => pedir({
            titulo: 'Desfazer este cuidado?', texto: `${dataCurta(dia)} deixa de contar e os pontos daquele dia saem.`, acao: 'Desfazer', aoConfirmar: () => useAppStore.getState().desfazerCuidadoDoBicho(cuidado.id, dia),
          })}>Desfazer</button>
        </li>)}</ul></section>}
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

/** O gasto do banho ou do antipulgas vai direto para o Cofre, no dia da última vez. Aqui não fica cópia. */
function GastoDoCuidado({ cuidado, dia }: { cuidado: CuidadoDoBicho; dia: string }) {
  const [valor, setValor] = useState(''), [erro, setErro] = useState('');
  const lancar = () => {
    const falha = tentar(() => useAppStore.getState().lancarCuidadoNoCofre(cuidado.id, Math.round((numero(valor) ?? 0) * 100), dia));
    setErro(falha);
    if (falha) return;
    setValor('');
    toast.success('Gasto anotado no Cofre.');
  };
  return <form className="liceu-form bestiario-gasto" noValidate onSubmit={evento => { evento.preventDefault(); lancar(); }}>
    <label className="ds-campo"><span>Custou quanto? (opcional)</span><input inputMode="decimal" value={valor} onChange={evento => setValor(evento.target.value)} placeholder="0,00" /><small>O de {dataCurta(dia)}. O valor mora no Cofre.</small></label>
    <button type="submit" className="ds-botao" data-tipo="secundario" disabled={!valor.trim()}>Lançar no Cofre</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </form>;
}
