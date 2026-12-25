import { useMemo, useState } from 'react';
import { Archive, Check, Gauge, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { BotaoParaDoar } from '@/components/listas/BotaoParaDoar';
import { lerNumero } from '@/lib/morada/numeros';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { contextoDeUso, diasDoCiclo, historicoDoCuidado, relogioDoCuidado, type ContextoDeUso } from '@/lib/morada/cuidados';
import type { Pedalada } from '@/lib/morada/pedaladas';
import { EscreverNaLista } from '@/components/listas/PorNaLista';
import { FichaDoBem, useDescartarNotas } from './Ficha';
import { CustoDoBem, DocumentosDoBem, PedaladasSemBike } from './Garagem';
import { useConfirmar } from './useConfirmar';
import { usePedaladas } from './usePedaladas';
import { ehVeiculo, TIPOS_DE_BEM, tipoDeBem, type Bem, type Cuidado, type QuemFez, type TipoDeBem, type UnidadeDeUso } from '@/lib/morada/tipos';
import { leiturasDoBem, usoAtualDoBem } from '@/lib/morada/uso';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/morada.css';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** A aba Bens (ou a Garagem, com `garagem`): o que a pessoa tem, com os cuidados, o relógio "da última vez" e o histórico. */
export function Bens({ garagem = false }: { garagem?: boolean }) {
  const itens = useAppStore(state => state.moradaItens), pedaladas = usePedaladas();
  const bens = useMemo(() => itens.filter((item): item is Bem => item.kind === 'bem' && ehVeiculo(item.tipo) === garagem), [itens, garagem]);
  const [editando, setEditando] = useState<Bem | 'novo' | null>(null), [mostrarArquivados, setMostrarArquivados] = useState(false);
  const ativos = bens.filter(bem => !bem.arquivado), arquivados = bens.filter(bem => bem.arquivado);
  return <>
    {garagem && <PedaladasSemBike pedaladas={pedaladas} />}
    <section className="ds-moldura" aria-labelledby="morada-bens">
      <h2 id="morada-bens" className="ds-titulo-ornado">{garagem ? 'Garagem' : 'Bens e cuidados'}</h2>
      {ativos.length ? <ul className="liceu-lista">{ativos.map(bem => <li key={bem.id}><CartaoDoBem bem={bem} garagem={garagem} pedaladas={pedaladas} aoEditar={() => setEditando(bem)} /></li>)}</ul>
        : <div className="ds-convite"><p>{garagem ? 'Nenhum veículo ainda. Cadastre o carro, a moto ou a bike, anote o km de vez em quando e a Morada avisa dos cuidados.' : 'Nenhum bem ainda. Cadastre o ar-condicionado, a caixa d’água ou o filtro, e a Morada lembra de cuidar.'}</p></div>}
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo={ativos.length ? 'secundario' : 'primario'} onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />{garagem ? 'Novo veículo' : 'Novo bem'}</button>
        {arquivados.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setMostrarArquivados(!mostrarArquivados)}><Archive size={16} aria-hidden="true" />{mostrarArquivados ? 'Esconder' : 'Ver'} arquivados ({arquivados.length})</button>}
      </div>
      {mostrarArquivados && <ul className="liceu-lista liceu-fios">{arquivados.map(bem => <li key={bem.id} className="morada-lista">
        <div><strong>{bem.nome}</strong><small>Arquivado · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarBem(bem.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>
    {editando && <FolhaDoBem bem={editando === 'novo' ? null : editando} garagem={garagem} aoFechar={() => setEditando(null)} />}
  </>;
}

function CartaoDoBem({ bem, garagem, pedaladas, aoEditar }: { bem: Bem; garagem: boolean; pedaladas: readonly Pedalada[]; aoEditar: () => void }) {
  const itens = useAppStore(state => state.moradaItens);
  const cuidados = itens.filter((item): item is Cuidado => item.kind === 'cuidado' && item.paiId === bem.id && !item.arquivado);
  const registros = useAppStore(state => state.moradaRegistros), [novo, setNovo] = useState(false), [lendo, setLendo] = useState(false);
  const contexto = contextoDeUso(bem, itens, registros, pedaladas);
  const leitura = bem.unidade ? usoAtualDoBem(registros, bem.id, dailyDateKey(new Date()), contexto.pedaladas) : null;
  return <article className="morada-bem">
    <header>
      <div><strong>{bem.nome}</strong><small>{[tipoDeBem(bem.tipo).nome, bem.comodo, [bem.marca, bem.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}</small></div>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar ${bem.nome}`} onClick={aoEditar}><Pencil size={16} aria-hidden="true" /></button>
    </header>
    {bem.unidade && <p className="morada-leitura"><span>{leitura ? `${leitura.valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${bem.unidade} · ${dataCurta(leitura.dia)}${contexto.pedaladas?.length ? ' · com as pedaladas do Treinos' : ''}` : `Sem leitura de ${bem.unidade} ainda`}</span>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setLendo(true)}><Gauge size={16} aria-hidden="true" />Anotar {bem.unidade}</button></p>}
    {cuidados.length ? <ul className="liceu-lista liceu-fios">{cuidados.map(cuidado => <li key={cuidado.id}><LinhaDoCuidado cuidado={cuidado} bem={bem} contexto={contexto} /></li>)}</ul> : <p className="liceu-nota">Sem cuidados ainda.</p>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Cuidado</button>
      <EscreverNaLista origem={{ modulo: 'morada', id: bem.id }} rotulo="Pôr peça na lista" exemplo="Refil, lâmpada, óleo…" /></div>
    <FichaDoBem bem={bem} />
    {garagem && <DocumentosDoBem bem={bem} />}
    {garagem && <CustoDoBem bem={bem} pedaladas={pedaladas} />}
    {novo && <FolhaDoCuidado bemId={bem.id} unidade={bem.unidade} aoFechar={() => setNovo(false)} />}
    {lendo && bem.unidade && <FolhaDaLeitura bem={bem} aoFechar={() => setLendo(false)} />}
  </article>;
}

/** Um cuidado com o relógio, o "Fiz" (que pede quem fez, valor e nota) e o histórico. */
function LinhaDoCuidado({ cuidado, bem, contexto }: { cuidado: Cuidado; bem: Bem; contexto: ContextoDeUso }) {
  const habits = useAppStore(state => state.habits), registros = useAppStore(state => state.moradaRegistros);
  const [fazendo, setFazendo] = useState(false), [historico, setHistorico] = useState(false), [editando, setEditando] = useState(false);
  const hoje = dailyDateKey(new Date()), doCiclo = diasDoCiclo(habits, cuidado.id), relogio = relogioDoCuidado(cuidado, doCiclo, hoje, contexto);
  const linhas = historicoDoCuidado(cuidado, doCiclo, registros);
  return <div className="morada-cuidado" data-estado={relogio.estado}>
    <div>
      <strong>{cuidado.titulo}</strong>
      <small>A cada {cuidado.cadaDias} dias{cuidado.cadaUso && bem.unidade ? ` ou ${cuidado.cadaUso.toLocaleString('pt-BR')} ${bem.unidade}` : ''} · {relogio.texto}</small>
      {relogio.mediaReal !== null && relogio.mediaReal !== cuidado.cadaDias && <small>Você costuma fazer a cada {relogio.mediaReal} dias.
        {' '}<button type="button" className="ds-elo" onClick={() => useAppStore.getState().updateCuidado(cuidado.id, { titulo: cuidado.titulo, cadaDias: Math.min(365, Math.max(2, relogio.mediaReal as number)), ultimaVez: cuidado.ultimaVez, cadaUso: cuidado.cadaUso, usoNaUltimaVez: cuidado.usoNaUltimaVez })}>Usar {relogio.mediaReal}</button></small>}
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
      {linha.valor && linha.registroId && !linha.noCofre && <button type="button" className="ds-elo" onClick={() => useAppStore.getState().lancarNoCofre(linha.registroId!)}>Lançar no Cofre</button>}
      {linha.noCofre && <small>No Cofre</small>}
      {doCiclo.includes(linha.dia) && <button type="button" className="ds-elo" onClick={() => useAppStore.getState().desfazerCuidado(cuidado.id, linha.dia)}>Desfazer</button>}
    </li>)}</ul>}
    {fazendo && <FolhaDoFeito cuidado={cuidado} bem={bem} contexto={contexto} aoFechar={() => setFazendo(false)} />}
    {editando && <FolhaDoCuidado cuidado={cuidado} bemId={cuidado.paiId} unidade={bem.unidade} aoFechar={() => setEditando(false)} />}
  </div>;
}

/** "Fiz": a data, quem fez (eu ou profissional, com lugar e valor) e uma nota. Um por dia; o ciclo paga a base 5. */
function FolhaDoFeito({ cuidado, bem, contexto, aoFechar }: { cuidado: Cuidado; bem: Bem; contexto: ContextoDeUso; aoFechar: () => void }) {
  const registros = useAppStore(state => state.moradaRegistros), atual = bem.unidade ? usoAtualDoBem(registros, bem.id, dailyDateKey(new Date()), contexto.pedaladas) : null;
  const [uso, setUso] = useState(atual ? String(Math.round(atual.valor * 10) / 10) : '');
  const [quem, setQuem] = useState<QuemFez>('eu'), [dia, setDia] = useState(dailyDateKey(new Date())), [onde, setOnde] = useState(''), [valor, setValor] = useState(''), [nota, setNota] = useState(''), [erro, setErro] = useState('');
  const salvar = () => {
    const reaisDigitados = quem === 'profissional' ? lerNumero(valor) : undefined;
    if (reaisDigitados !== undefined && !(reaisDigitados >= 0)) { setErro('Informe um valor válido.'); return; }
    const leitura = bem.unidade ? lerNumero(uso) : undefined;
    if (leitura !== undefined && !(leitura >= 0)) { setErro('Informe uma leitura válida.'); return; }
    const falha = tentar(() => useAppStore.getState().fazerCuidado(cuidado.id, { dia, quem, onde, valor: reaisDigitados ? Math.round(reaisDigitados * 100) : undefined, nota, uso: leitura }));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>{cuidado.titulo}</SheetTitle><SheetDescription>Conte como foi. Só a data é obrigatória.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" value={dia} max={dailyDateKey(new Date())} onChange={setDia} required /></label>
        <fieldset className="ds-campo"><legend>Quem fez</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Quem fez">
            <button type="button" role="radio" aria-checked={quem === 'eu'} onClick={() => setQuem('eu')}>Eu</button>
            <button type="button" role="radio" aria-checked={quem === 'profissional'} onClick={() => setQuem('profissional')}>Profissional</button>
          </div></fieldset>
        {quem === 'profissional' && <>
          <label className="ds-campo"><span>Nome ou lugar (opcional)</span><input value={onde} onChange={e => setOnde(e.target.value)} maxLength={120} /></label>
          <label className="ds-campo"><span>Valor (opcional)</span><input inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} placeholder="280,00" /></label>
        </>}
        {bem.unidade && <label className="ds-campo"><span>Leitura de {bem.unidade} (opcional)</span><input inputMode="decimal" value={uso} onChange={e => setUso(e.target.value)} placeholder={bem.unidade === 'km' ? '41200' : '320'} /><small>Zera a contagem por uso e vira a leitura do dia.</small></label>}
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} value={nota} onChange={e => setNota(e.target.value)} maxLength={1000} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Registrar</button>
      </form>
    </SheetContent>
  </Sheet>;
}

/** Novo cuidado, ou o ajuste de um que existe: nome, "a cada N dias" e, se já foi feito antes do app, a última vez. */
function FolhaDoCuidado({ bemId, cuidado, unidade, aoFechar }: { bemId: string; cuidado?: Cuidado; unidade?: UnidadeDeUso; aoFechar: () => void }) {
  const [pedir, confirmacao] = useConfirmar();
  const [titulo, setTitulo] = useState(cuidado?.titulo ?? ''), [cada, setCada] = useState(String(cuidado?.cadaDias ?? 90)), [ultima, setUltima] = useState(cuidado?.ultimaVez ?? ''), [erro, setErro] = useState('');
  const [cadaUso, setCadaUso] = useState(cuidado?.cadaUso ? String(cuidado.cadaUso) : ''), [usoUltima, setUsoUltima] = useState(cuidado?.usoNaUltimaVez !== undefined ? String(cuidado.usoNaUltimaVez) : '');
  const salvar = () => {
    const falha = tentar(() => {
      const prazoDeUso = unidade && cadaUso.trim() ? lerNumero(cadaUso) : undefined, leituraDaVez = unidade && usoUltima.trim() ? lerNumero(usoUltima) : undefined;
      if (prazoDeUso !== undefined && !(prazoDeUso > 0)) throw new Error('O prazo por uso precisa ser maior que zero.');
      if (leituraDaVez !== undefined && !(leituraDaVez >= 0)) throw new Error('Informe uma leitura válida.');
      const entrada = { titulo, cadaDias: Number(cada), ultimaVez: ultima || undefined, cadaUso: prazoDeUso ?? null, usoNaUltimaVez: leituraDaVez ?? null };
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
        <label className="ds-campo"><span>Última vez (opcional)</span><CampoDeData rotulo="Última vez" value={ultima} max={dailyDateKey(new Date())} onChange={setUltima} /><small>Se já fez antes de usar o app. Não paga pontos; só acerta o relógio.</small></label>
        {unidade && <>
          <label className="ds-campo"><span>Ou a cada quantos {unidade} (opcional)</span><input inputMode="decimal" value={cadaUso} onChange={e => setCadaUso(e.target.value)} placeholder={unidade === 'km' ? '10000' : '100'} /><small>Vence o que vier primeiro, o tempo ou o uso.</small></label>
          {cadaUso.trim() && <label className="ds-campo"><span>Leitura na última vez (opcional)</span><input inputMode="decimal" value={usoUltima} onChange={e => setUsoUltima(e.target.value)} /><small>O {unidade} de quando fez. Sem isso, o uso só conta depois do primeiro "Fiz".</small></label>}
        </>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {cuidado && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Tirar "${cuidado.titulo}"?`, texto: 'O histórico deste cuidado sai junto e não dá para desfazer. Os pontos já ganhos ficam.', acao: 'Tirar o cuidado', aoConfirmar: () => { useAppStore.getState().removerCuidado(cuidado.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Tirar o cuidado</button>}
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

/** Novo bem (com os cuidados que o modelo do tipo sugere) ou ajuste de um que existe. */
function FolhaDoBem({ bem, garagem, aoFechar }: { bem: Bem | null; garagem: boolean; aoFechar: () => void }) {
  const [pedir, confirmacao] = useConfirmar();
  const descartarNotas = useDescartarNotas();
  const [nome, setNome] = useState(bem?.nome ?? ''), [tipo, setTipo] = useState<TipoDeBem>(bem?.tipo ?? (garagem ? 'carro' : 'ar-condicionado')), [comodo, setComodo] = useState(bem?.comodo ?? '');
  // Veículo mede km sozinho; outro bem só mede se a pessoa quiser (horas de uso, por exemplo).
  const [medida, setMedida] = useState<UnidadeDeUso | 'nenhuma'>(bem?.unidade ?? 'nenhuma');
  const [marca, setMarca] = useState(bem?.marca ?? ''), [modelo, setModelo] = useState(bem?.modelo ?? ''), [nota, setNota] = useState(bem?.nota ?? ''), [erro, setErro] = useState('');
  const sugeridos = tipoDeBem(tipo).cuidados;
  const [escolhidos, setEscolhidos] = useState<string[]>(() => sugeridos.map(cuidado => cuidado.titulo));
  const mudarTipo = (proximo: TipoDeBem) => { setTipo(proximo); setEscolhidos(tipoDeBem(proximo).cuidados.map(cuidado => cuidado.titulo)); };

  const salvar = () => {
    const falha = tentar(() => {
      const loja = useAppStore.getState();
      const unidade = ehVeiculo(tipo) ? undefined : medida === 'nenhuma' ? null : medida;
      if (bem) loja.updateBem(bem.id, { nome, tipo, comodo, marca, modelo, nota, unidade });
      else loja.addBem({ nome, tipo, comodo, marca, modelo, nota, unidade, cuidados: sugeridos.filter(cuidado => escolhidos.includes(cuidado.titulo)).map(cuidado => ({ titulo: cuidado.titulo, cadaDias: cuidado.cadaDias, cadaUso: cuidado.cadaUso })) });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>{bem ? (garagem ? 'Ajustar o veículo' : 'Ajustar o bem') : garagem ? 'Novo veículo' : 'Novo bem'}</SheetTitle><SheetDescription>Endereço e placa não são pedidos. Se escrever na nota, ficam só na nota.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={120} placeholder={garagem ? 'Carro do dia a dia' : 'Ar-condicionado da sala'} /></label>
        <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo do bem" value={tipo} onChange={valor => mudarTipo(valor as TipoDeBem)} opcoes={TIPOS_DE_BEM.filter(opcao => ehVeiculo(opcao.id) === garagem || opcao.id === bem?.tipo).map(opcao => ({ valor: opcao.id, rotulo: opcao.nome }))} /></label>
        {!garagem && !ehVeiculo(tipo) && <fieldset className="ds-campo"><legend>Mede o uso?</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Medida de uso">
            {([['nenhuma', 'Não'], ['horas', 'Horas'], ['km', 'Km']] as const).map(([id, rotulo]) => <button key={id} type="button" role="radio" aria-checked={medida === id} onClick={() => setMedida(id)}>{rotulo}</button>)}
          </div><small>Com horas ou km, o cuidado pode vencer pelo uso, o que vier primeiro.</small></fieldset>}
        <label className="ds-campo"><span>Cômodo (opcional)</span><input value={comodo} onChange={e => setComodo(e.target.value)} maxLength={60} /></label>
        <label className="ds-campo"><span>Marca (opcional)</span><input value={marca} onChange={e => setMarca(e.target.value)} maxLength={60} /></label>
        <label className="ds-campo"><span>Modelo (opcional)</span><input value={modelo} onChange={e => setModelo(e.target.value)} maxLength={60} /></label>
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} value={nota} onChange={e => setNota(e.target.value)} maxLength={1000} /></label>
        {!bem && sugeridos.length > 0 && <fieldset className="ds-campo"><legend>Cuidados sugeridos</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Cuidados sugeridos">
            {sugeridos.map(cuidado => <button key={cuidado.titulo} type="button" aria-pressed={escolhidos.includes(cuidado.titulo)}
              onClick={() => setEscolhidos(escolhidos.includes(cuidado.titulo) ? escolhidos.filter(item => item !== cuidado.titulo) : [...escolhidos, cuidado.titulo])}>{cuidado.titulo} · {cuidado.cadaDias} dias{cuidado.cadaUso ? ` ou ${cuidado.cadaUso.toLocaleString('pt-BR')} km` : ''}</button>)}
          </div><small>Você troca os dias e informa a última vez depois, em cada cuidado.</small></fieldset>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {bem && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarBem(bem.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>}
          {bem && !bem.arquivado && <BotaoParaDoar className="ds-botao" nome={bem.nome} origem={{ modulo: 'morada', id: bem.id }} />}
          {bem && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Tirar "${bem.nome}"?`, texto: 'Saem junto os cuidados, o histórico, a ficha com as notas fiscais, os documentos e os gastos. Não dá para desfazer. Os pontos já ganhos ficam.', acao: 'Tirar o bem', aoConfirmar: () => { descartarNotas(useAppStore.getState().removerBem(bem.id)); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Tirar o bem</button>}
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

/** Anota o hodômetro (ou as horas): uma por dia, a última do dia vale. Não paga nada; só alimenta o prazo por uso. */
function FolhaDaLeitura({ bem, aoFechar }: { bem: Bem; aoFechar: () => void }) {
  const [pedir, confirmacao] = useConfirmar();
  const registros = useAppStore(state => state.moradaRegistros), hoje = dailyDateKey(new Date());
  const [dia, setDia] = useState(hoje), [valor, setValor] = useState(''), [erro, setErro] = useState('');
  const recentes = leiturasDoBem(registros, bem.id).slice(-5).reverse();
  const salvar = () => {
    const numeroDigitado = lerNumero(valor);
    if (numeroDigitado === undefined || !(numeroDigitado >= 0)) { setErro('Informe uma leitura válida.'); return; }
    const falha = tentar(() => useAppStore.getState().registrarUsoDoBem(bem.id, { dia, valor: numeroDigitado }));
    setErro(falha);
    if (!falha) { setValor(''); }
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>{bem.nome}</SheetTitle><SheetDescription>Anote o {bem.unidade} de vez em quando. Com duas leituras, o app estima quando o cuidado vence. Leitura não paga pontos.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" value={dia} max={hoje} onChange={setDia} required /></label>
        <label className="ds-campo"><span>Leitura ({bem.unidade})</span><input inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} placeholder={bem.unidade === 'km' ? '41200' : '320'} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Anotar</button>
        {recentes.length > 0 && <ul className="morada-historico" aria-label="Últimas leituras">{recentes.map(leitura => <li key={leitura.id}>
          <span>{dataCurta(leitura.dia)}</span><span>{leitura.valor.toLocaleString('pt-BR')} {bem.unidade}</span>
          <button type="button" className="ds-elo" onClick={() => pedir({ titulo: 'Tirar esta leitura?', texto: `A leitura de ${dataCurta(leitura.dia)} sai, e a estimativa dos prazos é refeita sem ela.`, acao: 'Tirar', aoConfirmar: () => useAppStore.getState().removerUsoDoBem(leitura.id) })}>Tirar</button>
        </li>)}</ul>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Fechar</button>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
