import { useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Moon, PenLine, Plus } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { cartaPorId } from '@/lib/oraculo/cartas';
import { emOrdem } from '@/lib/oraculo/diario';
import { abrirLeitura, cartaDoDia, revisitasPendentes, type Leitura, type ModoDaLeitura } from '@/lib/oraculo/leitura';
import { tiragemDaLuaEm } from '@/lib/oraculo/lua';
import { TIRAGENS, tiragemPorId } from '@/lib/oraculo/tiragens';
import { comoTiragem } from '@/lib/oraculo/tiragens-proprias';
import { grupoValido, responder, resumoDoEstudo } from '@/lib/oraculo/estudo';
import type { Acervo, Tiragens } from './acervo';
import { Baralho } from './Baralho';
import { CuidadoDoBaralho } from './CuidadoDoBaralho';
import { FrenteDaCarta, VersoDaCarta } from './Carta';
import { Cosmos } from './Cosmos';
import { CartasDoCeu } from './CartasDoCeu';
import { Estudo, textoDoResumo } from './Estudo';
import { Diario, LinhaDaLeitura } from './Diario';
import { EditorDeTiragem } from './EditorDeTiragem';
import { LeituraNaMesa } from './LeituraNaMesa';
import { Miniatura } from './Miniatura';
import { OutrasArtes } from './OutrasArtes';
import { NovaLeitura } from './NovaLeitura';
import { MeusBaralhos } from './MeusBaralhos';
import { Velas } from './Velas';
import { apagarFoto, apagarTodasAsFotos } from '@/lib/oraculo/foto-da-mesa';
import './oraculo.css';
import './oraculo-tema.css';

const ABAS = ['ler', 'diario', 'cartas'] as const;
type Aba = typeof ABAS[number];

/** O Oráculo (ADR-014, fase 1): ler, reler e conhecer as cartas. Não dá pontos. `hoje` é o dia local, `YYYY-MM-DD`. */
/** O baralho da última leitura física que disse qual, para a próxima já vir com ele. */
const ultimoBaralho = (leituras: readonly Leitura[]): string | undefined =>
  [...leituras].filter(item => item.modo === 'fisica' && item.baralho).sort((a, b) => b.registradaEm.localeCompare(a.registradaEm))[0]?.baralho?.id;

