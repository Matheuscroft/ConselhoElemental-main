import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { Figura } from '@/components/chakras/Figura';
import { Questionario } from '@/components/chakras/Leitura';
import { Praticas } from '@/components/chakras/Praticas';
import { Apoio, Foco, Historico, HistoricoDePraticas, OsSete, Resultado, Sobre, dataPorExtenso } from '@/components/chakras/Paineis';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import { lerLeiturasDosChakras, type LeituraDosChakras } from '@/lib/chakras/leitura';
import { lerPraticasDosChakras } from '@/lib/chakras/praticas';
import { apagarRascunho, lerRascunho } from '@/lib/chakras/rascunho';
import { chaveDoDia } from '@/lib/mare/registros';
import { periodoEm } from '@/lib/metas-do-ceu/periodos';
import { useAppStore } from '@/stores/appStore';
import '@/styles/elemental-design-system.css';
import '@/components/chakras/chakras.css';

const ABAS = ['agora', 'sete', 'historico', 'sobre'] as const;
type Aba = typeof ABAS[number];

/** Sem o céu calculado, a tela só deixa de convidar. */
const lunacaoDe = (dia: string) => { try { return periodoEm('moon', dia); } catch { return null; } };

/** Chakras (ADR-017, fases 1 e 2): conhecer os sete, fazer a leitura, escolher um foco, praticar e comparar. Não dá pontos. */
export default function Chakras() {
  const guardadas = useAppStore(state => state.leiturasDosChakras);
  const dono = useAppStore(state => state.user.id);
  const { guardarLeituraDosChakras, definirFocoDosChakras, apagarLeituraDosChakras, apagarLeiturasDosChakras, apagarPraticaDosChakras } = useAppStore.getState();
  // O que veio da conta é conferido: o que não é uma leitura não aparece, mas também não é apagado.
  const leituras = useMemo(() => lerLeiturasDosChakras(guardadas), [guardadas]);
  const [params, setParams] = useSearchParams();
  const aba = ABAS.find(item => item === params.get('aba')) ?? 'agora';
  const fazendo = params.get('leitura') === 'nova';
  const praticando = chakraPorId(params.get('pratica') ?? '')?.id;
  const praticas = useMemo(() => lerPraticasDosChakras(guardadas), [guardadas]);
  const praticar = (chakra: ChakraId) => setParams({ pratica: chakra });
  const resultadoDe = leituras.findIndex(item => item.id === params.get('resultado'));
  const aberto = params.get('chakra') ?? undefined;
  const [rascunho, setRascunho] = useState(() => !!lerRascunho(dono));

  const irPara = (destino: Aba) => setParams(destino === 'agora' ? {} : { aba: destino }, { replace: true });
  const ler = () => { setParams({ leitura: 'nova' }); window.scrollTo({ top: 0 }); };
  const abrirFicha = (chakra: string) => setParams({ aba: 'sete', chakra });

  useEffect(() => {
    if (aba === 'sete' && aberto) document.getElementById(`chakra-${aberto}`)?.scrollIntoView({ block: 'center' });
  }, [aba, aberto]);

  const concluir = (leitura: LeituraDosChakras) => {
    guardarLeituraDosChakras(leitura);
    setRascunho(false);
    setParams({ resultado: leitura.id }, { replace: true });
    window.scrollTo({ top: 0 });
  };

  const moldura = (conteudo: React.ReactNode) => <AppLayout><div className="elemental-system chak" data-element="agua">{conteudo}</div></AppLayout>;

  if (fazendo) return moldura(<Questionario dono={dono} aoConcluir={concluir} aoSair={() => { setRascunho(!!lerRascunho(dono)); irPara('agora'); }} />);

  if (praticando) return moldura(<><Praticas chakra={praticando} aoVoltar={() => irPara('agora')} /><Apoio /></>);

  if (resultadoDe >= 0) {
    const leitura = leituras[resultadoDe], anterior = leituras[resultadoDe + 1];
    return moldura(<>
      <header className="chak-topo">
        <h1>O que suas respostas sugerem</h1>
        <p>{dataPorExtenso(leitura.dia)}. {anterior ? `Ao lado, o que era na leitura anterior, de ${dataPorExtenso(anterior.dia)}.` : 'É um retrato das respostas, não uma medida.'}</p>
      </header>
      <Resultado leitura={leitura} anterior={anterior} />
      <Foco leitura={leitura} aoTrocar={foco => definirFocoDosChakras(leitura.id, foco)} aoPraticar={praticar} />
      {leitura.nota && <p className="chak-nota-lida">{leitura.nota}</p>}
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => irPara('agora')}>Ver na figura</button>
      <Apoio />
    </>);
  }

  const ultima = leituras[0], hoje = chaveDoDia(new Date()), lunacao = lunacaoDe(hoje);
  const convidar = !!ultima && !!lunacao && ultima.dia < lunacao.inicio;

  return moldura(<>
    <nav aria-label="Navegação dos Chakras"><Link className="ds-elo" to={areaHref('agua', 'area-espiritualidade')}><ArrowLeft size={16} aria-hidden="true" />Espiritualidade</Link></nav>
    <h1 className="chak-h1">Chakras</h1>
    <Tabs value={aba} onValueChange={valor => irPara(valor as Aba)}>
      <TabsList className="chak-abas" aria-label="Partes dos Chakras">
        <TabsTrigger value="agora">Agora</TabsTrigger>
        <TabsTrigger value="sete">Os sete</TabsTrigger>
        <TabsTrigger value="historico">Histórico</TabsTrigger>
        <TabsTrigger value="sobre">Sobre</TabsTrigger>
      </TabsList>

      <TabsContent value="agora">
        <p className="chak-nota">{ultima ? `Retrato das suas respostas de ${dataPorExtenso(ultima.dia)}.` : 'Sete pontos para observar como você tem passado. Toque em um para conhecer, ou responda 21 frases sobre as últimas duas semanas.'}</p>
        <Figura leitura={ultima} aoAbrir={abrirFicha} />
        {ultima && <Foco leitura={ultima} aoTrocar={foco => definirFocoDosChakras(ultima.id, foco)} aoPraticar={praticar} />}
        {convidar && <p className="chak-nota">Há uma lunação nova desde a sua última leitura. Se quiser, é um bom momento para outra.</p>}
        <div className="chak-acoes">
          <button type="button" className="ds-botao" data-tipo={ultima && !convidar && !rascunho ? 'secundario' : 'primario'} onClick={ler}>{rascunho ? 'Continuar a leitura' : 'Fazer a leitura'}</button>
          {rascunho && <button type="button" className="ds-elo" onClick={() => { apagarRascunho(dono); setRascunho(false); }}>Descartar o que comecei</button>}
        </div>
      </TabsContent>

      <TabsContent value="sete">
        <OsSete aberto={aberto} aoPraticar={praticar} ultima={leituras[0]} aoAbrir={chakra => setParams(chakra ? { aba: 'sete', chakra } : { aba: 'sete' }, { replace: true })} />
      </TabsContent>

      <TabsContent value="historico">
        <Historico leituras={leituras} aoApagar={apagarLeituraDosChakras} aoApagarTodas={apagarLeiturasDosChakras} aoLer={ler} />
        <HistoricoDePraticas praticas={praticas} aoApagar={apagarPraticaDosChakras} />
      </TabsContent>

      <TabsContent value="sobre"><Sobre /></TabsContent>
    </Tabs>
  </>);
}
