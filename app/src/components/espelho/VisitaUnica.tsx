import { useState } from 'react';
import { tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { SUBAREAS_DO_ESPELHO, SUBAREA_CABELO, type Profissional } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

/** Uma ida que não se repete: vira um encargo, com o dia e, se quiser, quem vai atender. */
export function VisitaUnica({ aoFechar, aoMarcar }: { aoFechar: () => void; aoMarcar: () => void }) {
  const itens = useAppStore(state => state.espelhoItens), pessoas = itens.filter((item): item is Profissional => item.kind === 'profissional' && !item.arquivado);
  const hoje = dailyDateKey(new Date());
  const [titulo, setTitulo] = useState(''), [dia, setDia] = useState(hoje), [subarea, setSubarea] = useState(SUBAREA_CABELO), [quem, setQuem] = useState<string | null>(null), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().marcarVisitaUnica({ titulo, dia, subarea, profissionalId: quem }));
    setErro(falha);
    if (!falha) aoMarcar();
  };
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha">
      <DialogHeader><DialogTitle>Visita única</DialogTitle><DialogDescription>Para o que não se repete. Vira um encargo.</DialogDescription></DialogHeader>
      <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>O que é</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} autoComplete="off" placeholder="Corte para o casamento" /></label>
        <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" value={dia} min={hoje} required onChange={setDia} /></label>
        <div className="ds-campo"><span>Onde fica</span><div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Onde fica">{SUBAREAS_DO_ESPELHO.map(item => <button key={item.id} type="button" role="radio" aria-checked={subarea === item.id} onClick={() => setSubarea(item.id)}>{item.nome}</button>)}</div></div>
        {pessoas.length > 0 && <div className="ds-campo"><span>Com quem (se quiser)</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Com quem">{pessoas.map(p => <button key={p.id} type="button" aria-pressed={quem === p.id} onClick={() => setQuem(quem === p.id ? null : p.id)}>{p.nome}</button>)}</div></div>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="ds-folha-pe liceu-pe"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button><button type="submit" className="ds-botao" data-tipo="primario">Marcar</button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
