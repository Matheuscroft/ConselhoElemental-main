import { useState } from 'react';
import { CalendarDays, Check, Flag, Repeat } from 'lucide-react';
import { RecurrenceEditor, resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { obrasDe, type Arte } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { metasDaArte, type EntradaDeArte } from '@/stores/app/atelie';
import { useAppStore } from '@/stores/appStore';
import type { RecurrenceConfig, RecurrenceType } from '@/types';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

/** A arte como ela está, pronta para `updateArte`, com o que mudar por cima. */
const entradaDe = (arte: Arte, mudancas: Partial<EntradaDeArte>): EntradaDeArte => ({
  nome: arte.nome, tipo: arte.tipo, situacao: arte.situacao, esforco: arte.esforco, musa: arte.musa, subarea: arte.subarea, dias: arte.dias, minutos: arte.minutos,
  grupo: arte.grupo, resumoAnterior: arte.resumoAnterior, campos: arte.campos, ...mudancas,
});
const chaveDe = (data: string | null | undefined) => data ? data.slice(0, 10) : '';

/**
 * O ritmo da arte (fase 5), num cartão só: dias fixos (o ciclo, que aparece nos Ciclos), livre (registra quando fizer, sem
 * cobrança) e as metas com data, que viram encargos comuns ligados à arte e pagam como qualquer encargo.
 */
export function Ritmo({ arte }: { arte: Arte }) {
  const tarefas = useAppStore(state => state.tasks);
  const [ajustar, setAjustar] = useState(false), [novaMeta, setNovaMeta] = useState(false), [erro, setErro] = useState('');
  const fixo = arte.situacao === 'praticando' && !!arte.dias?.length;
  const metas = metasDaArte(tarefas, arte.id), abertas = metas.filter(meta => !meta.isCompleted), feitas = metas.filter(meta => meta.isCompleted).slice(-3);

  return <div className="atelie-ritmo">
    <div className="atelie-ritmo-linha">
      {fixo ? <Repeat aria-hidden="true" /> : <CalendarDays aria-hidden="true" />}
      <div>
        <strong>{fixo ? `${resumoDaAgenda({ type: 'WEEKLY', config: { daysOfWeek: arte.dias! } })} · ${arte.minutos ?? 30} min` : 'Livre'}</strong>
        <small>{fixo ? 'Está nos Ciclos, cobrada nesses dias.' : arte.dias?.length ? `Dias guardados, mas a arte está ${arte.situacao === 'pausada' ? 'pausada' : 'parada'}: nada é cobrado.` : 'Registra quando fizer, sem cobrança em nenhum dia.'}</small>
      </div>
      <button type="button" className="ds-elo" onClick={() => setAjustar(true)}>Mudar</button>
    </div>

    {abertas.map(meta => <div key={meta.id} className="atelie-ritmo-linha">
      <Flag aria-hidden="true" />
      <div><strong>{meta.title.replace(` · ${arte.nome}`, '')}</strong><small>Meta até {dataCurta(chaveDe(meta.dueDate))}</small></div>
      <span className="liceu-acoes">
        <button type="button" className="ds-elo" onClick={() => setErro(tentar(() => useAppStore.getState().completeTask(meta.id)))}><Check size={14} aria-hidden="true" />Feita</button>
        <button type="button" className="ds-elo" aria-label={`Tirar a meta ${meta.title}`} onClick={() => setErro(tentar(() => useAppStore.getState().removerMetaDaArte(meta.id)))}>Tirar</button>
      </span>
    </div>)}
    {feitas.map(meta => <div key={meta.id} className="atelie-ritmo-linha" data-feita>
      <Check aria-hidden="true" /><div><strong>{meta.title.replace(` · ${arte.nome}`, '')}</strong><small>Feita</small></div><span />
    </div>)}
    <button type="button" className="ds-elo" onClick={() => setNovaMeta(true)}><Flag size={14} aria-hidden="true" />Meta com data</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}

    <FolhaDoRitmo arte={arte} aberta={ajustar} aoFechar={() => setAjustar(false)} />
    <FolhaDaMeta arte={arte} aberta={novaMeta} aoFechar={() => setNovaMeta(false)} />
  </div>;
}

function FolhaDoRitmo({ arte, aberta, aoFechar }: { arte: Arte; aberta: boolean; aoFechar: () => void }) {
  return <Sheet open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu atelie ds-folha atelie-folha">
      <SheetHeader><SheetTitle>Como praticar {arte.nome}</SheetTitle>
        <SheetDescription>Com dias fixos a arte vira um ciclo. Livre, você registra quando fizer.</SheetDescription></SheetHeader>
      {aberta && <FormularioDoRitmo arte={arte} aoFechar={aoFechar} />}
    </SheetContent>
  </Sheet>;
}

