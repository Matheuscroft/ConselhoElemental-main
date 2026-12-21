import { useEffect, useMemo, useState } from 'react';
import { Check, Pause, Pencil, Play, Plus, Timer, Trash2 } from 'lucide-react';
import { relogio } from '@/components/atelie/relogio';
import { DIAS, tentar } from '@/components/liceu/comum';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { MINUTOS_POR_ITEM, pontosDaFaxina } from '@/lib/morada/pontos';
import { diasDesdeAFaxina } from '@/lib/morada/registros';
import { itensDaFaxina, MINUTOS_DA_RAPIDA, montarRapida, type ItemDaRapida } from '@/lib/morada/ritmo';
import { ESFORCOS, MODELOS_DE_LISTA, SUBAREAS_DA_LISTA, type Esforco, type Lista, type RitmoDaLista } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/morada.css';

const CHAVE = 'morada:faxina-ativa';
/** A faxina em andamento fica no aparelho: fechar o app no meio não perde o que foi marcado nem o cronômetro. */
interface Ativa { listaId: string; inicio: number | null; marcados: string[]; /** Faxina rápida: os itens escolhidos de várias listas (`listaId` fica vazio). */ rapida?: { listaId: string; itemId: string }[] }
const lerAtiva = (): Ativa | null => {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (!bruto || typeof bruto.listaId !== 'string' || !Array.isArray(bruto.marcados)) return null;
    const rapida = Array.isArray(bruto.rapida) ? bruto.rapida.filter((par: { listaId?: unknown; itemId?: unknown }) => typeof par?.listaId === 'string' && typeof par?.itemId === 'string') : undefined;
    return { listaId: bruto.listaId, inicio: typeof bruto.inicio === 'number' ? bruto.inicio : null, marcados: bruto.marcados.filter((id: unknown) => typeof id === 'string'), ...(rapida ? { rapida } : {}) };
  } catch { return null; }
};
const guardarAtiva = (ativa: Ativa | null) => { try { if (ativa) localStorage.setItem(CHAVE, JSON.stringify(ativa)); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: a faxina segue na tela */ } };

const resumoDoRitmo = (ritmo: RitmoDaLista | undefined) =>
  !ritmo ? 'Sem ritmo' : ritmo.tipo === 'cada' ? `A cada ${ritmo.cadaDias} dias, da última vez` : `Toda ${ritmo.dias.map(dia => DIAS[dia].toLowerCase()).join(', ')}`;

