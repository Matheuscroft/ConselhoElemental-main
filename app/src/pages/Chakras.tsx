import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { Questionario } from '@/components/chakras/Leitura';
import { PraticaAberta, Praticas } from '@/components/chakras/Praticas';
import { OsSete } from '@/components/chakras/OsSete';
import { Apoio, Historico, HistoricoDePraticas, Mudancas, Sobre } from '@/components/chakras/Paineis';
import { Retrato } from '@/components/chakras/Retrato';
import { VidrosDasRosaceas } from '@/components/chakras/Rosacea';
import { dataPorExtenso } from '@/components/chakras/datas';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import { lerLeiturasDosChakras, type LeituraDosChakras } from '@/lib/chakras/leitura';
import { lerPraticasDosChakras } from '@/lib/chakras/praticas';
import { guardarSessao, lerSessao, type SessaoDePratica } from '@/lib/chakras/sessao';
import { apagarRascunho, lerRascunho } from '@/lib/chakras/rascunho';
import { chaveDoDia } from '@/lib/mare/registros';
import { periodoEm } from '@/lib/metas-do-ceu/periodos';
import { tocarSelo } from '@/lib/audio';
import { useAppStore } from '@/stores/appStore';
import '@/styles/elemental-design-system.css';
import '@/components/chakras/chakras.css';

/** "Sobre" não é uma aba: abre pelo pé da página, e o endereço antigo continua valendo. */
const ABAS = ['agora', 'sete', 'historico'] as const;
type Aba = typeof ABAS[number];

/** Sem o céu calculado, a tela só deixa de convidar. */
const lunacaoDe = (dia: string) => { try { return periodoEm('moon', dia); } catch { return null; } };

