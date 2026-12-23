import { useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Package, Plus, Trash2 } from 'lucide-react';
import { Adicionar } from '@/components/caldeirao/Adicionar';
import { PecaCaldeirao, refeicaoDoMomento } from '@/components/caldeirao/PecaCaldeirao';
import { Recibo } from '@/components/caldeirao/Recibo';
import { quantoFalta } from '@/components/caldeirao/Barras';
import { CorpoEMetas } from '@/components/caldeirao/CorpoEMetas';
import { FolhaDaMeta } from '@/components/caldeirao/FolhaDaMeta';
import { EmCasa, useResumoDaCasa } from '@/components/caldeirao/EmCasa';
import { EditarRefeicoes } from '@/components/caldeirao/EditarRefeicoes';
import { FormularioDeAlimento } from '@/components/caldeirao/FormularioDeAlimento';
import { FormularioDeReceita } from '@/components/caldeirao/FormularioDeReceita';
import { SalvarRefeicao } from '@/components/caldeirao/SalvarRefeicao';
import { Exportar, Mes, Padroes } from '@/components/caldeirao/MesEPadroes';
import { useCaldeirao } from '@/components/caldeirao/useCaldeirao';
import { PorNaLista } from '@/components/listas/PorNaLista';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { Alimento } from '@/lib/alimentacao/alimentos';
import {
  BASE_DO_CALDEIRAO, DIAS_PARA_TRAS, diaRegistrado, doDia, ehAlimento, metaDoDia, somar, sugerirProfissional, type Lancamento, type Refeicao,
} from '@/lib/alimentacao/dia';
import { AREA_NUTRICAO } from '@/lib/hidratacao/meta';
import { ID_DO_MERCADO } from '@/lib/listas/tipos';
import { chaveDoDia, dataDaChave, diasAntes } from '@/lib/repouso/noites';
import { caldeiraoNosCiclos } from '@/stores/app/alimentacao';
import { useAppStore } from '@/stores/appStore';
import './caldeirao.css';

