import { useMemo, useState } from 'react';
import { Archive, ArrowUpRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DIAS, tempo, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { modeloDeRotina, modelosVisiveis, tempoDaRotina } from '@/lib/espelho/catalogo';
import { nomeDaSubarea, SUBAREAS_DO_ESPELHO, SUBAREA_PELE, type AgendaDaRotina, type AjustesDoEspelho, type PassoDaRotina, type PeriodoDaRotina, type Rotina } from '@/lib/espelho/tipos';
import { cicloDaRotina } from '@/stores/app/espelho';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

const textoDaAgenda = (rotina: Pick<Rotina, 'agenda' | 'periodo'>) => [
  rotina.agenda.tipo === 'diaria' ? 'Todo dia' : rotina.agenda.dias.map(dia => DIAS[dia].slice(0, 3)).join(', '),
  rotina.periodo === 'manha' ? 'de manhã' : rotina.periodo === 'noite' ? 'de noite' : '',
].filter(Boolean).join(' · ');

/** A aba Rotinas: ciclos com passos, criados por modelos prontos. Rotina vem dos Ciclos: o motor deles paga e marca. */
export function Rotinas({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens), habits = useAppStore(state => state.habits);
  const lista = useMemo(() => itens.filter((item): item is Rotina => item.kind === 'rotina'), [itens]);
  const [editando, setEditando] = useState<Rotina | 'nova' | null>(null), [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const ativas = lista.filter(item => !item.arquivado), arquivadas = lista.filter(item => item.arquivado);
  return <>
    <section className="ds-moldura" aria-labelledby="espelho-rotinas">
      <h2 id="espelho-rotinas" className="ds-titulo-ornado">Rotinas</h2>
      {ativas.length ? <ul className="liceu-lista liceu-fios">{ativas.map(rotina => {
        const passos = cicloDaRotina(habits, rotina.id)?.childHabits ?? [];
        const minutos = tempoDaRotina(passos.map(passo => ({ titulo: passo.title, minutos: passo.plannedTimeMinutes || undefined })));
        return <li key={rotina.id} className="espelho-rotina">
          <div>
            <strong>{rotina.titulo}</strong>
            <small>{textoDaAgenda(rotina)} · {nomeDaSubarea(rotina.subarea)}{minutos ? ` · ${tempo(minutos)}` : ''}</small>
            {passos.length > 0 && <ol className="espelho-passos">{passos.map(passo => <li key={passo.id}>{passo.title}</li>)}</ol>}
          </div>
          <div className="liceu-acoes">
            <Link className="ds-elo" to="/ciclos">Marcar em Ciclos<ArrowUpRight size={14} aria-hidden="true" /></Link>
            <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar ${rotina.titulo}`} onClick={() => setEditando(rotina)}><Pencil size={16} aria-hidden="true" /></button>
          </div>
        </li>;
      })}</ul> : <div className="ds-convite"><p>Nenhuma rotina ainda. Comece por um modelo, como a pele de manhã ou de noite, e troque os passos.</p></div>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo={ativas.length ? 'secundario' : 'primario'} onClick={() => setEditando('nova')}><Plus size={16} aria-hidden="true" />Nova rotina</button>
        {arquivadas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setMostrarArquivadas(!mostrarArquivadas)}><Archive size={16} aria-hidden="true" />{mostrarArquivadas ? 'Esconder' : 'Ver'} arquivadas ({arquivadas.length})</button>}
      </div>
      {mostrarArquivadas && <ul className="liceu-lista liceu-fios">{arquivadas.map(rotina => <li key={rotina.id} className="espelho-linha">
        <div><strong>{rotina.titulo}</strong><small>Arquivada · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarRotina(rotina.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>
    {editando && <FolhaDaRotina rotina={editando === 'nova' ? null : editando} ajustes={ajustes} aoFechar={() => setEditando(null)} />}
  </>;
}

/** "Limpar o rosto | 2" por linha: o passo e, depois da barra, os minutos previstos. */
const lerPassos = (texto: string): PassoDaRotina[] => texto.split('\n').flatMap(linha => {
  const [titulo, minutos] = linha.split('|').map(parte => parte.trim());
  if (!titulo) return [];
  const previsto = minutos ? Number(minutos.replace(',', '.')) : undefined;
  if (previsto !== undefined && !Number.isInteger(previsto)) throw new Error(`O tempo de "${titulo}" precisa ser em minutos inteiros.`);
  return [{ titulo, minutos: previsto }];
});
const escreverPassos = (passos: readonly PassoDaRotina[]) => passos.map(passo => passo.minutos ? `${passo.titulo} | ${passo.minutos}` : passo.titulo).join('\n');
const PERIODOS: ReadonlyArray<{ id: PeriodoDaRotina | 'qualquer'; rotulo: string }> = [{ id: 'qualquer', rotulo: 'Qualquer hora' }, { id: 'manha', rotulo: 'Manhã' }, { id: 'noite', rotulo: 'Noite' }];

/** Nova rotina (de um modelo ou em branco, com os passos) ou o ajuste de uma que existe (nome, dias e parte do dia). */
function FolhaDaRotina({ rotina, ajustes, aoFechar }: { rotina: Rotina | null; ajustes: AjustesDoEspelho; aoFechar: () => void }) {
  const modelos = modelosVisiveis(ajustes.interruptores), [pedir, confirmacao] = useConfirmar();
  const [modeloId, setModeloId] = useState<string>(rotina?.modelo ?? modelos[0]?.id ?? 'branco');
  const modelo = rotina ? undefined : modeloDeRotina(modeloId);
  const [titulo, setTitulo] = useState(rotina?.titulo ?? modelo?.titulo ?? ''), [subarea, setSubarea] = useState(rotina?.subarea ?? modelo?.subarea ?? SUBAREA_PELE);
  const [agenda, setAgenda] = useState<AgendaDaRotina>(rotina?.agenda ?? modelo?.agenda ?? { tipo: 'diaria' });
  const [periodo, setPeriodo] = useState<PeriodoDaRotina | 'qualquer'>(rotina?.periodo ?? modelo?.periodo ?? 'qualquer');
  const [passos, setPassos] = useState(modelo ? escreverPassos(modelo.passos) : ''), [erro, setErro] = useState('');
  const escolher = (id: string) => {
    const proximo = modeloDeRotina(id);
    setModeloId(id);
    setTitulo(proximo?.titulo ?? ''); setSubarea(proximo?.subarea ?? SUBAREA_PELE); setAgenda(proximo?.agenda ?? { tipo: 'diaria' }); setPeriodo(proximo?.periodo ?? 'qualquer'); setPassos(proximo ? escreverPassos(proximo.passos) : '');
  };
  const dias = agenda.tipo === 'semana' ? agenda.dias : [];
  const salvar = () => {
    const falha = tentar(() => {
      const loja = useAppStore.getState(), parte = periodo === 'qualquer' ? null : periodo;
      if (rotina) loja.updateRotina(rotina.id, { titulo, subarea, agenda, periodo: parte });
      else loja.addRotina({ titulo, subarea, agenda, periodo: parte, passos: lerPassos(passos), modelo: modelo?.id });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>{rotina ? 'Ajustar a rotina' : 'Nova rotina'}</SheetTitle>
        <SheetDescription>{rotina ? 'Os passos se ajustam em Ciclos, onde a rotina também aparece.' : 'A rotina vira um ciclo com passos. Quem paga é a régua dos Ciclos, pelo tempo previsto.'}</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        {!rotina && <fieldset className="ds-campo"><legend>Começar por</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Modelos de rotina">
            {modelos.map(item => <button key={item.id} type="button" aria-pressed={modeloId === item.id} onClick={() => escolher(item.id)}>{item.titulo}</button>)}
            <button type="button" aria-pressed={modeloId === 'branco'} onClick={() => escolher('branco')}>Em branco</button>
          </div></fieldset>}
        <label className="ds-campo"><span>Nome</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={80} placeholder="Pele, manhã" /></label>
        <label className="ds-campo"><span>Onde fica</span><Seletor rotulo="Onde fica" value={subarea} onChange={setSubarea} opcoes={SUBAREAS_DO_ESPELHO.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
        <fieldset className="ds-campo"><legend>Quando</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Quando">
            <button type="button" role="radio" aria-checked={agenda.tipo === 'diaria'} onClick={() => setAgenda({ tipo: 'diaria' })}>Todo dia</button>
            <button type="button" role="radio" aria-checked={agenda.tipo === 'semana'} onClick={() => setAgenda({ tipo: 'semana', dias: dias.length ? dias : [0] })}>Dias da semana</button>
          </div>
          {agenda.tipo === 'semana' && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Dias da semana">
            {DIAS.map((nome, indice) => <button key={nome} type="button" aria-pressed={dias.includes(indice)} aria-label={nome}
              onClick={() => setAgenda({ tipo: 'semana', dias: dias.includes(indice) ? dias.filter(dia => dia !== indice) : [...dias, indice].sort() })}>{nome.slice(0, 3)}</button>)}
          </div>}
        </fieldset>
        <fieldset className="ds-campo"><legend>Parte do dia</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Parte do dia">
            {PERIODOS.map(opcao => <button key={opcao.id} type="button" role="radio" aria-checked={periodo === opcao.id} onClick={() => setPeriodo(opcao.id)}>{opcao.rotulo}</button>)}
          </div></fieldset>
        {!rotina && <label className="ds-campo"><span>Passos</span><textarea rows={6} value={passos} onChange={e => setPassos(e.target.value)} placeholder={'Limpar o rosto | 2\nHidratar | 1'} /><small>Um passo por linha. Depois da barra, os minutos previstos (opcional).</small></label>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {rotina && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarRotina(rotina.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>}
          {rotina && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Tirar "${rotina.titulo}"?`, texto: 'A rotina sai do Espelho e dos Ciclos, e não dá para desfazer. Os pontos já pagos ficam.', acao: 'Tirar a rotina', aoConfirmar: () => { useAppStore.getState().removerRotina(rotina.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Tirar a rotina</button>}
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
