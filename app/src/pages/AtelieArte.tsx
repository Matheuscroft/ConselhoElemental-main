import { useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { JanelaDaArte } from '@/components/atelie/JanelaDaArte';
import { Evolucao, useDescartarFotosDoAtelie } from '@/components/atelie/Evolucao';
import { Ferramentas } from '@/components/atelie/Ferramentas';
import { useNaTela } from '@/components/foco/na-tela';
import { FolhaDaSessao } from '@/components/atelie/FolhaDaSessao';
import { MedalhaoDaMusa, fraseDaMusa } from '@/components/atelie/Musas';
import { PalcoDaArte } from '@/components/atelie/PalcoDaArte';
import { PlanoDeEnsino, ParaRevisarNoAtelie, ProximoDoPlano } from '@/components/atelie/PlanoDeEnsino';
import { Ritmo } from '@/components/atelie/Ritmo';
import { SessaoAberta } from '@/components/atelie/SessaoAberta';
import { esquecerRelogios, useRelogios } from '@/components/atelie/relogio';
import { chaveDoRelogio } from '@/lib/atelie/relogios';
import { SessoesDoDia, nomeDaSessao } from '@/components/atelie/SessoesDoDia';
import { minutosDaSemana } from '@/components/atelie/CartaoDaArte';
import { dataCurta, tempo, tentar } from '@/components/liceu/comum';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Seletor } from '@/components/ui/Seletor';
import { nivelAtual } from '@/lib/atelie/plano';
import { NIVEIS, SITUACOES_DA_ARTE, SITUACOES_DA_OBRA, ideiasDe, midiasDe, obrasDe, proximoEvento, tipoDe, topicosDe, type SituacaoDaObra } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { useConfirmar } from '@/components/morada/useConfirmar';
import './liceu.css';
import './atelie.css';

/** Cada parte da página da arte numa moldura, com o título ornado. */
function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return <section className="ds-moldura" aria-labelledby={`atelie-${id}`}><h2 id={`atelie-${id}`} className="ds-titulo-ornado">{titulo}</h2>{children}</section>;
}

const ABAS = [['hoje', 'Hoje'], ['plano', 'Plano'], ['repertorio', 'Repertório'], ['palco', 'Palco'], ['evolucao', 'Evolução']] as const;
type Aba = typeof ABAS[number][0];

/**
 * Uma arte (ADR-022, fase 5): a musa no alto, um botão para começar a sessão e as abas Hoje, Plano, Repertório, Palco e
 * Evolução. Hoje junta o ritmo, o próximo do plano, as sessões do dia, as ferramentas e as ideias.
 */
