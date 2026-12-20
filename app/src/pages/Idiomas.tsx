import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Languages, Plus, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { CicloNosAjustes } from '@/components/idiomas/AjustesDoIdioma';
import { ContarEstudo, resumoDoEstudo } from '@/components/idiomas/ContarEstudo';
import { useEstudar, useEstudoDeHoje } from '@/components/idiomas/estudar';
import { Folha } from '@/components/idiomas/Folha';
import { JanelaDoCiclo } from '@/components/idiomas/JanelaDoCiclo';
import { JanelaDoIdioma } from '@/components/idiomas/JanelaDoIdioma';
import { Janela } from '@/components/idiomas/pecas';
import { tempoDeEstudo } from '@/components/idiomas/tempo';
import { TorreFoto, TorreViva } from '@/components/idiomas/TorreViva';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { completionDay } from '@/lib/cycles/completion-day';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { palavrasParaRevisar } from '@/lib/idiomas/conveniencia';
import { AREA_COMUNICACAO, estadoDe, type Idioma } from '@/lib/idiomas/idiomas';
import { andarAtual, andaresDe, proximoTopico, semanaDeEstudo } from '@/lib/idiomas/torre';
import { useMapas } from '@/lib/idiomas/useMapas';
import { minutosNaSemana } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import '@/styles/folha-de-ajustes.css';
import './idiomas.css';

const SEM_JANELAS = [[], [], [], [], [], []] as const;

