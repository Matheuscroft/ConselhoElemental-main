import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Play } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { FitnessGlyph } from '@/components/fitness-kit/FitnessGlyph';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { useWeekStartsOnPreference } from '@/lib/temporal/preferences';
import { semanaTreinada, treinoDoDia, ultimoTreino } from '@/lib/workout/cartao-treino';
import { getWorkoutPresentation } from '@/lib/workout/workout-focus';
import type { TamanhoCartao } from '@/lib/santuario/painel';

const INICIAIS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const exerciciosEm = (quantos: number) => `${quantos} ${quantos === 1 ? 'exercício' : 'exercícios'}`;

/** O cartão de treinos no painel do Santuário: o treino de hoje, com um toque para começar ou continuar. */
export function CartaoTreino({ tamanho }: { tamanho: TamanhoCartao }) {
  const navigate = useNavigate();
  // O dia sai do próprio store; estas três leituras fazem o cartão redesenhar quando a agenda muda.
  useAppStore(state => state.habits);
  useAppStore(state => state.cycleSequences);
  useAppStore(state => state.sequenceMemberships);
  const templates = useWorkoutStore(state => state.templates), catalog = useWorkoutStore(state => state.nativeCatalog);
  const ativa = useWorkoutStore(state => state.activeNativeSession), historico = useWorkoutStore(state => state.nativeHistory);
  const comecar = useWorkoutStore(state => state.beginHabitWorkout);
  const { weekStartsOn } = useWeekStartsOnPreference();
  const [erro, setErro] = useState('');

  const agora = new Date();
  const { situacao, habit, templateId, outros } = treinoDoDia(useAppStore.getState().getHabitsForDate(agora), ativa, agora);
  const template = templates.find(item => item.id === templateId);
  const foco = getWorkoutPresentation(template, catalog);
  const exercicios = situacao === 'andamento' ? ativa!.exerciseResults : template?.exercises ?? [];
  const resolvidos = situacao === 'andamento' ? ativa!.exerciseResults.filter(item => item.sets.length && item.sets.every(set => set.completed || set.skipped)).length : 0;
  const minutos = habit?.plannedTimeMinutes ?? template?.estimatedDurationMinutes;
  const ultimo = ultimoTreino(historico, agora);
  /** Sem nada cadastrado, o cartão vira um convite: texto quieto e um sinal de mais. */
  const vazio = situacao === 'livre' && templates.length === 0;

  const nome = situacao === 'andamento' ? ativa!.nameSnapshot : situacao === 'livre' ? (templates.length ? 'Sem treino hoje' : 'Nenhum treino ainda') : habit!.title;
  const detalhe = situacao === 'andamento' ? `Em andamento · ${resolvidos} de ${exerciciosEm(exercicios.length)}`
    : situacao === 'feito' ? 'Feito hoje'
      : situacao === 'pendente' ? (template ? [exerciciosEm(exercicios.length), minutos ? `${minutos} min` : '', outros ? `+${outros} hoje` : ''].filter(Boolean).join(' · ') : 'Fora da biblioteca')
        : templates.length ? (ultimo && tamanho !== '2x2' ? `Último: ${ultimo.quando}` : '') : 'Monte o primeiro';

  const continuar = situacao === 'andamento' ? `/fitness/ativo/${ativa!.id}` : null;
  const executar = () => {
    try { navigate(`/fitness/ativo/${comecar(habit!.id).id}`); }
    catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível iniciar o treino.'); }
  };
  const botao = (continuar || (situacao === 'pendente' && template)) && <button type="button" className="ds-elo sp-marcar sp-treino-botao"
    aria-label={`${continuar ? 'Continuar' : 'Executar'} ${nome}`} onClick={() => continuar ? navigate(continuar) : executar()}>
    <Play size={14} aria-hidden="true" />{continuar ? 'Continuar' : 'Executar'}</button>;

  const selo = <span className="sp-treino-selo" data-feito={situacao === 'feito' ? '' : undefined} aria-hidden="true">
    {situacao === 'feito' ? <Check size={26} />
      /* Sem um foco de verdade (nada escolhido, ou treino misto), vale o halter do próprio módulo. */
      : template && foco.icon !== 'mixed' ? <FitnessGlyph name={foco.icon} size={32} /> : <ArcaneIcon name="treino" size={34} />}</span>;
  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="treino" size={22} className="sp-sigilo" />
    {/* No menor não há botão: com uma sessão aberta, o cartão leva direto a ela. */}
    <h3><Link className="sp-esticado" to={tamanho === '1x1' && continuar ? continuar : '/fitness'} aria-label={`Treinos: ${nome}.${detalhe ? ` ${detalhe}.` : ''}`}>Treinos</Link></h3>
    {situacao === 'feito' ? <span className="sp-feito" aria-hidden="true"><Check size={14} /></span> : tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div>;
  const falha = erro && <p className="sp-erro" role="alert">{erro}</p>;

  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <p className="sp-valor" data-texto><strong>{nome}</strong>{(situacao === 'andamento' ? `${resolvidos} de ${exercicios.length}` : detalhe) && <small>{situacao === 'andamento' ? `Em andamento · ${resolvidos} de ${exercicios.length}` : detalhe}</small>}</p></div>;

  if (tamanho === '2x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-linha-larga">{selo}{texto}{botao}</div>{falha}</div>;

  // No alto de uma coluna só há espaço para dois nomes antes do botão.
  const quantos = tamanho === '1x2' ? 2 : 3;
  const lista = exercicios.length > 0 && <><ul className="sp-treino-lista">{exercicios.slice(0, quantos).map(item => <li key={item.id}>{item.exerciseNameSnapshot}</li>)}</ul>
    {exercicios.length > quantos && <p className="sp-treino-mais">+{exercicios.length - quantos} mais</p>}</>;

  if (tamanho === '1x2') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-treino-topo">{selo}{texto}</div>{lista}{botao}{falha}</div>;

  const semana = semanaTreinada(historico, agora, weekStartsOn), treinados = semana.filter(item => item.treinou).length;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-linha-larga">{selo}{texto}{botao}</div>{lista}{falha}
    <ul className="sp-treino-semana" aria-label={`${treinados} ${treinados === 1 ? 'dia treinado' : 'dias treinados'} nesta semana`}>
      {semana.map(item => <li key={item.dia.getDay()} data-treinou={item.treinou ? '' : undefined} data-hoje={item.hoje ? '' : undefined} aria-hidden="true"><i /><small>{INICIAIS[item.dia.getDay()]}</small></li>)}
    </ul>
    {ultimo && <p className="sp-treino-mais">Último: {ultimo.nome}, {ultimo.quando}</p>}
  </div>;
}
