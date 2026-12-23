import { useMemo, useState } from 'react';
import { Archive, CalendarPlus, Check, Plus } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { catalogoVisivel, manutencoesDoEspelho } from '@/lib/espelho/catalogo';
import { ferramentaDoCuidado } from '@/lib/espelho/ferramentas';
import { noEspelho } from '@/lib/espelho/no-espelho';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import type { AjustesDoEspelho, Manutencao, Servico } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { EspelhoVivo } from './EspelhoVivo';
import { FichaDoCuidado } from './FichaDoCuidado';
import { FormularioDoCuidado } from './FormularioDoCuidado';
import { NaCadeira } from './NaCadeira';
import { QuemCuida } from './Profissionais';
import { Retrato } from './Retrato';
import { FolhaDoServico } from './Servicos';
import { VisitaUnica } from './VisitaUnica';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import './espelho-vivo.css';

/** Uma janela aberta sobre a tela. A de trás volta quando a da frente fecha. */
type Janela = { tipo: 'ficha' | 'ajustar'; id: string } | { tipo: 'fui'; id: string; servico?: Servico } | { tipo: 'cadeira'; id: string; servico: Servico } | { tipo: 'novo'; item?: string };

/** A aba Cuidados: o espelho vivo com um cuidado por vez, a lista de todos e quem cuida de mim. Cada um conta "da última vez". */
export function Manutencoes({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens), habits = useAppStore(state => state.habits), hoje = dailyDateKey(new Date());
  const todas = useMemo(() => manutencoesDoEspelho(itens).map(cuidado => {
    const relogio = relogioDaManutencao(cuidado, diasDoCiclo(habits, cuidado.id), hoje);
    return { cuidado, relogio, vidro: noEspelho(relogio, cuidado.cadaDias), ferramenta: ferramentaDoCuidado(cuidado) };
  }), [itens, habits, hoje]);
  // A ordem é a de quando a tela abriu, do mais urgente ao mais folgado: marcar um não faz a lista pular.
  const [ordem] = useState(() => [...todas].sort((a, b) => (a.relogio.emDias ?? 0) - (b.relogio.emDias ?? 0) || a.cuidado.titulo.localeCompare(b.cuidado.titulo)).map(item => item.cuidado.id));
  const lugar = (id: string) => { const onde = ordem.indexOf(id); return onde < 0 ? ordem.length : onde; };
  const ativas = todas.filter(item => !item.cuidado.arquivado).sort((a, b) => lugar(a.cuidado.id) - lugar(b.cuidado.id)), arquivadas = todas.filter(item => item.cuidado.arquivado);
  const [noVidro, setNoVidro] = useState<string | null>(null), [viradas, setViradas] = useState(0), [feitos, setFeitos] = useState(0), [erro, setErro] = useState('');
  const [janelas, setJanelas] = useState<Janela[]>([]), [visita, setVisita] = useState<'aberta' | 'marcada' | null>(null), [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const atual = ativas.find(item => item.cuidado.id === noVidro) ?? ativas[0], janela = janelas.at(-1);
  const abrir = (nova: Janela) => setJanelas(antes => [...antes, nova]), voltar = () => setJanelas(antes => antes.slice(0, -1)), fecharTudo = () => setJanelas([]);

  const mostrar = (id: string) => { if (id !== atual?.cuidado.id) setViradas(antes => antes + 1); setNoVidro(id); setErro(''); };
  const passar = (passo: 1 | -1) => { const onde = ativas.findIndex(item => item === atual); mostrar(ativas[(onde + passo + ativas.length) % ativas.length].cuidado.id); };
  /** Feito: o espelho vira para ele, se preciso, e a mão limpa o vidro. */
  const celebrar = (id: string) => { mostrar(id); setFeitos(antes => antes + 1); };
  const fazer = ({ cuidado }: { cuidado: Manutencao }) => {
    if (cuidado.quem === 'profissional') return abrir({ tipo: 'fui', id: cuidado.id });
    const falha = tentar(() => useAppStore.getState().fazerManutencao(cuidado.id));
    if (falha) { mostrar(cuidado.id); setErro(falha); } else celebrar(cuidado.id);
  };
  const desfazer = (id: string) => setErro(tentar(() => useAppStore.getState().desfazerManutencao(id, hoje)));
  const daJanela = janela && 'id' in janela ? todas.find(item => item.cuidado.id === janela.id) : undefined;

  return <>
    {atual ? <section className="ev-principal" aria-labelledby="espelho-atual">
      <EspelhoVivo ferramenta={atual.ferramenta} fracao={atual.vidro.fracao} escrito={atual.vidro.escrito} viradas={viradas} feitos={feitos} rotulo={atual.cuidado.titulo}
        aoPassar={ativas.length > 1 ? passar : undefined} aoTocar={() => abrir({ tipo: 'ficha', id: atual.cuidado.id })} />
      <div className="ev-legenda" aria-live="polite">
        <h2 id="espelho-atual"><button type="button" onClick={() => abrir({ tipo: 'ficha', id: atual.cuidado.id })}>{atual.cuidado.titulo}</button></h2>
        <p>{atual.relogio.texto}</p>
      </div>
      <div className="ev-acoes">
        {atual.vidro.feitoHoje ? <>
          <p className="ev-feito"><Check size={18} aria-hidden="true" />Feito hoje</p>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => desfazer(atual.cuidado.id)}>Desfazer</button>
        </> : <button type="button" className="ds-botao" data-tipo="primario" onClick={() => fazer(atual)}><Check size={18} aria-hidden="true" />{atual.cuidado.quem === 'profissional' ? 'Fui' : 'Fiz hoje'}</button>}
      </div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </section> : <section className="ds-moldura" aria-labelledby="espelho-comecar">
      <h2 id="espelho-comecar" className="ds-titulo-ornado">Por onde começar?</h2>
      <p className="liceu-nota ev-centro">Escolha um cuidado. O Espelho conta os dias desde a última vez.</p>
      <ul className="ds-fichas ev-escolha" data-colunas="3">{catalogoVisivel(ajustes.interruptores).slice(0, 6).map(item => <li key={item.id}>
        <button type="button" onClick={() => abrir({ tipo: 'novo', item: item.id })}><Retrato ferramenta={ferramentaDoCuidado({ tipo: item.id, subarea: item.subarea })} />{item.titulo}</button></li>)}</ul>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'novo', item: 'outra' })}><Plus size={16} aria-hidden="true" />Outro cuidado</button></div>
    </section>}

    {(ativas.length > 0 || arquivadas.length > 0) && <section className="ds-moldura" aria-labelledby="espelho-manutencoes">
      <h2 id="espelho-manutencoes" className="ds-titulo-ornado">Meus cuidados</h2>
      <ul className="ev-lista">{ativas.map(item => {
        const { cuidado, vidro } = item, fui = cuidado.quem === 'profissional';
        return <li key={cuidado.id} data-atual={item === atual || undefined} data-chegou={vidro.fracao >= 1 || undefined}>
          <button type="button" className="ev-abrir" onClick={() => abrir({ tipo: 'ficha', id: cuidado.id })}>
            <Retrato ferramenta={item.ferramenta} fracao={vidro.feitoHoje ? 0 : vidro.fracao} />
            <span><strong>{cuidado.titulo}</strong><small>{vidro.curto}</small></span>
          </button>
          <button type="button" className="ev-marcar" data-feito={vidro.feitoHoje || undefined} disabled={vidro.feitoHoje} aria-label={vidro.feitoHoje ? `${cuidado.titulo}: feito hoje` : fui ? `Registrar a ida: ${cuidado.titulo}` : `Fiz hoje: ${cuidado.titulo}`} onClick={() => fazer(item)}><Check size={20} aria-hidden="true" /></button>
        </li>;
      })}</ul>
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'novo' })}><Plus size={16} aria-hidden="true" />Novo cuidado</button>
        {arquivadas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={mostrarArquivadas} onClick={() => setMostrarArquivadas(!mostrarArquivadas)}><Archive size={16} aria-hidden="true" />{mostrarArquivadas ? 'Esconder' : 'Ver'} arquivados ({arquivadas.length})</button>}
      </div>
      {mostrarArquivadas && <ul className="liceu-lista liceu-fios">{arquivadas.map(({ cuidado }) => <li key={cuidado.id} className="espelho-linha">
        <div><strong>{cuidado.titulo}</strong><small>Arquivado · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarManutencao(cuidado.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>}
    <QuemCuida />
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setVisita('aberta')}><CalendarPlus size={16} aria-hidden="true" />Visita única</button>
    </div>
    {visita === 'marcada' && <p className="liceu-nota ev-centro" role="status">Encargo marcado.</p>}
    {visita === 'aberta' && <VisitaUnica aoFechar={() => setVisita(null)} aoMarcar={() => setVisita('marcada')} />}

    {janela?.tipo === 'novo' && <FormularioDoCuidado cuidado={null} comecarPor={janela.item} ajustes={ajustes} aoFechar={voltar} aoSalvar={id => { voltar(); mostrar(id); }} />}
    {daJanela && janela?.tipo === 'ficha' && <FichaDoCuidado cuidado={daJanela.cuidado} ferramenta={daJanela.ferramenta} lua={ajustes.lua} aoFechar={voltar} aoFazer={dia => {
      const falha = tentar(() => useAppStore.getState().fazerManutencao(daJanela.cuidado.id, dia));
      if (!falha && dia === hoje) { fecharTudo(); celebrar(daJanela.cuidado.id); }
      return falha;
    }} aoIr={servico => abrir({ tipo: 'fui', id: daJanela.cuidado.id, servico })} aoMostrar={servico => abrir({ tipo: 'cadeira', id: daJanela.cuidado.id, servico })} aoAjustar={() => abrir({ tipo: 'ajustar', id: daJanela.cuidado.id })} />}
    {daJanela && janela?.tipo === 'ajustar' && <FormularioDoCuidado cuidado={daJanela.cuidado} ajustes={ajustes} aoFechar={voltar} aoSalvar={voltar} aoTirar={fecharTudo} />}
    {daJanela && janela?.tipo === 'fui' && <FolhaDoServico manutencao={daJanela.cuidado} servico={janela.servico} aoFechar={voltar} aoRegistrar={dia => { fecharTudo(); if (dia === hoje) celebrar(daJanela.cuidado.id); else mostrar(daJanela.cuidado.id); }} />}
    {daJanela && janela?.tipo === 'cadeira' && <NaCadeira cuidado={daJanela.cuidado} servico={janela.servico} aoFechar={voltar} />}
  </>;
}
