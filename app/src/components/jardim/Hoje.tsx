import { Check, Droplets, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diaDoJardim } from '@/lib/jardim/pontos';
import { DIAS_DO_UMIDA, fraseDoRelogio, regaDoDia, relogioDoCuidado } from '@/lib/jardim/rega';
import { cuidadosDe, idDoFeito, plantasDe } from '@/lib/jardim/tipos';
import { diaPorExtenso } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';

const loja = useAppStore.getState;
const plantas = (quantas: number) => quantas === 1 ? '1 planta' : `${quantas} plantas`;
/** Faz e avisa se não deu: a linha some da lista, então o erro precisa aparecer em outro lugar. */
const fazer = (acao: () => unknown) => { const falha = tentar(acao); if (falha) toast.error(falha); };

/** A aba Hoje: a rega do dia, os cuidados que vencem em até uma semana e o que o dia já rendeu. */
export function Hoje() {
  const itens = useAppStore(state => state.jardimItens), registros = useAppStore(state => state.jardimRegistros), hoje = dailyDateKey(new Date());
  const { faltam, respondidas } = regaDoDia(itens, registros, hoje), feitos = diaDoJardim(registros, hoje), pontos = feitos.reduce((soma, item) => soma + item.pontos, 0);
  const presentes = new Map(plantasDe(itens).filter(planta => !planta.guardada).map(planta => [planta.id, planta]));
  const cuidados = cuidadosDe(itens).filter(cuidado => presentes.has(cuidado.paiId))
    .map(cuidado => ({ cuidado, planta: presentes.get(cuidado.paiId)!, relogio: relogioDoCuidado(cuidado, registros, hoje), feito: registros.find(item => item.id === idDoFeito(cuidado.id, hoje)) }))
    .filter(({ relogio, feito }) => feito || (relogio.emDias !== null && relogio.emDias <= 7))
    .sort((a, b) => Number(!!a.feito) - Number(!!b.feito) || (a.relogio.emDias ?? 0) - (b.relogio.emDias ?? 0) || a.planta.nome.localeCompare(b.planta.nome, 'pt-BR'));

  return <>
    <section className="ds-moldura" aria-labelledby="jardim-rega">
      <h2 id="jardim-rega" className="ds-titulo-ornado">Rega do dia</h2>
      {faltam.length > 0 ? <ul className="liceu-lista liceu-fios">{faltam.map(({ planta, relogio }) => <li key={planta.id} className="jardim-linha">
        <div><strong>{planta.nome}</strong><small>{[planta.lugar, fraseDoRelogio(relogio, hoje, 'Regada')].filter(Boolean).join(' · ')}</small></div>
        <div className="jardim-respostas">
          <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Reguei: ${planta.nome}`} onClick={() => fazer(() => loja().regarPlantas([planta.id]))}><Droplets size={16} aria-hidden="true" />Reguei</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ainda úmida: ${planta.nome}`} title={`Volta em ${DIAS_DO_UMIDA} dias`} onClick={() => fazer(() => loja().plantaUmida(planta.id))}>Ainda úmida</button>
        </div>
      </li>)}</ul> : <p className="liceu-nota jardim-quieto">{respondidas.length ? 'Todas as plantas de hoje já foram vistas.' : 'Nenhuma planta pede água hoje.'}</p>}
      {faltam.length > 1 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => fazer(() => loja().regarTodas())}>Reguei todas ({faltam.length})</button></div>}
      {respondidas.length > 0 && <ul className="liceu-lista liceu-fios" aria-label="Já vistas hoje">{respondidas.map(({ planta, resposta }) => <li key={planta.id} className="jardim-linha" data-feita="">
        <div><strong>{planta.nome}</strong><small>{resposta!.resposta === 'regada' ? `Regada hoje${resposta!.antes ? ', antes do prazo: não soma pontos' : ''}` : `Ainda úmida · volta ${diaPorExtenso(resposta!.voltarEm!, hoje)}`}</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer: ${planta.nome}`} onClick={() => fazer(() => loja().desfazerRega(planta.id))}><Undo2 size={16} aria-hidden="true" />Desfazer</button>
      </li>)}</ul>}
    </section>

    {cuidados.length > 0 && <section className="ds-moldura" aria-labelledby="jardim-cuidados">
      <h2 id="jardim-cuidados" className="ds-titulo-ornado">Outros cuidados</h2>
      <ul className="liceu-lista liceu-fios">{cuidados.map(({ cuidado, planta, relogio, feito }) => <li key={cuidado.id} className="jardim-linha" data-feita={feito ? '' : undefined}>
        <div><strong>{cuidado.titulo}, {planta.nome}</strong><small>{feito ? `Feito hoje${feito.kind === 'feito' && feito.antes ? ', antes do prazo: não soma pontos' : ''}` : fraseDoRelogio(relogio, hoje, 'Feito')}</small></div>
        {feito ? <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer: ${cuidado.titulo}, ${planta.nome}`} onClick={() => fazer(() => loja().desfazerCuidadoDaPlanta(feito.id))}><Undo2 size={16} aria-hidden="true" />Desfazer</button>
          : <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Fiz: ${cuidado.titulo}, ${planta.nome}`} onClick={() => fazer(() => loja().fazerCuidadoDaPlanta(cuidado.id))}><Check size={16} aria-hidden="true" />Fiz</button>}
      </li>)}</ul>
    </section>}

    {pontos > 0 && <p className="liceu-nota jardim-pontos" role="status">Hoje o jardim rendeu <strong>{pontos} pontos</strong> em Terra: {feitos.filter(item => item.pontos > 0).map(item => `${item.titulo.toLowerCase()}, ${plantas(item.plantas)}`).join('; ')}.</p>}
  </>;
}
