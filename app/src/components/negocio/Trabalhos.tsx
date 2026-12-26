import { useState } from 'react';
import { ChevronRight, Coins, FileText, Pencil, Plus, Store, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PapelParaMandar } from '@/components/bestiario/PapelParaMandar';
import { useEscolha } from '@/components/cofre/privacidade';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { TEXTO_MAX } from '@/lib/carreira/regras';
import { emReais, lerCentavos, paraCampo } from '@/lib/cofre/dinheiro';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { LIMITES, type EtapaDoTrabalho, type LinhaDoTrabalho } from '@/lib/listas/tipos';
import { ETAPAS_DO_TRABALHO, clientesDe, dadosDoNegocio, faltaDo, nomeDaEtapa, nomeDoCliente, papelDaProposta, paraQuem, precoFalado, quadroDoNegocio, quantidadeFalada, recebidoDo, recebidosDo, rotaDoNegocio, rotaDoTrabalho, servicosDe, totalDaLinha, totalDo, type TrabalhoFeito } from '@/lib/negocio/regras';
import { useAppStore } from '@/stores/appStore';
import '@/pages/bestiario.css';

const NOVO = 'novo';
/** Vazio é "sem valor"; o que não dá para ler é `null`, e a regra reclama. */
export const lerPreco = (texto: string) => texto.trim() ? lerCentavos(texto) : undefined;
const lerQuantidade = (texto: string) => { const limpo = texto.trim().replace(',', '.'); return !limpo ? undefined : /^\d*\.?\d+$/.test(limpo) ? Number(limpo) : null; };
const useReais = () => { const oculto = useEscolha('cofre:ocultar-valores'); return (valor: number) => emReais(valor, oculto); };

/** Cada trabalho está num lugar só: em conversa, em andamento, esperando pagamento ou encerrado. */
export function Trabalhos() {
  const registros = useAppStore(state => state.listasItens), lancamentos = useAppStore(state => state.cofreLancamentos), lacos = useAppStore(state => state.lacosItens), navegar = useNavigate(), reais = useReais(), hoje = dailyDateKey(new Date()), [novo, setNovo] = useState(false);
  const { conversa, andamento, esperando, encerrados, aReceber, noMes } = quadroDoNegocio(registros, lancamentos, hoje), algum = conversa.length + andamento.length + esperando.length + encerrados.length > 0;
  const quando = ({ negocio: { etapa, validade, entrega, mudou } }: TrabalhoFeito) => etapa === 'enviada' && validade ? (validade < hoje ? `Valia até ${dataCurta(validade)}` : `Vale até ${dataCurta(validade)}`)
    : etapa === 'andamento' && entrega ? (entrega < hoje ? `A entrega era ${dataCurta(entrega)}` : entrega === hoje ? 'Entrega hoje' : `Entrega ${dataCurta(entrega)}`) : etapa === 'entregue' || etapa === 'nao' ? dataCurta(mudou) : '';
  const linha = (trabalho: TrabalhoFeito) => {
    const total = totalDo(trabalho), falta = faltaDo(trabalho, lancamentos), etapa = trabalho.negocio.etapa, combinado = etapa === 'andamento' || etapa === 'entregue';
    return <li key={trabalho.id}><Link className="carr-linha" to={rotaDoTrabalho(trabalho.id)}><span><strong>{trabalho.nome}</strong>{paraQuem(trabalho, registros, lacos) && <small>{paraQuem(trabalho, registros, lacos)}</small>}
      {(etapa !== 'andamento' || quando(trabalho)) && <small>{[etapa !== 'andamento' && nomeDaEtapa(etapa), quando(trabalho)].filter(Boolean).join(' · ')}</small>}
      {total > 0 && <small className="neg-valor">{!combinado ? reais(total) : !falta ? `${reais(total)}, pago` : falta < total ? `Faltam ${reais(falta)} de ${reais(total)}` : `${reais(total)} a receber`}</small>}</span>
      <ChevronRight size={18} aria-hidden="true" /></Link></li>;
  };
  const grupo = (id: string, titulo: string, itens: TrabalhoFeito[]) => itens.length > 0 && <section className="ds-moldura" aria-labelledby={id}><h2 id={id} className="ds-titulo-ornado">{titulo}</h2><ul className="liceu-lista liceu-fios">{itens.map(linha)}</ul></section>;
  const novoTrabalho = <button type="button" className="ds-botao" data-tipo={conversa.length + andamento.length + esperando.length ? 'secundario' : 'primario'} onClick={() => setNovo(true)}><Plus size={18} aria-hidden="true" />Novo trabalho</button>;
  return <>
    {(aReceber > 0 || noMes > 0) && <dl className="neg-numeros" aria-label="Dinheiro dos trabalhos"><div><dt>A receber</dt><dd>{reais(aReceber)}</dd></div><div><dt>Recebido este mês</dt><dd>{reais(noMes)}</dd></div></dl>}
    {!algum && <section className="ds-moldura" aria-label="Trabalhos"><div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><Store size={26} /></i>
      <h2>O que você faz por conta própria</h2><p>Uma encomenda, uma aula, um projeto. Monte a proposta, mande ao cliente e acompanhe até receber.</p>{novoTrabalho}</div></section>}
    {grupo('neg-andamento', 'Em andamento', andamento)}{grupo('neg-esperando', 'Falta receber', esperando)}{grupo('neg-conversa', 'Em conversa', conversa)}
    {algum && <div className="liceu-acoes liceu-acoes-centro">{novoTrabalho}</div>}
    {encerrados.length > 0 && <details className="ds-moldura carr-guardadas"><summary>Encerrados ({encerrados.length})</summary><ul className="liceu-lista liceu-fios">{encerrados.map(linha)}</ul></details>}
    {novo && <FolhaDoTrabalho aoFechar={() => setNovo(false)} aoGuardar={trabalho => navegar(rotaDoTrabalho(trabalho.id))} />}
  </>;
}

