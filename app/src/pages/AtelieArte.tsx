import { useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { JanelaDaArte } from '@/components/atelie/JanelaDaArte';
import { Caderno } from '@/components/atelie/Caderno';
import { Evolucao, useDescartarFotosDoAtelie } from '@/components/atelie/Evolucao';
import { Ferramentas } from '@/components/atelie/Ferramentas';
import { Galeria } from '@/components/atelie/Galeria';
import { useNaTela } from '@/components/foco/na-tela';
import { FolhaDaSessao } from '@/components/atelie/FolhaDaSessao';
import { MedalhaoDaMusa, MusaInteira, fraseDaMusa } from '@/components/atelie/Musas';
import { PalcoDaArte } from '@/components/atelie/PalcoDaArte';
import { PlanoDeEnsino, ParaRevisarNoAtelie, ProximoDoPlano } from '@/components/atelie/PlanoDeEnsino';
import { Ritmo } from '@/components/atelie/Ritmo';
import { SessaoAberta } from '@/components/atelie/SessaoAberta';
import { esquecerRelogios, useRelogios } from '@/components/atelie/relogio';
import { chaveDoRelogio } from '@/lib/atelie/relogios';
import { SessoesDoDia, nomeDaSessao } from '@/components/atelie/SessoesDoDia';
import { minutosDaSemana } from '@/components/atelie/CartaoDaArte';
import { dataCurta, tempo } from '@/components/liceu/comum';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { palavrasDe } from '@/lib/atelie/palavras';
import { nivelAtual } from '@/lib/atelie/plano';
import { NIVEIS, SITUACOES_DA_ARTE, midiasDe, obrasDe, proximoEvento, tipoDe, topicosDe } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { useConfirmar } from '@/components/morada/useConfirmar';
import './liceu.css';
import './atelie.css';

/** Cada parte da página da arte numa moldura, com o título ornado. */
function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return <section className="ds-moldura" aria-labelledby={`atelie-${id}`}><h2 id={`atelie-${id}`} className="ds-titulo-ornado">{titulo}</h2>{children}</section>;
}

const ABAS = ['hoje', 'plano', 'repertorio', 'caderno', 'palco', 'evolucao'] as const;
type Aba = typeof ABAS[number];

/**
 * Uma arte (ADR-022): a musa no alto, um botão para começar a sessão e as abas, com as palavras de cada arte (25/12/2026). Hoje traz só
 * o que serve para praticar agora; o histórico fica em Evolução, e as ideias, no caderno.
 */