function FormularioDoRitmo({ arte, aoFechar }: { arte: Arte; aoFechar: () => void }) {
  const [modo, setModo] = useState<'fixo' | 'livre'>(arte.dias?.length ? 'fixo' : 'livre');
  const [agenda, setAgenda] = useState<{ type: RecurrenceType; config: RecurrenceConfig }>({ type: 'WEEKLY', config: { daysOfWeek: arte.dias?.length ? arte.dias : [1, 3, 5] } });
  const [minutos, setMinutos] = useState(String(arte.minutos ?? 30)), [erro, setErro] = useState('');
  const salvar = () => {
    const dias = modo === 'fixo' && agenda.type === 'WEEKLY' ? agenda.config.daysOfWeek : undefined;
    if (modo === 'fixo' && !dias?.length) { setErro('Escolha pelo menos um dia.'); return; }
    // Escolher dias fixos é querer praticar: uma arte pausada ou só "quero começar" volta a praticar.
    const falha = tentar(() => useAppStore.getState().updateArte(arte.id, entradaDe(arte, { dias, minutos: Number(minutos), situacao: modo === 'fixo' ? 'praticando' : arte.situacao })));
    if (falha) setErro(falha); else aoFechar();
  };
  return <form className="liceu-form atelie-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    <div className="atelie-atividades" role="radiogroup" aria-label="Ritmo">
      <button type="button" role="radio" aria-checked={modo === 'fixo'} className="atelie-atividade" onClick={() => setModo('fixo')}>Dias fixos</button>
      <button type="button" role="radio" aria-checked={modo === 'livre'} className="atelie-atividade" onClick={() => setModo('livre')}>Livre</button>
    </div>
    {modo === 'fixo' ? <>
      <RecurrenceEditor value={agenda} onChange={setAgenda} />
      <label className="ds-campo"><span>Minutos por dia</span><input type="number" inputMode="numeric" min={1} max={600} value={minutos} onChange={e => setMinutos(e.target.value)} /></label>
    </> : <p className="liceu-nota">Sem cobrança em nenhum dia. Cada sessão registrada paga do mesmo jeito.</p>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
  </form>;
}

function FolhaDaMeta({ arte, aberta, aoFechar }: { arte: Arte; aberta: boolean; aoFechar: () => void }) {
  return <Sheet open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu atelie ds-folha atelie-folha">
      <SheetHeader><SheetTitle>Meta com data</SheetTitle>
        <SheetDescription>Vira um encargo da arte, com a data. Paga como qualquer encargo quando você concluir.</SheetDescription></SheetHeader>
      {aberta && <FormularioDaMeta arte={arte} aoFechar={aoFechar} />}
    </SheetContent>
  </Sheet>;
}

function FormularioDaMeta({ arte, aoFechar }: { arte: Arte; aoFechar: () => void }) {
  const itens = useAppStore(state => state.atelieItens);
  const obras = obrasDe(itens, arte.id).filter(obra => obra.situacao === 'quero' || obra.situacao === 'aprendendo');
  const [titulo, setTitulo] = useState(''), [dia, setDia] = useState(''), [obraId, setObraId] = useState(''), [erro, setErro] = useState('');
  const escolherObra = (id: string) => { setObraId(id); const obra = obras.find(item => item.id === id); if (obra && !titulo.trim()) setTitulo(`Aprender ${obra.titulo}`); };
  return <form className="liceu-form atelie-folha-corpo" onSubmit={evento => {
    evento.preventDefault();
    const falha = tentar(() => useAppStore.getState().addMetaDaArte(arte.id, { titulo, dia, obraId: obraId || undefined }));
    if (falha) setErro(falha); else aoFechar();
  }}>
    {obras.length > 0 && <label className="ds-campo"><span>Obra (opcional)</span><Seletor rotulo="Obra (opcional)" value={obraId} onChange={escolherObra}
      opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...obras.map(obra => ({ valor: obra.id, rotulo: obra.titulo }))]} /></label>}
    <label className="ds-campo"><span>Meta</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} placeholder="Aprender Asa Branca inteira" /></label>
    <label className="ds-campo"><span>Até</span><CampoDeData rotulo="Até" value={dia} min={dailyDateKey(new Date())} required onChange={setDia} /></label>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Criar a meta</button>
  </form>;
}