export function Oraculo({ acervo, hoje }: { acervo: Acervo; hoje: string }) {
  const [params, setParams] = useSearchParams();
  const aba = ABAS.find(item => item === params.get('aba')) ?? 'ler';
  const atual = acervo.leituras.find(leitura => leitura.id === params.get('leitura'));
  const irPara = (destino: Aba) => setParams(destino === 'ler' ? {} : { aba: destino }, { replace: true });
  // Entra no histórico: o "voltar" do celular fecha a leitura em vez de sair do Oráculo.
  const pedida = params.get('tiragem') ?? '', propria = acervo.tiragens.find(item => item.id === pedida);
  const escolhida = propria ? comoTiragem(propria) : tiragemPorId(pedida);
  // O editor também entra no histórico.
  const editando = params.get('editar');
  const editar = (id: string) => { setParams({ editar: id }); window.scrollTo({ top: 0 }); };
  // Da tela da pergunta, a leitura toma o lugar dela no histórico: voltar leva ao começo, não à pergunta já usada.
  const abrir = (id: string) => { setParams({ ...(aba === 'ler' ? {} : { aba }), leitura: id }, { replace: !!escolhida }); window.scrollTo({ top: 0 }); };
  const perguntar = (tiragem: string) => { setParams({ tiragem }); window.scrollTo({ top: 0 }); };
  const comecar = (leitura: Leitura) => { acervo.guardar(leitura); abrir(leitura.id); };

  if (atual) return <div className="elemental-system orac">
    <Cosmos />
    <LeituraNaMesa key={atual.id} leitura={atual} hoje={hoje} aoMudar={gesto => acervo.mudar(atual.id, gesto)} aoApagar={() => { acervo.apagar(atual.id); void apagarFoto(atual.id); }} aoFechar={() => irPara(aba)} notas={acervo.notas} mares={acervo.mares} baralhos={acervo.baralhos} />
  </div>;

  const estudando = params.get('estudo');
  if (estudando !== null) return <div className="elemental-system orac">
    <Cosmos />
    <Estudo estudo={acervo.estudo} hoje={hoje} grupoInicial={grupoValido(estudando) ? estudando : 'todas'}
      aoResponder={(carta, lembrou) => acervo.guardarEstudo(responder(acervo.estudo.find(item => item.carta === carta.id), carta.id, lembrou, hoje, new Date()))}
      aoFechar={() => irPara('cartas')} />
  </div>;

  const arte = params.get('arte');
  if (arte !== null) return <div className="elemental-system orac">
    <Cosmos />
    <button type="button" className="ds-elo orac-voltar" onClick={() => irPara('ler')}><ArrowLeft size={16} aria-hidden="true" /> Voltar</button>
    <OutrasArtes arte={arte} hoje={hoje} consultas={acervo.consultas} aoEscolher={id => setParams({ arte: id }, { replace: true })} aoGuardar={acervo.guardarConsulta} aoApagar={acervo.apagarConsulta} />
  </div>;

  if (editando) {
    const inicial = acervo.tiragens.find(item => item.id === editando);
    return <div className="elemental-system orac">
      <Cosmos />
      <EditorDeTiragem key={editando} inicial={inicial} aoFechar={() => irPara('ler')}
        aoSalvar={nova => { acervo.salvarTiragem(nova); setParams({ tiragem: nova.id }, { replace: true }); window.scrollTo({ top: 0 }); }}
        aoApagar={inicial ? () => { acervo.apagarTiragem(inicial.id); irPara('ler'); } : undefined} />
    </div>;
  }

  if (escolhida) return <div className="elemental-system orac">
    <Cosmos />
    <button type="button" className="ds-elo orac-voltar" onClick={() => irPara('ler')}><ArrowLeft size={16} aria-hidden="true" /> Voltar</button>
    <header className="orac-titulo">
      <h1>Qual é a sua pergunta?</h1>
      <p>{escolhida.nome}. {escolhida.descricao}</p>
    </header>
    <NovaLeitura key={escolhida.id} hoje={hoje} tiragem={escolhida} propria={!!propria} baralhos={acervo.baralhos} ultimo={ultimoBaralho(acervo.leituras)} aoAbrir={comecar} />
  </div>;

  return <div className="elemental-system orac">
    <Cosmos />
    <Tabs value={aba} onValueChange={valor => irPara(valor as Aba)}>
      <TabsList className="ds-abas-guia" aria-label="Partes do Oráculo">
        <TabsTrigger value="ler">Ler</TabsTrigger>
        <TabsTrigger value="diario">Diário</TabsTrigger>
        <TabsTrigger value="cartas">Cartas</TabsTrigger>
      </TabsList>
      <TabsContent value="ler"><Ler leituras={acervo.leituras} hoje={hoje} aoAbrir={abrir} aoComecar={comecar} aoPerguntar={perguntar} aoVerDiario={() => irPara('diario')} tiragens={acervo.tiragens} aoEditar={editar} aoVerArtes={() => { setParams({ arte: 'runas' }); window.scrollTo({ top: 0 }); }} /></TabsContent>
      <TabsContent value="diario"><Diario leituras={acervo.leituras} mares={acervo.mares} baralhos={acervo.baralhos} exportar={{ leituras: acervo.leituras, notas: acervo.notas, tiragens: acervo.tiragens, cuidados: acervo.cuidados, estudo: acervo.estudo, baralhos: acervo.baralhos, consultas: acervo.consultas }} hoje={hoje} aoAbrir={abrir} aoApagarTodas={() => { acervo.apagarTodas(); void apagarTodasAsFotos(); }} aoComecar={() => irPara('ler')} /></TabsContent>
      <TabsContent value="cartas">
        <section className="ds-moldura orac-estudar" aria-label="Estudar as cartas">
          <p><strong>Estudar as cartas</strong> {textoDoResumo(resumoDoEstudo(acervo.estudo, 'todas', hoje), hoje)}</p>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setParams({ estudo: 'todas' }); window.scrollTo({ top: 0 }); }}>Estudar</button>
        </section>
        <CartasDoCeu mapa={acervo.mapa} hoje={hoje} />
        <Baralho livro={{ leituras: acervo.leituras, notas: acervo.notas, hoje, anotar: acervo.anotarCarta, aoAbrir: abrir }} />
        <MeusBaralhos baralhos={acervo.baralhos} leituras={acervo.leituras} aoSalvar={acervo.salvarBaralho} aoApagar={acervo.apagarBaralho} />
        <CuidadoDoBaralho key={acervo.baralhos.filter(item => !item.guardado).map(item => item.id).join()} cuidados={acervo.cuidados} baralhos={acervo.baralhos} hoje={hoje} aoRegistrar={acervo.registrarCuidado} aoApagar={acervo.apagarCuidado} />
      </TabsContent>
    </Tabs>
    <p className="orac-nota orac-rodape">O Oráculo é um convite à reflexão: não prevê nada e não dá pontos.</p>
  </div>;
}

