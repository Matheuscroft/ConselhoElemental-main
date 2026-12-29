import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, CloudRain, Droplets, Plus, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diaDoJardim } from '@/lib/jardim/pontos';
import { DIAS_DO_UMIDA, fraseDoRelogio, regaDoDia, relogioDaRega, relogioDoCuidado, umidaAte } from '@/lib/jardim/rega';
import { fotoDaPlanta, vasosDaEstufa } from '@/lib/jardim/retratos';
import { cuidadosDe, idDoFeito, pedeCuidado, plantasDe } from '@/lib/jardim/tipos';
import { diaPorExtenso } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';
import { EstufaViva } from './EstufaViva';

const loja = useAppStore.getState;
const plantas = (quantas: number) => quantas === 1 ? '1 planta' : `${quantas} plantas`;
/** Faz e avisa se não deu: a linha some da lista, então o erro precisa aparecer em outro lugar. */
const fazer = (acao: () => unknown): boolean => { const falha = tentar(acao); if (falha) toast.error(falha); return !falha; };
/** O tempo do regador, antes de a bancada andar para a próxima com sede. */
const ATE_A_PROXIMA = 2300;

function useVasos(hoje: string) {
  const itens = useAppStore(state => state.jardimItens), registros = useAppStore(state => state.jardimRegistros);
  return useMemo(() => vasosDaEstufa(plantasDe(itens), registros, hoje), [itens, registros, hoje]);
}

