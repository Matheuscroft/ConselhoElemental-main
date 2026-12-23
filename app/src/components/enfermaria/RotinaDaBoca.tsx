/**
 * A rotina da boca (ADR-027). Cada hábito é um ciclo comum: marcar aqui ou nos Ciclos dá no mesmo. A troca da escova usa o
 * registro e o relógio das manutenções do Espelho, mas só aparece aqui (Matheus, 22/12/2026).
 */
import { Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { PorNaLista } from '@/components/listas/PorNaLista';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { aparelhosEmUso } from '@/lib/enfermaria/planos';
import { meioDia, somarDias } from '@/lib/enfermaria/regras';
import { CUIDADOS_DA_BOCA, DIAS_DO_ALINHADOR, INTERVALO_MAXIMO, INTERVALO_MINIMO, META_MAXIMA, cicloDoAlinhador, cicloDoCuidado, cuidadosPara, estaLigado, metaDaBoca, vezesNoDia, relogioDoAlinhador, type CuidadoDaBocaId } from '@/lib/enfermaria/rotina-da-boca';
import { TROCA_DA_ESCOVA, itemDoCatalogo, moraNaBoca } from '@/lib/espelho/catalogo';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import { MAX_DIAS, MIN_DIAS, type Manutencao } from '@/lib/espelho/tipos';
import { NOME_DA_ESCOVA } from '@/lib/listas/origens';
import { useAppStore } from '@/stores/appStore';
import type { Habit } from '@/types';
import { useAbrirJanela, useEnfermaria } from './comum';
import { FiguraDoPlano } from './FiguraDoPlano';
import { Vezes } from './Vezes';

const DIAS_DA_ESCOVA = itemDoCatalogo(TROCA_DA_ESCOVA)!.cadaDias;
const loja = () => useAppStore.getState();
const tentar = (acao: () => void) => { try { acao(); } catch (erro) { toast.error(erro instanceof Error ? erro.message : 'Não deu para guardar.'); } };
const vezesPorDia = (meta: number) => meta === 1 ? '1 vez por dia' : `${meta} vezes por dia`;

function useTrocaDaEscova(): Manutencao | undefined {
  const itens = useAppStore(state => state.espelhoItens);
  const todas = itens.filter((item): item is Manutencao => item.kind === 'manutencao' && moraNaBoca(item));
  return todas.find(item => !item.arquivado) ?? todas[0];
}

/** A troca é um aviso, não algo a cumprir: quando a pessoa decidir comprar, põe a escova na lista de mercado (Matheus, 23/12/2026). */
function LinhaDaEscova({ troca, hoje }: { troca: Manutencao; hoje: string }) {
  const habits = useAppStore(state => state.habits), relogio = relogioDaManutencao(troca, diasDoCiclo(habits, troca.id), hoje);
  return <li className="boca-habito"><span><strong>Trocar a escova</strong><small>{relogio.texto}</small></span>
    {relogio.ultimo === hoje ? <button type="button" className="ds-botao enf-curto" data-tipo="fantasma" onClick={() => tentar(() => loja().desfazerManutencao(troca.id, hoje))}>Desfazer</button>
      : <div className="boca-troca">
        <PorNaLista origem={{ modulo: 'boca', id: troca.id }} nome={NOME_DA_ESCOVA} />
        <button type="button" className="ds-botao enf-curto" data-tipo="secundario" onClick={() => tentar(() => { loja().fazerManutencao(troca.id, hoje); })}>Troquei</button>
      </div>}
  </li>;
}

function LinhaDoAlinhador({ habit, hoje }: { habit: Habit; hoje: string }) {
  const relogio = relogioDoAlinhador(habit, hoje);
  return <li className="boca-habito"><span><strong>Trocar o alinhador</strong><small>{relogio.texto}</small></span>
    {relogio.ultimo === hoje ? <button type="button" className="ds-botao enf-curto" data-tipo="fantasma" onClick={() => tentar(() => loja().trocarAlinhador(false))}>Desfazer</button>
      : <button type="button" className="ds-botao enf-curto" data-tipo="secundario" onClick={() => tentar(() => loja().trocarAlinhador(true))}>Troquei</button>}
  </li>;
}

export function RotinaDaBoca() {
  const { hoje } = useEnfermaria(), habits = useAppStore(state => state.habits), abrir = useAbrirJanela(), troca = useTrocaDaEscova();
  const ligados = CUIDADOS_DA_BOCA.map(cuidado => ({ cuidado, habit: cicloDoCuidado(habits, cuidado.id) })).filter(l => estaLigado(l.habit, hoje)), escova = troca && !troca.arquivado ? troca : undefined, alinhador = cicloDoAlinhador(habits), trocaAlinhador = estaLigado(alinhador, hoje);
  if (!ligados.length && !escova && !trocaAlinhador) return <section className="ds-moldura enf-secao" aria-labelledby="boca-rotina">
    <h2 id="boca-rotina" className="ds-titulo-ornado">Sua rotina</h2>
    <p className="enf-nota enf-vazio-curto">Quer lembrar de cuidar da boca? Escolha os hábitos e quantas vezes por dia.</p>
    <button type="button" className="ds-botao enf-principal" data-tipo="primario" onClick={() => tentar(() => { loja().ligarCuidadoDaBoca('escovar', 3); loja().ligarCuidadoDaBoca('fio', 1); })}>Escovar 3 vezes e passar fio</button>
    <button type="button" className="ds-botao enf-principal" data-tipo="secundario" onClick={() => abrir({ tipo: 'rotina-da-boca' })}>Escolher do meu jeito</button>
  </section>;
  const tudoFeito = ligados.length > 0 && ligados.every(({ habit }) => vezesNoDia(habit!, meioDia(hoje)) >= metaDaBoca(habit!, meioDia(hoje)));
  return <section className="ds-moldura enf-secao" aria-labelledby="boca-rotina">
    <h2 id="boca-rotina" className="ds-titulo-ornado">Hoje</h2>
    <p className="boca-feita" role="status">{tudoFeito && <><FiguraDoPlano plano="saudavel" tamanho={36} />Boca cuidada por hoje.</>}</p>
    <ul className="boca-habitos">
      {ligados.map(({ cuidado, habit }) => <li key={cuidado.id} className="boca-habito"><strong>{cuidado.nome}</strong><Vezes habit={habit!} cuidado={cuidado} dia={meioDia(hoje)} /></li>)}
      {trocaAlinhador && <LinhaDoAlinhador habit={alinhador!} hoje={hoje} />}
      {escova && <LinhaDaEscova troca={escova} hoje={hoje} />}
    </ul>
    <button type="button" className="ds-botao enf-somar" data-tipo="secundario" onClick={() => abrir({ tipo: 'rotina-da-boca' })}><SlidersHorizontal size={16} aria-hidden="true" />Ajustar a rotina</button>
  </section>;
}

export function FormDaRotina({ aoSalvar }: { aoSalvar: () => void }) {
  const { hoje, itens } = useEnfermaria(), habits = useAppStore(state => state.habits), troca = useTrocaDaEscova();
  const [metas, setMetas] = useState(() => Object.fromEntries(CUIDADOS_DA_BOCA.map(c => { const h = cicloDoCuidado(habits, c.id); return [c.id, estaLigado(h, hoje) ? h!.dailyTracking?.target ?? 1 : 0]; })) as Record<CuidadoDaBocaId, number>);
  const [antes] = useState(metas), [escova, setEscova] = useState(Boolean(troca && !troca.arquivado));
  const [cada, setCada] = useState(String(troca?.cadaDias ?? DIAS_DA_ESCOVA)), [ultima, setUltima] = useState(troca?.ultimaVez ?? '');
  // Os do aparelho só aparecem para quem usa um; o que já está na rotina aparece sempre, para dar para tirar.
  const emUso = aparelhosEmUso(itens).map(a => a.aparelho), cabem = cuidadosPara(emUso), cuidados = CUIDADOS_DA_BOCA.filter(c => cabem.includes(c) || antes[c.id] > 0);
  const ciclo = cicloDoAlinhador(habits), [trocaLigada] = useState(() => estaLigado(ciclo, hoje)), nuncaTrocou = !ciclo?.completions?.length;
  const [alinhador, setAlinhador] = useState(trocaLigada), [cadaAlinhador, setCadaAlinhador] = useState(String(ciclo?.recurrenceConfig?.everyDays ?? DIAS_DO_ALINHADOR));
  const [proxima, setProxima] = useState(() => { const dia = ciclo?.recurrenceConfig?.anchor; return dia && dia >= hoje ? dia : somarDias(hoje, DIAS_DO_ALINHADOR); });
  const salvar = () => tentar(() => {
    // Confere antes de mexer em qualquer coisa: um intervalo ruim não deixa a rotina pela metade.
    if (escova && !(Number.isInteger(Number(cada)) && Number(cada) >= MIN_DIAS && Number(cada) <= MAX_DIAS)) throw new Error(`A troca da escova vai de ${MIN_DIAS} a ${MAX_DIAS} dias.`);
    // A do alinhador confere o intervalo dela e, com um ruim, para aqui.
    if (alinhador) loja().ligarTrocaDoAlinhador(Number(cadaAlinhador), nuncaTrocou ? proxima || undefined : undefined);
    else if (trocaLigada) loja().desligarTrocaDoAlinhador();
    for (const { id } of CUIDADOS_DA_BOCA) if (metas[id] !== antes[id]) { if (metas[id]) loja().ligarCuidadoDaBoca(id, metas[id]); else loja().desligarCuidadoDaBoca(id); }
    if (troca && escova === Boolean(troca.arquivado)) loja().arquivarManutencao(troca.id, !escova);
    if (escova) {
      const { id, titulo, subarea, quem, tipo } = troca ?? loja().addManutencaoDoCatalogo(TROCA_DA_ESCOVA);
      loja().updateManutencao(id, { titulo, subarea, quem, tipo, cadaDias: Number(cada), ultimaVez: ultima || null });
    }
    aoSalvar();
  });
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    <ul className="boca-habitos">
      {cuidados.map(c => { const meta = metas[c.id], mudar = (valor: number) => setMetas({ ...metas, [c.id]: valor }); return <li key={c.id} className="boca-ajuste">
        <label className="enf-marcar"><input type="checkbox" checked={meta > 0} onChange={e => mudar(e.target.checked ? c.sugestao : 0)} /><span><strong>{c.nome}</strong><small>{c.explica}</small></span></label>
        {meta > 0 && <div className="boca-passo" role="group" aria-label={`${c.nome}: quantas vezes por dia`}>
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" disabled={meta <= 1} aria-label="Menos uma vez" onClick={() => mudar(meta - 1)}><Minus size={18} aria-hidden="true" /></button>
          <output>{vezesPorDia(meta)}</output>
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" disabled={meta >= META_MAXIMA} aria-label="Mais uma vez" onClick={() => mudar(meta + 1)}><Plus size={18} aria-hidden="true" /></button>
        </div>}
      </li>; })}
      {(emUso.includes('alinhador') || trocaLigada) && <li className="boca-ajuste"><label className="enf-marcar"><input type="checkbox" checked={alinhador} onChange={e => setAlinhador(e.target.checked)} /><span><strong>Trocar o alinhador</strong><small>Conta os dias desde a última troca.</small></span></label>
        {alinhador && <div className="enf-duas boca-escova">
          <label className="ds-campo"><span>A cada quantos dias</span><input type="number" inputMode="numeric" min={INTERVALO_MINIMO} max={INTERVALO_MAXIMO} value={cadaAlinhador} onChange={e => setCadaAlinhador(e.target.value)} /></label>
          {nuncaTrocou && <label className="ds-campo"><span>Próxima troca</span><CampoDeData rotulo="Próxima troca" min={hoje} required value={proxima} onChange={setProxima} /></label>}
        </div>}</li>}
      <li className="boca-ajuste"><label className="enf-marcar"><input type="checkbox" checked={escova} onChange={e => setEscova(e.target.checked)} /><span><strong>Trocar a escova</strong><small>Conta os dias desde a última troca.</small></span></label>
        {escova && <div className="enf-duas boca-escova">
          <label className="ds-campo"><span>A cada quantos dias</span><input type="number" inputMode="numeric" min={MIN_DIAS} max={MAX_DIAS} value={cada} onChange={e => setCada(e.target.value)} /></label>
          <label className="ds-campo"><span>Última troca</span><CampoDeData rotulo="Última troca" max={hoje} vazio="Não sei" value={ultima} onChange={setUltima} /></label>
        </div>}</li>
    </ul>
    <p className="enf-nota" data-pontos>Cada hábito vira um ciclo. Marque aqui ou nos Ciclos: ele conclui quando você chega à sua meta do dia, e vale pontos como qualquer ciclo, uma vez no dia.</p>
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar a rotina</button>
  </form>;
}
