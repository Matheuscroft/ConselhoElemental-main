import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, PencilLine } from 'lucide-react';
import type { Habit, HabitCompletion } from '@/types';
import { completionDay } from '@/lib/cycles/completion-day';
import { ESTADOS_DO_TOPICO, FONTES, HABILIDADES, estadoDe, topicosDe, type EstadoDoTopico, type Fonte, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { useMapas } from '@/lib/idiomas/useMapas';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';
import { sequenciaDe } from '@/stores/app/idiomas';
import '@/pages/idiomas.css';

const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';

/** Tópico, habilidades e fonte da sessão feita, tudo opcional. Nada aqui muda os pontos. */
function Sessao({ sessao, idioma, date }: { sessao: HabitCompletion; idioma: Idioma; date: Date }) {
  const salvo = sessao.estudo!;
  useMapas([idioma.codigo]);
  const topicos = topicosDe(idioma);
  const feito = !!(salvo.topicoId || salvo.habilidades?.length || salvo.fonte);
  const [editando, setEditando] = useState(false);
  const [topicoId, setTopicoId] = useState(salvo.topicoId ?? '');
  const [estado, setEstado] = useState<EstadoDoTopico>(estadoDe(idioma, salvo.topicoId ?? ''));
  const [habilidades, setHabilidades] = useState<readonly Habilidade[]>(salvo.habilidades ?? []);
  const [fonte, setFonte] = useState<Fonte | ''>(salvo.fonte ?? '');
  const [erro, setErro] = useState('');

  if (feito && !editando) return <div className="idiomas-sessao">
    <span>{[topicos.find(item => item.id === salvo.topicoId)?.nome, HABILIDADES.filter(item => salvo.habilidades?.includes(item.id)).map(item => item.nome).join(', '),
      FONTES.find(item => item.id === salvo.fonte)?.nome].filter(Boolean).join(' · ')}</span>
    <button type="button" className="ds-elo" onClick={() => { setEstado(estadoDe(idioma, salvo.topicoId ?? '')); setEditando(true); }}><PencilLine size={16} aria-hidden="true" />Editar</button>
  </div>;

  // Quem está em estudo ou para revisar vem primeiro; o resto, por nível.
  const aVista = topicos.filter(item => !item.oculto || item.id === topicoId);
  const emCurso = aVista.filter(item => ['estudando', 'revisar'].includes(estadoDe(idioma, item.id)));
  const niveis = [...new Set(aVista.map(item => item.nivel))];

  return <form className="idiomas-sessao" onSubmit={event => {
    event.preventDefault();
    try {
      const loja = useAppStore.getState();
      loja.registrarEstudo(date, { topicoId: topicoId || undefined, habilidades, fonte: fonte || undefined });
      if (topicoId && estado !== estadoDe(idioma, topicoId)) loja.marcarTopicos(idioma.id, [topicoId], estado);
      setErro(''); setEditando(false);
    } catch (error) { setErro(erroDe(error)); }
  }}>
    {aVista.length > 0 && <label>Tópico (opcional)<select value={topicoId} onChange={event => { setTopicoId(event.target.value); setEstado(estadoDe(idioma, event.target.value)); }}>
      <option value="">Nenhum</option>
      {emCurso.length > 0 && <optgroup label="Em estudo ou para revisar">{emCurso.map(item => <option key={item.id} value={item.id}>{rotuloDoNivel(idioma.escala, item.nivel)} · {item.nome}</option>)}</optgroup>}
      {niveis.map(nivel => <optgroup key={nivel} label={rotuloDoNivel(idioma.escala, nivel)}>{aVista.filter(item => item.nivel === nivel && !emCurso.includes(item)).map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</optgroup>)}
    </select></label>}
    {topicoId && <label>Como está esse tópico<select value={estado} onChange={event => setEstado(event.target.value as EstadoDoTopico)}>
      {ESTADOS_DO_TOPICO.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
    </select></label>}
    <div role="group" aria-label="Habilidades praticadas" className="idiomas-chips">
      {HABILIDADES.map(item => <button key={item.id} type="button" className="ds-elo" aria-pressed={habilidades.includes(item.id)}
        onClick={() => setHabilidades(atual => atual.includes(item.id) ? atual.filter(outra => outra !== item.id) : [...atual, item.id])}>{item.nome}</button>)}
    </div>
    <label>Fonte (opcional)<select value={fonte} onChange={event => setFonte(event.target.value as Fonte | '')}>
      <option value="">Nenhuma</option>
      {FONTES.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
    </select></label>
    <button type="submit" className="ds-elo" disabled={!topicoId && !habilidades.length && !fonte && !feito}>Salvar</button>
    {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
  </form>;
}

/** Em Ciclos, o ciclo de estudo deixa trocar o idioma, registra o que foi estudado e abre Idiomas. */
export function EstudoDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const idiomas = useAppStore(state => state.idiomas);
  const [erro, setErro] = useState('');
  const idioma = idiomas.find(item => item.id === habit.sourceRefId);
  const sessao = habit.completions.find(item => completionDay(item).toDateString() === date.toDateString());
  const estudado = idiomas.find(item => item.id === sessao?.estudo?.idiomaId);

  return <div className="idiomas-ciclo idiomas">
    <label>{sessao ? 'Próximo estudo' : 'Idioma'}
      <select value={idioma?.id ?? ''} onChange={event => {
        try { useAppStore.getState().trocarIdiomaDaVez(event.target.value); setErro(''); } catch (error) { setErro(erroDe(error)); }
      }}>
        {!idioma && <option value="" disabled>Escolha um idioma</option>}
        {[...sequenciaDe(idiomas), ...idiomas.filter(item => item.ciclo == null)].map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
      </select>
    </label>
    {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
    {sessao && estudado && <>
      <small>Estudado neste dia: {estudado.nome}</small>
      <Sessao key={sessao.id} sessao={sessao} idioma={estudado} date={date} />
    </>}
    <div className="idiomas-acoes">
      <Link className="ds-elo" to="/idiomas">Abrir Idiomas<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
  </div>;
}