/** A aba Faxina: as listas, os modelos por cômodo e a faxina em andamento. */
export function Faxina({ aberta }: { aberta?: string }) {
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros);
  const listas = useMemo(() => itens.filter((item): item is Lista => item.kind === 'lista' && !item.arquivado), [itens]);
  // Vindo de um recado ("Começar faxina"): abre a lista pedida com o cronômetro, se não houver faxina em andamento.
  const [ativa, setAtiva] = useState<Ativa | null>(() => {
    const salva = lerAtiva(), pedida = aberta ? listas.find(lista => lista.id === aberta) : undefined;
    if (salva || !pedida) return salva;
    const nova: Ativa = { listaId: pedida.id, inicio: Date.now(), marcados: [] };
    guardarAtiva(nova);
    return nova;
  });
  const [editando, setEditando] = useState<Lista | 'nova' | null>(null);
  const hoje = dailyDateKey(new Date());
  const alterar = (proxima: Ativa | null) => { setAtiva(proxima); guardarAtiva(proxima); };
  const comecar = (lista: Lista, cronometrada: boolean) => alterar({ listaId: lista.id, inicio: cronometrada ? Date.now() : null, marcados: [] });
  const daAtiva = ativa && !ativa.rapida ? listas.find(lista => lista.id === ativa.listaId) : undefined;
  const sugestao = useMemo(() => montarRapida(listas, registros, hoje), [listas, registros, hoje]);
  const comecarRapida = () => alterar({ listaId: '', inicio: Date.now(), marcados: [], rapida: sugestao.map(({ listaId, itemId }) => ({ listaId, itemId })) });

  return <>
    <section className="ds-moldura" aria-labelledby="morada-listas">
      <h2 id="morada-listas" className="ds-titulo-ornado">Listas de limpeza</h2>
      {listas.length ? <ul className="liceu-lista liceu-fios">{listas.map(lista => {
        const dias = diasDesdeAFaxina(registros, lista.id, hoje);
        const emAndamento = ativa?.listaId === lista.id;
        return <li key={lista.id} className="morada-lista">
          <div>
            <strong>{lista.titulo}</strong>
            <small>{[lista.comodo, `${lista.itens.length} ${lista.itens.length === 1 ? 'item' : 'itens'}`, dias === null ? 'Nunca feita' : dias === 0 ? 'Feita hoje' : `Última há ${dias} ${dias === 1 ? 'dia' : 'dias'}`, resumoDoRitmo(lista.ritmo)].filter(Boolean).join(' · ')}</small>
          </div>
          <div className="liceu-acoes">
            <button type="button" className="ds-botao" data-tipo="primario" onClick={() => emAndamento ? undefined : comecar(lista, true)} disabled={!!ativa && !emAndamento}>
              <Play size={16} aria-hidden="true" />{emAndamento ? 'Em andamento' : 'Começar faxina'}</button>
            {!ativa && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => comecar(lista, false)}>Só marcar os itens</button>}
            <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar ${lista.titulo}`} onClick={() => setEditando(lista)}><Pencil size={16} aria-hidden="true" /></button>
          </div>
        </li>;
      })}</ul> : <div className="ds-convite"><p>Nenhuma lista ainda. Comece por um cômodo.</p></div>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando('nova')}><Plus size={16} aria-hidden="true" />Nova lista</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={comecarRapida} disabled={!!ativa || !sugestao.length}><Timer size={16} aria-hidden="true" />Tenho {MINUTOS_DA_RAPIDA} minutos</button>
      </div>
      {!sugestao.length && listas.length > 0 && <p className="liceu-nota">Nada atrasado agora: a faxina rápida monta a lista com o que está mais atrasado em todos os cômodos.</p>}
    </section>

    <section className="ds-moldura" aria-labelledby="morada-modelos">
      <h2 id="morada-modelos" className="ds-titulo-ornado">Listas prontas</h2>
      <p className="liceu-nota">Uma lista por cômodo para começar. Você ajusta os itens depois.</p>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Listas prontas">
        {MODELOS_DE_LISTA.map(modelo => <button key={modelo.id} type="button" onClick={() => { useAppStore.getState().addListaDeModelo(modelo.id); }}>{modelo.comodo}</button>)}
      </div>
    </section>

    {ativa?.rapida && <FolhaDaRapida ativa={ativa} listas={listas} aoMudar={alterar} />}
    {daAtiva && ativa && <FolhaDaFaxina lista={daAtiva} ativa={ativa} aoMudar={alterar} />}
    {editando && <FolhaDaLista lista={editando === 'nova' ? null : editando} aoFechar={() => setEditando(null)} />}
  </>;
}

/** A faxina em andamento: o cronômetro (se houver), os itens para marcar e, ao encerrar, o que foi feito vira o dia da lista. */
function FolhaDaFaxina({ lista, ativa, aoMudar }: { lista: Lista; ativa: Ativa; aoMudar: (ativa: Ativa | null) => void }) {
  const registros = useAppStore(state => state.moradaRegistros), hoje = dailyDateKey(new Date());
  const { itens: daVez, guardados } = useMemo(() => itensDaFaxina(lista, registros, hoje), [lista, registros, hoje]);
  const [mostrarTudo, setMostrarTudo] = useState(false);
  const ordem = mostrarTudo ? [...daVez, ...guardados.map(guardado => guardado.item)] : daVez;
  const [erro, setErro] = useState('');
  // O cronômetro conta desde o início guardado; ao reabrir o app ele continua de onde o relógio da parede está.
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => { if (ativa.inicio === null) return; const passo = window.setInterval(() => setAgora(Date.now()), 1000); return () => window.clearInterval(passo); }, [ativa.inicio]);
  const decorridos = ativa.inicio === null ? 0 : Math.max(0, Math.floor((agora - ativa.inicio) / 1000));
  const minutos = ativa.inicio === null ? 0 : Math.max(1, Math.round(decorridos / 60));
  const previa = pontosDaFaxina(ativa.marcados.length, ativa.inicio === null ? 0 : minutos, lista.esforco);
  const alternarItem = (id: string) => aoMudar({ ...ativa, marcados: ativa.marcados.includes(id) ? ativa.marcados.filter(outro => outro !== id) : [...ativa.marcados, id] });

  const encerrar = () => {
    const falha = tentar(() => useAppStore.getState().registrarFaxina(lista.id, { dia: hoje, minutos: ativa.inicio === null ? 0 : minutos, marcados: ativa.marcados }));
    setErro(falha);
    if (!falha) aoMudar(null);
  };

  return <Sheet open onOpenChange={aberto => { if (!aberto) aoMudar(ativa); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader>
        <SheetTitle>{lista.titulo}</SheetTitle>
        <SheetDescription>{ativa.inicio === null ? 'Marque o que fez. Sem cronômetro, só os itens pagam.' : 'O cronômetro corre. Marque o que fez e encerre quando quiser: o que ficou aparece primeiro da próxima vez.'}</SheetDescription>
      </SheetHeader>
      <div className="morada-folha-corpo">
        {ativa.inicio !== null && <p className="morada-cronometro" role="timer" aria-live="off">{relogio(decorridos)}</p>}
        <ul className="morada-itens">{ordem.map(item => {
          const marcado = ativa.marcados.includes(item.id);
          return <li key={item.id}><label className="morada-item"><input type="checkbox" checked={marcado} onChange={() => alternarItem(item.id)} /><span>{item.titulo}</span></label></li>;
        })}</ul>
        {guardados.length > 0 && <div className="morada-guardados">
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-pressed={mostrarTudo} onClick={() => setMostrarTudo(!mostrarTudo)}>
            {mostrarTudo ? 'Esconder os que ficaram de fora' : `Mostrar também os ${guardados.length} que ficaram de fora`}</button>
          <small>{guardados.map(guardado => `${guardado.item.titulo}: ${guardado.texto}`).join(' · ')}</small>
        </div>}
        <p className="liceu-nota" aria-live="polite">
          {ativa.marcados.length}/{lista.itens.length} itens
          {ativa.inicio !== null && previa.pagos < previa.marcados ? ` · com cronômetro, pagam no máximo 1 item a cada ${MINUTOS_POR_ITEM} minutos` : ''}
          {previa.total > 0 ? ` · vale cerca de ${Math.round(previa.total)} pontos` : ''}
        </p>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="button" className="ds-botao" data-tipo="primario" onClick={encerrar} disabled={!ativa.marcados.length}><Check size={16} aria-hidden="true" />Encerrar faxina</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoMudar(null)}><Pause size={16} aria-hidden="true" />Descartar</button>
        </div>
      </div>
    </SheetContent>
  </Sheet>;
}

/** Um item por linha; "Vidros | 30" dá ao item o ritmo próprio de 30 dias. */
const textoDosItens = (lista: Lista | null) => (lista?.itens ?? []).map(item => item.cadaDias ? `${item.titulo} | ${item.cadaDias}` : item.titulo).join('\n');
const lerLinha = (linha: string): { titulo: string; cadaDias?: number } => {
  const corte = linha.lastIndexOf('|');
  if (corte < 0) return { titulo: linha.trim() };
  const dias = linha.slice(corte + 1).trim();
  return { titulo: linha.slice(0, corte).trim(), cadaDias: dias ? Number(dias) : undefined };
};

/** Criar ou ajustar uma lista: nome, cômodo, esforço, onde paga, ritmo opcional e os itens (um por linha). */
function FolhaDaLista({ lista, aoFechar }: { lista: Lista | null; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(lista?.titulo ?? ''), [comodo, setComodo] = useState(lista?.comodo ?? ''), [esforco, setEsforco] = useState<Esforco>(lista?.esforco ?? 2);
  const [subarea, setSubarea] = useState(lista?.subarea ?? SUBAREAS_DA_LISTA[0].id), [texto, setTexto] = useState(textoDosItens(lista));
  const [tipoRitmo, setTipoRitmo] = useState<'nenhum' | 'semana' | 'cada'>(lista?.ritmo?.tipo ?? 'nenhum');
  const [dias, setDias] = useState<number[]>(lista?.ritmo?.tipo === 'semana' ? lista.ritmo.dias : [6]), [cadaDias, setCadaDias] = useState(String(lista?.ritmo?.tipo === 'cada' ? lista.ritmo.cadaDias : 7));
  const [erro, setErro] = useState('');
  const ritmo: RitmoDaLista | null = tipoRitmo === 'semana' ? { tipo: 'semana', dias } : tipoRitmo === 'cada' ? { tipo: 'cada', cadaDias: Number(cadaDias) } : null;

  const salvar = () => {
    const linhas = texto.split('\n').map(linha => linha.trim()).filter(Boolean).map(lerLinha);
    const falha = tentar(() => {
      const loja = useAppStore.getState();
      if (!lista) { loja.addLista({ titulo, comodo, esforco, subarea, itens: linhas, ritmo }); return; }
      // Os itens que já existiam mantêm o id (e o que foi marcado antes): casa pela posição do texto igual.
      const usados = new Set<string>();
      const itens = linhas.map(linha => { const antigo = lista.itens.find(item => item.titulo === linha.titulo && !usados.has(item.id)); if (antigo) usados.add(antigo.id); return { id: antigo?.id, ...linha }; });
      loja.updateLista(lista.id, { titulo, comodo, esforco, subarea, itens, ritmo });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  const remover = () => { useAppStore.getState().removerLista(lista!.id); aoFechar(); };

  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader>
        <SheetTitle>{lista ? 'Ajustar a lista' : 'Nova lista de limpeza'}</SheetTitle>
        <SheetDescription>Os itens pagam 1 ponto cada; com cronômetro, o tempo soma, pelo esforço da lista.</SheetDescription>
      </SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder="Faxina do banheiro" /></label>
        <label className="ds-campo"><span>Cômodo (opcional)</span><input value={comodo} onChange={e => setComodo(e.target.value)} maxLength={60} placeholder="Banheiro" /></label>
        <fieldset className="ds-campo"><legend>Esforço</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Esforço da lista">
            {ESFORCOS.map(opcao => <button key={opcao.id} type="button" role="radio" aria-checked={opcao.id === esforco} onClick={() => setEsforco(opcao.id)}>{opcao.nome}</button>)}
          </div></fieldset>
        <label className="ds-campo"><span>Onde paga</span><Seletor rotulo="Onde paga" value={subarea} onChange={setSubarea} opcoes={SUBAREAS_DA_LISTA.map(opcao => ({ valor: opcao.id, rotulo: `Casa & Ambiente › ${opcao.nome}` }))} /></label>
        <label className="ds-campo"><span>Itens (um por linha)</span><textarea rows={7} value={texto} onChange={e => setTexto(e.target.value)} placeholder={'Esfregar o box\nLavar o vaso\nLimpar os vidros | 30'} /><small>Para um item ter ritmo próprio, escreva "| 30" depois dele (2 a 365 dias). Os longos, de 30 dias ou mais, entram até 2 por faxina.</small></label>
        <fieldset className="ds-campo"><legend>Ritmo (opcional)</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Ritmo da lista">
            {([['nenhum', 'Sem ritmo'], ['semana', 'Dias da semana'], ['cada', 'A cada N dias']] as const).map(([id, rotulo]) =>
              <button key={id} type="button" role="radio" aria-checked={tipoRitmo === id} onClick={() => setTipoRitmo(id)}>{rotulo}</button>)}
          </div>
          {tipoRitmo === 'semana' && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Dias da semana">
            {DIAS.map((nome, indice) => <button key={nome} type="button" aria-pressed={dias.includes(indice)} onClick={() => setDias(dias.includes(indice) ? dias.filter(dia => dia !== indice) : [...dias, indice])}>{nome.slice(0, 3)}</button>)}
          </div>}
          {tipoRitmo === 'cada' && <label className="ds-campo"><span>Dias, da última vez</span><input type="number" inputMode="numeric" min={2} max={365} value={cadaDias} onChange={e => setCadaDias(e.target.value)} /></label>}
          {tipoRitmo !== 'nenhum' && <small>Com ritmo, a lista aparece na Lista Diária; marcar lá não paga, só a faxina.</small>}
        </fieldset>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {lista && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={remover}><Trash2 size={16} aria-hidden="true" />Tirar a lista</button>}
        </div>
        {lista && <small>Tirar a lista não desfaz os pontos das faxinas já feitas.</small>}
      </form>
    </SheetContent>
  </Sheet>;
}

/** "Tenho 15 minutos": os itens mais atrasados de todos os cômodos, num cronômetro só; ao encerrar, cada lista recebe a sua faxina. */
function FolhaDaRapida({ ativa, listas, aoMudar }: { ativa: Ativa; listas: Lista[]; aoMudar: (ativa: Ativa | null) => void }) {
  const [erro, setErro] = useState(''), [agora, setAgora] = useState(Date.now()), hoje = dailyDateKey(new Date());
  useEffect(() => { if (ativa.inicio === null) return; const passo = window.setInterval(() => setAgora(Date.now()), 1000); return () => window.clearInterval(passo); }, [ativa.inicio]);
  const itens = useMemo<ItemDaRapida[]>(() => (ativa.rapida ?? []).flatMap(par => {
    const lista = listas.find(candidata => candidata.id === par.listaId), item = lista?.itens.find(candidato => candidato.id === par.itemId);
    return lista && item ? [{ listaId: lista.id, itemId: item.id, titulo: item.titulo, listaTitulo: lista.titulo, comodo: lista.comodo, atraso: 0 }] : [];
  }), [ativa.rapida, listas]);
  const decorridos = ativa.inicio === null ? 0 : Math.max(0, Math.floor((agora - ativa.inicio) / 1000));
  const minutos = ativa.inicio === null ? 0 : Math.max(1, Math.round(decorridos / 60));
  const alternar = (id: string) => aoMudar({ ...ativa, marcados: ativa.marcados.includes(id) ? ativa.marcados.filter(outro => outro !== id) : [...ativa.marcados, id] });
  const encerrar = () => {
    const falha = tentar(() => useAppStore.getState().registrarFaxinaRapida({
      dia: hoje, minutos, marcados: itens.filter(item => ativa.marcados.includes(item.itemId)).map(({ listaId, itemId }) => ({ listaId, itemId })),
    }));
    setErro(falha);
    if (!falha) aoMudar(null);
  };
  const porLista = [...new Set(itens.map(item => item.listaId))];
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoMudar(ativa); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader>
        <SheetTitle>Faxina rápida</SheetTitle>
        <SheetDescription>Os itens mais atrasados de todos os cômodos. Marque o que fizer e encerre: cada lista recebe a sua parte, com as mesmas regras de pontos.</SheetDescription>
      </SheetHeader>
      <div className="morada-folha-corpo">
        {ativa.inicio !== null && <p className="morada-cronometro" role="timer" aria-live="off">{relogio(decorridos)}</p>}
        {porLista.map(listaId => {
          const daLista = itens.filter(item => item.listaId === listaId);
          return <section key={listaId} aria-label={daLista[0].listaTitulo}>
            <strong>{daLista[0].listaTitulo}</strong>
            <ul className="morada-itens">{daLista.map(item => <li key={item.itemId}><label className="morada-item">
              <input type="checkbox" checked={ativa.marcados.includes(item.itemId)} onChange={() => alternar(item.itemId)} /><span>{item.titulo}</span></label></li>)}</ul>
          </section>;
        })}
        <p className="liceu-nota" aria-live="polite">{ativa.marcados.length}/{itens.length} itens</p>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="button" className="ds-botao" data-tipo="primario" onClick={encerrar} disabled={!ativa.marcados.length}><Check size={16} aria-hidden="true" />Encerrar faxina</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoMudar(null)}><Pause size={16} aria-hidden="true" />Descartar</button>
        </div>
      </div>
    </SheetContent>
  </Sheet>;
}
