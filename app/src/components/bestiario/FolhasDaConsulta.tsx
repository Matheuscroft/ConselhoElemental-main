import { useState } from 'react';
import { dataCurta } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { resumoDaConsulta } from '@/lib/bestiario/papel';
import type { Bicho } from '@/lib/bestiario/tipos';
import { COMO_COSTUMA_SER, doseAnotada, FONTES_DAS_VACINAS, VACINAS } from '@/lib/bestiario/vacinas';
import { useAppStore } from '@/stores/appStore';
import { PapelParaMandar } from './PapelParaMandar';

/** O que levar ao veterinário: tudo o que está anotado e o que a pessoa notou. Montado na hora; nada fica guardado. */
export function FolhaDoResumo({ bicho, hoje, aoFechar }: { bicho: Bicho; hoje: string; aoFechar: () => void }) {
  const itens = useAppStore(state => state.bestiarioItens), registros = useAppStore(state => state.bestiarioRegistros), habits = useAppStore(state => state.habits), [notei, setNotei] = useState('');
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>Resumo para a consulta, {bicho.apelido}</SheetTitle><SheetDescription>O que você já anotou, junto, para mostrar ao veterinário.</SheetDescription></SheetHeader>
      <div className="liceu-form bestiario-folha-corpo">
        <label className="ds-campo"><span>O que você notou (opcional)</span><textarea rows={3} value={notei} onChange={e => setNotei(e.target.value)} maxLength={1000} placeholder="Está comendo menos, coça a orelha…" /><small>Vai só no resumo. O app não guarda.</small></label>
        <PapelParaMandar papel={resumoDaConsulta(bicho, { itens, registros, habits }, hoje, notei)} />
      </div>
    </SheetContent>
  </Sheet>;
}

/** A referência de vacinas da espécie. Só para ler: não monta calendário nem diz o que falta. */
export function FolhaDasVacinas({ bicho, aoFechar }: { bicho: Bicho; aoFechar: () => void }) {
  const registros = useAppStore(state => state.bestiarioRegistros), vacinas = (bicho.ficha?.especie && VACINAS[bicho.ficha.especie]) || [], gato = bicho.ficha?.especie === 'gato';
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>Vacinas de {gato ? 'gato' : 'cachorro'}</SheetTitle><SheetDescription>Para conversar com o veterinário. Quem diz quais e quando é ele.</SheetDescription></SheetHeader>
      <div className="bestiario-folha-corpo">
        <ul className="liceu-lista liceu-fios">{vacinas.map(item => { const dose = doseAnotada(item, registros, bicho.id); return <li key={item.id} className="bestiario-linha"><div>
          <strong>{item.nome}</strong><span className="liceu-nota">{item.protege} {item.quem}</span>{dose && <small>Anotada: {dose.nome}, {dataCurta(dose.dia)}</small>}
        </div></li>; })}</ul>
        {COMO_COSTUMA_SER.map(({ titulo, texto }) => <section key={titulo} className="bestiario-tarefa"><h3>{titulo}</h3><p className="liceu-nota">{texto}</p></section>)}
        <p className="liceu-nota">Há outras vacinas, conforme a região e a vida do bicho. Resumo nosso, a partir de: {FONTES_DAS_VACINAS.map((fonte, indice) => <span key={fonte.id}>{indice > 0 && '; '}<a href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}</a></span>)}.</p>
      </div>
    </SheetContent>
  </Sheet>;
}
