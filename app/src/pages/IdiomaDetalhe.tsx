import { useId, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, PauseCircle, PencilLine, Trash2 } from 'lucide-react';
import { AvisoDeFocoDoIdioma } from '@/components/idiomas/AvisoDeFoco';
import { Bandeira, saudacaoDe } from '@/components/idiomas/Bandeira';
import { HabilidadesDoIdioma } from '@/components/idiomas/HabilidadesDoIdioma';
import { JanelaDoCiclo } from '@/components/idiomas/JanelaDoCiclo';
import { JanelaDoIdioma } from '@/components/idiomas/JanelaDoIdioma';
import { LivrosEExportar } from '@/components/idiomas/LivrosEExportar';
import { MapaDoIdioma } from '@/components/idiomas/MapaDoIdioma';
import { NivelamentoDoIdioma } from '@/components/idiomas/NivelamentoDoIdioma';
import { PerguntaFirme } from '@/components/idiomas/PerguntaFirme';
import { ProvasDoIdioma } from '@/components/idiomas/ProvasDoIdioma';
import { tempoDeEstudo } from '@/components/idiomas/tempo';
import { VocabularioDoIdioma } from '@/components/idiomas/VocabularioDoIdioma';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { AppLayout } from '@/components/layout';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { completionDay } from '@/lib/cycles/completion-day';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { palavrasParaRevisar } from '@/lib/idiomas/conveniencia';
import { temNivelamento } from '@/lib/idiomas/nivelamento';
import { useMapas } from '@/lib/idiomas/useMapas';
import { FONTES, HABILIDADES, topicosDe } from '@/lib/idiomas/idiomas';
import { findStudyHabit, idiomaDaVez, minutosNaSemana, sequenciaDe, sessoesDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import './idiomas.css';

const ABAS = [{ id: 'mapa', nome: 'Mapa' }, { id: 'habilidades', nome: 'Habilidades' }, { id: 'vocabulario', nome: 'Vocabulário' }, { id: 'provas', nome: 'Provas' }, { id: 'nivelamento', nome: 'Nivelamento' }, { id: 'livros', nome: 'Livros e exportar' }] as const;
type Aba = typeof ABAS[number]['id'];

/** A página de um idioma: o que é dele (meta, motivo, estudo), a pergunta "continua firme?" e o mapa. */
export function IdiomaDetalhe() {
  const id = useId();
  const { idiomaId } = useParams<{ idiomaId: string }>();
  const idiomas = useAppStore(state => state.idiomas);
  const habits = useAppStore(state => state.habits);
  const { removeIdioma, stopStudy, salvarCiclo } = useAppStore.getState();
  const [editando, setEditando] = useState(false);
  const [planejando, setPlanejando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [aba, setAba] = useState<Aba>('mapa');
  // Preenchido junto com a remoção: o redirecionamento abaixo leva o aviso para a lista.
  const [saiu, setSaiu] = useState('');

  const idioma = idiomas.find(item => item.id === idiomaId);
  const mapaPronto = useMapas([idioma?.codigo ?? null]);
  if (!idioma) return <Navigate to="/idiomas" replace state={{ aviso: saiu }} />;
  if (!mapaPronto) return <p className="p-8 text-white" data-abertura-espera="">Preparando o mapa…</p>;

  const habit = findStudyHabit(habits);
  const daVez = habit ? idiomaDaVez(habits, idiomas) : null;
  const sequencia = daVez ? sequenciaDe(idiomas) : [];
  const posicao = sequencia.findIndex(item => item.id === idioma.id);
  const saudacao = saudacaoDe(idioma.codigo);
  const sessoes = sessoesDe(habits, idioma.id).slice(0, 5);
  const semana = minutosNaSemana(habits, idioma.id);

  const tirarDoCiclo = () => {
    const restantes = sequencia.filter(item => item.id !== idioma.id).map(item => item.id);
    if (!habit || !restantes.length) stopStudy();
    else salvarCiclo(restantes, { recurrenceType: habit.recurrenceType, recurrenceConfig: habit.recurrenceConfig, minutos: habit.plannedTimeMinutes ?? 1 });
    setMensagem(`${idioma.nome} saiu dos Ciclos. As sessões feitas ficam.`);
  };

  return <AppLayout>
    <div className="elemental-system idiomas">
      <nav aria-label="Navegação de Idiomas">
        <Link className="ds-elo" to="/idiomas"><ArrowLeft size={16} aria-hidden="true" />Idiomas</Link>
      </nav>
      <header className="idiomas-topo idiomas-capa">
        <Bandeira codigo={idioma.codigo} bandeira={idioma.bandeira} nome={idioma.nome} />
        <div>
          <h1>{idioma.nome}</h1>
          {saudacao && <p className="idiomas-ola" lang={idioma.codigo ?? undefined}>{saudacao.ola} · {saudacao.proprio}</p>}
          {(idioma.nivelDesejado || idioma.motivo) && <p>{[idioma.nivelDesejado ? `Meta ${idioma.nivelDesejado}` : null, idioma.motivo].filter(Boolean).join(' · ')}</p>}
        </div>
      </header>
      <div className="idi-filete" aria-hidden="true" />
      <div className="idiomas-acoes">
        <button type="button" className="ds-elo" onClick={() => setEditando(true)}><PencilLine size={16} aria-hidden="true" />Editar</button>
        <button type="button" className="ds-elo" onClick={() => setRemovendo(true)}><Trash2 size={16} aria-hidden="true" />Remover</button>
      </div>
      <p className="idiomas-mensagem" role="status">{mensagem}</p>

      <section aria-labelledby={`${id}-estudo`}>
        <div className="ds-secao"><h2 id={`${id}-estudo`}>Estudo</h2></div>
        <div className="idiomas-da-vez">
          {habit && posicao >= 0 ? <>
            <strong className="idi-rotulo">{sequencia.length > 1 ? `${daVez?.id === idioma.id ? 'Da vez' : `${posicao + 1}º`} na sequência de ${sequencia.length} idiomas` : 'Este é o único idioma dos Ciclos'}</strong>
            <small>{tempoDeEstudo(semana)} nesta semana · {resumoDaAgenda({ type: habit.recurrenceType, config: habit.recurrenceConfig })} · {habit.plannedTimeMinutes} min</small>
            <div className="idiomas-acoes">
              <Link className="ds-elo" to="/ciclos">Ver em Ciclos<ArrowUpRight size={16} aria-hidden="true" /></Link>
              <button type="button" className="ds-elo" onClick={() => setPlanejando(true)}><PencilLine size={16} aria-hidden="true" />Editar o ciclo</button>
              <button type="button" className="ds-elo" onClick={tirarDoCiclo}><PauseCircle size={16} aria-hidden="true" />Tirar este idioma</button>
            </div>
          </> : <>
            <small>{idioma.nome} não está nos Ciclos.{semana ? ` ${tempoDeEstudo(semana)} nesta semana.` : ''}</small>
            <div className="idiomas-acoes"><button type="button" className="idi-fita" onClick={() => setPlanejando(true)}>{sequencia.length ? 'Juntar ao ciclo' : 'Colocar nos Ciclos'}</button></div>
          </>}
          {sessoes.length > 0 && <details>
            <summary>Sessões recentes</summary>
            <ul>{sessoes.map(sessao => <li key={sessao.id}>{[completionDay(sessao).toLocaleDateString('pt-BR'), tempoDeEstudo(sessao.timeSpentMinutes),
              topicosDe(idioma).find(item => item.id === sessao.estudo?.topicoId)?.nome, HABILIDADES.filter(item => sessao.estudo?.habilidades?.includes(item.id)).map(item => item.nome).join(', '),
              FONTES.find(item => item.id === sessao.estudo?.fonte)?.nome].filter(Boolean).join(' · ')}</li>)}</ul>
          </details>}
        </div>
      </section>

      <AvisoDeFocoDoIdioma idioma={idioma} />
      <PerguntaFirme idioma={idioma} />

      <nav className="idiomas-abas" aria-label={`Seções de ${idioma.nome}`}>
        {ABAS.filter(item => item.id !== 'nivelamento' || temNivelamento(idioma.codigo)).map(item => <button key={item.id} type="button" className="ds-elo" aria-pressed={aba === item.id} onClick={() => setAba(item.id)}>
          {item.nome}{item.id === 'vocabulario' && palavrasParaRevisar(idioma, dailyDateKey(new Date())).length > 0 ? ` (${palavrasParaRevisar(idioma, dailyDateKey(new Date())).length})` : ''}
        </button>)}
      </nav>
      {aba === 'mapa' && <MapaDoIdioma key={idioma.id} idioma={idioma} />}
      {aba === 'habilidades' && <HabilidadesDoIdioma idioma={idioma} />}
      {aba === 'vocabulario' && <VocabularioDoIdioma idioma={idioma} />}
      {aba === 'provas' && <ProvasDoIdioma idioma={idioma} />}
      {aba === 'nivelamento' && <NivelamentoDoIdioma idioma={idioma} />}
      {aba === 'livros' && <LivrosEExportar idioma={idioma} />}
    </div>

    <JanelaDoIdioma aberta={editando} idioma={idioma} aoFechar={() => setEditando(false)} aoSalvar={salvo => { setEditando(false); setMensagem(`${salvo.nome} atualizado.`); }} />
    <JanelaDoCiclo aberta={planejando} selecionados={posicao >= 0 ? sequencia.map(item => item.id) : [...sequencia.map(item => item.id), idioma.id]}
      aoFechar={() => setPlanejando(false)} aoSalvar={() => { setPlanejando(false); setMensagem('O ciclo de estudo está salvo.'); }} />

    <AlertDialog open={removendo} onOpenChange={setRemovendo}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover {idioma.nome}?</AlertDialogTitle>
          <AlertDialogDescription>O que você marcou no mapa e os tópicos que criou saem junto. As sessões feitas e os pontos ficam. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction className="bg-red-600 text-white hover:bg-red-700" onClick={() => { setSaiu(`${idioma.nome} saiu da lista.`); removeIdioma(idioma.id); }}>Remover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

export default IdiomaDetalhe;