export function AtelieArte() {
  const { arteId = '' } = useParams();
  const descartar = useDescartarFotosDoAtelie();
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const [editar, setEditar] = useState(false), [aba, setAba] = useState<Aba>('hoje');
  const [pedir, confirmacao] = useConfirmar();
  // A obra escolhida na página dela: para a sessão que vai começar ou para as fotos que vão abrir.
  const [obraDaSessao, setObraDaSessao] = useState(''), [obraDasFotos, setObraDasFotos] = useState(''), [todas, setTodas] = useState(false);
  const navigate = useNavigate(), aberto = useRelogios()[chaveDoRelogio('sessao', arteId)], emAberto = !!aberto && (aberto.desde !== null || aberto.antes > 0);
  // Vindo da barra de foco: abre a sessão (se ela ainda existe) ou leva até as ferramentas. Cada toque tem a sua chave.
  const [params, setParams] = useSearchParams(), { key } = useLocation(), pedido = params.get('andamento'), aAbrir = pedido ? key : null;
  const [sessao, setSessao] = useState(pedido === 'sessao' && emAberto), [vista, setVista] = useState(aAbrir);
  if (aAbrir !== vista) { setVista(aAbrir); if (pedido === 'sessao' && emAberto) setSessao(true); if (pedido === 'blocos') setAba('hoje'); }
  useEffect(() => { if (aAbrir && pedido === 'blocos') document.getElementById('atelie-ferramentas')?.scrollIntoView({ block: 'start' }); }, [aAbrir, pedido]);
  useNaTela(sessao ? chaveDoRelogio('sessao', arteId) : null);
  const fecharSessao = () => { setSessao(false); setObraDaSessao(''); if (!pedido) return; const resto = new URLSearchParams(params); resto.delete('andamento'); setParams(resto, { replace: true, preventScrollReset: true }); };
  const arte = itens.find(item => item.id === arteId && item.kind === 'arte');
  if (!arte || arte.kind !== 'arte') return <Navigate to="/atelie" replace />;
  const info = tipoDe(arte.tipo), palavras = palavrasDe(arte.tipo), obras = obrasDe(itens, arte.id), hoje = dailyDateKey(new Date());
  const anteriores = registros.filter(item => item.paiId === arte.id && item.dia < hoje).sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0);
  const nomeDaAba: Record<Aba, string> = { hoje: 'Hoje', plano: 'Plano', repertorio: palavras.obras, caderno: palavras.caderno, palco: palavras.palco, evolucao: 'Evolução' };
  const tituloDaObra = new Map(obras.map(obra => [obra.id, obra.titulo]));
  const campos = info.campos.filter(campo => arte.campos?.[campo.id]);
  const nivel = nivelAtual(topicosDe(itens, arte.id)), semana = minutosDaSemana(registros, arte.id), proximo = proximoEvento(itens, arte.id, hoje);

  return <AppLayout>
    <div className="elemental-system liceu atelie">
      <nav className="ds-trilha" aria-label="Navegação do Ateliê"><Link className="ds-elo" to="/atelie"><ArrowLeft size={16} aria-hidden="true" />Ateliê</Link></nav>
      <header className="atelie-cabeca">
        {arte.musa ? <MusaInteira musa={arte.musa} /> : <MedalhaoDaMusa musa={undefined} tamanho="grande" />}
        <div>
          <h1>{arte.nome}</h1>
          <p>{[info.nome, SITUACOES_DA_ARTE.find(item => item.id === arte.situacao)?.nome, arte.grupo].filter(Boolean).join(', ')}</p>
          {arte.musa && <p className="atelie-musa">{fraseDaMusa(arte.musa)}</p>}
          <ul className="ds-meta">
            {nivel && <li>{NIVEIS.find(item => item.id === nivel.nivel)?.nome}: {nivel.domino} de {nivel.total}</li>}
            <li>{semana ? `${tempo(semana)} na semana` : 'Nada na semana'}</li>
            {proximo && <li>Próximo: {proximo.titulo}, {dataCurta(proximo.dia)}</li>}
          </ul>
        </div>
      </header>
      <div className="ds-topo-acoes atelie-acoes-da-arte">
        {emAberto ? <SessaoAberta arte={arte} aoVoltar={() => setSessao(true)} /> : <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setSessao(true)}><Play size={16} aria-hidden="true" />Começar sessão</button>}
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditar(true)}><Pencil size={16} aria-hidden="true" />Editar</button>
      </div>

      <Tabs value={aba} onValueChange={valor => { setAba(valor as Aba); setObraDasFotos(''); }}>
        <TabsList className="ds-abas-guia atelie-abas" aria-label={`Partes de ${arte.nome}`}>
          {ABAS.map(id => <TabsTrigger key={id} value={id}>{nomeDaAba[id]}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="hoje" className="atelie-aba">
          <Secao id="sessao" titulo="Hoje"><SessoesDoDia arteId={arte.id} date={new Date()} botao={false} /><Ritmo arte={arte} /></Secao>
          <ProximoDoPlano arte={arte} aoVerPlano={() => setAba('plano')} />
          <ParaRevisarNoAtelie artes={[arte]} />
          <Secao id="ferramentas" titulo="Ferramentas"><Ferramentas arte={arte} /></Secao>
        </TabsContent>

        <TabsContent value="plano" className="atelie-aba"><Secao id="plano" titulo="Plano de ensino"><PlanoDeEnsino arte={arte} /></Secao></TabsContent>

        <TabsContent value="repertorio" className="atelie-aba"><Secao id="repertorio" titulo={palavras.obras}>
          <Galeria arte={arte} aoPraticar={id => { setObraDaSessao(id); setSessao(true); }} aoVerFotos={id => { setObraDasFotos(id); setAba('evolucao'); }} />
        </Secao></TabsContent>

        <TabsContent value="caderno" className="atelie-aba"><Secao id="caderno" titulo="Caderno de ideias"><Caderno arte={arte} /></Secao></TabsContent>

        <TabsContent value="palco" className="atelie-aba"><Secao id="palco" titulo={palavras.palco}><PalcoDaArte arte={arte} /></Secao></TabsContent>

        <TabsContent value="evolucao" className="atelie-aba">
          <Secao id="evolucao" titulo="Evolução"><Evolucao key={obraDasFotos} arte={arte} obraInicial={obraDasFotos} /></Secao>
          {anteriores.length > 0 && <Secao id="recentes" titulo="Sessões anteriores">
            <ul className="liceu-lista" style={{ gap: 0 }}>{(todas ? anteriores : anteriores.slice(0, 10)).map(item => <li key={item.id} className="liceu-linha"><span>{[dataCurta(item.dia), nomeDaSessao(arte, item), tempo(item.minutos), item.obraId && tituloDaObra.get(item.obraId)].filter(Boolean).join(' · ')}</span></li>)}</ul>
            {anteriores.length > 10 && <button type="button" className="ds-elo" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Mostrar só as últimas' : `Ver todas (${anteriores.length})`}</button>}
          </Secao>}
          {(campos.length > 0 || arte.resumoAnterior) && <Secao id="sobre" titulo="Sobre a arte">
            {campos.map(campo => <p key={campo.id} className="liceu-nota"><strong>{campo.rotulo}:</strong> {arte.campos![campo.id]}</p>)}
            {arte.resumoAnterior && <p className="liceu-nota"><strong>Antes do cadastro (não pontua):</strong> {arte.resumoAnterior}</p>}
          </Secao>}
        </TabsContent>
      </Tabs>

      <div className="atelie-rodape">
        <button type="button" className="ds-elo" onClick={() => pedir({
          titulo: `Tirar "${arte.nome}"?`, texto: 'As obras, as fotos e o plano dela saem junto. As sessões já feitas continuam valendo.', acao: 'Tirar do Ateliê',
          aoConfirmar: () => { descartar([...midiasDe(itens, arte.id), ...obras.flatMap(obra => midiasDe(itens, obra.id))]); esquecerRelogios(arte.id); useAppStore.getState().removerArte(arte.id); navigate('/atelie'); },
        })}>Tirar do Ateliê</button>
      </div>
    </div>
    <JanelaDaArte aberta={editar} arte={arte} aoFechar={() => setEditar(false)} aoSalvar={() => setEditar(false)} />
    {sessao && <FolhaDaSessao arte={arte} aberta rodarAoAbrir={!emAberto} obraInicial={obraDaSessao || undefined} aoFechar={fecharSessao} />}
    {confirmacao}
  </AppLayout>;
}

export default AtelieArte;