/** A porta de entrada: a torre do idioma do dia com "Estudar agora", as palavras para rever, as outras torres e a semana. */
export function Idiomas() {
  const id = useId();
  const idiomas = useAppStore(state => state.idiomas), habits = useAppStore(state => state.habits);
  const prontos = useMapas(idiomas.map(item => item.codigo));
  const { situacao, habit, daVez, sessao, sequencia, estudado } = useEstudoDeHoje(), estudar = useEstudar();
  const [novo, setNovo] = useState(false), [ciclo, setCiclo] = useState(false), [ajustes, setAjustes] = useState(false), [contando, setContando] = useState(false);
  // A página do idioma avisa por aqui quando um idioma é removido.
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;

  const hoje = dailyDateKey(new Date());
  const doDia: Idioma | undefined = estudado ?? daVez ?? idiomas[0];
  const andares = doDia ? andaresDe(doDia) : [], proximo = doDia ? proximoTopico(doDia, andares) : null;
  const comPalavras = [doDia, ...idiomas].find(item => item && palavrasParaRevisar(item, hoje).length > 0), vencidas = comPalavras ? palavrasParaRevisar(comPalavras, hoje).length : 0;
  const total = idiomas.reduce((soma, item) => soma + minutosNaSemana(habits, item.id), 0);
  const semana = semanaDeEstudo((habit?.completions ?? []).filter(item => item.estudo).map(item => dailyDateKey(completionDay(item))), hoje);
  const quando = (idioma: Idioma) => {
    if (idioma.id === estudado?.id) return 'estudado hoje';
    const de = sequencia.findIndex(item => item.id === daVez?.id), posicao = sequencia.findIndex(item => item.id === idioma.id);
    if (posicao < 0) return 'fora do ciclo';
    const falta = (posicao - de + sequencia.length) % sequencia.length;
    return falta === 0 ? (sessao ? 'a seguir' : 'da vez') : falta === 1 && !sessao ? 'a seguir' : 'depois';
  };
  const comecar = () => { if (doDia && !estudar(doDia, proximo?.id)) setCiclo(true); };

  return <AppLayout>
    <div className="elemental-system idiomas">
      <nav className="ds-trilha" aria-label="Navegação de Idiomas"><Link className="ds-elo" to={areaHref('ar', AREA_COMUNICACAO)}><ArrowLeft size={16} aria-hidden="true" />Comunicação</Link>
        {idiomas.length > 0 && <button type="button" className="idi-engrenagem" aria-label="Ajustes de Idiomas" onClick={() => setAjustes(true)}><Settings2 size={20} aria-hidden="true" /></button>}</nav>
      <header className="ds-topo-guia idi-topo"><h1>Idiomas</h1><p>{aviso || 'Cada tópico é uma janela da torre.'}</p></header>

      {!doDia ? <section className="idi-dia" aria-labelledby={`${id}-vazio`}>
        <TorreViva codigo={null} andares={SEM_JANELAS} rotulo="Uma torre à noite, ainda sem janelas" />
        <div className="ds-convite">
          <i className="ds-convite-medalhao" aria-hidden="true"><Languages size={26} /></i>
          <h2 id={`${id}-vazio`}>Erga a sua primeira torre</h2>
          <p>Escolha um idioma. Oito já vêm com o mapa pronto, do primeiro nível ao último.</p>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setNovo(true)}>Escolher um idioma</button>
        </div>
      </section> : <section className="idi-dia" aria-labelledby={`${id}-dia`}>
        <div className="idi-dia-nome"><p>{situacao === 'feito' ? 'Você estudou' : situacao === 'livre' ? 'Hoje é dia livre' : situacao === 'sem-ciclo' ? 'Sua torre' : 'Hoje é dia de'}</p><h2 id={`${id}-dia`}>{doDia.nome}</h2></div>
        {prontos ? <Link className="idi-dia-torre" to={`/idiomas/${doDia.id}`} draggable={false} aria-label={`Abrir a torre de ${doDia.nome}: domina ${andares.reduce((soma, item) => soma + item.conta.domino, 0)} de ${andares.reduce((soma, item) => soma + item.conta.total, 0)} tópicos`}>
          <TorreViva key={doDia.id} codigo={doDia.codigo} andares={andares.map(item => item.janelas)} /></Link> : <div className="idi-torre" />}
        {situacao === 'feito' && sessao ? <>
          <div className="idi-dia-texto"><h3>Estudo de hoje feito</h3><p>{[tempoDeEstudo(sessao.timeSpentMinutes), resumoDoEstudo(doDia, sessao.estudo)].filter(Boolean).join(' · ')}</p></div>
          {sessao.estudo && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setContando(true)}>{resumoDoEstudo(doDia, sessao.estudo) ? 'Corrigir o que estudou' : 'Contar o que estudou'}</button>}
        </> : <>
          {situacao === 'sem-ciclo' ? <div className="idi-dia-texto"><h3>Coloque o estudo nos Ciclos</h3><p>Escolha os dias e o tempo. Com mais de um idioma, eles se revezam.</p></div>
            : proximo ? <div className="idi-dia-texto"><h3 lang={doDia.codigo ?? undefined}>{proximo.nome}</h3>
              <p>{[estadoDe(doDia, proximo.id) === 'revisar' ? 'Para revisar' : estadoDe(doDia, proximo.id) === 'estudando' ? 'Em estudo' : 'O próximo', andares.find(item => item.nivel === proximo.nivel)?.rotulo, `${habit?.plannedTimeMinutes ?? 0} min`].join(' · ')}</p></div>
              : <div className="idi-dia-texto"><h3>Estudo livre</h3><p>{habit?.plannedTimeMinutes ?? 0} min</p></div>}
          {situacao === 'livre' ? <Link className="ds-botao" data-tipo="secundario" to={`/idiomas/${doDia.id}`}>Abrir a torre</Link>
            : <button type="button" className="ds-botao" data-tipo="primario" onClick={comecar}>{situacao === 'sem-ciclo' ? 'Montar o ciclo' : situacao === 'rodando' ? 'Voltar ao estudo' : 'Estudar agora'}</button>}
        </>}
      </section>}

      {comPalavras && vencidas > 0 && <Link className="idi-cartao idi-cartao-elo" to={`/idiomas/${comPalavras.id}?aba=palavras&rever=1`}>
        <span><strong>{vencidas} {vencidas === 1 ? 'palavra' : 'palavras'} para rever</strong><small>{comPalavras.nome}</small></span><ChevronRight size={20} aria-hidden="true" /></Link>}

      {idiomas.length > 0 && <>
        <section className="ds-moldura" aria-labelledby={`${id}-torres`}>
          <h2 id={`${id}-torres`} className="ds-titulo-ornado">Suas torres</h2>
          <ul className="idi-torres">{idiomas.map(idioma => { const dele = andaresDe(idioma), atual = andarAtual(dele);
            return <li key={idioma.id}><Link to={`/idiomas/${idioma.id}`}>{prontos ? <TorreFoto codigo={idioma.codigo} andares={dele.map(item => item.janelas)} /> : <span className="idi-torre-foto" />}
              <strong>{idioma.nome}</strong><small>{atual.conta.total ? `${atual.rotulo} · ` : ''}{quando(idioma)}</small></Link></li>; })}</ul>
          <div className="idi-moldura-pe"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Idioma</button></div>
        </section>
        {habit && <section className="ds-moldura idi-moldura" aria-labelledby={`${id}-semana`}>
          <h2 id={`${id}-semana`} className="ds-titulo-ornado">Esta semana</h2><p className="idi-nota idi-centro">{total ? `${tempoDeEstudo(total)} de estudo` : 'Nenhum estudo ainda'}</p>
          <ol className="idi-semana">{semana.map(item => <li key={item.dia} data-hoje={item.hoje ? '' : undefined}><Janela estado={item.estudou ? 'domino' : 'nao-vi'} /><span aria-hidden="true">{item.letra}</span><span className="sr-only">{item.nome}: {item.estudou ? 'estudou' : 'sem estudo'}</span></li>)}</ol>
        </section>}
      </>}
    </div>

    <Folha aberta={ajustes} aoFechar={() => setAjustes(false)} titulo="Ajustes de Idiomas" descricao="O ciclo de estudo." >
      <CicloNosAjustes aoEditar={() => { setAjustes(false); setCiclo(true); }} /></Folha>
    <JanelaDoIdioma aberta={novo} aoFechar={() => setNovo(false)} aoSalvar={salvo => { setNovo(false); toast(`${salvo.nome} entrou na sua lista.`); }} />
    <JanelaDoCiclo aberta={ciclo} selecionados={sequencia.length ? sequencia.map(item => item.id) : doDia ? [doDia.id] : []} aoFechar={() => setCiclo(false)} aoSalvar={() => { setCiclo(false); toast('O ciclo de estudo está salvo.'); }} />
    {sessao?.estudo && estudado && <ContarEstudo aberta={contando} aoFechar={() => setContando(false)} sessao={sessao} idioma={estudado} date={new Date()} />}
  </AppLayout>;
}

export default Idiomas;