/** A aba Hoje: a rega do dia, os cuidados que vencem em até uma semana e o que o dia já rendeu. */
export function Hoje({ aoCriar }: { aoCriar: () => void }) {
  const itens = useAppStore(state => state.jardimItens), registros = useAppStore(state => state.jardimRegistros), hoje = dailyDateKey(new Date());
  const { faltam, respondidas } = regaDoDia(itens, registros, hoje), feitos = diaDoJardim(registros, hoje), pontos = feitos.reduce((soma, item) => soma + item.pontos, 0);
  const presentes = new Map(plantasDe(itens).filter(pedeCuidado).map(planta => [planta.id, planta]));
  const cuidados = cuidadosDe(itens).filter(cuidado => presentes.has(cuidado.paiId))
    .map(cuidado => ({ cuidado, planta: presentes.get(cuidado.paiId)!, relogio: relogioDoCuidado(cuidado, registros, hoje), feito: registros.find(item => item.id === idDoFeito(cuidado.id, hoje)) }))
    .filter(({ relogio, feito }) => feito || (relogio.emDias !== null && relogio.emDias <= 7))
    .sort((a, b) => Number(!!a.feito) - Number(!!b.feito) || (a.relogio.emDias ?? 0) - (b.relogio.emDias ?? 0) || a.planta.nome.localeCompare(b.planta.nome, 'pt-BR'));

  const vasos = useVasos(hoje), porId = new Map(plantasDe(itens).map(planta => [planta.id, planta]));
  const [escolhida, setEscolhida] = useState<string | null>(null), [agua, setAgua] = useState<{ n: number; forca: 1 | 2 }>({ n: 0, forca: 1 }), espera = useRef(0), fila = useRef<HTMLDivElement>(null);
  const qual = Math.max(0, vasos.findIndex(vaso => vaso.id === escolhida)), vaso = vasos[qual], planta = vaso && porId.get(vaso.id), resposta = respondidas.find(item => item.planta.id === vaso?.id)?.resposta;
  useEffect(() => () => window.clearTimeout(espera.current), []);
  // O nome da planta escolhida fica à vista na fila, sem mexer na rolagem da página.
  useEffect(() => { const lista = fila.current, nome = lista?.children[qual] as HTMLElement | undefined; if (lista && nome) lista.scrollTo({ left: nome.offsetLeft - (lista.clientWidth - nome.clientWidth) / 2, behavior: 'smooth' }); }, [qual]);
  const escolher = (indice: number) => { window.clearTimeout(espera.current); if (vasos[indice]) setEscolhida(vasos[indice].id); };
  /** Depois da resposta, a bancada anda sozinha para a próxima que pede água. */
  const seguir = (id: string, depois: number) => {
    const daqui = vasos.findIndex(item => item.id === id), proxima = [...vasos.slice(daqui + 1), ...vasos.slice(0, daqui)].find(item => item.sede); setEscolhida(id); window.clearTimeout(espera.current);
    if (proxima) espera.current = window.setTimeout(() => setEscolhida(proxima.id), depois);
  };
  const regar = (id: string) => { if (fazer(() => loja().regarPlantas([id]))) { setAgua(antes => ({ n: antes.n + 1, forca: 1 })); seguir(id, ATE_A_PROXIMA); } };
  const umida = (id: string) => { if (fazer(() => loja().plantaUmida(id))) seguir(id, 900); };
  const regarTodas = () => { window.clearTimeout(espera.current); if (fazer(() => loja().regarTodas())) setAgua(antes => ({ n: antes.n + 1, forca: 2 })); };

  return <>
    {vaso && planta && <section className="est-comeco" aria-labelledby="jardim-rega">
      <EstufaViva vasos={vasos} escolhido={qual} aoEscolher={escolher} aoTocar={() => { if (vaso.sede) regar(vaso.id); }} agua={agua} />
      <div className="est-agora" data-sede={vaso.sede ? '' : undefined}>
        <h2 id="jardim-rega">{planta.nome}</h2>
        <p aria-live="polite">{vaso.vazio ? 'Descansando, sem pedir água' : resposta ? resposta.resposta === 'regada' ? `Regada hoje${resposta.antes ? ', antes do prazo: não soma pontos' : ''}` : `Ainda úmida · volta ${diaPorExtenso(resposta.voltarEm!, hoje)}`
          : <>{vaso.sede && <><strong>Pede água hoje</strong></>}{[planta.lugar, fraseDoRelogio(relogioDaRega(planta, registros, hoje), hoje, 'Regada', umidaAte(planta.id, registros, hoje))].filter(Boolean).join(' · ')}</>}</p>
        <div className="est-acoes">{vaso.vazio ? null : resposta ? <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer: ${planta.nome}`} onClick={() => { window.clearTimeout(espera.current); setEscolhida(planta.id); fazer(() => loja().desfazerRega(planta.id)); }}><Undo2 size={16} aria-hidden="true" />Desfazer</button> : <>
          <button type="button" className="ds-botao" data-tipo={vaso.sede ? 'primario' : 'secundario'} aria-label={`Reguei: ${planta.nome}`} onClick={() => regar(planta.id)}><Droplets size={16} aria-hidden="true" />Reguei</button>
          {vaso.sede && <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ainda úmida: ${planta.nome}`} title={`Volta em ${DIAS_DO_UMIDA} dias`} onClick={() => umida(planta.id)}>Ainda úmida</button>}
        </>}</div>
      </div>
      <div ref={fila} className="est-fila" role="group" aria-label="Escolher a planta">{vasos.map((item, indice) => <button key={item.id} type="button" aria-pressed={indice === qual} onClick={() => escolher(indice)}>
        <span className="est-foto" data-sede={item.sede ? '' : undefined}><img src={fotoDaPlanta(item.tipo)} alt="" width="56" height="56" /></span><span className="est-nome">{porId.get(item.id)?.nome}</span>{item.sede && <span className="sr-only">, pede água hoje</span>}
      </button>)}<button type="button" className="est-nova" onClick={aoCriar}><span className="est-foto"><Plus aria-hidden="true" /></span><span className="est-nome">Nova planta</span></button></div>
      {faltam.length > 1 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={regarTodas}><CloudRain size={16} aria-hidden="true" />Reguei todas ({faltam.length})</button></div>}
    </section>}

    {cuidados.length > 0 && <section className="ds-moldura" aria-labelledby="jardim-cuidados">
      <h2 id="jardim-cuidados" className="ds-titulo-ornado">Outros cuidados</h2>
      <ul className="liceu-lista liceu-fios">{cuidados.map(({ cuidado, planta, relogio, feito }) => <li key={cuidado.id} className="jardim-linha" data-feita={feito ? '' : undefined}>
        <div><strong>{cuidado.titulo}, {planta.nome}</strong><small>{feito ? `Feito hoje${feito.kind === 'feito' && feito.antes ? ', antes do prazo: não soma pontos' : ''}` : fraseDoRelogio(relogio, hoje, 'Feito')}</small></div>
        {feito ? <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer: ${cuidado.titulo}, ${planta.nome}`} onClick={() => fazer(() => loja().desfazerCuidadoDaPlanta(feito.id))}><Undo2 size={16} aria-hidden="true" />Desfazer</button>
          : <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Fiz: ${cuidado.titulo}, ${planta.nome}`} onClick={() => fazer(() => loja().fazerCuidadoDaPlanta(cuidado.id))}><Check size={16} aria-hidden="true" />Fiz</button>}
      </li>)}</ul>
    </section>}

    {pontos > 0 && <p className="est-pontos" role="status">Hoje o jardim rendeu <strong>{pontos} pontos</strong> em Terra: {feitos.filter(item => item.pontos > 0).map(item => `${item.titulo.toLowerCase()}, ${plantas(item.plantas)}`).join('; ')}.</p>}
  </>;
}
