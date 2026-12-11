import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react';
import { Bandeira, saudacaoDe } from '@/components/idiomas/Bandeira';
import { JanelaDoIdioma } from '@/components/idiomas/JanelaDoIdioma';
import { tempoDeEstudo } from '@/components/idiomas/tempo';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { AREA_COMUNICACAO, CATALOGO, contar, topicosDe } from '@/lib/idiomas/idiomas';
import { findStudyHabit, idiomaDaVez, minutosNaSemana } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import './idiomas.css';

/** A porta de entrada: os idiomas da pessoa, um cartão com bandeira para cada. O mapa mora na página do idioma. */
export function Idiomas() {
  const id = useId();
  const idiomas = useAppStore(state => state.idiomas);
  const habits = useAppStore(state => state.habits);
  const [novo, setNovo] = useState(false);
  // A página do idioma avisa por aqui quando um idioma é removido.
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  const [mensagem, setMensagem] = useState(aviso ?? '');

  const daVez = findStudyHabit(habits) ? idiomaDaVez(habits, idiomas) : null;

  return <AppLayout>
    <div className="elemental-system idiomas">
      <nav aria-label="Navegação de Idiomas">
        <Link className="ds-elo" to={areaHref('ar', AREA_COMUNICACAO)}><ArrowLeft size={16} aria-hidden="true" />Comunicação</Link>
      </nav>
      <header className="idiomas-topo">
        <h1>Idiomas</h1>
        <p>O que existe para aprender em cada idioma, o que você já domina e o que vai estudar.</p>
      </header>

      <section aria-labelledby={`${id}-lista`}>
        <div className="ds-secao"><h2 id={`${id}-lista`}>Seus idiomas</h2>
          <button type="button" className="ds-elo" onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Adicionar idioma</button></div>
        <p className="idiomas-mensagem" role="status">{mensagem}</p>
        {!idiomas.length ? <div className="idiomas-vazio">
          <div aria-hidden="true">{CATALOGO.map(item => <Bandeira key={item.codigo} codigo={item.codigo} nome={item.nome} />)}</div>
          <p className="idiomas-nota">Nenhum idioma ainda. Os idiomas da lista já vêm com um mapa pronto; se o seu não estiver nela, você acrescenta os tópicos.</p>
          <button type="button" className="ds-botao" onClick={() => setNovo(true)}>Escolher um idioma</button>
        </div> : <ul className="idiomas-cartoes">{idiomas.map(idioma => {
          const conta = contar(idioma, topicosDe(idioma));
          const saudacao = saudacaoDe(idioma.codigo);
          const vez = daVez?.id === idioma.id;
          return <li key={idioma.id} data-vez={vez ? '' : undefined}>
            <Link to={`/idiomas/${idioma.id}`}>
              <Bandeira codigo={idioma.codigo} nome={idioma.nome} />
              <span className="idiomas-dados">
                <strong>{idioma.nome}</strong>
                {saudacao && <span className="idiomas-ola" lang={idioma.codigo ?? undefined}>{saudacao.ola}</span>}
              </span>
              <ChevronRight size={18} aria-hidden="true" />
              <span className="idiomas-progresso" aria-hidden="true"><i style={{ width: `${conta.total ? conta.domino / conta.total * 100 : 0}%` }} /></span>
              <small>{[conta.total ? `domina ${conta.domino} de ${conta.total}` : 'sem tópicos ainda', conta.estudando ? `${conta.estudando} em estudo` : null, idioma.nivelDesejado ? `meta ${idioma.nivelDesejado}` : null].filter(Boolean).join(' · ')}</small>
              {vez && <small className="idiomas-selo">Da vez · {tempoDeEstudo(minutosNaSemana(habits, idioma.id))} nesta semana</small>}
            </Link>
          </li>;
        })}</ul>}
      </section>
    </div>

    <JanelaDoIdioma aberta={novo} aoFechar={() => setNovo(false)} aoSalvar={salvo => { setNovo(false); setMensagem(`${salvo.nome} entrou na sua lista.`); }} />
  </AppLayout>;
}

export default Idiomas;