type Janela = { tipo: 'ajustar' } | { tipo: 'linha'; linha?: LinhaDoTrabalho } | { tipo: 'receber' } | { tipo: 'proposta' };
export function FichaDoTrabalho({ trabalho, aoSair }: { trabalho: TrabalhoFeito; aoSair: () => void }) {
  const registros = useAppStore(state => state.listasItens), lancamentos = useAppStore(state => state.cofreLancamentos), lacos = useAppStore(state => state.lacosItens), tarefas = useAppStore(state => state.tasks), loja = useAppStore.getState, reais = useReais(), hoje = dailyDateKey(new Date());
  const [janela, setJanela] = useState<Janela | null>(null), [pedir, confirmacao] = useConfirmar(), fechar = () => setJanela(null);
  const { etapa, validade, entrega, texto, linhas = [], tarefaId } = trabalho.negocio, cliente = clientesDe(registros).find(item => item.id === trabalho.negocio.clienteId), quem = paraQuem(trabalho, registros, lacos);
  const total = totalDo(trabalho), recebidos = recebidosDo(trabalho, lancamentos), recebido = recebidoDo(trabalho, lancamentos), falta = faltaDo(trabalho, lancamentos), noEncargo = tarefas.some(tarefa => tarefa.id === tarefaId);
  const apagar = () => pedir({ titulo: `Apagar "${trabalho.nome}"?`, acao: 'Apagar', texto: 'Saem a proposta e os pagamentos anotados aqui. O que já está no Cofre e nos encargos continua lá. Não dá para desfazer.', aoConfirmar: () => { loja().removerDoNegocio(trabalho.id); aoSair(); } });
  const tirar = (item: typeof recebidos[number]) => pedir({ titulo: `Tirar ${reais(item.valor)}?`, acao: 'Tirar', texto: item.noCofre ? 'Sai daqui e também do Cofre. Não dá para desfazer.' : 'Sai daqui. Não dá para desfazer.', aoConfirmar: () => loja().tirarRecebido(trabalho.id, item.id) });
  return <>
    <section className="ds-moldura" aria-labelledby="neg-trabalho">
      <h1 id="neg-trabalho" className="ds-titulo-ornado">{trabalho.nome}</h1>
      {quem && <p className="carr-onde carr-centro">{quem}{cliente?.negocio.falar && ` · ${cliente.negocio.falar}`}</p>}
      <label className="ds-campo"><span>Etapa</span><Seletor rotulo="Etapa" value={etapa} onChange={valor => loja().mudarEtapaDoTrabalho(trabalho.id, valor as EtapaDoTrabalho)} opcoes={ETAPAS_DO_TRABALHO.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      {(validade || entrega || texto || trabalho.nota) && <dl className="carr-dados">
        {validade && <div><dt>A proposta vale até</dt><dd>{dataCurta(validade)}</dd></div>}
        {entrega && <div><dt>Entrega</dt><dd>{dataCurta(entrega)}{noEncargo && ' · Está nos encargos'}</dd></div>}
        {texto && <div><dt>Texto da proposta</dt><dd className="carr-texto">{texto}</dd></div>}
        {trabalho.nota && <div><dt>Só para você</dt><dd>{trabalho.nota}</dd></div>}
      </dl>}
      <div className="liceu-acoes liceu-acoes-centro">
        {etapa === 'andamento' && !noEncargo && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { loja().entregaNosEncargos(trabalho.id); toast.success('A entrega está nos seus encargos.'); }}>Pôr a entrega nos encargos</button>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setJanela({ tipo: 'ajustar' })}><Pencil size={16} aria-hidden="true" />Ajustar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar</button>
      </div>
    </section>
    <section className="ds-moldura" aria-labelledby="neg-incluido">
      <h2 id="neg-incluido" className="ds-titulo-ornado">O que está incluído</h2>
      {linhas.length ? <><ul className="liceu-lista liceu-fios">{linhas.map(item => <li key={item.id}><button type="button" className="carr-linha" aria-haspopup="dialog" onClick={() => setJanela({ tipo: 'linha', linha: item })}>
        <span><strong>{item.texto}</strong>{item.quantidade !== 1 && <small>{quantidadeFalada(item.quantidade)} × {reais(item.valor)}</small>}</span><b className="neg-valor">{reais(totalDaLinha(item))}</b></button></li>)}</ul>
        <p className="neg-total"><span>Total</span><strong>{reais(total)}</strong></p></> : <p className="liceu-nota">Ponha cada parte com o preço. O total e a proposta saem daqui.</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={linhas.length ? 'secundario' : 'primario'} data-curto={linhas.length ? '' : undefined} onClick={() => setJanela({ tipo: 'linha' })}><Plus size={18} aria-hidden="true" />Acrescentar</button>
        {linhas.length > 0 && <button type="button" className="ds-botao" data-tipo={etapa === 'proposta' ? 'primario' : 'secundario'} data-curto="" onClick={() => setJanela({ tipo: 'proposta' })}><FileText size={16} aria-hidden="true" />Ver a proposta</button>}</div>
    </section>
    {(recebidos.length > 0 || etapa === 'andamento' || etapa === 'entregue') && <section className="ds-moldura" aria-labelledby="neg-recebido">
      <h2 id="neg-recebido" className="ds-titulo-ornado">Pagamentos</h2>
      {total > 0 && <p className="liceu-nota">{!falta ? 'Tudo pago.' : recebido ? `Recebeu ${reais(recebido)}. Faltam ${reais(falta)}.` : `Faltam ${reais(falta)}.`}</p>}
      {recebidos.length > 0 && <ul className="liceu-lista liceu-fios">{recebidos.map(item => <li key={item.id} className="neg-pago"><span><strong>{reais(item.valor)}</strong><small>{dataCurta(item.dia)}{item.noCofre && ' · Está no Cofre'}</small></span>
        <button type="button" className="carr-redondo" aria-label={`Tirar o pagamento de ${dataCurta(item.dia)}`} onClick={() => tirar(item)}><Trash2 size={16} aria-hidden="true" /></button></li>)}</ul>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={falta ? 'primario' : 'secundario'} onClick={() => setJanela({ tipo: 'receber' })}><Coins size={18} aria-hidden="true" />Recebi</button></div>
    </section>}
    {janela?.tipo === 'ajustar' && <FolhaDoTrabalho trabalho={trabalho} aoFechar={fechar} aoGuardar={fechar} />}
    {janela?.tipo === 'linha' && <FolhaDaLinha trabalho={trabalho} linha={janela.linha} aoFechar={fechar} />}
    {janela?.tipo === 'receber' && <FolhaDoRecebido trabalho={trabalho} falta={falta} hoje={hoje} aoFechar={fechar} />}
    {janela?.tipo === 'proposta' && <Folha titulo="Proposta" descricao="Leia antes de mandar. As anotações só para você não entram." aoFechar={fechar}>
      {!dadosDoNegocio(registros) && <p className="liceu-nota">Para sair com o seu nome e contato, <Link to={rotaDoNegocio('servicos')}>preencha os dados do negócio</Link>.</p>}
      <PapelParaMandar papel={papelDaProposta(trabalho, registros, lacos)} />
      {etapa === 'proposta' && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().mudarEtapaDoTrabalho(trabalho.id, 'enviada'); toast('Marcada como enviada.', { action: { label: 'Desfazer', onClick: () => loja().mudarEtapaDoTrabalho(trabalho.id, 'proposta') } }); fechar(); }}>Já mandei</button></div>}
    </Folha>}
    {confirmacao}
  </>;
}