/** Chakras (ADR-017, fases 1 e 2): conhecer os sete, fazer a leitura, escolher um foco, praticar e comparar. Só respirar e meditar pagam (ADR-031). */
export default function Chakras() {
  const guardadas = useAppStore(state => state.leiturasDosChakras);
  const dono = useAppStore(state => state.user.id);
  const { guardarLeituraDosChakras, definirFocoDosChakras, apagarLeituraDosChakras, apagarLeiturasDosChakras, apagarPraticaDosChakras } = useAppStore.getState();
  // O que veio da conta é conferido: o que não é uma leitura não aparece, mas também não é apagado.
  const leituras = useMemo(() => lerLeiturasDosChakras(guardadas), [guardadas]);
  const [params, setParams] = useSearchParams();
  const sobre = params.get('aba') === 'sobre';
  const aba = ABAS.find(item => item === params.get('aba')) ?? 'agora';
  const fazendo = params.get('leitura') === 'nova';
  const praticando = chakraPorId(params.get('pratica') ?? '')?.id;
  const praticas = useMemo(() => lerPraticasDosChakras(guardadas), [guardadas]);
  const praticar = (chakra: ChakraId) => setParams({ pratica: chakra });
  const resultadoDe = leituras.findIndex(item => item.id === params.get('resultado'));
  const aberto = params.get('chakra') ?? undefined;
  const [rascunho, setRascunho] = useState(() => !!lerRascunho(dono));

  const [sessao, setSessao] = useState(() => lerSessao(dono));
  const mudarSessao = (nova: SessaoDePratica | null) => { guardarSessao(dono, nova); setSessao(nova); };

  const irPara = (destino: Aba) => setParams(destino === 'agora' ? {} : { aba: destino }, { replace: true });
  const ler = () => { setParams({ leitura: 'nova' }); window.scrollTo({ top: 0 }); };
  const abrirFicha = (chakra: string) => { setParams({ aba: 'sete', chakra }); window.scrollTo({ top: 0 }); };
  const abrirSobre = () => { setParams({ aba: 'sobre' }); window.scrollTo({ top: 0 }); };
  // A luz sobe uma vez só, logo depois de concluir: reabrir o resultado já o encontra aceso.
  const [recemFeita, setRecemFeita] = useState('');

  const concluir = (leitura: LeituraDosChakras) => {
    guardarLeituraDosChakras(leitura);
    setRascunho(false);
    setRecemFeita(leitura.id);
    tocarSelo();
    setParams({ resultado: leitura.id }, { replace: true });
    window.scrollTo({ top: 0 });
  };

  const moldura = (conteudo: React.ReactNode) => <AppLayout><div className="elemental-system chak" data-element="agua"><VidrosDasRosaceas />{conteudo}</div></AppLayout>;

  if (fazendo) return moldura(<Questionario dono={dono} aoConcluir={concluir} aoSair={() => { setRascunho(!!lerRascunho(dono)); irPara('agora'); }} />);

  if (praticando) return moldura(<><Praticas key={praticando} chakra={praticando} sessao={sessao} aoMudar={mudarSessao} aoVoltar={() => irPara('agora')} /><Apoio /></>);

  if (sobre) return moldura(<>
    <button type="button" className="ds-elo chak-voltar" onClick={() => irPara('agora')}><ArrowLeft size={16} aria-hidden="true" />Chakras</button>
    <Sobre />
  </>);

  if (resultadoDe >= 0) {
    const leitura = leituras[resultadoDe], anterior = leituras[resultadoDe + 1];
    return moldura(<>
      <header className="chak-topo">
        <h1>O que suas respostas sugerem</h1>
        <p>{dataPorExtenso(leitura.dia)}. É um retrato das respostas, não uma medida.</p>
      </header>
      <Retrato key={leitura.id} leitura={leitura} acender={recemFeita === leitura.id} aoTrocar={foco => definirFocoDosChakras(leitura.id, foco)} aoPraticar={praticar} aoConhecer={abrirFicha} />
      {anterior && <Mudancas leitura={leitura} anterior={anterior} />}
      {leitura.nota && <p className="chak-nota-lida">{leitura.nota}</p>}
      <div className="chak-pe"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setRecemFeita(''); irPara('agora'); }}>Voltar aos Chakras</button></div>
      <Apoio />
    </>);
  }

  const ultima = leituras[0], hoje = chaveDoDia(new Date()), lunacao = lunacaoDe(hoje);
  const convidar = !!ultima && !!lunacao && ultima.dia < lunacao.inicio;

  const botaoDeLer = <button type="button" className="ds-botao" data-tipo={ultima && !convidar && !rascunho ? 'secundario' : 'primario'} onClick={ler}>{rascunho ? 'Continuar a leitura' : ultima ? 'Fazer outra leitura' : 'Fazer a leitura'}</button>;

  return moldura(<>
    <nav className="chak-barra" aria-label="Navegação dos Chakras"><Link className="ds-elo" to={areaHref('agua', 'area-espiritualidade')}><ArrowLeft size={16} aria-hidden="true" />Espiritualidade</Link><span>Como você tem passado</span></nav>
    <h1 className="sr-only">Chakras</h1>
    <Tabs value={aba} onValueChange={valor => irPara(valor as Aba)}>
      <TabsList className="ds-abas-guia" aria-label="Partes dos Chakras">
        <TabsTrigger value="agora">Agora</TabsTrigger>
        <TabsTrigger value="sete">Os sete</TabsTrigger>
        <TabsTrigger value="historico">Histórico</TabsTrigger>
      </TabsList>

      <TabsContent value="agora">
        {sessao && <PraticaAberta sessao={sessao} aoVoltar={() => praticar(sessao.chakra)} />}
        <Retrato leitura={ultima} comecar={botaoDeLer} aoTrocar={foco => ultima && definirFocoDosChakras(ultima.id, foco)} aoPraticar={praticar} aoConhecer={abrirFicha} />
        <div className="chak-pe">
          {ultima && <p className="chak-nota">{convidar ? 'Há uma lunação nova desde a sua última leitura. Se quiser, é um bom momento para outra.' : `Retrato das suas respostas de ${dataPorExtenso(ultima.dia)}.`}</p>}
          {ultima && botaoDeLer}
          {rascunho && <button type="button" className="ds-elo" onClick={() => { apagarRascunho(dono); setRascunho(false); }}>Descartar o que comecei</button>}
        </div>
      </TabsContent>

      <TabsContent value="sete">
        <OsSete aberto={aberto} aoPraticar={praticar} ultima={leituras[0]} aoAbrir={chakra => setParams({ aba: 'sete', chakra }, { replace: true })} />
      </TabsContent>

      <TabsContent value="historico">
        <Historico leituras={leituras} aoApagar={apagarLeituraDosChakras} aoApagarTodas={apagarLeiturasDosChakras} aoLer={ler} />
        <HistoricoDePraticas praticas={praticas} aoApagar={apagarPraticaDosChakras} aoDesmarcar={id => useAppStore.getState().desmarcarPraticaDosChakras(id)} />
      </TabsContent>
    </Tabs>
    <button type="button" className="ds-elo chak-sobre-elo" onClick={abrirSobre}>Sobre os chakras e esta leitura</button>
  </>);
}
