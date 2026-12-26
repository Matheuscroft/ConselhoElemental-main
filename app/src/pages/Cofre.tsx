import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, CreditCard, Eye, EyeOff, Landmark, Paperclip, PencilLine, Plus, Repeat, RotateCcw, Trash2, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { avisarPagamento, mensagemDe } from '@/components/cofre/avisos';
import { exigirValor } from '@/components/cofre/erro-de-campo';
import { JanelaDosComprovantes, JanelaDosPapeis } from '@/components/cofre/Comprovantes';
import { useDescartarArquivos } from '@/components/documentos/Arquivos';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeTexto, CampoDeValor, CampoDoDia, Formulario, Janela, JanelaValorEDia } from '@/components/cofre/Janelas';
import { JanelaDoItem } from '@/components/cofre/JanelaDoItem';
import { CaixaRegistradora } from '@/components/cofre/CaixaRegistradora';
import { Revisao } from '@/components/cofre/Revisao';
import { Metas } from '@/components/cofre/Metas';
import { Importar } from '@/components/cofre/Importar';
import { escolher, useEscolha } from '@/components/cofre/privacidade';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { REVISAO, agendaDaConta } from '@/lib/cofre/ciclos';
import { fimDoMes, inicioDoMes, mesmoPeriodo, proximaData, somarDias } from '@/lib/cofre/datas';
import { paraSimular, simular, situacaoDaDivida, type Simulacao } from '@/lib/cofre/dividas';
import { arquivosDoComprovante, comprovanteDe, comprovantesDe, type AlvoDoComprovante } from '@/lib/cofre/comprovantes';
import { emReais, lerCentavos, paraCampo } from '@/lib/cofre/dinheiro';
import { REPETICOES } from '@/lib/cofre/itens';
import { avisoDaAssinatura, hojeLocal, idDoPeriodo, movimentos, naoAnotado, proximos, totaisDeAssinaturas, vencimentos, visaoDoMes, type Movimento, type Vencimento } from '@/lib/cofre/saldo';
import type { ItemDoCofre, Lancamento, TipoDeItem } from '@/lib/cofre/tipos';
import { monthName } from '@/lib/temporal/periodo';
import { cicloDoCofre, nosCiclos } from '@/stores/app/cofre';
import { useAppStore } from '@/stores/appStore';
import '@/components/cofre/cofre.css';
import { Seletor } from '@/components/ui/Seletor';

const data = (chave: string, hoje: string) => `${chave.slice(8, 10)}/${chave.slice(5, 7)}${chave.slice(0, 4) === hoje.slice(0, 4) ? '' : `/${chave.slice(2, 4)}`}`;
const mes = (chave: string) => `${monthName(Number(chave.slice(5, 7)))} de ${chave.slice(0, 4)}`;
const repete = (item: ItemDoCofre) => REPETICOES.find(opcao => opcao.id === item.repeticao)!.nome.toLowerCase();
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

type Aberta =
  | { tipo: 'item'; kind: Exclude<TipoDeItem, 'goal'>; item?: ItemDoCofre }
  | { tipo: 'importar' }
  | { tipo: 'lancar'; kind: 'in' | 'out' }
  | { tipo: 'saldo' }
  | { tipo: 'pagar'; itemId: string; periodo: string }
  | { tipo: 'ajustar'; movimento: Movimento }
  | { tipo: 'lancamento'; lancamento: Lancamento }
  | { tipo: 'ciclo'; item: ItemDoCofre }
  | { tipo: 'revisao' }
  | { tipo: 'papeis'; alvo: AlvoDoComprovante }
  | { tipo: 'comprovantes' }
  | null;