function FolhaDoTrabalho({ trabalho, aoFechar, aoGuardar }: { trabalho?: TrabalhoFeito; aoFechar: () => void; aoGuardar: (trabalho: TrabalhoFeito) => void }) {
  const registros = useAppStore(state => state.listasItens), lacos = useAppStore(state => state.lacosItens), clientes = clientesDe(registros), de = trabalho?.negocio;
  const [nome, setNome] = useState(trabalho?.nome ?? ''), [clienteId, setClienteId] = useState(de?.clienteId ?? ''), [novoCliente, setNovoCliente] = useState(''), [validade, setValidade] = useState(de?.validade ?? ''), [entrega, setEntrega] = useState(de?.entrega ?? ''), [texto, setTexto] = useState(de?.texto ?? ''), [nota, setNota] = useState(trabalho?.nota ?? ''), [erro, setErro] = useState('');
  const escrever = clienteId === NOVO || !clientes.length;
  const salvar = () => {
    let guardado: TrabalhoFeito | undefined;
    const falha = tentar(() => {
      const loja = useAppStore.getState();
      if (!nome.trim()) throw new Error('Dê um nome ao trabalho.');
      const id = escrever ? (novoCliente.trim() ? loja.guardarCliente({ nome: novoCliente }).id : undefined) : clienteId || undefined;
      guardado = loja.guardarTrabalhoDoNegocio({ nome, clienteId: id, validade, entrega, texto, nota }, trabalho?.id);
    });
    if (falha || !guardado) setErro(falha); else aoGuardar(guardado);
  };
  return <Folha titulo={trabalho ? 'Ajustar trabalho' : 'Novo trabalho'} descricao={trabalho ? 'O que muda aqui muda na proposta.' : 'Só o nome é obrigatório. Os preços entram depois.'} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Trabalho</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder="Bolo de casamento, site da loja" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      {clientes.length > 0 && <label className="ds-campo"><span>Cliente (opcional)</span><Seletor rotulo="Cliente" value={clienteId} onChange={setClienteId} opcoes={[{ valor: '', rotulo: 'Nenhum' }, { valor: NOVO, rotulo: 'Cliente novo' }, ...clientes.map(item => ({ valor: item.id, rotulo: nomeDoCliente(item, lacos) }))]} /></label>}
      {escrever && <label className="ds-campo"><span>{clientes.length ? 'Nome do cliente' : 'Cliente (opcional)'}</span><input value={novoCliente} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => setNovoCliente(evento.target.value)} /></label>}
      <div className="ds-campo"><span>Entrega (opcional)</span><CampoDeData rotulo="Dia da entrega" value={entrega} vazio="Sem dia" onChange={dia => { setEntrega(dia); setErro(''); }} /></div>
      <div className="ds-campo"><span>A proposta vale até (opcional)</span><CampoDeData rotulo="A proposta vale até" value={validade} vazio="Sem prazo" onChange={dia => { setValidade(dia); setErro(''); }} /></div>
      <label className="ds-campo"><span>Texto da proposta (opcional)</span><textarea value={texto} maxLength={TEXTO_MAX} rows={3} placeholder="O que você vai fazer, como é o pagamento" onChange={evento => setTexto(evento.target.value)} /></label>
      <label className="ds-campo"><span>Só para você (opcional)</span><input value={nota} maxLength={LIMITES.nota} autoComplete="off" placeholder="Não vai na proposta" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </form>
  </Folha>;
}

