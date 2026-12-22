/**
 * A rotina da boca (ADR-027). Cada hábito é um ciclo comum: marcar aqui ou nos Ciclos dá no mesmo. A troca da escova é o cuidado
 * do Espelho, o mesmo registro, para não haver dois.
 */
import { Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { meioDia } from '@/lib/enfermaria/regras';
import { CUIDADOS_DA_BOCA, META_MAXIMA, cicloDoCuidado, estaLigado, type CuidadoDaBocaId } from '@/lib/enfermaria/rotina-da-boca';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import type { Manutencao } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { useAbrirJanela, useEnfermaria } from './comum';
import { Vezes } from './Vezes';

const TROCA = 'troca-da-escova';
const loja = () => useAppStore.getState();
const tentar = (acao: () => void) => { try { acao(); } catch (erro) { toast.error(erro instanceof Error ? erro.message : 'Não deu para guardar.'); } };
const vezesPorDia = (meta: number) => meta === 1 ? '1 vez por dia' : `${meta} vezes por dia`;

function useTrocaDaEscova(): Manutencao | undefined {
  const itens = useAppStore(state => state.espelhoItens);
  const todas = itens.filter((item): item is Manutencao => item.kind === 'manutencao' && item.tipo === TROCA);
  return todas.find(item => !item.arquivado) ?? todas[0];
}

function LinhaDaEscova({ troca, hoje }: { troca: Manutencao; hoje: string }) {
  const habits = useAppStore(state => state.habits), relogio = relogioDaManutencao(troca, diasDoCiclo(habits, troca.id), hoje);
  return <li className="boca-habito"><span><strong>Trocar a escova</strong><small>{relogio.texto}</small></span>
    {relogio.ultimo === hoje ? <button type="button" className="ds-botao enf-curto" data-tipo="fantasma" onClick={() => tentar(() => loja().desfazerManutencao(troca.id, hoje))}>Desfazer</button>
      : <button type="button" className="ds-botao enf-curto" data-tipo="secundario" onClick={() => tentar(() => { loja().fazerManutencao(troca.id, hoje); })}>Troquei</button>}
  </li>;
}

export function RotinaDaBoca() {
  const { hoje } = useEnfermaria(), habits = useAppStore(state => state.habits), abrir = useAbrirJanela(), troca = useTrocaDaEscova();
  const ligados = CUIDADOS_DA_BOCA.map(cuidado => ({ cuidado, habit: cicloDoCuidado(habits, cuidado.id) })).filter(l => estaLigado(l.habit, hoje)), escova = troca && !troca.arquivado ? troca : undefined;
  if (!ligados.length && !escova) return <section className="ds-moldura enf-secao" aria-labelledby="boca-rotina">
    <h2 id="boca-rotina" className="ds-titulo-ornado">Sua rotina</h2>
    <p className="enf-nota enf-vazio-curto">Quer lembrar de cuidar da boca? Escolha os hábitos e quantas vezes por dia.</p>
    <button type="button" className="ds-botao enf-principal" data-tipo="primario" onClick={() => tentar(() => { loja().ligarCuidadoDaBoca('escovar', 3); loja().ligarCuidadoDaBoca('fio', 1); })}>Escovar 3 vezes e passar fio</button>
    <button type="button" className="ds-botao enf-principal" data-tipo="secundario" onClick={() => abrir({ tipo: 'rotina-da-boca' })}>Escolher do meu jeito</button>
  </section>;
  return <section className="ds-moldura enf-secao" aria-labelledby="boca-rotina">
    <h2 id="boca-rotina" className="ds-titulo-ornado">Hoje</h2>
    <ul className="boca-habitos">
      {ligados.map(({ cuidado, habit }) => <li key={cuidado.id} className="boca-habito"><strong>{cuidado.nome}</strong><Vezes habit={habit!} cuidado={cuidado} dia={meioDia(hoje)} /></li>)}
      {escova && <LinhaDaEscova troca={escova} hoje={hoje} />}
    </ul>
    <button type="button" className="ds-botao enf-somar" data-tipo="secundario" onClick={() => abrir({ tipo: 'rotina-da-boca' })}><SlidersHorizontal size={16} aria-hidden="true" />Ajustar a rotina</button>
  </section>;
}

export function FormDaRotina({ aoSalvar }: { aoSalvar: () => void }) {
  const { hoje } = useEnfermaria(), habits = useAppStore(state => state.habits), troca = useTrocaDaEscova();
  const [metas, setMetas] = useState(() => Object.fromEntries(CUIDADOS_DA_BOCA.map(c => { const h = cicloDoCuidado(habits, c.id); return [c.id, estaLigado(h, hoje) ? h!.dailyTracking?.target ?? 1 : 0]; })) as Record<CuidadoDaBocaId, number>);
  const [antes] = useState(metas), [escova, setEscova] = useState(Boolean(troca && !troca.arquivado));
  const salvar = () => tentar(() => {
    for (const { id } of CUIDADOS_DA_BOCA) if (metas[id] !== antes[id]) { if (metas[id]) loja().ligarCuidadoDaBoca(id, metas[id]); else loja().desligarCuidadoDaBoca(id); }
    if (escova && !troca) loja().addManutencaoDoCatalogo(TROCA);
    else if (troca && escova === Boolean(troca.arquivado)) loja().arquivarManutencao(troca.id, !escova);
    aoSalvar();
  });
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    <ul className="boca-habitos">
      {CUIDADOS_DA_BOCA.map(c => { const meta = metas[c.id], mudar = (valor: number) => setMetas({ ...metas, [c.id]: valor }); return <li key={c.id} className="boca-ajuste">
        <label className="enf-marcar"><input type="checkbox" checked={meta > 0} onChange={e => mudar(e.target.checked ? c.sugestao : 0)} /><span><strong>{c.nome}</strong><small>{c.explica}</small></span></label>
        {meta > 0 && <div className="boca-passo" role="group" aria-label={`${c.nome}: quantas vezes por dia`}>
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" disabled={meta <= 1} aria-label="Menos uma vez" onClick={() => mudar(meta - 1)}><Minus size={18} aria-hidden="true" /></button>
          <output>{vezesPorDia(meta)}</output>
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" disabled={meta >= META_MAXIMA} aria-label="Mais uma vez" onClick={() => mudar(meta + 1)}><Plus size={18} aria-hidden="true" /></button>
        </div>}
      </li>; })}
      <li className="boca-ajuste"><label className="enf-marcar"><input type="checkbox" checked={escova} onChange={e => setEscova(e.target.checked)} /><span><strong>Trocar a escova</strong><small>A cada {troca?.cadaDias ?? 90} dias, da última vez. É o mesmo cuidado que aparece no Espelho.</small></span></label></li>
    </ul>
    <p className="enf-nota" data-pontos>Cada hábito vira um ciclo. Marque aqui ou nos Ciclos: ele conclui quando você chega à sua meta do dia, e vale pontos como qualquer ciclo, uma vez no dia.</p>
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar a rotina</button>
  </form>;
}
