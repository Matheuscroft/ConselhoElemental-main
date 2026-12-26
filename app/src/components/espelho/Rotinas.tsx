import { useEffect, useMemo, useRef, useState } from 'react';
import { Archive, Check, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { tempo, tentar } from '@/components/liceu/comum';
import { readBoticaSettings } from '@/lib/botica/itens';
import { doseDaVez } from '@/lib/espelho/botica';
import { modelosVisiveis, tempoDaRotina } from '@/lib/espelho/catalogo';
import { cronometroDoCiclo, minutosDaConclusao } from '@/lib/cycles/tempo-da-conclusao';
import { ferramentaDaSubarea, ferramentaDoPasso } from '@/lib/espelho/ferramentas';
import { proximoPasso, quandoVolta, rotinaDaHora } from '@/lib/espelho/rotinas';
import type { AjustesDoEspelho, Rotina } from '@/lib/espelho/tipos';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import { cicloDaRotina } from '@/stores/app/espelho';
import { isHabitCompletedOnDate } from '@/stores/app/helpers';
import { useAppStore } from '@/stores/appStore';
import type { Habit } from '@/types';
import { EspelhoVivo } from './EspelhoVivo';
import { FichaDaRotina } from './FichaDaRotina';
import { FormularioDaRotina } from './FormularioDaRotina';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import './espelho-vivo.css';

type Janela = { tipo: 'ficha' | 'ajustar'; id: string } | { tipo: 'nova'; modelo?: string };
/** O tempo de a mão limpar o vidro antes de o espelho virar para o próximo passo. */
const LIMPAR = 1150;

/** A aba Rotinas: a rotina acontece no espelho, um passo por vez. Rotina vem dos Ciclos: o motor deles paga e marca. */
export function Rotinas({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens), habits = useAppStore(state => state.habits), diaDeHoje = new Date().toDateString();
  const todas = useMemo(() => {
    const hoje = new Date(diaDeHoje);
    return itens.filter((item): item is Rotina => item.kind === 'rotina').map(rotina => {
      const ciclo = cicloDaRotina(habits, rotina.id), passos = (ciclo?.childHabits ?? []).map(filho => ({ id: filho.id, titulo: filho.title, minutos: filho.plannedTimeMinutes || undefined, feito: isHabitCompletedOnDate(filho, hoje), remedio: rotina.remedios?.[filho.id], ferramenta: ferramentaDoPasso(filho.title, rotina.subarea) }));
      return { rotina, passos, feitos: passos.filter(passo => passo.feito).length, deHoje: !!ciclo && passos.length > 0 && habitMatchesDate(ciclo, hoje) };
    });
  }, [itens, habits, diaDeHoje]);
  const ativas = todas.filter(item => !item.rotina.arquivado), arquivadas = todas.filter(item => item.rotina.arquivado), deHoje = ativas.filter(item => item.deHoje);
  const daHora = () => rotinaDaHora(deHoje.map(item => ({ id: item.rotina.id, periodo: item.rotina.periodo, feitos: item.feitos, total: item.passos.length })), new Date().getHours());
  const [qual, setQual] = useState(daHora), [qualPasso, setQualPasso] = useState<string | undefined>(), [viradas, setViradas] = useState(0), [feitos, setFeitos] = useState(0), [erro, setErro] = useState('');
  const [pilha, setPilha] = useState<Janela[]>([]), [mostrarArquivadas, setMostrarArquivadas] = useState(false), espera = useRef(0), caminho = useRef<HTMLOListElement>(null);
  const janela = pilha.at(-1), abrir = (nova: Janela) => setPilha(antes => [...antes, nova]), voltar = () => setPilha(antes => antes.slice(0, -1)), fechar = () => setPilha([]);
  const atual = deHoje.find(item => item.rotina.id === qual) ?? deHoje[0], passos = atual?.passos ?? [];
  const passo = passos.find(item => item.id === qualPasso) ?? passos.find(item => !item.feito) ?? passos.at(-1), numero = passo ? passos.indexOf(passo) + 1 : 0, completa = !!atual && atual.feitos === passos.length;
  // Sem rotina para hoje, o espelho mostra a que volta primeiro.
  const aSeguir = ativas.filter(item => !item.deHoje && item.passos.length).map(item => ({ ...item, volta: quandoVolta(item.rotina.agenda, new Date().getDay()) })).sort((a, b) => a.volta.emDias - b.volta.emDias);

  useEffect(() => () => window.clearTimeout(espera.current), []);
  // O caminho dos passos acompanha o da vez, sem mexer na página.
  const idDoPasso = passo?.id;
  useEffect(() => {
    const trilho = caminho.current, aqui = trilho?.querySelector<HTMLElement>('[aria-current]')?.parentElement; if (!trilho || !aqui) return;
    trilho.scrollTo({ left: aqui.offsetLeft - (trilho.clientWidth - aqui.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [idDoPasso]);

  const irPara = (id: string) => { window.clearTimeout(espera.current); setErro(''); if (id === passo?.id) return; setQualPasso(id); setViradas(antes => antes + 1); };
  const passar = (para: 1 | -1) => irPara(passos[(numero - 1 + para + passos.length) % passos.length].id);
  const trocar = (id: string) => { window.clearTimeout(espera.current); setErro(''); if (id === atual?.rotina.id) return; setQual(id); setQualPasso(undefined); setViradas(antes => antes + 1); };
  /** Marca como o checkbox dos Ciclos: com o cronômetro aberto neste passo vale o medido; sem ele, o previsto. */
  const marcar = () => {
    if (!atual || !passo || passo.feito) return;
    const loja = useAppStore.getState(), agora = new Date(), filho: Habit | undefined = cicloDaRotina(loja.habits, atual.rotina.id)?.childHabits.find(item => item.id === passo.id);
    if (!filho || isHabitCompletedOnDate(filho, agora)) return;
    const falha = tentar(() => {
      const segundos = cronometroDoCiclo(loja.timer, filho.id, agora) ? loja.stopTimer() : null;
      loja.completeHabitChild(filho.id, minutosDaConclusao(segundos, filho.plannedTimeMinutes), agora, segundos ? { timedSeconds: segundos } : undefined);
      // Passo ligado à Botica: marca a dose da vez, que paga pela regra de lá.
      const dose = passo.remedio ? doseDaVez(readBoticaSettings(loja.user.botica), loja.habits, passo.remedio, agora) : undefined;
      if (dose) useAppStore.getState().takeBoticaDose(passo.remedio!, dose, agora);
    });
    setErro(falha); if (falha) return;
    setQual(atual.rotina.id); setQualPasso(passo.id); setFeitos(antes => antes + 1);
    const depois = proximoPasso(passos, passo.id); window.clearTimeout(espera.current);
    if (depois) espera.current = window.setTimeout(() => { setQualPasso(depois); setViradas(antes => antes + 1); }, LIMPAR);
  };
  const desfazer = () => { if (!atual || !passo) return; window.clearTimeout(espera.current); setQual(atual.rotina.id); setQualPasso(passo.id); setErro(tentar(() => useAppStore.getState().uncompleteHabitChild(passo.id, new Date()))); };
  const daJanela = janela && 'id' in janela ? todas.find(item => item.rotina.id === janela.id) : undefined;
  const situacao = (item: (typeof ativas)[number]) => !item.passos.length ? 'Sem passos' : !item.deHoje ? `Volta ${quandoVolta(item.rotina.agenda, new Date().getDay()).texto}` : item.feitos === item.passos.length ? 'Feita hoje' : item.feitos ? `${item.feitos} de ${item.passos.length} passos` : `${item.passos.length === 1 ? '1 passo' : `${item.passos.length} passos`}${tempoDaRotina(item.passos) ? ` · ${tempo(tempoDaRotina(item.passos))}` : ''}`;

  return <>
    {atual && passo ? <section className="ev-principal" aria-labelledby="espelho-passo">
      {deHoje.length > 1 && <div className="ds-fichas ds-fichas--linha ev-de-hoje" role="group" aria-label="Rotinas de hoje">{deHoje.map(item => <button key={item.rotina.id} type="button" aria-pressed={item === atual} onClick={() => trocar(item.rotina.id)}>
        {item.feitos === item.passos.length ? <Check size={16} aria-label="Feita:" /> : null}{item.rotina.titulo}</button>)}</div>}
      <EspelhoVivo ferramenta={passo.ferramenta} fracao={atual.feitos / passos.length} nevoa={passo.feito ? 0 : .5} viradas={viradas} feitos={feitos} rotulo={passo.titulo} oQue="passo"
        aoPassar={passos.length > 1 ? passar : undefined} aoTocar={() => abrir({ tipo: 'ficha', id: atual.rotina.id })} />
      <div className="ev-legenda" aria-live="polite">
        <h2 id="espelho-passo"><button type="button" onClick={() => abrir({ tipo: 'ficha', id: atual.rotina.id })}>{passo.titulo}</button></h2>
        <p data-atencao={completa || undefined}>{completa ? `${atual.rotina.titulo}: rotina feita` : `Passo ${numero} de ${passos.length}${passo.minutos ? ` · ${tempo(passo.minutos)}` : ''}`}</p>
      </div>
      <div className="ev-acoes">
        {passo.feito ? <><p className="ev-feito"><Check size={18} aria-hidden="true" />Feito</p><button type="button" className="ds-botao" data-tipo="fantasma" onClick={desfazer}>Desfazer</button></>
          : <button type="button" className="ds-botao" data-tipo="primario" onClick={marcar}><Check size={18} aria-hidden="true" />Feito</button>}
      </div>
      {passo.remedio && <p className="liceu-nota ev-centro">Este passo é da Botica: “Feito” marca a dose de hoje, e desfazer aqui não desmarca a dose. <Link className="ds-elo" to="/botica">Abrir a Botica</Link></p>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      {passos.length > 1 && <ol ref={caminho} className="ev-caminho" aria-label={`Passos de ${atual.rotina.titulo}`}>{passos.map((item, i) => <li key={item.id} data-feito={item.feito || undefined}>
        <button type="button" aria-current={item === passo ? 'step' : undefined} aria-label={`Passo ${i + 1}: ${item.titulo}${item.feito ? ', feito' : ''}`} onClick={() => irPara(item.id)}><Retrato ferramenta={item.ferramenta} /><i aria-hidden="true">{item.feito ? <Check size={14} /> : i + 1}</i></button></li>)}</ol>}
    </section> : aSeguir[0] ? <section className="ev-principal" aria-labelledby="espelho-descanso">
      <EspelhoVivo ferramenta={aSeguir[0].passos[0].ferramenta} fracao={0} rotulo={aSeguir[0].rotina.titulo} aoTocar={() => abrir({ tipo: 'ficha', id: aSeguir[0].rotina.id })} />
      <div className="ev-legenda"><h2 id="espelho-descanso"><button type="button" onClick={() => abrir({ tipo: 'ficha', id: aSeguir[0].rotina.id })}>{aSeguir[0].rotina.titulo}</button></h2><p>Hoje não tem rotina. Esta volta {aSeguir[0].volta.texto}.</p></div>
    </section> : !ativas.length && <section className="ds-moldura" aria-labelledby="espelho-rotina-vazia">
      <h2 id="espelho-rotina-vazia" className="ds-titulo-ornado">Qual rotina começar?</h2>
      <p className="liceu-nota ev-centro">Escolha um modelo e troque os passos. O espelho mostra um passo por vez.</p>
      <ul className="ds-fichas ev-escolha" data-colunas="3">{modelosVisiveis(ajustes.interruptores).map(item => <li key={item.id}><button type="button" onClick={() => abrir({ tipo: 'nova', modelo: item.id })}><Retrato ferramenta={ferramentaDoPasso(item.passos[0].titulo, item.subarea)} />{item.titulo}</button></li>)}
        <li><button type="button" onClick={() => abrir({ tipo: 'nova', modelo: 'branco' })}><Retrato ferramenta="pente" />Em branco</button></li></ul>
    </section>}

    {todas.length > 0 && <section className="ds-moldura" aria-labelledby="espelho-rotinas">
      <h2 id="espelho-rotinas" className="ds-titulo-ornado">Minhas rotinas</h2>
      <ul className="ev-lista ev-lista-produtos">{ativas.map(item => <li key={item.rotina.id}><button type="button" className="ev-abrir" onClick={() => abrir({ tipo: 'ficha', id: item.rotina.id })}>
        <Retrato ferramenta={item.passos[0]?.ferramenta ?? ferramentaDaSubarea(item.rotina.subarea)} fracao={item.deHoje ? item.feitos / item.passos.length : undefined} />
        <span><strong>{item.rotina.titulo}</strong><small>{situacao(item)}</small></span></button></li>)}</ul>
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'nova' })}><Plus size={16} aria-hidden="true" />Nova rotina</button>
        {arquivadas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={mostrarArquivadas} onClick={() => setMostrarArquivadas(!mostrarArquivadas)}><Archive size={16} aria-hidden="true" />{mostrarArquivadas ? 'Esconder' : 'Ver'} arquivadas ({arquivadas.length})</button>}
      </div>
      {mostrarArquivadas && <ul className="liceu-lista liceu-fios">{arquivadas.map(({ rotina }) => <li key={rotina.id} className="espelho-linha">
        <div><strong>{rotina.titulo}</strong><small>Arquivada · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarRotina(rotina.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>}

    {janela?.tipo === 'nova' && <FormularioDaRotina rotina={null} comecarPor={janela.modelo} ajustes={ajustes} aoFechar={voltar} aoSalvar={id => { fechar(); trocar(id); }} />}
    {daJanela && janela?.tipo === 'ficha' && <FichaDaRotina rotina={daJanela.rotina} passos={daJanela.passos} deHoje={daJanela.deHoje} aoFechar={voltar} aoAjustar={() => abrir({ tipo: 'ajustar', id: daJanela.rotina.id })}
      aoFazer={daJanela.deHoje && daJanela !== atual ? () => { fechar(); trocar(daJanela.rotina.id); document.scrollingElement?.scrollTo({ top: 0 }); } : undefined} />}
    {daJanela && janela?.tipo === 'ajustar' && <FormularioDaRotina rotina={daJanela.rotina} ajustes={ajustes} aoFechar={voltar} aoSalvar={voltar} aoTirar={fechar} />}
  </>;
}
