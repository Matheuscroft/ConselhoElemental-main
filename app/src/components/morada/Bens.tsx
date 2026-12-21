import { useMemo, useState } from 'react';
import { Archive, Check, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataCurta, numero, tentar } from '@/components/liceu/comum';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diasDoCiclo, historicoDoCuidado, relogioDoCuidado } from '@/lib/morada/cuidados';
import { TIPOS_DE_BEM, tipoDeBem, type Bem, type Cuidado, type QuemFez, type TipoDeBem } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/morada.css';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** A aba Bens: o que a pessoa tem, com os cuidados, o relógio "da última vez" e o histórico. */
export function Bens() {
  const itens = useAppStore(state => state.moradaItens);
  const bens = useMemo(() => itens.filter((item): item is Bem => item.kind === 'bem'), [itens]);
  const [editando, setEditando] = useState<Bem | 'novo' | null>(null), [mostrarArquivados, setMostrarArquivados] = useState(false);
  const ativos = bens.filter(bem => !bem.arquivado), arquivados = bens.filter(bem => bem.arquivado);
  return <>
    <section className="ds-moldura" aria-labelledby="morada-bens">
      <h2 id="morada-bens" className="ds-titulo-ornado">Bens e cuidados</h2>
      {ativos.length ? <ul className="liceu-lista">{ativos.map(bem => <li key={bem.id}><CartaoDoBem bem={bem} aoEditar={() => setEditando(bem)} /></li>)}</ul>
        : <div className="ds-convite"><p>Nenhum bem ainda. Cadastre o ar-condicionado, a caixa d’água ou o filtro, e a Morada lembra de cuidar.</p></div>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo bem</button>
        {arquivados.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setMostrarArquivados(!mostrarArquivados)}><Archive size={16} aria-hidden="true" />{mostrarArquivados ? 'Esconder' : 'Ver'} arquivados ({arquivados.length})</button>}
      </div>
      {mostrarArquivados && <ul className="liceu-lista liceu-fios">{arquivados.map(bem => <li key={bem.id} className="morada-lista">
        <div><strong>{bem.nome}</strong><small>Arquivado · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarBem(bem.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>
    {editando && <FolhaDoBem bem={editando === 'novo' ? null : editando} aoFechar={() => setEditando(null)} />}
  </>;
}

function CartaoDoBem({ bem, aoEditar }: { bem: Bem; aoEditar: () => void }) {
  const itens = useAppStore(state => state.moradaItens);
  const cuidados = itens.filter((item): item is Cuidado => item.kind === 'cuidado' && item.paiId === bem.id && !item.arquivado);
  const [novo, setNovo] = useState(false);
  return <article className="morada-bem">
    <header>
      <div><strong>{bem.nome}</strong><small>{[tipoDeBem(bem.tipo).nome, bem.comodo, [bem.marca, bem.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}</small></div>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar ${bem.nome}`} onClick={aoEditar}><Pencil size={16} aria-hidden="true" /></button>
    </header>
    {cuidados.length ? <ul className="liceu-lista liceu-fios">{cuidados.map(cuidado => <li key={cuidado.id}><LinhaDoCuidado cuidado={cuidado} /></li>)}</ul> : <p className="liceu-nota">Sem cuidados ainda.</p>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Cuidado</button></div>
    {novo && <FolhaDoCuidado bemId={bem.id} aoFechar={() => setNovo(false)} />}
  </article>;
}

/** Um cuidado com o relógio, o "Fiz" (que pede quem fez, valor e nota) e o histórico. */
function LinhaDoCuidado({ cuidado }: { cuidado: Cuidado }) {
  const habits = useAppStore(state => state.habits), registros = useAppStore(state => state.moradaRegistros);
  const [fazendo, setFazendo] = useState(false), [historico, setHistorico] = useState(false), [editando, setEditando] = useState(false);
  const hoje = dailyDateKey(new Date()), doCiclo = diasDoCiclo(habits, cuidado.id), relogio = relogioDoCuidado(cuidado, doCiclo, hoje);
  const linhas = historicoDoCuidado(cuidado, doCiclo, registros);
  return <div className="morada-cuidado" data-estado={relogio.estado}>
    <div>
      <strong>{cuidado.titulo}</strong>
      <small>A cada {cuidado.cadaDias} dias · {relogio.texto}</small>
      {relogio.mediaReal !== null && relogio.mediaReal !== cuidado.cadaDias && <small>Você costuma fazer a cada {relogio.mediaReal} dias.
        {' '}<button type="button" className="ds-elo" onClick={() => useAppStore.getState().updateCuidado(cuidado.id, { titulo: cuidado.titulo, cadaDias: Math.min(365, Math.max(2, relogio.mediaReal as number)), ultimaVez: cuidado.ultimaVez })}>Usar {relogio.mediaReal}</button></small>}
    </div>
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo={relogio.estado === 'atrasado' || relogio.estado === 'hoje' ? 'primario' : 'secundario'} onClick={() => setFazendo(true)}><Check size={16} aria-hidden="true" />Fiz</button>
      {linhas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={historico} onClick={() => setHistorico(!historico)}><History size={16} aria-hidden="true" />Histórico</button>}
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar ${cuidado.titulo}`} onClick={() => setEditando(true)}><Pencil size={16} aria-hidden="true" /></button>
    </div>
    {historico && <ul className="morada-historico">{linhas.map(linha => <li key={linha.dia}>
      <span>{dataCurta(linha.dia)}</span>
      <span>{linha.quem === 'profissional' ? ['Profissional', linha.onde].filter(Boolean).join(' · ') : 'Eu'}{linha.valor ? ` · ${reais(linha.valor)}` : ''}</span>
      {linha.nota && <small>{linha.nota}</small>}
      {doCiclo.includes(linha.dia) && <button type="button" className="ds-elo" onClick={() => useAppStore.getState().desfazerCuidado(cuidado.id, linha.dia)}>Desfazer</button>}
    </li>)}</ul>}
    {fazendo && <FolhaDoFeito cuidado={cuidado} aoFechar={() => setFazendo(false)} />}
    {editando && <FolhaDoCuidado cuidado={cuidado} bemId={cuidado.paiId} aoFechar={() => setEditando(false)} />}
  </div>;
}

/** "Fiz": a data, quem fez (eu ou profissional, com lugar e valor) e uma nota. Um por dia; o ciclo paga a base 5. */
function FolhaDoFeito({ cuidado, aoFechar }: { cuidado: Cuidado; aoFechar: () => void }) {
  const [quem, setQuem] = useState<QuemFez>('eu'), [dia, setDia] = useState(dailyDateKey(new Date())), [onde, setOnde] = useState(''), [valor, setValor] = useState(''), [nota, setNota] = useState(''), [erro, setErro] = useState('');
  const salvar = () => {
    const reaisDigitados = quem === 'profissional' ? numero(valor) : undefined;
    if (reaisDigitados !== undefined && !(reaisDigitados >= 0)) { setErro('Informe um valor válido.'); return; }
    const falha = tentar(() => useAppStore.getState().fazerCuidado(cuidado.id, { dia, quem, onde, valor: reaisDigitados ? Math.round(reaisDigitados * 100) : undefined, nota }));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>{cuidado.titulo}</SheetTitle><SheetDescription>Conte como foi. Só a data é obrigatória.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Quando</span><input type="date" value={dia} max={dailyDateKey(new Date())} onChange={e => setDia(e.target.value)} /></label>
        <fieldset className="ds-campo"><legend>Quem fez</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Quem fez">
            <button type="button" role="radio" aria-checked={quem === 'eu'} onClick={() => setQuem('eu')}>Eu</button>
            <button type="button" role="radio" aria-checked={quem === 'profissional'} onClick={() => setQuem('profissional')}>Profissional</button>
          </div></fieldset>
        {quem === 'profissional' && <>
          <label className="ds-campo"><span>Nome ou lugar (opcional)</span><input value={onde} onChange={e => setOnde(e.target.value)} maxLength={120} /></label>
          <label className="ds-campo"><span>Valor (opcional)</span><input inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} placeholder="280,00" /></label>
        </>}
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} value={nota} onChange={e => setNota(e.target.value)} maxLength={1000} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Registrar</button>
      </form>
    </SheetContent>
  </Sheet>;
}

/** Novo cuidado, ou o ajuste de um que existe: nome, "a cada N dias" e, se já foi feito antes do app, a última vez. */
function FolhaDoCuidado({ bemId, cuidado, aoFechar }: { bemId: string; cuidado?: Cuidado; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(cuidado?.titulo ?? ''), [cada, setCada] = useState(String(cuidado?.cadaDias ?? 90)), [ultima, setUltima] = useState(cuidado?.ultimaVez ?? ''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      const entrada = { titulo, cadaDias: Number(cada), ultimaVez: ultima || undefined };
      if (cuidado) useAppStore.getState().updateCuidado(cuidado.id, entrada); else useAppStore.getState().addCuidado(bemId, entrada);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>{cuidado ? 'Ajustar o cuidado' : 'Novo cuidado'}</SheetTitle><SheetDescription>Conta os dias da última vez que você fez. Atrasar não tira ponto.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Cuidado</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder="Limpar o filtro" /></label>
        <label className="ds-campo"><span>A cada quantos dias</span><input type="number" inputMode="numeric" min={2} max={365} value={cada} onChange={e => setCada(e.target.value)} /></label>
        <label className="ds-campo"><span>Última vez (opcional)</span><input type="date" value={ultima} max={dailyDateKey(new Date())} onChange={e => setUltima(e.target.value)} /><small>Se já fez antes de usar o app. Não paga pontos; só acerta o relógio.</small></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {cuidado && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().removerCuidado(cuidado.id); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Tirar o cuidado</button>}
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}

/** Novo bem (com os cuidados que o modelo do tipo sugere) ou ajuste de um que existe. */
function FolhaDoBem({ bem, aoFechar }: { bem: Bem | null; aoFechar: () => void }) {
  const [nome, setNome] = useState(bem?.nome ?? ''), [tipo, setTipo] = useState<TipoDeBem>(bem?.tipo ?? 'ar-condicionado'), [comodo, setComodo] = useState(bem?.comodo ?? '');
  const [marca, setMarca] = useState(bem?.marca ?? ''), [modelo, setModelo] = useState(bem?.modelo ?? ''), [nota, setNota] = useState(bem?.nota ?? ''), [erro, setErro] = useState('');
  const sugeridos = tipoDeBem(tipo).cuidados;
  const [escolhidos, setEscolhidos] = useState<string[]>(() => sugeridos.map(cuidado => cuidado.titulo));
  const mudarTipo = (proximo: TipoDeBem) => { setTipo(proximo); setEscolhidos(tipoDeBem(proximo).cuidados.map(cuidado => cuidado.titulo)); };

  const salvar = () => {
    const falha = tentar(() => {
      const loja = useAppStore.getState();
      if (bem) loja.updateBem(bem.id, { nome, tipo, comodo, marca, modelo, nota });
      else loja.addBem({ nome, tipo, comodo, marca, modelo, nota, cuidados: sugeridos.filter(cuidado => escolhidos.includes(cuidado.titulo)).map(cuidado => ({ titulo: cuidado.titulo, cadaDias: cuidado.cadaDias })) });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>{bem ? 'Ajustar o bem' : 'Novo bem'}</SheetTitle><SheetDescription>Endereço e placa não são pedidos. Se escrever na nota, ficam só na nota.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={120} placeholder="Ar-condicionado da sala" /></label>
        <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo do bem" value={tipo} onChange={valor => mudarTipo(valor as TipoDeBem)} opcoes={TIPOS_DE_BEM.map(opcao => ({ valor: opcao.id, rotulo: opcao.nome }))} /></label>
        <label className="ds-campo"><span>Cômodo (opcional)</span><input value={comodo} onChange={e => setComodo(e.target.value)} maxLength={60} /></label>
        <label className="ds-campo"><span>Marca (opcional)</span><input value={marca} onChange={e => setMarca(e.target.value)} maxLength={60} /></label>
        <label className="ds-campo"><span>Modelo (opcional)</span><input value={modelo} onChange={e => setModelo(e.target.value)} maxLength={60} /></label>
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} value={nota} onChange={e => setNota(e.target.value)} maxLength={1000} /></label>
        {!bem && sugeridos.length > 0 && <fieldset className="ds-campo"><legend>Cuidados sugeridos</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Cuidados sugeridos">
            {sugeridos.map(cuidado => <button key={cuidado.titulo} type="button" aria-pressed={escolhidos.includes(cuidado.titulo)}
              onClick={() => setEscolhidos(escolhidos.includes(cuidado.titulo) ? escolhidos.filter(item => item !== cuidado.titulo) : [...escolhidos, cuidado.titulo])}>{cuidado.titulo} · {cuidado.cadaDias} dias</button>)}
          </div><small>Você troca os dias e informa a última vez depois, em cada cuidado.</small></fieldset>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {bem && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarBem(bem.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>}
          {bem && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().removerBem(bem.id); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Tirar o bem</button>}
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}