/** O Cofre (ADR-016): quanto há, quanto ainda entra e sai, e o que está combinado. */
export function Cofre() {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos), habits = useAppStore(state => state.habits), registros = useAppStore(state => state.listasItens);
  const descartar = useDescartarArquivos(), [pedir, confirmacao] = useConfirmar();
  const oculto = useEscolha('cofre:ocultar-valores'), noSantuario = useEscolha('cofre:valores-no-santuario');
  const [aberta, setAberta] = useState<Aberta>(null);
  const [aApagar, setAApagar] = useState<ItemDoCofre | 'tudo' | null>(null);
  const [aba, setAba] = useState('contas');
  const [erro, setErro] = useState('');

  const hoje = hojeLocal(), fim = fimDoMes(hoje);
  const reais = (valor: number) => emReais(valor, oculto);
  const visao = visaoDoMes(itens, lancamentos, hoje);
  const vindo = proximos(itens, lancamentos, hoje);
  const todos = vencimentos(itens, lancamentos, hoje, somarDias(hoje, 400));
  const doMes = movimentos(itens, lancamentos, inicioDoMes(hoje), hoje);
  const acertos = naoAnotado(itens, lancamentos, hoje).filter(a => a.saldo.dia >= inicioDoMes(hoje));
  const contas = itens.filter(item => item.kind === 'bill'), assinaturas = itens.filter(item => item.kind === 'subscription');
  const dividas = itens.filter(item => item.kind === 'debt'), rendas = itens.filter(item => item.kind === 'income');
  const revisao = nosCiclos(habits, REVISAO);
  const pagarDaUrl = params.get('pagar'), periodoDaUrl = params.get('periodo');
  const naUrl = pagarDaUrl && periodoDaUrl && itens.some(item => item.id === pagarDaUrl) ? { tipo: 'pagar' as const, itemId: pagarDaUrl, periodo: periodoDaUrl } : params.get('ver') === 'comprovantes' ? { tipo: 'comprovantes' as const } : null;
  const janela = aberta ?? naUrl;
  const fechar = () => { setAberta(null); if (params.get('pagar') || params.get('ver') === 'comprovantes') setParams({}, { replace: true }); };

  const tentar = (acao: () => void) => { setErro(''); try { acao(); } catch (falha) { setErro(mensagemDe(falha)); } };
  const paguei = (v: Vencimento) => {
    // A conta de valor estimado confirma o valor antes.
    if (v.item.estimado) { setAberta({ tipo: 'pagar', itemId: v.item.id, periodo: v.periodo }); return; }
    tentar(() => {
      const feito = useAppStore.getState().pagarNoCofre(v.item.id, v.periodo, { valor: v.valor, dia: hoje });
      avisarPagamento(v.item.nome, feito.valor, () => setAberta({ tipo: 'pagar', itemId: v.item.id, periodo: v.periodo }));
    });
  };

  const quantosArquivos = (alvo: Pick<AlvoDoComprovante, 'id' | 'itemId' | 'periodo'>) => arquivosDoComprovante(comprovanteDe(registros, alvo)).length;
  const alvoDo = (v: Vencimento): AlvoDoComprovante => ({ id: v.pagamento?.id ?? idDoPeriodo(v.item.id, v.periodo), nome: v.item.nome, dia: v.vencimento, itemId: v.item.id, periodo: v.periodo });
  const anexo = (v: Vencimento) => { const alvo = alvoDo(v), n = quantosArquivos(alvo); return <button type="button" className="ds-elo cofre-anexo" aria-label={`Fatura e comprovante de ${v.item.nome}, ${data(v.vencimento, hoje)}${n ? `: ${plural(n, 'arquivo', 'arquivos')}` : ''}`}
    onClick={() => setAberta({ tipo: 'papeis', alvo })}><Paperclip size={14} aria-hidden="true" />{n ? plural(n, 'arquivo', 'arquivos') : v.pagamento ? 'Juntar comprovante' : 'Juntar fatura'}</button>; };
  /** Nas janelas de editar: leva aos arquivos daquele lançamento. */
  const botaoDosPapeis = (alvo: AlvoDoComprovante) => { const n = quantosArquivos(alvo); return <button type="button" className="ds-elo" onClick={() => setAberta({ tipo: 'papeis', alvo })}><Paperclip size={16} aria-hidden="true" />{n ? plural(n, 'arquivo', 'arquivos') : alvo.entrada || !alvo.itemId ? 'Juntar comprovante' : 'Fatura e comprovante'}</button>; };
  const apagarAvulso = (lancamento: Lancamento) => {
    const arquivos = arquivosDoComprovante(comprovanteDe(registros, lancamento));
    const apagar = () => { const acoes = useAppStore.getState(); acoes.removeLancamento(lancamento.id); acoes.removerComprovante(lancamento); descartar(arquivos); fechar(); };
    if (arquivos.length) pedir({ titulo: 'Apagar com os arquivos?', texto: 'A fatura e o comprovante deste lançamento também são apagados. Não dá para desfazer.', acao: 'Apagar', aoConfirmar: apagar }); else apagar();
  };

  /** A linha de um vencimento: paga (editar ou desfazer) ou a pagar. */
  const linha = (v: Vencimento, adiantado = false) => <li key={`${v.item.id}:${v.periodo}`} data-atrasado={!v.pagamento && v.vencimento < hoje || undefined}>
    <span><small>{v.pagamento ? `Paga em ${data(v.pagamento.dia, hoje)}` : v.vencimento < hoje ? `Atrasada, venceu ${data(v.vencimento, hoje)}` : v.vencimento === hoje ? 'Vence hoje' : `Vence ${data(v.vencimento, hoje)}`}</small></span>
    <b>{v.item.estimado && !v.pagamento ? 'cerca de ' : ''}{reais(v.pagamento?.valor ?? v.valor)}</b>
    {v.pagamento
      ? <span className="cofre-linha-acoes" data-curto="">{anexo(v)}
        <button type="button" className="ds-elo" aria-label={`Editar o pagamento de ${v.item.nome}`} onClick={() => setAberta({ tipo: 'pagar', itemId: v.item.id, periodo: v.periodo })}>Editar</button>
        <button type="button" className="ds-elo" aria-label={`Desfazer o pagamento de ${v.item.nome}`} onClick={() => tentar(() => useAppStore.getState().desfazerPagamento(v.item.id, v.periodo))}>Desfazer</button>
      </span>
      : <span className="cofre-linha-acoes" data-curto="">{anexo(v)}<button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Paguei ${v.item.nome}, ${data(v.vencimento, hoje)}`} onClick={() => paguei(v)}>
        <Check size={16} aria-hidden="true" />{adiantado ? 'Pagar adiantado' : 'Paguei'}</button></span>}
  </li>;

  /** O que importa de uma conta ou dívida agora: atrasadas, as do mês e, com o mês em dia, a próxima. */
  const linhasDe = (item: ItemDoCofre) => {
    const meus = todos.filter(v => v.item.id === item.id);
    const agora = meus.filter(v => v.vencimento <= fim ? !v.pagamento || v.vencimento >= inicioDoMes(hoje) || v.pagamento.dia >= inicioDoMes(hoje) : !!v.pagamento && v.pagamento.dia >= inicioDoMes(hoje));
    const proxima = agora.every(v => v.pagamento) ? meus.find(v => !v.pagamento && v.vencimento > fim) : undefined;
    return <ul className="cofre-linhas cofre-vencimentos">{agora.map(v => linha(v))}{proxima && linha(proxima, true)}</ul>;
  };

  const cabecaDoItem = (item: ItemDoCofre, detalhe: string) => <header className="cofre-item-topo">
    <div><h3>{item.nome}</h3><p>{detalhe}</p></div>
    <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Editar ${item.nome}`} onClick={() => setAberta({ tipo: 'item', kind: item.kind as Exclude<TipoDeItem, 'goal'>, item })}><PencilLine size={18} aria-hidden="true" /></button>
  </header>;

  const naFatura = (fatura: ItemDoCofre) => itens.filter(item => item.cobradaEm === fatura.id && !item.estado);
  const vazio = (Icone: LucideIcon, texto: string, kind: Exclude<TipoDeItem, 'goal'>, botao: string) => <div className="ds-convite">
    <span className="ds-convite-medalhao" aria-hidden="true"><Icone size={22} /></span>
    <p>{texto}</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setAberta({ tipo: 'item', kind })}><Plus size={16} aria-hidden="true" />{botao}</button>
  </div>;
  const novo = (kind: Exclude<TipoDeItem, 'goal'>, texto: string) => <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberta({ tipo: 'item', kind })}><Plus size={16} aria-hidden="true" />{texto}</button>;

  const totais = totaisDeAssinaturas(itens), temComprovantes = comprovantesDe(registros).length > 0;

  return <AppLayout>
    <div className="elemental-system cofre" data-element="terra">
      <nav aria-label="Navegação do Cofre" className="cofre-trilha">
        <Link className="ds-elo" to={areaHref('terra', 'area-financas')}><ArrowLeft size={16} aria-hidden="true" />Finanças</Link>
        <button type="button" className="ds-elo" aria-pressed={oculto} onClick={() => escolher('cofre:ocultar-valores', !oculto)}>
          {oculto ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{oculto ? 'Mostrar valores' : 'Ocultar valores'}</button>
      </nav>
      <header className="ds-topo-guia">
        <h1>Cofre</h1>
        <p>Quanto há, o que ainda entra e sai, e o que está combinado.</p>
      </header>

      <CaixaRegistradora saldo={visao.saldo} aindaEntra={visao.aindaEntra} aindaSai={visao.aindaSai} sobra={visao.sobra} entrou={visao.entrou} saiu={visao.saiu}
        mesNome={monthName(Number(hoje.slice(5, 7)))} oculto={oculto} reais={reais}
        aoEntrar={() => setAberta({ tipo: 'lancar', kind: 'in' })} aoSair={() => setAberta({ tipo: 'lancar', kind: 'out' })}
        aoAcertar={() => setAberta({ tipo: 'saldo' })} aoInformar={() => setAberta({ tipo: 'saldo' })} />
      <button type="button" className="ds-elo" onClick={() => setAberta({ tipo: 'importar' })}>Importar extrato do banco</button>
      {erro && <p className="cofre-erro" role="alert">{erro}</p>}

      <section className="ds-moldura" aria-labelledby={`${id}-proximos`}>
        <h2 id={`${id}-proximos`} className="ds-titulo-ornado">Próximos 7 dias</h2>
        {vindo.length ? <ul className="cofre-linhas">{vindo.map(p => <li key={p.id} data-atrasado={p.atrasado || undefined}>
          <span><strong>{p.nome}</strong><small>{p.atrasado ? `Atrasada, venceu ${data(p.dia, hoje)}` : p.dia === hoje ? 'Hoje' : data(p.dia, hoje)}{p.tipo === 'assinatura' ? ', cobrada sozinha' : ''}</small></span>
          <b>{reais(p.valor)}</b></li>)}</ul> : <p className="cofre-nota">Nada vence até {data(somarDias(hoje, 7), hoje)}.</p>}
      </section>

      <Tabs value={aba} onValueChange={setAba} className="cofre-abas">
        <TabsList className="ds-abas-guia" aria-label="O que está combinado">
          <TabsTrigger value="contas">Contas</TabsTrigger><TabsTrigger value="assinaturas">Assinaturas</TabsTrigger>
          <TabsTrigger value="dividas">Dívidas</TabsTrigger><TabsTrigger value="entradas">Entradas</TabsTrigger>
        </TabsList>

        <TabsContent value="contas" className="ds-moldura">
          {!contas.length && vazio(Wallet, 'Aluguel, luz, internet, fatura do cartão: o que você paga e marca.', 'bill', 'Nova conta')}
          {contas.map(conta => {
            const ciclo = nosCiclos(habits, conta.id), dentro = naFatura(conta);
            return <article className="cofre-item" key={conta.id}>
              {cabecaDoItem(conta, `${repete(conta)}${conta.categoria ? `, ${conta.categoria}` : ''}`)}
              {linhasDe(conta)}
              {dentro.length > 0 && <p className="cofre-nota">A fatura já inclui: {dentro.map(item => `${item.nome} (${reais(item.valor)})`).join(', ')}.</p>}
              {agendaDaConta(conta) && <button type="button" className="ds-elo" onClick={() => setAberta({ tipo: 'ciclo', item: conta })}>{ciclo ? `Nos Ciclos: ${ciclo.title}` : 'Colocar nos Ciclos'}</button>}
            </article>;
          })}
          {contas.length > 0 && novo('bill', 'Nova conta')}
          {temComprovantes && <button type="button" className="ds-elo cofre-ver-comprovantes" onClick={() => setAberta({ tipo: 'comprovantes' })}>Faturas e comprovantes</button>}
        </TabsContent>

        <TabsContent value="assinaturas" className="ds-moldura">
          {assinaturas.length > 0 ? <p className="cofre-totais"><strong>{reais(totais.mes)}</strong> por mês{totais.temMedia ? ', em média' : ''}<br /><strong>{reais(totais.ano)}</strong> por ano</p>
            : vazio(Repeat, 'O que é cobrado sozinho: streaming, aplicativos, débito automático.', 'subscription', 'Nova assinatura')}
          {assinaturas.map(item => {
            const aviso = avisoDaAssinatura(item, hoje), proxima = item.estado ? null : proximaData(item, item.testeAte && item.testeAte > hoje ? item.testeAte : hoje);
            const fatura = itens.find(entry => entry.id === item.cobradaEm);
            return <article className="cofre-item" key={item.id} data-inativa={item.estado || undefined}>
              {cabecaDoItem(item, [`${reais(item.valor)}, ${repete(item)}`, item.estado === 'pausada' ? 'pausada' : item.estado === 'cancelada' ? 'cancelada' : proxima && `próxima em ${data(proxima, hoje)}`, fatura && `na fatura ${fatura.nome}`].filter(Boolean).join(', '))}
              {aviso && <p className="cofre-aviso">{aviso.tipo === 'teste' ? 'O teste grátis acaba' : 'Renova'} {aviso.dias === 0 ? 'hoje' : `em ${plural(aviso.dias, 'dia', 'dias')}`}, {data(aviso.dia, hoje)}. Dá tempo de cancelar.</p>}
              {item.historico?.some(v => v.valor !== item.valor) && <p className="cofre-nota">Antes custava {reais(item.historico.filter(v => v.valor !== item.valor).at(-1)!.valor)}.</p>}
            </article>;
          })}
          {assinaturas.length > 0 && novo('subscription', 'Nova assinatura')}
        </TabsContent>

        <TabsContent value="dividas" className="ds-moldura">
          {!dividas.length && vazio(CreditCard, 'Parcelas e saldos devedores, com quanto falta e quando acaba.', 'debt', 'Nova dívida')}
          {dividas.map(divida => {
            const s = situacaoDaDivida(divida, lancamentos, hoje), fatura = itens.find(entry => entry.id === divida.cobradaEm);
            return <article className="cofre-item" key={divida.id}>
              {cabecaDoItem(divida, [s.quitada ? 'quitada' : `faltam ${reais(s.falta)}`, !s.quitada && s.parcelas != null && plural(s.parcelas, 'parcela', 'parcelas'), divida.juros && `${String(divida.juros).replace('.', ',')}% ao mês`, fatura && `na fatura ${fatura.nome}`].filter(Boolean).join(', '))}
              {!s.quitada && <p className="cofre-nota">{s.quitaEm ? `Quita em ${mes(s.quitaEm)}${s.juros ? `, com cerca de ${reais(s.juros)} de juros até lá` : ''}.` : 'O que você paga por mês não cobre os juros: assim ela não diminui.'}</p>}
              {!fatura && linhasDe(divida)}
            </article>;
          })}
          {dividas.length > 0 && novo('debt', 'Nova dívida')}
          {paraSimular(itens, lancamentos, hoje).length > 0 && <Simulador itens={itens} lancamentos={lancamentos} hoje={hoje} oculto={oculto} />}
        </TabsContent>

        <TabsContent value="entradas" className="ds-moldura">
          {!rendas.length && vazio(Landmark, 'Salário e outras rendas que se repetem. No dia, o valor soma sozinho.', 'income', 'Nova entrada')}
          {rendas.map(item => { const proxima = proximaData(item, hoje); return <article className="cofre-item" key={item.id}>
            {cabecaDoItem(item, `${reais(item.valor)}, ${repete(item)}${proxima ? `, próxima em ${data(proxima, hoje)}` : ''}`)}
          </article>; })}
          {rendas.length > 0 && novo('income', 'Nova entrada')}
        </TabsContent>
      </Tabs>

      <Metas oculto={oculto} aoApagar={setAApagar} />

      <section className="ds-moldura" aria-labelledby={`${id}-mes`}>
        <h2 id={`${id}-mes`} className="ds-titulo-ornado">O que já passou em {monthName(Number(hoje.slice(5, 7)))}</h2>
        {!doMes.length && !acertos.length && <p className="cofre-nota">Nada ainda. Anotar cada compra é opcional: um acerto de saldo por semana basta.</p>}
        <ul className="cofre-linhas">
          {[...doMes].reverse().map(m => {
            const gravado = lancamentos.find(l => l.id === m.id);
            const arquivos = quantosArquivos(m), pagamento = !!m.itemId && !!m.periodo && !m.automatico && itens.some(item => item.id === m.itemId);
            return <li key={m.id}>
              <span><strong>{m.descricao}</strong><small>{data(m.dia, hoje)}{m.automatico ? ', sozinho' : ''}{arquivos ? `, ${plural(arquivos, 'arquivo', 'arquivos')}` : ''}</small></span>
              <b data-sentido={m.kind}>{m.kind === 'in' ? '+' : '−'} {reais(m.valor)}</b>
              <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Editar ${m.descricao} de ${data(m.dia, hoje)}`}
                onClick={() => setAberta(pagamento ? { tipo: 'pagar', itemId: m.itemId!, periodo: m.periodo! } : m.automatico && itens.some(item => item.id === m.itemId) ? { tipo: 'ajustar', movimento: m } : { tipo: 'lancamento', lancamento: gravado! })}>
                <PencilLine size={16} aria-hidden="true" /></button>
            </li>;
          })}
          {lancamentos.filter(l => l.naoAconteceu && l.dia >= inicioDoMes(hoje)).map(l => <li key={l.id}>
            <span><strong>{l.descricao}</strong><small>{data(l.dia, hoje)}, não aconteceu</small></span>
            <button type="button" className="ds-elo" onClick={() => useAppStore.getState().removeLancamento(l.id)}>Aconteceu, sim</button>
          </li>)}
          {[...acertos].reverse().map(({ saldo, diferenca }) => <li key={saldo.id}>
            <span><strong>Saldo acertado em {reais(saldo.valor)}</strong><small>{data(saldo.dia, hoje)}{diferenca ? `, ${reais(Math.abs(diferenca))} ${diferenca > 0 ? 'a mais' : 'a menos'} não anotado` : ''}</small></span>
            <button type="button" className="ds-elo" aria-label={`Apagar o acerto de ${data(saldo.dia, hoje)}`} onClick={() => useAppStore.getState().removeLancamento(saldo.id)}>Apagar</button>
          </li>)}
        </ul>
      </section>

      <section className="ds-moldura" aria-labelledby={`${id}-revisao`}>
        <h2 id={`${id}-revisao`} className="ds-titulo-ornado">Revisão do Cofre</h2>
        <p className="cofre-nota">Uma vez por semana, cerca de 10 minutos: conferir o mês, acertar o saldo e olhar os próximos dias.</p>
        <div className="cofre-acoes">
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberta({ tipo: 'revisao' })}>Fazer a revisão</button>
          <button type="button" className="ds-elo" onClick={() => tentar(() => { const acoes = useAppStore.getState(); if (revisao) acoes.tirarRevisaoDosCiclos(); else acoes.colocarRevisaoNosCiclos(); })}>
            {revisao ? 'Tirar dos Ciclos' : 'Colocar nos Ciclos'}</button>
        </div>
      </section>

      <section className="ds-moldura" aria-labelledby={`${id}-privacidade`}>
        <h2 id={`${id}-privacidade`} className="ds-titulo-ornado">Privacidade</h2>
        <p className="cofre-nota">O Cofre não pede senha de banco, número de cartão, CPF nem chave Pix, e nada daqui vai para IA. As faturas e os comprovantes que você juntar ficam num espaço privado: só a sua conta abre.</p>
        <label className="cofre-marcar"><input type="checkbox" checked={noSantuario} onChange={event => escolher('cofre:valores-no-santuario', event.target.checked)} />Mostrar valores no cartão do Santuário</label>
        {(itens.length > 0 || lancamentos.length > 0 || temComprovantes) && <button type="button" className="ds-elo cofre-apagar" onClick={() => setAApagar('tudo')}>Apagar tudo do Cofre</button>}
      </section>
    </div>

    {janela?.tipo === 'item' && <JanelaDoItem kind={janela.kind} item={janela.item} aoFechar={fechar} aoApagar={() => setAApagar(janela.item!)} />}
    {janela?.tipo === 'lancar' && <JanelaDeLancamento kind={janela.kind} aoFechar={fechar} />}
    {janela?.tipo === 'saldo' && <JanelaDeSaldo atual={visao.saldo} oculto={oculto} aoFechar={fechar} />}
    {janela?.tipo === 'importar' && <Importar oculto={oculto} aoFechar={fechar} />}
    {janela?.tipo === 'revisao' && <Revisao aoFechar={fechar} />}
    {janela?.tipo === 'ciclo' && <JanelaDoCiclo conta={janela.item} aoFechar={fechar} />}
    {janela?.tipo === 'pagar' && (() => {
      const item = itens.find(entry => entry.id === janela.itemId)!;
      const v = todos.find(x => x.item.id === janela.itemId && mesmoPeriodo(x.periodo, janela.periodo));
      const pago = lancamentos.find(l => l.itemId === janela.itemId && !l.naoAconteceu && !!l.periodo && mesmoPeriodo(l.periodo, janela.periodo));
      return <JanelaValorEDia key={`${janela.itemId}:${janela.periodo}`} titulo={pago ? `Pagamento: ${item.nome}` : `Paguei ${item.nome}`} acao={pago ? 'Salvar' : 'Paguei'}
        valorInicial={pago?.valor ?? v?.valor ?? item.valor} diaInicial={pago?.dia ?? hoje} aoFechar={fechar}
        aoSalvar={(valor, dia) => { useAppStore.getState().pagarNoCofre(janela.itemId, janela.periodo, { valor, dia }); }}
        extra={<>{botaoDosPapeis(v ? alvoDo(v) : { id: pago?.id ?? idDoPeriodo(janela.itemId, janela.periodo), nome: item.nome, dia: pago?.dia ?? hoje, itemId: janela.itemId, periodo: janela.periodo })}
          {pago && <button type="button" className="ds-botao cofre-apagar" data-tipo="fantasma" onClick={() => { useAppStore.getState().desfazerPagamento(janela.itemId, janela.periodo); fechar(); }}><RotateCcw size={16} aria-hidden="true" />Desfazer pagamento</button>}</>} />;
    })()}
    {janela?.tipo === 'ajustar' && <JanelaValorEDia titulo={janela.movimento.descricao} descricao="Entrou ou saiu sozinho. Corrija se veio diferente." valorInicial={janela.movimento.valor} diaInicial={janela.movimento.dia} aoFechar={fechar}
      aoSalvar={(valor, dia) => { useAppStore.getState().ajustarAutomatico(janela.movimento.itemId!, janela.movimento.periodo!, { valor, dia }); }}
      extra={<>{botaoDosPapeis({ id: janela.movimento.id, nome: janela.movimento.descricao, dia: janela.movimento.dia, itemId: janela.movimento.itemId, periodo: janela.movimento.periodo, ...(janela.movimento.kind === 'in' ? { entrada: true as const } : {}) })}<button type="button" className="ds-botao cofre-apagar" data-tipo="fantasma" onClick={() => {
        const m = janela.movimento; useAppStore.getState().ajustarAutomatico(m.itemId!, m.periodo!, { valor: m.valor, dia: m.dia, naoAconteceu: true }); fechar();
      }}>Não aconteceu</button></>} />}
    {janela?.tipo === 'lancamento' && <JanelaValorEDia titulo={janela.lancamento.descricao || (janela.lancamento.kind === 'in' ? 'Entrada' : 'Saída')} valorInicial={janela.lancamento.valor} diaInicial={janela.lancamento.dia} aoFechar={fechar}
      aoSalvar={(valor, dia) => { useAppStore.getState().mudarLancamento(janela.lancamento.id, { valor, dia, descricao: janela.lancamento.descricao }); }}
      extra={<>{botaoDosPapeis({ id: janela.lancamento.id, nome: janela.lancamento.descricao || (janela.lancamento.kind === 'in' ? 'Entrada' : 'Saída'), dia: janela.lancamento.dia, ...(janela.lancamento.kind === 'in' ? { entrada: true as const } : {}) })}
        <button type="button" className="ds-botao cofre-apagar" data-tipo="fantasma" onClick={() => apagarAvulso(janela.lancamento)}><Trash2 size={16} aria-hidden="true" />Apagar</button></>} />}
    {janela?.tipo === 'papeis' && <JanelaDosPapeis alvo={janela.alvo} aoFechar={fechar} />}
    {janela?.tipo === 'comprovantes' && <JanelaDosComprovantes oculto={oculto} aoFechar={fechar} />}
    {confirmacao}

    <AlertDialog open={aApagar !== null} onOpenChange={estaAberta => { if (!estaAberta) setAApagar(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{aApagar === 'tudo' ? 'Apagar tudo do Cofre?' : `Apagar ${aApagar?.nome}?`}</AlertDialogTitle>
          <AlertDialogDescription>{aApagar === 'tudo'
            ? 'Entradas, contas, assinaturas, dívidas, metas, lançamentos, saldo, faturas e comprovantes saem deste aparelho e da sua conta. Os ciclos do Cofre saem da rotina, e os pontos já ganhos ficam. Não dá para desfazer.'
            : aApagar?.kind === 'goal'
              ? 'A meta é apagada. O que foi guardado nela continua fora do saldo: se quiser usar, retire antes. Não dá para desfazer.'
              : 'O cadastro é apagado. O que já entrou e saiu continua no histórico e no saldo, e as faturas e os comprovantes ficam guardados. Não dá para desfazer.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction data-tipo="perigo" onClick={() => {
            const acoes = useAppStore.getState();
            if (aApagar === 'tudo') { const arquivos = comprovantesDe(acoes.listasItens).flatMap(arquivosDoComprovante); acoes.apagarCofre(); descartar(arquivos); } else if (aApagar && itens.some(item => item.id === aApagar.id)) acoes.removeItemDoCofre(aApagar.id);
            setAApagar(null);
          }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

function JanelaDeLancamento({ kind, aoFechar }: { kind: 'in' | 'out'; aoFechar: () => void }) {
  const [valor, setValor] = useState(''), [dia, setDia] = useState(hojeLocal()), [descricao, setDescricao] = useState('');
  return <Janela titulo={kind === 'in' ? 'Entrou' : 'Saiu'} descricao={kind === 'in' ? 'Pix recebido, venda, reembolso.' : 'Pix enviado ou compra à vista. Compra no cartão sai quando você paga a fatura.'} aoFechar={aoFechar}>
    <Formulario acao="Anotar" aoFechar={aoFechar} aoSalvar={() => { useAppStore.getState().anotarNoCofre({ kind, valor: exigirValor(valor), dia, descricao }); }}>
      <CampoDeValor destaque rotulo="Valor" valor={valor} aoMudar={setValor} />
      <CampoDoDia dia={dia} aoMudar={setDia} />
      <CampoDeTexto nome="descricao" rotulo="O que foi (opcional)" maxLength={80} value={descricao} aoMudar={setDescricao} />
    </Formulario>
  </Janela>;
}

function JanelaDeSaldo({ atual, oculto, aoFechar }: { atual: number | null; oculto: boolean; aoFechar: () => void }) {
  const [valor, setValor] = useState(atual === null || oculto ? '' : paraCampo(atual));
  return <Janela titulo={atual === null ? 'Quanto você tem hoje' : 'Acertar saldo'} aoFechar={aoFechar}
    descricao={atual === null ? 'A soma do que você tem para usar, em todos os bancos e na carteira.' : 'Digite quanto há de verdade. A diferença fica como "não anotado".'}>
    <Formulario aoFechar={aoFechar} aoSalvar={() => { useAppStore.getState().acertarSaldo(exigirValor(valor)); }}>
      <CampoDeValor destaque rotulo="Saldo" valor={valor} aoMudar={setValor} />
    </Formulario>
  </Janela>;
}

/** Colocar a conta nos Ciclos, ligar a um que já existe ou tirar. */
function JanelaDoCiclo({ conta, aoFechar }: { conta: ItemDoCofre; aoFechar: () => void }) {
  const habits = useAppStore(state => state.habits);
  const ciclo = nosCiclos(habits, conta.id);
  const per = agendaDaConta(conta)?.per;
  const livres = habits.filter(habit => !habit.sourceModule && !habit.parentId && !habit.childHabits.length && habit.recurrenceType === 'PERIOD' && habit.recurrenceConfig.per === per
    && (habit.recurrenceConfig.times ?? 1) === 1 && !habit.recurrenceConfig.until);
  const [escolhido, setEscolhido] = useState('');
  const [erro, setErro] = useState('');
  const fazer = (acao: () => void) => { try { acao(); aoFechar(); } catch (falha) { setErro(mensagemDe(falha)); } };
  return <Janela titulo={`${conta.nome} nos Ciclos`} aoFechar={aoFechar}
    descricao={ciclo ? `Marcar "${ciclo.title}" debita a conta, e pagar aqui marca o ciclo.` : 'Vira um ciclo de período: marcar lá debita aqui. Vale 5 pontos, como um ciclo comum.'}>
    <div className="cofre-form">
      {ciclo ? <div className="cofre-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => fazer(() => useAppStore.getState().tirarContaDosCiclos(conta.id))}>Tirar dos Ciclos</button>
      </div> : <>
        <div className="cofre-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => fazer(() => useAppStore.getState().colocarContaNosCiclos(conta.id))}>
          {cicloDoCofre(habits, conta.id) ? 'Voltar para os Ciclos' : 'Criar o ciclo'}</button></div>
        {livres.length > 0 && <>
          <label className="ds-campo"><span>Ou ligar a um ciclo que você já tem</span><Seletor rotulo="Ligar a um ciclo" value={escolhido} onChange={setEscolhido} opcoes={livres.map(habit => ({ valor: habit.id, rotulo: habit.title }))} /></label>
          <div className="cofre-acoes"><button type="button" className="ds-botao" data-tipo="secundario" disabled={!escolhido} onClick={() => fazer(() => useAppStore.getState().ligarContaAoCiclo(conta.id, escolhido))}>Ligar</button></div>
        </>}
      </>}
      {erro && <p className="cofre-erro" role="alert">{erro}</p>}
    </div>
  </Janela>;
}

const ORDENS = [['Sem pagar a mais', 0, 'juro'], ['Maior juro primeiro', 1, 'juro'], ['Menor saldo primeiro', 1, 'saldo']] as const;

function Simulador({ itens, lancamentos, hoje, oculto }: { itens: ItemDoCofre[]; lancamentos: Lancamento[]; hoje: string; oculto: boolean }) {
  const [texto, setTexto] = useState('');
  const extra = Math.max(0, lerCentavos(texto) ?? 0);
  const dividas = paraSimular(itens, lancamentos, hoje);
  const linhas: [string, Simulacao | null][] = ORDENS.map(([nome, comExtra, ordem]) => [nome, simular(dividas, comExtra ? extra : 0, ordem)]);
  return <section className="cofre-simulador" aria-label="Simulador de dívidas">
    <h3>E se você pagar a mais por mês?</h3>
    <CampoDeValor rotulo="A mais por mês" valor={texto} aoMudar={setTexto} />
    {extra > 0 && <table>
      <thead><tr><th scope="col">Ordem</th><th scope="col">Tudo quitado</th><th scope="col">Juros</th><th scope="col">Primeira</th></tr></thead>
      <tbody>{linhas.map(([nome, s]) => <tr key={nome}><th scope="row">{nome}</th>
        {s ? <><td>{plural(s.meses, 'mês', 'meses')}</td><td>{emReais(s.juros, oculto)}</td><td>{s.primeira}º mês</td></> : <td colSpan={3}>não quita</td>}</tr>)}</tbody>
    </table>}
    <p className="cofre-nota">Nas três contas, a parcela do que já foi quitado passa para a próxima. É uma estimativa: não inclui multa, IOF, tarifas nem limites legais de juros. Vale o que está no contrato.</p>
  </section>;
}

export default Cofre;
