import { useEffect, useRef, useState } from 'react';
import { Square } from 'lucide-react';
import { relogio } from '@/components/atelie/relogio';
import { PalcoDoTempo } from '@/components/foco/PalcoDoTempo';
import { useGiro } from '@/components/foco/PecaViva';
import { useNaTela } from '@/components/foco/na-tela';
import type { Cronometro } from '@/lib/arcadia/cronometro';
import { lugarDaSubarea } from '@/lib/arcadia/lugares';
import { limiteEmTexto, usoDoTeto, usoEmTexto } from '@/lib/arcadia/teto';
import { filaDe, nomeDaSubarea, tetosDe } from '@/lib/arcadia/tipos';
import { alturaDoVoo, faixaDoVoo } from '@/lib/arcadia/voo';
import { useAppStore } from '@/stores/appStore';
import { Altimetro } from './Altimetro';
import { BalaoVivo } from './BalaoVivo';
import { Corda } from './Corda';
import { continuarCronometro, largarCronometro, pausarCronometro, useSegundos } from './cronometro';
import type { Abrir } from './janela';
import './balao.css';

const horaDeAgora = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

/** O cronômetro que está correndo, no lugar da ilha: o balão que saiu dela e sobe com o tempo. Parar pausa e abre o registro já com o tempo. */
export function EmAndamento({ cronometro, abrir }: { cronometro: Cronometro; abrir: Abrir }) {
  const itens = useAppStore(state => state.arcadiaItens), registros = useAppStore(state => state.arcadiaRegistros), palco = useRef<HTMLDivElement>(null), quadro = useRef<HTMLElement>(null);
  const segundos = useSegundos(cronometro), correndo = cronometro.pausadoEm === undefined, lugar = lugarDaSubarea(cronometro.subarea), faixa = faixaDoVoo(segundos);
  const nome = filaDe(itens).find(item => item.id === cronometro.filaId)?.titulo ?? nomeDaSubarea(cronometro.subarea);
  const teto = tetosDe(itens).find(item => item.subarea === cronometro.subarea && item.por === 'minutos');
  const uso = teto ? usoDoTeto(teto, registros, cronometro.dia) + Math.floor(segundos / 60) : 0, passou = !!teto && uso > teto.limite;
  const [hora, setHora] = useState(horaDeAgora), [acabouDeSair] = useState(segundos <= 4), [rajada, setRajada] = useState({ n: 0, forca: 1 }), [visto, setVisto] = useState({ minuto: Math.floor(segundos / 60), faixa: faixa.de });
  useEffect(() => { const passo = setInterval(() => setHora(horaDeAgora()), 5 * 60_000); return () => clearInterval(passo); }, []);
  // Acabou de sair: a página vai até o balão.
  useEffect(() => { if (acabouDeSair) quadro.current?.scrollIntoView({ block: 'start' }); }, [acabouDeSair]);
  useNaTela('arcadia');
  const soprar = (forca: number) => setRajada(antes => ({ n: antes.n + 1, forca }));
  // A cada minuto o fogo sopra; ao chegar a uma nova altura, saem faíscas.
  const minuto = Math.floor(segundos / 60);
  if (minuto !== visto.minuto || faixa.de !== visto.faixa) { setVisto({ minuto, faixa: faixa.de }); if (minuto > visto.minuto) soprar(faixa.de > visto.faixa ? 1 : .8); }
  const { giro, maos } = useGiro(() => soprar(1));
  const parar = () => { pausarCronometro(); abrir({ tipo: 'parar', cronometro }); };
  const descartar = () => segundos < 60 ? largarCronometro() : abrir({
    tipo: 'confirmar', titulo: 'Descartar este tempo?', texto: `${relogio(segundos)} de cronômetro se perdem, e nada é registrado.`, rotulo: 'Descartar', aoConfirmar: largarCronometro,
  });
  return <section ref={quadro} className="ds-moldura arcadia-secao arc-voo" aria-labelledby="arcadia-cronometro">
    <PalcoDoTempo embutido palco={palco} nomeDaPeca="o balão" coisa="o tempo" maos={maos} segundos={segundos} legenda={<span key={correndo ? faixa.de : 'pausa'} className="arc-faixa">{correndo ? faixa.nome : 'Em pausa'}</span>} correndo={correndo} comecou aoAlternar={correndo ? pausarCronometro : continuarCronometro} telaAcesa={false}
      titulo={<><h2 id="arcadia-cronometro" className="arc-voo-nome">{nome}</h2><Altimetro segundos={segundos} /></>}>
      <BalaoVivo elemento="agua" fracao={alturaDoVoo(segundos)} forca={teto ? Math.max(.01, uso / teto.limite) : 0} correndo={correndo} cumprido={passou} palco={palco} giro={giro} rajada={rajada} entraVirando={acabouDeSair} hora={hora} objeto={lugar.id} />
    </PalcoDoTempo>
    <p className="sr-only" role="status">{passou && 'Passou do seu limite de hoje.'}</p>
    {teto && <div className="arc-uso"><Corda uso={uso} limite={teto.limite} por="minutos" /><p className="arcadia-nota">{passou ? `Passou do seu limite de ${limiteEmTexto(teto)}` : usoEmTexto(teto, uso)}</p></div>}
    <button type="button" className="ds-botao arcadia-principal" data-tipo="primario" onClick={parar}><Square size={14} fill="currentColor" aria-hidden="true" />Parar e registrar</button>
    <div className="arcadia-rodape">
      <button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'registrar' })}>Registrar outro momento</button>
      <button type="button" className="ds-elo" onClick={descartar}>Descartar</button>
    </div>
  </section>;
}
