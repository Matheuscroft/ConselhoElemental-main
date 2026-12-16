import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, PauseCircle, PencilLine, Plus } from 'lucide-react';
import { Bandeira, saudacaoDe } from '@/components/idiomas/Bandeira';
import { JanelaDoCiclo } from '@/components/idiomas/JanelaDoCiclo';
import { JanelaDoIdioma } from '@/components/idiomas/JanelaDoIdioma';
import { tempoDeEstudo } from '@/components/idiomas/tempo';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { AREA_COMUNICACAO, CATALOGO, contar, topicosDe } from '@/lib/idiomas/idiomas';
import { useMapas } from '@/lib/idiomas/useMapas';
import { findStudyHabit, idiomaDaVez, minutosNaSemana, sequenciaDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import './idiomas.css';

/** A porta de entrada: o ciclo de estudo e um cartão com bandeira para cada idioma. O mapa mora na página do idioma. */
export function Idiomas() {
  const id = useId();
  const idiomas = useAppStore(state => state.idiomas);
  useMapas(idiomas.map(item => item.codigo));
  const habits = useAppStore(state => state.habits);
  const [novo, setNovo] = useState(false);
  const [ciclo, setCiclo] = useState(false);
  // A página do idioma avisa por aqui quando um idioma é removido.
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  const [mensagem, setMensagem] = useState(aviso ?? '');

  const habit = findStudyHabit(habits);
  const daVez = habit ? idiomaDaVez(habits, idiomas) : null;
  const sequencia = daVez ? sequenciaDe(idiomas) : [];
  const noCiclo = (idiomaId: string) => sequencia.findIndex(item => item.id === idiomaId);

  return <AppLayout>
    <div className="elemental-system idiomas">
      <nav aria-label="Navegação de Idiomas">
        <Link className="ds-elo" to={areaHref('ar', AREA_COMUNICACAO)}><ArrowLeft size={16} aria-hidden="true" />Comunicação</Link>
      </nav>
      <header className="idiomas-topo idi-cabeca">
        <div>
          <h1>Idiomas</h1>
          <p>O que existe para aprender em cada idioma, o que você já domina e o que vai estudar.</p>
        </div>
        {idiomas.length > 0 && <button type="button" className="idi-medalhao" onClick={() => setNovo(true)} aria-label="Adicionar idioma"><Plus size={22} aria-hidden="true" /></button>}
      </header>
      <div className="idi-filete" aria-hidden="true" />

      {idiomas.length > 0 && <section aria-labelledby={`${id}-ciclo`}>
        <div className="ds-secao"><h2 id={`${id}-ciclo`}>Ciclo de estudo</h2></div>
        <div className="idiomas-da-vez">
          {daVez && habit ? <>
            <strong className="idi-rotulo">{sequencia.length > 1 ? 'Idiomas em sequência' : `Só ${daVez.nome}`}</strong>
            {sequencia.length > 1 && <ol className="idiomas-sequencia">{sequencia.map(item => <li key={item.id} data-vez={item.id === daVez.id ? '' : undefined}>
              <Bandeira codigo={item.codigo} bandeira={item.bandeira} nome={item.nome} />
              <span>{item.nome}{item.id === daVez.id ? ' · da vez' : ''}</span>
            </li>)}</ol>}
            <small className="idi-agenda">{resumoDaAgenda({ type: habit.recurrenceType, config: habit.recurrenceConfig })} · {habit.plannedTimeMinutes} min{sequencia.length > 1 ? ' · depois de estudar um, o próximo da sequência fica sugerido' : ''}</small>
            <div className="idiomas-acoes">
              <Link className="ds-elo" to="/ciclos">Ver em Ciclos<ArrowUpRight size={16} aria-hidden="true" /></Link>
              <button type="button" className="ds-elo" onClick={() => setCiclo(true)}><PencilLine size={16} aria-hidden="true" />Editar o ciclo</button>
              <button type="button" className="ds-elo" onClick={() => { useAppStore.getState().stopStudy(); setMensagem('O estudo saiu dos Ciclos. As sessões feitas ficam.'); }}><PauseCircle size={16} aria-hidden="true" />Tirar dos Ciclos</button>
            </div>
          </> : <>
            <small>Nenhum idioma nos Ciclos. Coloque um para estudar só ele, ou vários para revezar em sequência.</small>
            <div className="idiomas-acoes"><button type="button" className="idi-fita" onClick={() => setCiclo(true)}>Montar o ciclo</button></div>
          </>}
        </div>
      </section>}

      <section aria-labelledby={`${id}-lista`}>
        <div className="ds-secao"><h2 id={`${id}-lista`}>Seus idiomas</h2></div>
        <p className="idiomas-mensagem" role="status">{mensagem}</p>
        {!idiomas.length ? <div className="idiomas-vazio">
          <div aria-hidden="true">{CATALOGO.map(item => <Bandeira key={item.codigo} codigo={item.codigo} nome={item.nome} />)}</div>
          <p className="idiomas-nota">Nenhum idioma ainda. Os idiomas da lista já vêm com um mapa pronto; se o seu não estiver nela, você acrescenta os tópicos.</p>
          <button type="button" className="idi-fita" onClick={() => setNovo(true)}>Escolher um idioma</button>
        </div> : <ul className="idiomas-cartoes">{idiomas.map(idioma => {
          const conta = contar(idioma, topicosDe(idioma));
          const saudacao = saudacaoDe(idioma.codigo);
          const posicao = noCiclo(idioma.id);
          const vez = daVez?.id === idioma.id;
          const semana = minutosNaSemana(habits, idioma.id);
          const parte = conta.total ? Math.round(conta.domino / conta.total * 100) : 0;
          return <li key={idioma.id} data-vez={vez ? '' : undefined}>
            <Link to={`/idiomas/${idioma.id}`}>
              <Bandeira codigo={idioma.codigo} bandeira={idioma.bandeira} nome={idioma.nome} />
              <span className="idiomas-dados">
                <strong>{idioma.nome}</strong>
                {saudacao && <span className="idiomas-ola" lang={idioma.codigo ?? undefined}>{saudacao.ola}</span>}
              </span>
              <span className="idi-anel" aria-hidden="true" style={{ '--parte': `${parte}%` } as React.CSSProperties}><b>{parte}%</b></span>
              <span className="idiomas-progresso" aria-hidden="true"><i style={{ width: `${parte}%` }} /></span>
              <small>{[conta.total ? `domina ${conta.domino} de ${conta.total}` : 'sem tópicos ainda', conta.estudando ? `${conta.estudando} em estudo` : null, idioma.nivelDesejado ? `meta ${idioma.nivelDesejado}` : null,
                semana ? `${tempoDeEstudo(semana)} nesta semana` : null].filter(Boolean).join(' · ')}</small>
              {posicao >= 0 && <small className="idiomas-selo">{vez ? 'Da vez' : sequencia.length > 1 ? `${posicao + 1}º na sequência` : 'No ciclo'}</small>}
            </Link>
          </li>;
        })}</ul>}
      </section>
    </div>

    <JanelaDoIdioma aberta={novo} aoFechar={() => setNovo(false)} aoSalvar={salvo => { setNovo(false); setMensagem(`${salvo.nome} entrou na sua lista.`); }} />
    <JanelaDoCiclo aberta={ciclo} selecionados={sequencia.map(item => item.id)} aoFechar={() => setCiclo(false)} aoSalvar={() => { setCiclo(false); setMensagem('O ciclo de estudo está salvo.'); }} />
  </AppLayout>;
}

export default Idiomas;
