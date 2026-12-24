import { useState } from 'react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { erroDoPeriodo, folhaDaAusencia } from '@/lib/bestiario/papel';
import { bichosDe } from '@/lib/bestiario/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { plantasDe } from '@/lib/jardim/tipos';
import { somarDias } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';
import { PapelParaMandar } from './PapelParaMandar';
import '@/pages/bestiario.css';

/** A folha para quem fica com os bichos e as plantas enquanto a pessoa está fora. Montada na hora; nada fica guardado. */
export function FolhaDaAusencia({ soPlantas, aoFechar }: { /** Aberta pelo Jardim: começa sem os bichos. */ soPlantas?: boolean; aoFechar: () => void }) {
  const lacos = useAppStore(state => state.lacosItens), itens = useAppStore(state => state.bestiarioItens), registros = useAppStore(state => state.bestiarioRegistros), habits = useAppStore(state => state.habits), jardim = useAppStore(state => state.jardimItens), regas = useAppStore(state => state.jardimRegistros);
  const hoje = dailyDateKey(new Date()), presentes = bichosDe(lacos, itens).filter(bicho => !bicho.guardado), temPlantas = plantasDe(jardim).some(planta => !planta.guardada);
  const [de, setDe] = useState(() => somarDias(hoje, 1)), [ate, setAte] = useState(() => somarDias(hoje, 7)), [fora, setFora] = useState<readonly string[]>(() => soPlantas ? presentes.map(bicho => bicho.id) : []);
  const [plantas, setPlantas] = useState(temPlantas), [veterinario, setVeterinario] = useState(true), [recado, setRecado] = useState('');
  const bichos = presentes.filter(bicho => !fora.includes(bicho.id)), comVeterinario = bichos.some(bicho => bicho.ficha?.veterinario), erro = erroDoPeriodo(de, ate, hoje);
  const marca = (rotulo: string, ligado: boolean, aoClicar: () => void) => <button key={rotulo} type="button" aria-pressed={ligado} onClick={aoClicar}>{rotulo}</button>;
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>Deixar com alguém</SheetTitle><SheetDescription>Uma folha com o que fazer enquanto você está fora. Leia antes de mandar.</SheetDescription></SheetHeader>
      <div className="liceu-form bestiario-folha-corpo">
        <div className="liceu-duas">
          <label className="ds-campo"><span>Ida</span><CampoDeData rotulo="Dia da ida" value={de} onChange={setDe} vazio="Escolha" /></label>
          <label className="ds-campo"><span>Volta</span><CampoDeData rotulo="Dia da volta" value={ate} onChange={setAte} vazio="Escolha" /></label>
        </div>
        {(presentes.length > 0 || temPlantas) && <fieldset className="ds-campo"><legend>O que vai na folha</legend><div className="ds-fichas ds-fichas--linha">
          {presentes.map(bicho => <button key={bicho.id} type="button" aria-pressed={!fora.includes(bicho.id)} onClick={() => setFora(fora.includes(bicho.id) ? fora.filter(id => id !== bicho.id) : [...fora, bicho.id])}>{bicho.apelido}</button>)}
          {temPlantas && marca('Plantas', plantas, () => setPlantas(!plantas))}
          {comVeterinario && marca('Veterinário', veterinario, () => setVeterinario(!veterinario))}
        </div></fieldset>}
        <label className="ds-campo"><span>Recado (opcional)</span><textarea rows={3} value={recado} onChange={e => setRecado(e.target.value)} maxLength={1000} placeholder="Onde fica a ração, seu telefone…" /><small>Vai só na folha. O app não guarda.</small></label>
        {erro ? <p className="liceu-erro" role="alert">{erro}</p> : <PapelParaMandar papel={folhaDaAusencia({ bichos, de, ate, hoje, plantas, veterinario, recado }, { itens, registros, habits, jardim, regas })} />}
      </div>
    </SheetContent>
  </Sheet>;
}