export function AtelieArte() {
  const { arteId = '' } = useParams();
  const descartar = useDescartarFotosDoAtelie();
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const [editar, setEditar] = useState(false), [aba, setAba] = useState<Aba>('hoje');
  const [titulo, setTitulo] = useState(''), [ideia, setIdeia] = useState(''), [erro, setErro] = useState('');
  const [pedir, confirmacao] = useConfirmar();
  const navigate = useNavigate(), aberto = useRelogios()[chaveDoRelogio('sessao', arteId)], emAberto = !!aberto && (aberto.desde !== null || aberto.antes > 0);
  // Vindo da barra de foco: abre a sessão (se ela ainda existe) ou leva até as ferramentas. Cada toque tem a sua chave.
  const [params, setParams] = useSearchParams(), { key } = useLocation(), pedido = params.get('andamento'), aAbrir = pedido ? key : null;
  const [sessao, setSessao] = useState(pedido === 'sessao' && emAberto), [vista, setVista] = useState(aAbrir);
  if (aAbrir !== vista) { setVista(aAbrir); if (pedido === 'sessao' && emAberto) setSessao(true); if (pedido === 'blocos') setAba('hoje'); }
  useEffect(() => { if (aAbrir && pedido === 'blocos') document.getElementById('atelie-ferramentas')?.scrollIntoView({ block: 'start' }); }, [aAbrir, pedido]);
  useNaTela(sessao ? chaveDoRelogio('sessao', arteId) : null);
  const fecharSessao = () => { setSessao(false); if (!pedido) return; const resto = new URLSearchParams(params); resto.delete('andamento'); setParams(resto, { replace: true, preventScrollReset: true }); };
  const arte = itens.find(item => item.id === arteId && item.kind === 'arte');
  if (!arte || arte.kind !== 'arte') return <Navigate to="/atelie" replace />;
  const info = tipoDe(arte.tipo), obras = obrasDe(itens, arte.id), ideias = ideiasDe(itens, arte.id), hoje = dailyDateKey(new Date());
  const recentes = registros.filter(item => item.paiId === arte.id && item.dia < hoje).sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0).slice(0, 10);
  const campos = info.campos.filter(campo => arte.campos?.[campo.id]);
  const nivel = nivelAtual(topicosDe(itens, arte.id)), semana = minutosDaSemana(registros, arte.id), proximo = proximoEvento(itens, arte.id, hoje);

  return <AppLayout>
    <div className="elemental-system liceu atelie">
      <nav className="ds-trilha" aria-label="Navegação do Ateliê"><Link className="ds-elo" to="/atelie"><ArrowLeft size={16} aria-hidden="true" />Ateliê</Link></nav>
      <header className="atelie-cabeca">
        <MedalhaoDaMusa musa={arte.musa} tamanho="grande" />
        <div>
          <h1>{arte.nome}</h1>
          <p>{[info.nome, SITUACOES_DA_ARTE.find(item => item.id === arte.situacao)?.nome, arte.grupo].filter(Boolean).join(', ')}</p>
          {arte.musa && <p className="atelie-musa">{fraseDaMusa(arte.musa)}</p>}
          <ul className="ds-meta">
            {nivel && <li>{NIVEIS.find(item => item.id === nivel.nivel)?.nome}: {nivel.domino} de {nivel.total}</li>}
            <li>{semana ? `${tempo(semana)} na semana` : 'Nada na semana'}</li>
            {proximo && <li>Palco: {proximo.titulo}, {dataCurta(proximo.dia)}</li>}
          </ul>
        </div>
      </header>
      <div className="ds-topo-acoes atelie-acoes-da-arte">
        {emAberto ? <SessaoAberta arte={arte} aoVoltar={() => setSessao(true)} /> : <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setSessao(true)}><Play size={16} aria-hidden="true" />Começar sessão</button>}
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditar(true)}><Pencil size={16} aria-hidden="true" />Editar</button>
      </div>

      <Tabs value={aba} onValueChange={valor => setAba(valor as Aba)}>
        <TabsList className="ds-abas-guia" aria-label={`Partes de ${arte.nome}`}>
          {ABAS.map(([id, nome]) => <TabsTrigger key={id} value={id}>{nome}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="hoje" className="atelie-aba">
          <Secao id="ritmo" titulo="Ritmo"><Ritmo arte={arte} /></Secao>
          <ProximoDoPlano arte={arte} aoVerPlano={() => setAba('plano')} />
          <Secao id="sessao" titulo="Sessões de hoje"><SessoesDoDia arteId={arte.id} date={new Date()} botao={false} /></Secao>
          <ParaRevisarNoAtelie artes={[arte]} />
          <Secao id="ferramentas" titulo="Ferramentas"><Ferramentas arte={arte} /></Secao>
          <Secao id="ideias" titulo="Diário de ideias">
            {ideias.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }}>{ideias.map(item => <li key={item.id} className="liceu-linha">
              <span>{dataCurta(item.dia)} · {item.texto}</span>
              <button type="button" className="ds-elo" aria-label="Apagar ideia" onClick={() => useAppStore.getState().removerIdeia(item.id)}>Apagar</button>
            </li>)}</ul>}
            <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => useAppStore.getState().addIdeia(arte.id, ideia)); setErro(falha); if (!falha) setIdeia(''); }}>
              <label className="ds-campo"><span>Uma ideia rápida (não pontua)</span><textarea value={ideia} onChange={e => setIdeia(e.target.value)} maxLength={2000} rows={2} /></label>
              <button type="submit" className="ds-botao" data-tipo="secundario">Guardar</button>
            </form>
          </Secao>
          {recentes.length > 0 && <Secao id="recentes" titulo="Sessões anteriores">
            <ul className="liceu-lista" style={{ gap: 0 }}>{recentes.map(item => <li key={item.id} className="liceu-linha"><span>{dataCurta(item.dia)} · {nomeDaSessao(arte, item)} · {tempo(item.minutos)}</span></li>)}</ul>
          </Secao>}
          {(campos.length > 0 || arte.resumoAnterior) && <Secao id="sobre" titulo="Sobre a arte">
            {campos.map(campo => <p key={campo.id} className="liceu-nota"><strong>{campo.rotulo}:</strong> {arte.campos![campo.id]}</p>)}
            {arte.resumoAnterior && <p className="liceu-nota"><strong>Antes do cadastro (não pontua):</strong> {arte.resumoAnterior}</p>}
          </Secao>}
        </TabsContent>

        <TabsContent value="plano" className="atelie-aba"><Secao id="plano" titulo="Plano de ensino"><PlanoDeEnsino arte={arte} /></Secao></TabsContent>

        <TabsContent value="repertorio" className="atelie-aba">
          <Secao id="repertorio" titulo="Repertório e obras">
            {obras.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }}>{obras.map(obra => <li key={obra.id} className="liceu-linha">
              <span>{obra.titulo}</span>
              <Seletor rotulo={`Situação de ${obra.titulo}`} value={obra.situacao} onChange={valor => useAppStore.getState().updateObra(obra.id, { titulo: obra.titulo, situacao: valor as SituacaoDaObra, notas: obra.notas, links: obra.links })}
                opcoes={SITUACOES_DA_OBRA.map(item => ({ valor: item.id, rotulo: item.nome }))} />
              <button type="button" className="ds-elo" aria-label={`Tirar ${obra.titulo}`} onClick={() => { descartar(midiasDe(itens, obra.id)); useAppStore.getState().removerObra(obra.id); }}>Tirar</button>
            </li>)}</ul>}
            <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => useAppStore.getState().addObra(arte.id, { titulo })); setErro(falha); if (!falha) setTitulo(''); }}>
              <label className="ds-campo"><span>Nova obra (música, coreografia, cena, desenho, poema)</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={160} /></label>
              <button type="submit" className="ds-botao" data-tipo="secundario">Adicionar</button>
            </form>
          </Secao>
        </TabsContent>

        <TabsContent value="palco" className="atelie-aba"><Secao id="palco" titulo="Palco"><PalcoDaArte arte={arte} /></Secao></TabsContent>

        <TabsContent value="evolucao" className="atelie-aba"><Secao id="evolucao" titulo="Evolução"><Evolucao arte={arte} /></Secao></TabsContent>
      </Tabs>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}

      <div className="atelie-rodape">
        <button type="button" className="ds-elo" onClick={() => pedir({
          titulo: `Tirar "${arte.nome}"?`, texto: 'As obras, as fotos e o plano dela saem junto. As sessões já feitas continuam valendo.', acao: 'Tirar do Ateliê',
          aoConfirmar: () => { descartar([...midiasDe(itens, arte.id), ...obras.flatMap(obra => midiasDe(itens, obra.id))]); esquecerRelogios(arte.id); useAppStore.getState().removerArte(arte.id); navigate('/atelie'); },
        })}>Tirar do Ateliê</button>
      </div>
    </div>
    <JanelaDaArte aberta={editar} arte={arte} aoFechar={() => setEditar(false)} aoSalvar={() => setEditar(false)} />
    {sessao && <FolhaDaSessao arte={arte} aberta rodarAoAbrir={!emAberto} aoFechar={fecharSessao} />}
    {confirmacao}
  </AppLayout>;
}

export default AtelieArte;