function Ler({ leituras, hoje, aoAbrir, aoComecar, aoPerguntar, aoVerDiario, tiragens, aoEditar, aoVerArtes }: { aoVerArtes: () => void; leituras: readonly Leitura[]; hoje: string; aoAbrir: (id: string) => void; aoComecar: (leitura: Leitura) => void; aoPerguntar: (tiragem: string) => void; aoVerDiario: () => void; tiragens: Tiragens['proprias']; aoEditar: (id: string) => void }) {
  const doDia = cartaDoDia(leituras, hoje), item = doDia?.mesa.find(carta => carta.virada), carta = item && cartaPorId(item.carta);
  const emAndamento = emOrdem(leituras).filter(leitura => leitura.estado === 'aberta' && leitura !== doDia);
  const paraRevisitar = revisitasPendentes(leituras, hoje);
  const tirar = (modo: ModoDaLeitura) => aoComecar(abrirLeitura({ modo, tiragem: 'uma-carta', cartaDoDia: true }, { id: crypto.randomUUID(), dia: hoje, registradaEm: new Date().toISOString() }));
  const modos = useRef<HTMLUListElement>(null), parado = useMotionPreference();
  const [recente, ...outras] = emAndamento;
  const daLua = useMemo(() => tiragemDaLuaEm(new Date()), []);
  return <>
    <section className="orac-entrada" aria-labelledby="orac-entrada">
      <header className="orac-titulo"><h1 id="orac-entrada">Um outro olhar sobre o seu caminho</h1></header>
      <div className="orac-mesa-de-velas">
        <Velas />
        <div className="orac-mesa-cartas" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <span key={i}><VersoDaCarta /></span>)}</div>
      </div>
      <div className="orac-entrada-botoes">
        <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="primario" onClick={() => modos.current?.scrollIntoView({ behavior: parado ? 'auto' : 'smooth', block: 'start' })}>Escolher uma leitura</button></span>
        <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="secundario" onClick={() => doDia ? aoAbrir(doDia.id) : tirar('virtual')}>{doDia ? 'Ver a carta do dia' : 'Tirar a carta do dia'}</button></span>
        {!doDia && <button type="button" className="ds-elo" onClick={() => tirar('fisica')}>Já tirei do meu baralho</button>}
      </div>
    </section>

    {doDia && <section className="orac-do-dia" aria-labelledby="orac-do-dia">
      <div className="orac-do-dia-carta">{carta ? <FrenteDaCarta carta={carta} invertida={item.invertida} /> : <VersoDaCarta />}</div>
      <div>
        <h2 id="orac-do-dia">Carta do dia</h2>
        <p>{carta ? <><strong>{carta.nome}</strong>{item.invertida && ', invertida'}. {carta.palavras.join(', ')}.</> : 'Você começou e ainda não abriu a carta.'}</p>
      </div>
    </section>}

    {paraRevisitar.length > 0 && <section aria-labelledby="orac-revisitar">
      <div className="ds-secao" data-nivel="2"><h2 id="orac-revisitar">Para revisitar</h2></div>
      <p className="orac-nota">{paraRevisitar.length === 1 ? 'Uma leitura que você marcou' : `${paraRevisitar.length} leituras que você marcou`} para olhar de novo. O que fez sentido?</p>
      <ul className="orac-linhas">{paraRevisitar.map(leitura => <LinhaDaLeitura key={leitura.id} leitura={leitura} hoje={hoje} aoAbrir={() => aoAbrir(leitura.id)} />)}</ul>
    </section>}

    {recente && <section className="orac-continuar" aria-labelledby="orac-em-andamento">
      <div className="ds-secao" data-nivel="2"><h2 id="orac-em-andamento">Continuar leitura</h2></div>
      <ul className="orac-linhas"><LinhaDaLeitura leitura={recente} hoje={hoje} aoAbrir={() => aoAbrir(recente.id)} /></ul>
      {outras.length > 0 && <button type="button" className="ds-elo" onClick={aoVerDiario}>{outras.length === 1 ? 'Ver a outra no diário' : `Ver as outras ${outras.length} no diário`}</button>}
    </section>}

    {daLua && <p className="orac-lua-de-hoje">
      <Moon size={16} aria-hidden="true" />
      <span>{daLua === 'lua-nova' ? 'A Lua está nova por estes dias.' : 'A Lua está cheia por estes dias.'}</span>
      <button type="button" className="ds-elo" onClick={() => aoPerguntar(daLua)}>Usar a tiragem {daLua === 'lua-nova' ? 'Lua nova' : 'Lua cheia'}</button>
    </p>}

    <ul ref={modos} className="orac-modos" aria-label="Todas as tiragens">
      {[...TIRAGENS, ...tiragens.map(comoTiragem)].map(opcao => {
        const { posicoes } = opcao.versoes[0], propria = tiragens.some(item => item.id === opcao.id);
        return <li key={opcao.id}>
          <span className="orac-modo-selo" aria-hidden="true"><Miniatura tiragem={opcao.id} posicoes={posicoes} /></span>
          <button type="button" className="orac-modo" onClick={() => aoPerguntar(opcao.id)}>
            <span className="orac-modo-texto"><strong>{opcao.nome}</strong><small>{posicoes.length === 1 ? '1 carta' : `${posicoes.length} cartas`}</small></span>
            <span className="orac-modo-carta" aria-hidden="true"><VersoDaCarta /><Miniatura tiragem={opcao.id} posicoes={posicoes} /></span>
          </button>
          {propria && <button type="button" className="ds-elo" onClick={() => aoEditar(opcao.id)}><PenLine size={16} aria-hidden="true" />Editar “{opcao.nome}”</button>}
        </li>;
      })}
    </ul>
    <div className="orac-entrada-botoes">
      <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="secundario" onClick={() => aoEditar('nova')}><Plus size={16} aria-hidden="true" />Criar uma tiragem</button></span>
    </div>
    <section className="ds-moldura orac-estudar" aria-label="Outras artes">
      <p><strong>Outras artes</strong> Runas, I Ching, números, pêndulo, borra de café e mais.</p>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoVerArtes}>Abrir</button>
    </section>
  </>;
}