function FolhaDaLinha({ trabalho, linha, aoFechar }: { trabalho: TrabalhoFeito; linha?: LinhaDoTrabalho; aoFechar: () => void }) {
  const servicos = servicosDe(useAppStore(state => state.listasItens)).filter(item => !item.negocio.parado), loja = useAppStore.getState;
  const [servicoId, setServicoId] = useState(linha?.servicoId ?? ''), [texto, setTexto] = useState(linha?.texto ?? ''), [quantidade, setQuantidade] = useState(linha ? String(linha.quantidade).replace('.', ',') : '1'), [valor, setValor] = useState(linha ? paraCampo(linha.valor) : ''), [erro, setErro] = useState('');
  const escolher = (id: string) => { const servico = servicos.find(item => item.id === id); setServicoId(id); setErro(''); if (servico) { setTexto(servico.nome); if (servico.negocio.preco !== undefined) setValor(paraCampo(servico.negocio.preco)); } };
  const salvar = () => { const falha = tentar(() => loja().guardarLinhaDoTrabalho(trabalho.id, { texto, quantidade: lerQuantidade(quantidade), valor: lerPreco(valor), servicoId }, linha?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={linha ? 'Ajustar' : 'Acrescentar'} descricao={trabalho.nome} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      {servicos.length > 0 && !linha && <label className="ds-campo"><span>Dos seus serviços</span><Seletor rotulo="Dos seus serviços" value={servicoId} onChange={escolher} opcoes={[{ valor: '', rotulo: 'Escrever outro' }, ...servicos.map(item => ({ valor: item.id, rotulo: `${item.nome} · ${precoFalado(item)}` }))]} /></label>}
      <label className="ds-campo"><span>O que é</span><input value={texto} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => { setTexto(evento.target.value); setErro(''); }} /></label>
      <div className="neg-par"><label className="ds-campo"><span>Quantidade</span><input value={quantidade} inputMode="decimal" autoComplete="off" maxLength={8} onChange={evento => { setQuantidade(evento.target.value); setErro(''); }} /></label>
        <label className="ds-campo"><span>Preço de cada (R$)</span><input value={valor} inputMode="decimal" autoComplete="off" maxLength={16} placeholder="150,00" onChange={evento => { setValor(evento.target.value); setErro(''); }} /></label></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {linha && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().tirarLinhaDoTrabalho(trabalho.id, linha.id); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Tirar</button>}</div>
    </form>
  </Folha>;
}

function FolhaDoRecebido({ trabalho, falta, hoje, aoFechar }: { trabalho: TrabalhoFeito; falta: number; hoje: string; aoFechar: () => void }) {
  const [valor, setValor] = useState(falta ? paraCampo(falta) : ''), [dia, setDia] = useState(hoje), [noCofre, setNoCofre] = useState(true), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().receberDoTrabalho(trabalho.id, { valor: lerPreco(valor), dia, noCofre })); setErro(falha); if (!falha) { toast.success(noCofre ? 'Anotado aqui e no Cofre.' : 'Pagamento anotado.'); aoFechar(); } };
  return <Folha titulo="Recebi" descricao={trabalho.nome} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Quanto (R$)</span><input value={valor} inputMode="decimal" autoComplete="off" maxLength={16} onChange={evento => { setValor(evento.target.value); setErro(''); }} /></label>
      <div className="ds-campo"><span>Quando</span><CampoDeData rotulo="Dia do pagamento" value={dia} onChange={novo => { setDia(novo); setErro(''); }} /></div>
      <label className="neg-marcar"><input type="checkbox" checked={noCofre} onChange={evento => setNoCofre(evento.target.checked)} /><span>Anotar também no Cofre<small>Desmarque se esse dinheiro já está lá, como uma renda fixa ou no extrato.</small></span></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </form>
  </Folha>;
}
