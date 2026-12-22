import { useMemo, useState } from 'react';
import { Landmark, Plus, Receipt, RefreshCw, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { lerNumero } from '@/lib/morada/numeros';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { custoDoBem } from '@/lib/morada/custo';
import { documentosDoBem, situacaoDoDocumento } from '@/lib/morada/documentos';
import { bikesDe, pedaladasDaBike, pedaladasSemBike, type Pedalada } from '@/lib/morada/pedaladas';
import { DOCUMENTOS_DO_VEICULO, type Bem, type Documento } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import { useConfirmar } from './useConfirmar';
import '@/pages/liceu.css';
import '@/pages/morada.css';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const km = (valor: number) => `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
const mesPorExtenso = (mes: string) => new Date(`${mes}-15T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '');

/** Pedaladas do Treinos que esperam uma bike (só quando há mais de uma). A escolha fica na Morada; o Treinos não muda. */
export function PedaladasSemBike({ pedaladas }: { pedaladas: readonly Pedalada[] }) {
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros);
  const bikes = useMemo(() => bikesDe(itens), [itens]);
  const sem = useMemo(() => pedaladasSemBike(pedaladas, registros, bikes).slice(0, 5), [pedaladas, registros, bikes]);
  if (!sem.length) return null;
  return <section className="ds-moldura" aria-labelledby="morada-sem-bike">
    <h2 id="morada-sem-bike" className="ds-titulo-ornado">Pedaladas sem bike</h2>
    <p className="liceu-nota">Com mais de uma bike, diga qual foi usada. O km soma nos cuidados dela; o Treinos continua pagando a pedalada.</p>
    <ul className="liceu-lista liceu-fios">{sem.map(pedalada => <li key={pedalada.ref} className="morada-lista">
      <div><strong>{km(pedalada.km)}</strong><small>{dataCurta(pedalada.dia)} · {pedalada.nome}</small></div>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label={`Qual bike: pedalada de ${dataCurta(pedalada.dia)}`}>
        {bikes.map(bike => <button key={bike.id} type="button" onClick={() => useAppStore.getState().atribuirPedalada(pedalada.ref, pedalada.dia, bike.id)}>{bike.nome}</button>)}
      </div>
    </li>)}</ul>
  </section>;
}

