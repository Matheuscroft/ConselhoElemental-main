import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Languages, PauseCircle, PencilLine, Plus, Trash2 } from 'lucide-react';
import { MapaDoIdioma } from '@/components/idiomas/MapaDoIdioma';
import { PlanoDoEstudo } from '@/components/idiomas/PlanoDoEstudo';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { completionDay } from '@/lib/cycles/completion-day';
import { AREA_COMUNICACAO, CATALOGO, FONTES, HABILIDADES, contar, niveisDe, temMapaPronto, topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import { ESCALAS } from '@/lib/idiomas/mapa';
import { findStudyHabit, idiomaDaVez, minutosNaSemana, sessoesDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import './idiomas.css';

/** `codigo` vazio: um idioma fora do catálogo, com o nome que a pessoa der. */
interface Rascunho { id?: string; codigo: string; nome: string; motivo: string; nivelDesejado: string }

const tempo = (minutos: number) => minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`;

export function Idiomas() {
  const id = useId();
  const idiomas = useAppStore(state => state.idiomas);
  const habits = useAppStore(state => state.habits);
  const { addIdioma, updateIdioma, removeIdioma, stopStudy } = useAppStore.getState();
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<Rascunho | null>(null);
  const [planoDe, setPlanoDe] = useState<Idioma | null>(null);
  const [remocao, setRemocao] = useState<Idioma | null>(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  const daVez = idiomaDaVez(habits, idiomas);
  const habit = findStudyHabit(habits);
  const aberto = idiomas.find(item => item.id === escolhido) ?? daVez ?? idiomas[0] ?? null;
  const livres = CATALOGO.filter(item => !idiomas.some(idioma => idioma.codigo === item.codigo));
  const sessoes = daVez ? sessoesDe(habits, daVez.id).slice(0, 5) : [];

  const abrir = (idioma?: Idioma) => {
    setErro('');
    setEdicao(idioma ? { id: idioma.id, codigo: idioma.codigo ?? '', nome: idioma.nome, motivo: idioma.motivo, nivelDesejado: idioma.nivelDesejado ?? '' }
      : { codigo: livres[0]?.codigo ?? '', nome: '', motivo: '', nivelDesejado: '' });
  };
  const escalaDoRascunho = edicao ? idiomas.find(item => item.id === edicao.id)?.escala ?? CATALOGO.find(item => item.codigo === edicao.codigo)?.escala ?? 'cefr' : 'cefr';

  const salvar = () => {
    if (!edicao) return;
    try {
      const entrada = { codigo: edicao.codigo || null, nome: edicao.nome, motivo: edicao.motivo, nivelDesejado: edicao.nivelDesejado || null };
      const idioma = edicao.id ? updateIdioma(edicao.id, entrada) : addIdioma(entrada);
      setEscolhido(idioma.id);
      setMensagem(edicao.id ? `${idioma.nome} atualizado.` : `${idioma.nome} entrou na sua lista.`);
      setEdicao(null);
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  };

  return <AppLayout>
    <div className="elemental-system idiomas">
      <nav aria-label="Navegação de Idiomas">
        <Link className="ds-elo" to={areaHref('ar', AREA_COMUNICACAO)}><ArrowLeft size={16} aria-hidden="true" />Comunicação</Link>
      </nav>
      <header className="idiomas-topo">
        <h1>Idiomas</h1>
        <p>O que existe para aprender em cada idioma, o que você já domina e o que vai estudar.</p>
      </header>

      {daVez && habit && <section aria-labelledby={`${id}-vez`}>
        <div className="ds-secao"><h2 id={`${id}-vez`}>Idioma da vez</h2></div>
        <div className="idiomas-da-vez">
          <strong>{daVez.nome}{daVez.nivelDesejado ? ` · meta ${daVez.nivelDesejado}` : ''}</strong>
          {daVez.motivo && <small>{daVez.motivo}</small>}
          <small>{tempo(minutosNaSemana(habits, daVez.id))} nesta semana · {contar(daVez, topicosDe(daVez)).estudando} em estudo</small>
          <small>{resumoDaAgenda({ type: habit.recurrenceType, config: habit.recurrenceConfig })} · {habit.plannedTimeMinutes} min</small>
          <div className="idiomas-acoes">
            <Link className="ds-elo" to="/ciclos">Ver em Ciclos<ArrowUpRight size={16} aria-hidden="true" /></Link>
            <button type="button" className="ds-elo" onClick={() => setPlanoDe(daVez)}><PencilLine size={16} aria-hidden="true" />Dias e tempo</button>
            <button type="button" className="ds-elo" onClick={() => { stopStudy(); setMensagem(`${daVez.nome} saiu dos Ciclos. As sessões feitas ficam.`); }}><PauseCircle size={16} aria-hidden="true" />Tirar dos Ciclos</button>
          </div>
          {sessoes.length > 0 && <details>
            <summary>Sessões recentes</summary>
            <ul>{sessoes.map(sessao => <li key={sessao.id}>{[completionDay(sessao).toLocaleDateString('pt-BR'), tempo(sessao.timeSpentMinutes),
              topicosDe(daVez).find(item => item.id === sessao.estudo?.topicoId)?.nome, HABILIDADES.filter(item => sessao.estudo?.habilidades?.includes(item.id)).map(item => item.nome).join(', '),
              FONTES.find(item => item.id === sessao.estudo?.fonte)?.nome].filter(Boolean).join(' · ')}</li>)}</ul>
          </details>}
        </div>
      </section>}

      <section aria-labelledby={`${id}-lista`}>
        <div className="ds-secao"><h2 id={`${id}-lista`}>Seus idiomas</h2>
          <button type="button" className="ds-elo" onClick={() => abrir()}><Plus size={16} aria-hidden="true" />Adicionar idioma</button></div>
        <p className="idiomas-mensagem" role="status">{mensagem}</p>
        {!idiomas.length ? <p className="idiomas-nota">Nenhum idioma ainda. Inglês, espanhol, italiano e francês já vêm com um mapa pronto; nos outros, você acrescenta os tópicos.</p>
          : <ul className="idiomas-lista">{idiomas.map(idioma => {
            const conta = contar(idioma, topicosDe(idioma));
            return <li key={idioma.id} data-aberto={aberto?.id === idioma.id ? '' : undefined}>
              <div className="idiomas-dados">
                <strong>{idioma.nome}{daVez?.id === idioma.id ? ' · da vez' : ''}</strong>
                <small>{[idioma.nivelDesejado ? `Meta ${idioma.nivelDesejado}` : null, conta.total ? `domina ${conta.domino} de ${conta.total}` : 'sem tópicos ainda', conta.estudando ? `${conta.estudando} em estudo` : null].filter(Boolean).join(' · ')}</small>
              </div>
              <div className="idiomas-acoes">
                <button type="button" className="ds-elo" aria-pressed={aberto?.id === idioma.id} aria-label={`Ver o mapa de ${idioma.nome}`} onClick={() => setEscolhido(idioma.id)}><Languages size={16} aria-hidden="true" />Mapa</button>
                {daVez?.id !== idioma.id && <button type="button" className="ds-elo" aria-label={`Colocar ${idioma.nome} nos Ciclos`} onClick={() => setPlanoDe(idioma)}>Colocar nos Ciclos</button>}
                <button type="button" className="ds-elo" aria-label={`Editar ${idioma.nome}`} onClick={() => abrir(idioma)}><PencilLine size={16} aria-hidden="true" />Editar</button>
                <button type="button" className="ds-elo" aria-label={`Remover ${idioma.nome}`} onClick={() => setRemocao(idioma)}><Trash2 size={16} aria-hidden="true" />Remover</button>
              </div>
            </li>;
          })}</ul>}
      </section>

      {aberto && <MapaDoIdioma key={aberto.id} idioma={aberto} />}
    </div>

    <Dialog open={!!edicao} onOpenChange={estaAberto => { if (!estaAberto) setEdicao(null); }}>
      <DialogContent className="elemental-system idiomas idiomas-janela">
        <DialogHeader>
          <DialogTitle>{edicao?.id ? 'Editar idioma' : 'Novo idioma'}</DialogTitle>
          <DialogDescription>Por que você estuda e aonde quer chegar.</DialogDescription>
        </DialogHeader>
        {edicao && <form className="idiomas-form" onSubmit={event => { event.preventDefault(); salvar(); }}>
          {!edicao.id && <label>Idioma<select value={edicao.codigo} onChange={event => setEdicao({ ...edicao, codigo: event.target.value, nivelDesejado: '' })}>
            {livres.map(item => <option key={item.codigo} value={item.codigo}>{item.nome}{temMapaPronto(item.codigo) ? ' (com mapa pronto)' : ''}</option>)}
            <option value="">Outro</option>
          </select></label>}
          {!edicao.codigo && <label>Nome do idioma<input required maxLength={60} value={edicao.nome} onChange={event => setEdicao({ ...edicao, nome: event.target.value })} /></label>}
          <label>Motivo (opcional)<input maxLength={300} placeholder="Ex.: conversar numa viagem" value={edicao.motivo} onChange={event => setEdicao({ ...edicao, motivo: event.target.value })} /></label>
          <label>Nível desejado (opcional)<select value={edicao.nivelDesejado} onChange={event => setEdicao({ ...edicao, nivelDesejado: event.target.value })}>
            <option value="">Sem meta de nível</option>
            {(edicao.id ? niveisDe({ escala: escalaDoRascunho }) : ESCALAS[escalaDoRascunho]).map(nivel => <option key={nivel} value={nivel}>{nivel}</option>)}
          </select></label>
          {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
          <div className="idiomas-acoes">
            <button type="submit" className="ds-botao">{edicao.id ? 'Salvar' : 'Adicionar'}</button>
            <button type="button" className="ds-elo" onClick={() => setEdicao(null)}>Cancelar</button>
          </div>
        </form>}
      </DialogContent>
    </Dialog>

    <Dialog open={!!planoDe} onOpenChange={estaAberto => { if (!estaAberto) setPlanoDe(null); }}>
      <DialogContent className="elemental-system idiomas idiomas-janela">
        <DialogHeader>
          <DialogTitle>{planoDe?.nome} nos Ciclos</DialogTitle>
          <DialogDescription>Escolha os dias da semana e o tempo.</DialogDescription>
        </DialogHeader>
        {planoDe && <PlanoDoEstudo idioma={planoDe} aoCancelar={() => setPlanoDe(null)} aoSalvar={() => { setMensagem(`${planoDe.nome} está nos Ciclos.`); setPlanoDe(null); }} />}
      </DialogContent>
    </Dialog>

    <AlertDialog open={!!remocao} onOpenChange={estaAberto => { if (!estaAberto) setRemocao(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover {remocao?.nome}?</AlertDialogTitle>
          <AlertDialogDescription>O que você marcou no mapa e os tópicos que criou saem junto. As sessões feitas e os pontos ficam. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction className="bg-red-600 text-white hover:bg-red-700" onClick={() => { if (remocao) { removeIdioma(remocao.id); setMensagem(`${remocao.nome} saiu da lista.`); } }}>Remover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

export default Idiomas;
