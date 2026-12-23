import { Pause, Play, Square } from 'lucide-react';
import { relogio } from '@/components/atelie/relogio';
import type { Cronometro } from '@/lib/arcadia/cronometro';
import { limiteEmTexto, usoDoTeto, usoEmTexto } from '@/lib/arcadia/teto';
import { filaDe, nomeDaSubarea, tetosDe } from '@/lib/arcadia/tipos';
import { useAppStore } from '@/stores/appStore';
import { continuarCronometro, largarCronometro, pausarCronometro, useSegundos } from './cronometro';
import type { Abrir } from './janela';

/** O cronômetro que está correndo, no alto de qualquer aba da Arcádia. Parar pausa e abre o registro já com o tempo. */
export function EmAndamento({ cronometro, abrir }: { cronometro: Cronometro; abrir: Abrir }) {
  const itens = useAppStore(state => state.arcadiaItens), registros = useAppStore(state => state.arcadiaRegistros);
  const segundos = useSegundos(cronometro), pausado = cronometro.pausadoEm !== undefined;
  const nome = filaDe(itens).find(item => item.id === cronometro.filaId)?.titulo ?? nomeDaSubarea(cronometro.subarea);
  const teto = tetosDe(itens).find(item => item.subarea === cronometro.subarea && item.por === 'minutos');
  const uso = teto ? usoDoTeto(teto, registros, cronometro.dia) + Math.floor(segundos / 60) : 0;
  const parar = () => { pausarCronometro(); abrir({ tipo: 'parar', cronometro }); };
  const descartar = () => segundos < 60 ? largarCronometro() : abrir({
    tipo: 'confirmar', titulo: 'Descartar este tempo?', texto: `${relogio(segundos)} de cronômetro se perdem, e nada é registrado.`, rotulo: 'Descartar', aoConfirmar: largarCronometro,
  });
  return <section className="ds-moldura arcadia-secao arcadia-cronometro" aria-labelledby="arcadia-cronometro">
    <h2 id="arcadia-cronometro" className="ds-titulo-ornado">{pausado ? 'Em pausa' : 'Em andamento'}</h2>
    <p className="arcadia-centro">{nome}</p>
    <p className="arcadia-relogio" role="timer" data-pausado={pausado || undefined}>{relogio(segundos)}</p>
    {teto && <p className="arcadia-nota arcadia-centro">{uso > teto.limite ? `Passou do seu limite de ${limiteEmTexto(teto)}` : usoEmTexto(teto, uso)}</p>}
    <div className="arcadia-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={pausado ? continuarCronometro : pausarCronometro}>
        {pausado ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}{pausado ? 'Continuar' : 'Pausar'}</button>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={parar}><Square size={16} aria-hidden="true" />Parar</button>
    </div>
    <button type="button" className="ds-elo arcadia-descartar" onClick={descartar}>Descartar</button>
  </section>;
}
