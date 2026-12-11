import { useId, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, PauseCircle, PencilLine, Trash2 } from 'lucide-react';
import { AvisoDeFocoDoIdioma } from '@/components/idiomas/AvisoDeFoco';
import { Bandeira, saudacaoDe } from '@/components/idiomas/Bandeira';
import { JanelaDoCiclo } from '@/components/idiomas/JanelaDoCiclo';
import { JanelaDoIdioma } from '@/components/idiomas/JanelaDoIdioma';
import { MapaDoIdioma } from '@/components/idiomas/MapaDoIdioma';
import { PerguntaFirme } from '@/components/idiomas/PerguntaFirme';
import { tempoDeEstudo } from '@/components/idiomas/tempo';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { AppLayout } from '@/components/layout';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { completionDay } from '@/lib/cycles/completion-day';
import { FONTES, HABILIDADES, topicosDe } from '@/lib/idiomas/idiomas';
import { findStudyHabit, idiomaDaVez, minutosNaSemana, sequenciaDe, sessoesDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import './idiomas.css';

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
  // Preenchido junto com a remoção: o redirecionamento abaixo leva o aviso para a lista.
  const [saiu, setSaiu] = useState('');

  const idioma = idiomas.find(item => item.id === idiomaId);
  if (!idioma) return <Navigate to="/idiomas" replace state={{ aviso: saiu }} />;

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
      <div className="idiomas-acoes">
        <button type="button" className="ds-elo" onClick={() => setEditando(true)}><PencilLine size={16} aria-hidden="true" />Editar</button>
        <button type="button" className="ds-elo" onClick={() => setRemovendo(true)}><Trash2 size={16} aria-hidden="true" />Remover</button>
      </div>
      <p className="idiomas-mensagem" role="status">{mensagem}</p>

      <section aria-labelledby={`${id}-estudo`}>
        <div className="ds-secao"><h2 id={`${id}-estudo`}>Estudo</h2></div>
        <div className="idiomas-da-vez">
          {habit && posicao >= 0 ? <>
            <strong>{sequencia.length > 1 ? `${daVez?.id === idioma.id ? 'Da vez' : `${posicao + 1}º`} na sequência de ${sequencia.length} idiomas` : 'Este é o único idioma dos Ciclos'}</strong>
            <small>{tempoDeEstudo(semana)} nesta semana · {resumoDaAgenda({ type: habit.recurrenceType, config: habit.recurrenceConfig })} · {habit.plannedTimeMinutes} min</small>
            <div className="idiomas-acoes">
              <Link className="ds-elo" to="/ciclos">Ver em Ciclos<ArrowUpRight size={16} aria-hidden="true" /></Link>
              <button type="button" className="ds-elo" onClick={() => setPlanejando(true)}><PencilLine size={16} aria-hidden="true" />Editar o ciclo</button>
              <button type="button" className="ds-elo" onClick={tirarDoCiclo}><PauseCircle size={16} aria-hidden="true" />Tirar este idioma</button>
            </div>
          </> : <>
            <small>{idioma.nome} não está nos Ciclos.{semana ? ` ${tempoDeEstudo(semana)} nesta semana.` : ''}</small>
            <div className="idiomas-acoes"><button type="button" className="ds-botao" onClick={() => setPlanejando(true)}>{sequencia.length ? 'Juntar ao ciclo' : 'Colocar nos Ciclos'}</button></div>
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

      <MapaDoIdioma key={idioma.id} idioma={idioma} />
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
