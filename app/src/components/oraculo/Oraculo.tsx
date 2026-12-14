import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cartaPorId } from '@/lib/oraculo/cartas';
import { emOrdem } from '@/lib/oraculo/diario';
import { abrirLeitura, cartaDoDia, revisitasPendentes, type Leitura, type ModoDaLeitura } from '@/lib/oraculo/leitura';
import type { Acervo, Tiragens } from './acervo';
import { Baralho } from './Baralho';
import { CuidadoDoBaralho } from './CuidadoDoBaralho';
import { FrenteDaCarta, VersoDaCarta } from './Carta';
import { Diario, LinhaDaLeitura } from './Diario';
import { LeituraNaMesa } from './LeituraNaMesa';
import { NovaLeitura } from './NovaLeitura';
import './oraculo.css';

const ABAS = ['ler', 'diario', 'cartas'] as const;
type Aba = typeof ABAS[number];

/** O Oráculo (ADR-014, fase 1): ler, reler e conhecer as cartas. Não dá pontos. `hoje` é o dia local, `YYYY-MM-DD`. */
export function Oraculo({ acervo, hoje }: { acervo: Acervo; hoje: string }) {
  const [params, setParams] = useSearchParams();
  const aba = ABAS.find(item => item === params.get('aba')) ?? 'ler';
  const atual = acervo.leituras.find(leitura => leitura.id === params.get('leitura'));
  const irPara = (destino: Aba) => setParams(destino === 'ler' ? {} : { aba: destino }, { replace: true });
  // Entra no histórico: o "voltar" do celular fecha a leitura em vez de sair do Oráculo.
  const abrir = (id: string) => { setParams({ ...(aba === 'ler' ? {} : { aba }), leitura: id }); window.scrollTo({ top: 0 }); };
  const comecar = (leitura: Leitura) => { acervo.guardar(leitura); abrir(leitura.id); };

  if (atual) return <div className="elemental-system orac">
    <LeituraNaMesa key={atual.id} leitura={atual} hoje={hoje} aoMudar={gesto => acervo.mudar(atual.id, gesto)} aoApagar={() => acervo.apagar(atual.id)} aoFechar={() => irPara(aba)} notas={acervo.notas} />
  </div>;

  return <div className="elemental-system orac">
    <Tabs value={aba} onValueChange={valor => irPara(valor as Aba)}>
      <TabsList className="orac-abas" aria-label="Partes do Oráculo">
        <TabsTrigger value="ler">Ler</TabsTrigger>
        <TabsTrigger value="diario">Diário</TabsTrigger>
        <TabsTrigger value="cartas">Cartas</TabsTrigger>
      </TabsList>
      <TabsContent value="ler"><Ler leituras={acervo.leituras} hoje={hoje} aoAbrir={abrir} aoComecar={comecar} tiragens={{ proprias: acervo.tiragens, salvar: acervo.salvarTiragem, apagar: acervo.apagarTiragem }} /></TabsContent>
      <TabsContent value="diario"><Diario leituras={acervo.leituras} hoje={hoje} aoAbrir={abrir} aoApagarTodas={acervo.apagarTodas} aoComecar={() => irPara('ler')} /></TabsContent>
      <TabsContent value="cartas">
        <Baralho livro={{ leituras: acervo.leituras, notas: acervo.notas, hoje, anotar: acervo.anotarCarta, aoAbrir: abrir }} />
        <CuidadoDoBaralho cuidados={acervo.cuidados} hoje={hoje} aoRegistrar={acervo.registrarCuidado} aoApagar={acervo.apagarCuidado} />
      </TabsContent>
    </Tabs>
    <p className="orac-nota orac-rodape">O tarô aqui é um convite à reflexão: não prevê nada e não dá pontos.</p>
  </div>;
}

function Ler({ leituras, hoje, aoAbrir, aoComecar, tiragens }: { leituras: readonly Leitura[]; hoje: string; aoAbrir: (id: string) => void; aoComecar: (leitura: Leitura) => void; tiragens: Tiragens }) {
  const doDia = cartaDoDia(leituras, hoje), item = doDia?.mesa.find(carta => carta.virada), carta = item && cartaPorId(item.carta);
  const emAndamento = emOrdem(leituras).filter(leitura => leitura.estado === 'aberta' && leitura !== doDia);
  const paraRevisitar = revisitasPendentes(leituras, hoje);
  const tirar = (modo: ModoDaLeitura) => aoComecar(abrirLeitura({ modo, tiragem: 'uma-carta', cartaDoDia: true }, { id: crypto.randomUUID(), dia: hoje, registradaEm: new Date().toISOString() }));
  return <>
    <section className="orac-do-dia" aria-labelledby="orac-do-dia">
      <div className="orac-do-dia-carta">{carta ? <FrenteDaCarta carta={carta} invertida={item.invertida} /> : <VersoDaCarta />}</div>
      <div>
        <h2 id="orac-do-dia">Carta do dia</h2>
        {doDia ? <>
          <p>{carta ? <><strong>{carta.nome}</strong>{item.invertida && ', invertida'}. {carta.palavras.join(', ')}.</> : 'Você começou e ainda não abriu a carta.'}</p>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAbrir(doDia.id)}>{carta ? 'Ler a carta' : 'Continuar'}</button>
        </> : <>
          <p>Uma carta para acompanhar o dia.</p>
          <div className="orac-acoes">
            <button type="button" className="ds-botao" data-tipo="primario" onClick={() => tirar('virtual')}>Tirar a carta</button>
            <button type="button" className="ds-elo" onClick={() => tirar('fisica')}>Já tirei do meu baralho</button>
          </div>
        </>}
      </div>
    </section>

    {paraRevisitar.length > 0 && <section aria-labelledby="orac-revisitar">
      <div className="ds-secao" data-nivel="2"><h2 id="orac-revisitar">Para revisitar</h2></div>
      <p className="orac-nota">{paraRevisitar.length === 1 ? 'Uma leitura que você marcou' : `${paraRevisitar.length} leituras que você marcou`} para olhar de novo. O que fez sentido?</p>
      <ul className="orac-linhas">{paraRevisitar.map(leitura => <LinhaDaLeitura key={leitura.id} leitura={leitura} hoje={hoje} aoAbrir={() => aoAbrir(leitura.id)} />)}</ul>
    </section>}

    {emAndamento.length > 0 && <section aria-labelledby="orac-em-andamento">
      <div className="ds-secao" data-nivel="2"><h2 id="orac-em-andamento">Em andamento</h2></div>
      <ul className="orac-linhas">{emAndamento.map(leitura => <LinhaDaLeitura key={leitura.id} leitura={leitura} hoje={hoje} aoAbrir={() => aoAbrir(leitura.id)} />)}</ul>
    </section>}

    <section aria-labelledby="orac-nova">
      <div className="ds-secao"><h2 id="orac-nova">Nova leitura</h2></div>
      <NovaLeitura hoje={hoje} aoAbrir={aoComecar} tiragens={tiragens} />
    </section>
  </>;
}
