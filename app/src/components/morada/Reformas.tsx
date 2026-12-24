import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Landmark, Pencil, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha, LinhaDeMarcar } from '@/components/listas/pecas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { lerNumero } from '@/lib/morada/numeros';
import { andamentoDaReforma, contasDaReforma, etapasDa, gastosDaReforma, reformasDe, servicosOrcados } from '@/lib/morada/reforma';
import type { Orcamento, Reforma } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import { useConfirmar } from './useConfirmar';
import '@/pages/liceu.css';
import '@/pages/morada.css';
import './reformas.css';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const emCampo = (centavos?: number) => centavos ? (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '';
/** Vazio é `undefined`; o que não é número vira NaN, e a conferência recusa. */
const centavos = (escrito: string) => { const valor = lerNumero(escrito); return valor === undefined ? undefined : Math.round(valor * 100); };

/** As Reformas (ADR-026, fase 5): a lista e, ao abrir uma, as etapas, os orçamentos, os gastos e os materiais. Nada paga. */
export function Reformas() {
  const itens = useAppStore(state => state.moradaItens), [aberta, setAberta] = useState<string>(), [nova, setNova] = useState(false);
  const { emCurso, terminadas } = reformasDe(itens), reforma = [...emCurso, ...terminadas].find(item => item.id === aberta);
  if (reforma) return <UmaReforma key={reforma.id} reforma={reforma} aoVoltar={() => setAberta(undefined)} />;
  const linha = (item: Reforma) => <li key={item.id}><button type="button" className="mr-reforma" onClick={() => setAberta(item.id)}>
    <strong>{item.nome}</strong><small>{[item.comodo, andamentoDaReforma(item, itens).texto, item.terminou ? dataCurta(item.terminou) : item.prazo && `até ${dataCurta(item.prazo)}`].filter(Boolean).join(' · ')}</small></button></li>;
  return <section className="ds-moldura mr-secao" aria-labelledby="morada-reformas">
    <h2 id="morada-reformas" className="ds-titulo-ornado">Reformas</h2>
    {emCurso.length ? <ul className="liceu-lista liceu-fios">{emCurso.map(linha)}</ul>
      : <div className="ds-convite"><p>Vai pintar a sala ou trocar o piso? Guarde aqui as etapas, compare os orçamentos e veja quanto já foi.</p></div>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={emCurso.length ? 'secundario' : 'primario'} onClick={() => setNova(true)}><Plus size={18} aria-hidden="true" />Nova reforma</button></div>
    {terminadas.length > 0 && <details><summary>Terminadas ({terminadas.length})</summary><ul className="liceu-lista liceu-fios">{terminadas.map(linha)}</ul></details>}
    {nova && <FolhaDaReforma aoFechar={() => setNova(false)} aoGuardar={setAberta} />}
  </section>;
}

function UmaReforma({ reforma, aoVoltar }: { reforma: Reforma; aoVoltar: () => void }) {
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros), loja = useAppStore.getState, irPara = useNavigate();
  const [confirmar, janela] = useConfirmar(), [folha, setFolha] = useState<'reforma' | 'gasto' | 'orcamento' | Orcamento>(), [etapa, setEtapa] = useState(''), [aviso, setAviso] = useState(''), [erro, setErro] = useState('');
  const etapas = etapasDa(itens, reforma.id), servicos = servicosOrcados(itens, reforma.id), gastos = gastosDaReforma(registros, reforma.id), contas = contasDaReforma(reforma, itens, registros), fechar = () => setFolha(undefined);
  const numeros: [string, number, boolean?][] = [
    ...(contas.previsto ? [['Previsto', contas.previsto] as [string, number]] : []), ...(contas.combinado ? [['Combinado', contas.combinado] as [string, number]] : []), ['Gasto', contas.gasto],
    ...(contas.sobra !== undefined ? [[contas.sobra < 0 ? 'Passou' : 'Resta', Math.abs(contas.sobra), contas.sobra < 0] as [string, number, boolean]] : []),
  ];
  const acrescentar = (evento: FormEvent) => { evento.preventDefault(); const falha = tentar(() => loja().addEtapaDaReforma(reforma.id, etapa)); setAviso(falha); if (!falha) setEtapa(''); };
  const abrirMateriais = () => { let lista = ''; const falha = tentar(() => { lista = loja().listaDeMateriais(reforma.id); }); if (falha) setErro(falha); else irPara(`/listas?lista=${lista}`); };

  return <div className="mr-detalhe">
    <button type="button" className="ds-elo" onClick={aoVoltar}><ArrowLeft size={16} aria-hidden="true" />Reformas</button>
    <section className="ds-moldura mr-secao" aria-labelledby="reforma-nome">
      <h2 id="reforma-nome" className="ds-titulo-ornado">{reforma.nome}</h2>
      <p className="mr-centro">{[reforma.comodo, reforma.terminou ? `Terminada em ${dataCurta(reforma.terminou)}` : reforma.prazo && `até ${dataCurta(reforma.prazo)}`].filter(Boolean).join(' · ') || andamentoDaReforma(reforma, itens).texto}</p>
      <dl className="mr-numeros">{numeros.map(([nome, valor, passou]) => <div key={nome} data-passou={passou || undefined}><dt>{nome}</dt><dd>{reais(valor)}</dd></div>)}</dl>
      {reforma.nota && <p className="mr-nota">{reforma.nota}</p>}
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setFolha('reforma')}><Pencil size={16} aria-hidden="true" />Ajustar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => loja().terminarReforma(reforma.id, !reforma.terminou)}>{!reforma.terminou && <Check size={16} aria-hidden="true" />}{reforma.terminou ? 'Reabrir' : 'Terminou'}</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => confirmar({ titulo: `Apagar "${reforma.nome}"?`, texto: 'Saem junto as etapas, os orçamentos e os gastos anotados aqui. O que já foi para o Cofre e a lista de materiais continuam.', acao: 'Apagar', aoConfirmar: () => { loja().removerReforma(reforma.id); aoVoltar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
      </div>
    </section>

    <section className="ds-moldura mr-secao" aria-labelledby="reforma-etapas">
      <h2 id="reforma-etapas" className="ds-titulo-ornado">Etapas</h2>
      {etapas.length > 0 && <ul className="liceu-lista liceu-fios">{etapas.map(item => <LinhaDeMarcar key={item.id} nome={item.titulo} detalhe={item.feita && `Pronta em ${dataCurta(item.feita)}`} marcado={!!item.feita} aoMarcar={() => loja().marcarEtapaDaReforma(item.id, !item.feita)}>
        <button type="button" className="li-quanto" aria-label={`Tirar a etapa: ${item.titulo}`} onClick={() => confirmar({ titulo: `Tirar "${item.titulo}"?`, texto: 'A etapa sai desta reforma.', acao: 'Tirar', aoConfirmar: () => loja().removerDaReforma(item.id) })}><Trash2 size={15} aria-hidden="true" /></button>
      </LinhaDeMarcar>)}</ul>}
      <form className="listas-acrescentar" onSubmit={acrescentar}>
        <label className="ds-campo"><span className="sr-only">Nova etapa</span><input value={etapa} maxLength={120} placeholder="Tirar o piso antigo" autoComplete="off" enterKeyHint="done" onChange={evento => { setEtapa(evento.target.value); setAviso(''); }} /></label>
        <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Acrescentar etapa"><Plus size={18} aria-hidden="true" /></button>
        <p className="liceu-nota" role="status">{aviso}</p>
      </form>
    </section>

    <section className="ds-moldura mr-secao" aria-labelledby="reforma-orcamentos">
      <h2 id="reforma-orcamentos" className="ds-titulo-ornado">Orçamentos</h2>
      {servicos.length ? servicos.map(({ servico, orcamentos, escolhido }) => <div key={orcamentos[0].id} className="mr-servico">
        <h3>{servico}</h3>
        <ul className="liceu-lista liceu-fios" role="radiogroup" aria-label={`Orçamentos de ${servico}`}>{orcamentos.map((item, i) => <li key={item.id} className="mr-orcamento" data-escolhido={escolhido?.id === item.id || undefined}>
          <button type="button" role="radio" aria-checked={escolhido?.id === item.id} onClick={() => loja().escolherOrcamento(item.id, escolhido?.id !== item.id)}>
            <span><strong>{item.quem}</strong><small>{[escolhido?.id === item.id ? 'Escolhido' : i > 0 ? `${reais(item.valor - orcamentos[0].valor)} a mais` : orcamentos.length > 1 && 'O mais barato', item.contato, item.nota].filter(Boolean).join(' · ')}</small></span><b>{reais(item.valor)}</b>
          </button>
          <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Ajustar o orçamento de ${item.quem}`} onClick={() => setFolha(item)}><Pencil size={16} aria-hidden="true" /></button>
        </li>)}</ul>
      </div>) : <div className="ds-convite"><p>Anote quanto cada pessoa cobra pelo mesmo serviço e toque no que escolher.</p></div>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha('orcamento')}><Plus size={18} aria-hidden="true" />Orçamento</button></div>
    </section>

    <section className="ds-moldura mr-secao" aria-labelledby="reforma-gastos">
      <h2 id="reforma-gastos" className="ds-titulo-ornado">Gastos</h2>
      {gastos.length > 0 && <ul className="morada-historico" aria-label="Gastos da reforma">{gastos.map(gasto => <li key={gasto.id}>
        <span>{dataCurta(gasto.dia)}</span><span>{gasto.titulo} · {reais(gasto.valor)}</span>
        {gasto.noCofre ? <small>No Cofre</small> : <>
          <button type="button" className="ds-elo" onClick={() => setErro(tentar(() => { loja().lancarNoCofre(gasto.id); }))}><Landmark size={14} aria-hidden="true" />Lançar no Cofre</button>
          <button type="button" className="ds-elo" onClick={() => confirmar({ titulo: 'Tirar este gasto?', texto: `${gasto.titulo}, ${reais(gasto.valor)}, sai da conta da reforma.`, acao: 'Tirar', aoConfirmar: () => loja().removerGasto(gasto.id) })}><Trash2 size={14} aria-hidden="true" />Tirar</button></>}
      </li>)}</ul>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha('gasto')}><Plus size={18} aria-hidden="true" />Gasto</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={abrirMateriais}><ShoppingBasket size={18} aria-hidden="true" />Lista de materiais</button>
      </div>
    </section>

    {janela}
    {folha === 'reforma' && <FolhaDaReforma reforma={reforma} aoFechar={fechar} />}
    {folha === 'gasto' && <FolhaDoGasto reforma={reforma} aoFechar={fechar} />}
    {folha && folha !== 'reforma' && folha !== 'gasto' && <FolhaDoOrcamento reforma={reforma} orcamento={folha === 'orcamento' ? undefined : folha} servicos={servicos.map(item => item.servico)} aoFechar={fechar} />}
  </div>;
}

function FolhaDaReforma({ reforma, aoFechar, aoGuardar }: { reforma?: Reforma; aoFechar: () => void; aoGuardar?: (id: string) => void }) {
  const [nome, setNome] = useState(reforma?.nome ?? ''), [comodo, setComodo] = useState(reforma?.comodo ?? ''), [previsto, setPrevisto] = useState(emCampo(reforma?.previsto)), [prazo, setPrazo] = useState(reforma?.prazo ?? ''), [nota, setNota] = useState(reforma?.nota ?? ''), [erro, setErro] = useState('');
  const guardar = (evento: FormEvent) => { evento.preventDefault(); const falha = tentar(() => {
    const entrada = { nome, comodo, previsto: centavos(previsto), prazo, nota };
    if (reforma) useAppStore.getState().updateReforma(reforma.id, entrada); else aoGuardar?.(useAppStore.getState().addReforma(entrada).id);
  }); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={reforma ? 'Ajustar a reforma' : 'Nova reforma'} descricao="Só o nome é obrigatório." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={guardar}>
      <label className="ds-campo"><span>O que vai reformar</span><input value={nome} maxLength={80} autoComplete="off" placeholder="Piso da cozinha" onChange={evento => setNome(evento.target.value)} /></label>
      <label className="ds-campo"><span>Cômodo (opcional)</span><input value={comodo} maxLength={60} autoComplete="off" onChange={evento => setComodo(evento.target.value)} /></label>
      <label className="ds-campo"><span>Quanto pretende gastar (opcional)</span><input value={previsto} inputMode="decimal" autoComplete="off" placeholder="5.000,00" onChange={evento => setPrevisto(evento.target.value)} /></label>
      <div className="ds-campo"><span>Quando quer terminar (opcional)</span><CampoDeData rotulo="Quando quer terminar" value={prazo} onChange={setPrazo} /></div>
      <label className="ds-campo"><span>Observações (opcional)</span><textarea value={nota} maxLength={1000} rows={3} onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button></div>
    </form>
  </Folha>;
}

function FolhaDoOrcamento({ reforma, orcamento, servicos, aoFechar }: { reforma: Reforma; orcamento?: Orcamento; servicos: readonly string[]; aoFechar: () => void }) {
  const [servico, setServico] = useState(orcamento?.servico ?? (servicos.length === 1 ? servicos[0] : '')), [quem, setQuem] = useState(orcamento?.quem ?? ''), [contato, setContato] = useState(orcamento?.contato ?? ''), [valor, setValor] = useState(emCampo(orcamento?.valor)), [nota, setNota] = useState(orcamento?.nota ?? ''), [erro, setErro] = useState('');
  const guardar = (evento: FormEvent) => { evento.preventDefault(); const falha = tentar(() => {
    const entrada = { servico, quem, contato, valor: centavos(valor) ?? 0, nota };
    if (orcamento) useAppStore.getState().updateOrcamento(orcamento.id, entrada); else useAppStore.getState().addOrcamento(reforma.id, entrada);
  }); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={orcamento ? 'Ajustar o orçamento' : 'Novo orçamento'} descricao="Use o mesmo nome de serviço para comparar." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={guardar}>
      <label className="ds-campo"><span>Serviço</span><input value={servico} maxLength={60} autoComplete="off" placeholder="Pintura" list="servicos-da-reforma" onChange={evento => setServico(evento.target.value)} /></label>
      <datalist id="servicos-da-reforma">{servicos.map(nome => <option key={nome} value={nome} />)}</datalist>
      <label className="ds-campo"><span>Quem faz</span><input value={quem} maxLength={80} autoComplete="off" onChange={evento => setQuem(evento.target.value)} /></label>
      <label className="ds-campo"><span>Valor</span><input value={valor} inputMode="decimal" autoComplete="off" placeholder="1.200,00" onChange={evento => setValor(evento.target.value)} /></label>
      <label className="ds-campo"><span>Contato (opcional)</span><input value={contato} maxLength={120} autoComplete="off" onChange={evento => setContato(evento.target.value)} /></label>
      <label className="ds-campo"><span>O que inclui (opcional)</span><textarea value={nota} maxLength={500} rows={2} onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {orcamento && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().removerDaReforma(orcamento.id); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Tirar</button>}</div>
    </form>
  </Folha>;
}

function FolhaDoGasto({ reforma, aoFechar }: { reforma: Reforma; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), [titulo, setTitulo] = useState(''), [valor, setValor] = useState(''), [dia, setDia] = useState(hoje), [erro, setErro] = useState('');
  const guardar = (evento: FormEvent) => { evento.preventDefault(); const falha = tentar(() => { useAppStore.getState().registrarGasto(reforma.id, { titulo, valor: centavos(valor) ?? 0, dia }); }); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo="Gasto da reforma" descricao={reforma.nome} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={guardar}>
      <label className="ds-campo"><span>O que foi</span><input value={titulo} maxLength={120} autoComplete="off" placeholder="Entrada do pedreiro" onChange={evento => setTitulo(evento.target.value)} /></label>
      <label className="ds-campo"><span>Valor</span><input value={valor} inputMode="decimal" autoComplete="off" placeholder="300,00" onChange={evento => setValor(evento.target.value)} /></label>
      <div className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia do gasto" value={dia} max={hoje} required onChange={novo => setDia(novo || hoje)} /></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button></div>
    </form>
  </Folha>;
}