const n = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const quantoFoi = (item: Lancamento): string => {
  if (item.quantidade === null || !item.unidade) return '';
  if (item.unidade === 'g' || item.unidade === 'ml') return `${n(item.quantidade)} ${item.unidade}`;
  return item.quantidade === 1 ? `1 ${item.unidade}` : `${n(item.quantidade)} × ${item.unidade}`;
};
const rotuloDoDia = (chave: string, hoje: string) => chave === hoje ? 'Hoje' : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** O módulo Alimentação (ADR-011): o diário por refeição, a meta, a despensa e as medidas. */
export function Caldeirao() {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const habits = useAppStore(state => state.habits), despensa = useAppStore(state => state.pantryFoods);
  const { lancamentos, refeicoes, resultado, metaAtual, metaPara } = useCaldeirao();
  const agora = new Date(), hoje = chaveDoDia(agora);
  const pedido = params.get('dia');
  const selecionado = pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido) && pedido <= hoje ? pedido : hoje;
  const [fimDaFaixa, setFimDaFaixa] = useState(() => dataDaChave(selecionado));
  // `?adicionar=` abre a refeição pedida (vem de "Foi diferente", na pergunta da Botica).
  const [adicionando, setAdicionando] = useState<Refeicao | null>(() => refeicoes.find(item => item.id === params.get('adicionar')) ?? null);
  const [editando, setEditando] = useState<Alimento | 'novo' | 'receita' | null>(null);
  const [apagarTudo, setApagarTudo] = useState(false);
  // `?ver=em-casa` vem do recado do Santuário: abre a dobra e leva até ela.
  const daCasa = useResumoDaCasa(), dobraDaCasa = useRef<HTMLDetailsElement>(null), verCasa = params.get('ver') === 'em-casa';
  useEffect(() => { if (verCasa) dobraDaCasa.current?.scrollIntoView({ block: 'start' }); }, [verCasa]);
  const [mensagem, setMensagem] = useState('');
  const [calculando, setCalculando] = useState(false);
  const [avisoDaLista, setAvisoDaLista] = useState('');
  /** O ingrediente que é da despensa vira pedido de lá; o da tabela entra pelo nome. */
  const ingredientesNaLista = (receita: Alimento) => {
    const loja = useAppStore.getState();
    let novos = 0;
    for (const { alimentoId, nome } of receita.receita?.ingredientes ?? []) {
      if (despensa.some(item => item.id === alimentoId && !item.arquivado)) novos += loja.pedirNaLista({ modulo: 'caldeirao', id: alimentoId }).jaEstava ? 0 : 1;
      else novos += loja.addItensNaLista(ID_DO_MERCADO, nome).novos.length;
    }
    setAvisoDaLista(novos ? `${novos} ${novos === 1 ? 'ingrediente foi' : 'ingredientes foram'} para a lista de mercado.` : 'Os ingredientes já estavam na lista.');
  };
  // A folha grava no perfil; o formulário de "Corpo e metas" recomeça dos valores novos.
  const [versaoDoPerfil, setVersaoDoPerfil] = useState(0);

  const itens = doDia(lancamentos, selecionado), totais = somar(itens);
  const meta = metaPara(selecionado);
  const ciclo = caldeiraoNosCiclos(habits);
  const registrado = diaRegistrado(lancamentos, refeicoes, selecionado);
  const podeRegistrar = selecionado >= chaveDoDia(diasAntes(agora, DIAS_PARA_TRAS));
  const vespera = chaveDoDia(diasAntes(dataDaChave(selecionado), 1));
  const deOntem = doDia(lancamentos, vespera).filter(ehAlimento);
  const apoio = sugerirProfissional(lancamentos, refeicoes, resultado.meta?.basal ?? null, hoje);
  // Itens de uma refeição que a pessoa tirou continuam no dia.
  const grupos: Refeicao[] = [...refeicoes, ...(itens.some(item => !refeicoes.some(r => r.id === item.refeicaoId)) ? [{ id: '', nome: 'Outros', principal: false }] : [])];

  const semana = Array.from({ length: 7 }, (_, i) => chaveDoDia(diasAntes(agora, 6 - i))).map(dia => ({
    dia, totais: somar(doDia(lancamentos, dia)), meta: dia === hoje ? metaAtual : metaDoDia(lancamentos, dia), tem: doDia(lancamentos, dia).some(ehAlimento),
  }));
  const comRegistro = semana.filter(item => item.tem);
  const teto = Math.max(1, ...semana.map(item => Math.max(item.totais.kcal, item.meta?.kcal ?? 0)));
  const media = (campo: 'kcal' | 'proteina') => Math.round(comRegistro.reduce((soma, item) => soma + item.totais[campo], 0) / comRegistro.length);

  const escolher = (chave: string) => { setMensagem(''); setParams(chave === hoje ? {} : { dia: chave }, { replace: true }); };
  const mover = (dias: number) => { const novo = diasAntes(fimDaFaixa, -dias); setFimDaFaixa(chaveDoDia(novo) > hoje ? new Date() : novo); };
  const agir = (acao: () => void, ok: string) => {
    try { acao(); setMensagem(ok); } catch (falha) { setMensagem(falha instanceof Error ? falha.message : 'Não foi possível.'); }
  };
  const repetir = (origem: Lancamento[], refeicaoId?: string) => agir(
    () => { useAppStore.getState().repeatFoods(origem.map(item => item.id), { dia: selecionado, refeicaoId, meta }); }, 'Repetido da véspera.');

  return <AppLayout>
    <div className="elemental-system caldeirao caldeirao-tela">
      <nav aria-label="Navegação do Caldeirão"><Link className="ds-elo" to={areaHref('terra', AREA_NUTRICAO)}><ArrowLeft size={16} aria-hidden="true" />Nutrição</Link></nav>
      <header className="ds-topo-guia">
        <h1>Caldeirão</h1>
        <p>O que você comeu, a meta do dia e a despensa.</p>
      </header>

      {apoio && <aside className="caldeirao-aviso" aria-label="Um cuidado">
        Os últimos dias registrados ficaram bem abaixo do que o corpo gasta em repouso. Se isso não é um registro incompleto, vale conversar com um nutricionista ou médico.
      </aside>}

      <section aria-labelledby={`${id}-dias`}>
        <h2 id={`${id}-dias`} className="sr-only">Dias</h2>
        <div className="caldeirao-faixa">
          <button type="button" className="ds-elo" aria-label="Mostrar sete dias anteriores" onClick={() => mover(-7)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <ol>{Array.from({ length: 7 }, (_, i) => diasAntes(fimDaFaixa, 6 - i)).map(data => {
            const chave = chaveDoDia(data), feito = diaRegistrado(lancamentos, refeicoes, chave);
            return <li key={chave}><button type="button" disabled={chave > hoje} aria-pressed={chave === selecionado} onClick={() => escolher(chave)}
              aria-label={`${rotuloDoDia(chave, hoje)}${feito ? ', dia registrado' : ''}`}>
              <small aria-hidden="true">{data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small>
              <b aria-hidden="true">{data.getDate()}</b>
              <i aria-hidden="true" data-feito={feito ? '' : undefined} /></button></li>;
          })}</ol>
          <button type="button" className="ds-elo" aria-label="Mostrar próximos sete dias" disabled={chaveDoDia(fimDaFaixa) >= hoje} onClick={() => mover(7)}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </section>

      <p className="caldeirao-ciclo-linha">
        {ciclo
          ? <button type="button" className="ds-elo" onClick={() => agir(useAppStore.getState().takeCaldeiraoOutOfCycles, 'O Sustento do dia saiu dos Ciclos. Registrar continua funcionando, sem pontos.')}>Tirar dos Ciclos</button>
          : <><button type="button" className="ds-elo" onClick={() => agir(() => { useAppStore.getState().putCaldeiraoInCycles(); }, `O Sustento do dia entrou nos Ciclos. Cada dia registrado soma ${BASE_DO_CALDEIRAO} de Terra.`)}>Colocar nos Ciclos</button>
            <span>Fora dos Ciclos o registro funciona, mas não soma pontos.</span></>}
      </p>

      <section className="ds-moldura caldeirao-resumo" aria-labelledby={`${id}-resumo`}>
        <h2 id={`${id}-resumo`} className="ds-titulo-ornado">{rotuloDoDia(selecionado, hoje)}</h2>
        <PecaCaldeirao totais={totais} meta={meta} dia={selecionado} refeicao={refeicaoDoMomento(refeicoes, agora)} bloqueado={!podeRegistrar}
          onLancar={() => { const alvo = refeicaoDoMomento(refeicoes, new Date()); if (alvo) setAdicionando(alvo); }} />
        {meta && <p className="caldeirao-dica">{quantoFalta(meta.kcal - totais.kcal, 'kcal')}</p>}
        <Recibo totais={totais} meta={meta} semBarras={!meta && Boolean(resultado.semMeta)} />
        {!meta && !resultado.semMeta && <>
          <p className="caldeirao-dica">Para calcular sua meta, falta: {resultado.falta?.join(', ')}.</p>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setCalculando(true)}>Calcular minha meta</button>
        </>}
        {registrado && <p className="caldeirao-dica">Dia registrado.</p>}
        {totais.incompleto && <p className="caldeirao-nota">Alguns lançamentos não têm todos os macros, então a soma deles fica abaixo do real.</p>}
      </section>

      <p className="caldeirao-mensagem" role="status">{mensagem}</p>
      {!podeRegistrar && <p className="caldeirao-dica">Dá para registrar até {DIAS_PARA_TRAS} dias atrás.</p>}

      <section className="ds-moldura caldeirao-refeicoes" aria-labelledby={`${id}-refeicoes`}>
      <h2 id={`${id}-refeicoes`} className="ds-titulo-ornado">Refeições do dia</h2>
      {podeRegistrar && !itens.length && deOntem.length > 0 && <button type="button" className="ds-elo" onClick={() => repetir(deOntem)}>Copiar o dia anterior</button>}
      {grupos.map(refeicao => {
        const daRefeicao = itens.filter(item => refeicao.id ? item.refeicaoId === refeicao.id : !refeicoes.some(r => r.id === item.refeicaoId));
        const comidas = daRefeicao.filter(ehAlimento), pulou = daRefeicao.length > 0 && !comidas.length;
        const anterior = deOntem.filter(item => item.refeicaoId === refeicao.id);
        const soma = somar(comidas);
        return <section key={refeicao.id || 'outros'} className="caldeirao-bloco" aria-label={refeicao.nome}>
          <header className="caldeirao-refeicao">
            <h3>{refeicao.nome}</h3>
            {podeRegistrar && refeicao.id && <button type="button" className="caldeirao-mais" aria-label={`Adicionar em ${refeicao.nome}`} onClick={() => setAdicionando(refeicao)}><Plus size={20} aria-hidden="true" /></button>}
          </header>
          {comidas.length > 0 && <p className="caldeirao-resumo-refeicao">{n(soma.kcal)} kcal · P {n(soma.proteina)} g · C {n(soma.carbo)} g · G {n(soma.gordura)} g</p>}
          {pulou && <p className="caldeirao-resumo-refeicao">Não comi
            {podeRegistrar && <button type="button" className="ds-elo" onClick={() => agir(() => daRefeicao.forEach(item => useAppStore.getState().removeFoodEntry(item.id)), 'Marcação desfeita.')}>Desfazer</button>}</p>}
          {comidas.length > 0 && <ul className="caldeirao-itens">{daRefeicao.map(item => <li key={item.id}>
            <span>{item.nome}<small>{[quantoFoi(item), item.origem === 'nao_comi' ? '' : `${n(item.kcal)} kcal`].filter(Boolean).join(' · ')}</small></span>
            <button type="button" className="ds-elo" aria-label={`Apagar ${item.nome}`} onClick={() => agir(() => useAppStore.getState().removeFoodEntry(item.id), 'Lançamento apagado.')}><Trash2 size={16} aria-hidden="true" /></button>
          </li>)}</ul>}
          {comidas.length > 1 && <SalvarRefeicao nome={refeicao.nome} ids={comidas.map(item => item.id)} aoSalvar={setMensagem} />}
          {podeRegistrar && refeicao.id && !daRefeicao.length && <>
            <p className="caldeirao-resumo-refeicao">Nada ainda{refeicao.principal ? ' · conta para o dia registrado' : ''}</p>
            <div className="caldeirao-acoes">
              <button type="button" className="ds-elo" onClick={() => agir(() => useAppStore.getState().skipMeal({ dia: selecionado, refeicaoId: refeicao.id, meta }), `${refeicao.nome}: marcado “não comi”.`)}>Não comi</button>
              {anterior.length > 0 && <button type="button" className="ds-elo" onClick={() => repetir(anterior, refeicao.id)}>Repetir da véspera</button>}
            </div></>}
          {!podeRegistrar && !daRefeicao.length && <p className="caldeirao-resumo-refeicao">Nada ainda</p>}
        </section>;
      })}
      </section>

      <section className="ds-moldura" aria-labelledby={`${id}-semana`}>
        <h2 id={`${id}-semana`} className="ds-titulo-ornado">Semana</h2>
        <ol className="caldeirao-semana">{semana.map(item => <li key={item.dia}
          aria-label={`${rotuloDoDia(item.dia, hoje)}: ${item.tem ? `${n(item.totais.kcal)} kcal, ${n(item.totais.proteina)} g de proteína` : 'sem registro'}${item.meta ? `, meta ${n(item.meta.kcal)} kcal` : ''}`}>
          <span aria-hidden="true"><i style={{ blockSize: `${item.totais.kcal / teto * 100}%` }} />{item.meta && <u style={{ insetBlockEnd: `${item.meta.kcal / teto * 100}%` }} />}</span>
          <small aria-hidden="true">{dataDaChave(item.dia).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small>
        </li>)}</ol>
        <p className="caldeirao-dica">{comRegistro.length ? `Média dos dias com registro: ${n(media('kcal'))} kcal e ${n(media('proteina'))} g de proteína.` : 'Sem registros nos últimos 7 dias.'}{metaAtual ? ' A linha é a meta.' : ''}</p>
      </section>

      <section className="ds-moldura caldeirao-consultas" aria-labelledby={`${id}-consultas`}>
        <h2 id={`${id}-consultas`} className="ds-titulo-ornado">Mais do Caldeirão</h2>
      <details className="ds-dobra" ref={dobraDaCasa} open={verCasa || undefined}>
        <summary>Em casa{daCasa && <span className="casa-conta">{daCasa}</span>}</summary>
        <EmCasa />
      </details>

      <details className="ds-dobra">
        <summary>Mês</summary>
        <Mes lancamentos={lancamentos} refeicoes={refeicoes} aoEscolher={dia => { setFimDaFaixa(dataDaChave(dia)); escolher(dia); window.scrollTo({ top: 0 }); }} />
      </details>

      <details className="ds-dobra">
        <summary>Padrões</summary>
        <Padroes lancamentos={lancamentos} refeicoes={refeicoes} />
      </details>

      <details className="ds-dobra">
        <summary>Corpo e metas</summary>
        <CorpoEMetas key={versaoDoPerfil} aoCalcular={() => setCalculando(true)} />
      </details>

      <details className="ds-dobra">
        <summary>Despensa e receitas</summary>
        {editando
          ? <><button type="button" className="ds-elo" onClick={() => setEditando(null)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>
            {editando === 'receita' || (typeof editando === 'object' && editando.receita)
              ? <FormularioDeReceita editando={editando === 'receita' ? undefined : editando as Alimento} aoSalvar={() => setEditando(null)} />
              : <FormularioDeAlimento editando={editando === 'novo' ? undefined : editando as Alimento} aoSalvar={() => setEditando(null)} />}</>
          : <>
            <ul className="caldeirao-itens caldeirao-despensa">{despensa.map(item => <li key={item.id} data-arquivado={item.arquivado ? '' : undefined}>
              <span>{item.nome}<small>{n(item.kcal)} kcal por 100 {item.base}{item.receita ? ' · receita' : ''}{item.arquivado ? ' · arquivado' : ''}</small></span>
              {!item.arquivado && (item.receita
                ? <button type="button" className="ds-elo" aria-label={`Pôr os ingredientes de ${item.nome} na lista`} onClick={() => ingredientesNaLista(item)}>Ingredientes na lista</button>
                : <PorNaLista origem={{ modulo: 'caldeirao', id: item.id }} nome={item.nome} />)}
              <button type="button" className="ds-elo" onClick={() => setEditando(item)}>Editar</button>
              <button type="button" className="ds-elo" onClick={() => useAppStore.getState().setPantryFoodArchived(item.id, !item.arquivado)}>{item.arquivado ? 'Voltar' : 'Arquivar'}</button>
            </li>)}</ul>
            <p className="liceu-nota" role="status">{avisoDaLista}</p>
            {!despensa.length && <div className="ds-convite"><span className="ds-convite-medalhao" aria-hidden="true"><Package size={22} /></span>
              <p>Cadastre uma vez pelo rótulo e depois é só reusar.</p>
              <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo alimento</button></div>}
            <div className="caldeirao-acoes">
              <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo alimento</button>
              <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando('receita')}><Plus size={16} aria-hidden="true" />Nova receita</button>
            </div>
          </>}
      </details>

      <details className="ds-dobra">
        <summary>Refeições</summary>
        <EditarRefeicoes key={refeicoes.map(item => item.id).join()} refeicoes={refeicoes} />
      </details>
      </section>

      {(lancamentos.length > 0 || despensa.length > 0) && <section className="ds-moldura" aria-labelledby={`${id}-dados`}>
        <h2 id={`${id}-dados`} className="ds-titulo-ornado">Seus dados</h2>
        <Exportar lancamentos={lancamentos} refeicoes={refeicoes} />
        <button type="button" className="ds-elo" onClick={() => setApagarTudo(true)}><Trash2 size={16} aria-hidden="true" />Apagar tudo do Caldeirão</button>
      </section>}
      <footer className="caldeirao-notas">
        <p className="caldeirao-nota">O Caldeirão organiza o que você registra e calcula estimativas. Não é dieta nem orientação de nutricionista.</p>
      </footer>
    </div>

    {calculando && <FolhaDaMeta aoFechar={(ok, salvou) => { setCalculando(false); if (salvou) setVersaoDoPerfil(v => v + 1); if (ok) setMensagem(ok); }} />}
    {adicionando && <Adicionar refeicao={adicionando} dia={selecionado} meta={meta} aoFechar={ok => { setAdicionando(null); if (ok) setMensagem(ok); }} />}

    <AlertDialog open={apagarTudo} onOpenChange={setApagarTudo}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar tudo do Caldeirão?</AlertDialogTitle>
          <AlertDialogDescription>Lançamentos, despensa, o que está em casa e o perfil de meta saem deste aparelho e da sua conta, e os pontos dos dias registrados saem junto. As medidas do corpo ficam no Treino. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => { useAppStore.getState().removeAllFood(); setMensagem('Tudo apagado.'); }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

export default Caldeirao;