/** Os documentos do veículo: cada um é um encargo com data; depois de pago, dá para registrar o gasto e renovar. */
export function DocumentosDoBem({ bem }: { bem: Bem }) {
  const [pedir, confirmacao] = useConfirmar();
  const itens = useAppStore(state => state.moradaItens), tarefas = useAppStore(state => state.tasks);
  const [novo, setNovo] = useState(false), [renovando, setRenovando] = useState<Documento | null>(null), [pagando, setPagando] = useState<Documento | null>(null);
  const hoje = dailyDateKey(new Date()), documentos = documentosDoBem(itens, bem.id);
  return <div className="morada-documentos">
    <h3>Documentos</h3>
    {documentos.length ? <ul className="liceu-lista liceu-fios">{documentos.map(documento => {
      const situacao = situacaoDoDocumento(documento, tarefas, hoje);
      return <li key={documento.id} className="morada-lista" data-estado={situacao.estado}>
        <div><strong>{documento.titulo}</strong><small>{situacao.texto}</small></div>
        <div className="liceu-acoes">
          {situacao.estado === 'pago' && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setPagando(documento)}><Receipt size={16} aria-hidden="true" />Registrar o valor</button>}
          {situacao.estado !== 'aberto' && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setRenovando(documento)}><RefreshCw size={16} aria-hidden="true" />Renovar</button>}
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Tirar ${documento.titulo}`} onClick={() => pedir({ titulo: `Tirar "${documento.titulo}"?`, texto: 'O documento sai da Garagem, e o encargo ainda aberto dele também. Não dá para desfazer.', acao: 'Tirar', aoConfirmar: () => useAppStore.getState().removerDocumentoDoBem(documento.id) })}><Trash2 size={16} aria-hidden="true" /></button>
        </div>
      </li>;
    })}</ul> : <p className="liceu-nota">Nenhum documento. IPVA, licenciamento e seguro viram encargos com data.</p>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Documento</button></div>
    {confirmacao}
    {novo && <FolhaDoDocumento bem={bem} aoFechar={() => setNovo(false)} />}
    {renovando && <FolhaDeRenovar documento={renovando} aoFechar={() => setRenovando(null)} />}
    {pagando && <FolhaDoGasto bem={bem} documento={pagando} aoFechar={() => setPagando(null)} />}
  </div>;
}

function FolhaDoDocumento({ bem, aoFechar }: { bem: Bem; aoFechar: () => void }) {
  const sugestoes = DOCUMENTOS_DO_VEICULO[bem.tipo] ?? [];
  const [titulo, setTitulo] = useState(sugestoes[0] ?? ''), [vence, setVence] = useState(''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().addDocumentoDoBem(bem.id, { titulo, vence }));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>Novo documento</SheetTitle><SheetDescription>Vira um encargo com data, que paga como qualquer encargo. Placa e número do documento não são pedidos.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        {sugestoes.length > 0 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Documentos sugeridos">
          {sugestoes.map(nome => <button key={nome} type="button" aria-pressed={titulo === nome} onClick={() => setTitulo(nome)}>{nome}</button>)}
        </div>}
        <label className="ds-campo"><span>Documento</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder="IPVA" /></label>
        <label className="ds-campo"><span>Vence em</span><CampoDeData rotulo="Vence em" value={vence} vazio="Escolher o dia" onChange={setVence} required /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Criar o encargo</button>
      </form>
    </SheetContent>
  </Sheet>;
}

function FolhaDeRenovar({ documento, aoFechar }: { documento: Documento; aoFechar: () => void }) {
  const tarefas = useAppStore(state => state.tasks), situacao = situacaoDoDocumento(documento, tarefas, dailyDateKey(new Date()));
  const [vence, setVence] = useState(situacao.proximoVencimento ?? ''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().renovarDocumentoDoBem(documento.id, vence));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>Renovar {documento.titulo}</SheetTitle><SheetDescription>Cria o encargo do próximo vencimento. Sugerimos um ano depois; você troca a data.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Próximo vencimento</span><CampoDeData rotulo="Próximo vencimento" value={vence} onChange={setVence} required /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Renovar</button>
      </form>
    </SheetContent>
  </Sheet>;
}

/** Um gasto do veículo: o valor pago de um documento (com `documento`) ou qualquer outro (multa, estacionamento). Não paga ponto. */
function FolhaDoGasto({ bem, documento, aoFechar }: { bem: Bem; documento?: Documento; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date());
  const [titulo, setTitulo] = useState(documento?.titulo ?? ''), [valor, setValor] = useState(''), [dia, setDia] = useState(hoje), [erro, setErro] = useState('');
  const salvar = () => {
    const digitado = lerNumero(valor);
    if (digitado === undefined || !(digitado > 0)) { setErro('Informe um valor válido.'); return; }
    const falha = tentar(() => useAppStore.getState().registrarGasto(bem.id, { dia, titulo, valor: Math.round(digitado * 100), documentoId: documento?.id }));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>{documento ? `Valor de ${documento.titulo}` : 'Anotar um gasto'}</SheetTitle><SheetDescription>Entra no custo do veículo. Não paga pontos; depois você pode mandar o valor ao Cofre.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>O que foi</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder="IPVA 2027" /></label>
        <label className="ds-campo"><span>Valor</span><input inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} placeholder="1.280,00" /></label>
        <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" value={dia} max={hoje} onChange={setDia} required /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Anotar</button>
      </form>
    </SheetContent>
  </Sheet>;
}

/** O custo do veículo: total, por mês e por km, os gastos e "Lançar no Cofre" (uma vez por gasto). */
export function CustoDoBem({ bem, pedaladas }: { bem: Bem; pedaladas: readonly Pedalada[] }) {
  const [pedir, confirmacao] = useConfirmar();
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros);
  const [gasto, setGasto] = useState(false), [erro, setErro] = useState('');
  const hoje = dailyDateKey(new Date());
  const custo = useMemo(() => custoDoBem(itens, registros, bem.id, hoje, bem.tipo === 'bike' ? pedaladasDaBike(pedaladas, registros, bikesDe(itens), bem) : []), [itens, registros, bem, hoje, pedaladas]);
  const mandar = (id: string) => setErro(tentar(() => useAppStore.getState().lancarNoCofre(id)));
  return <div className="morada-custo">
    <h3>Custo</h3>
    {custo.total > 0 ? <>
      <p className="liceu-nota">{reais(custo.total)} no total{custo.porKm !== null && custo.km !== null ? ` · cerca de ${reais(custo.porKm)} por km (${km(custo.km)})` : ''}</p>
      {custo.porMes.length > 0 && <p className="liceu-nota">{custo.porMes.slice(0, 3).map(item => `${mesPorExtenso(item.mes)}: ${reais(item.valor)}`).join(' · ')}</p>}
      <ul className="morada-historico" aria-label="Gastos">{custo.gastos.slice(0, 6).map(linha => <li key={linha.id}>
        <span>{dataCurta(linha.dia)}</span><span>{linha.titulo} · {reais(linha.valor)}</span>
        {linha.noCofre ? <small>No Cofre</small> : <button type="button" className="ds-elo" onClick={() => mandar(linha.id)}><Landmark size={14} aria-hidden="true" />Lançar no Cofre</button>}
        {linha.origem === 'gasto' && !linha.noCofre && <button type="button" className="ds-elo" onClick={() => pedir({ titulo: 'Tirar este gasto?', texto: `${linha.titulo}, ${reais(linha.valor)}, sai do custo do veículo. Não dá para desfazer.`, acao: 'Tirar', aoConfirmar: () => useAppStore.getState().removerGasto(linha.id) })}>Tirar</button>}
      </li>)}</ul>
    </> : <p className="liceu-nota">Sem gastos ainda. O valor dos cuidados feitos por profissional e os gastos que você anotar somam aqui.</p>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setGasto(true)}><Plus size={16} aria-hidden="true" />Gasto</button></div>
    {confirmacao}
    {gasto && <FolhaDoGasto bem={bem} aoFechar={() => setGasto(false)} />}
  </div>;
}
