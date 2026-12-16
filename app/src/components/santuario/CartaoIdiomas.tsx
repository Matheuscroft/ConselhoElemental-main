import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Languages } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { completionDay } from '@/lib/cycles/completion-day';
import { contar, topicosDe } from '@/lib/idiomas/idiomas';
import { useMapas } from '@/lib/idiomas/useMapas';
import { findStudyHabit, idiomaDaVez, minutosNaSemana } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/** O atalho do estudo no painel do Santuário: o idioma da vez e se o dia está feito. Marcar continua em Ciclos. */
export function CartaoIdiomas({ tamanho }: { tamanho: TamanhoCartao }) {
  const habits = useAppStore(state => state.habits), idiomas = useAppStore(state => state.idiomas);
  const agora = new Date();
  const idioma = idiomaDaVez(habits, idiomas, agora), habit = findStudyHabit(habits);
  useMapas([idioma?.codigo ?? null]);
  const feito = !!idioma && !!habit?.completions.some(item => completionDay(item).toDateString() === agora.toDateString());
  const hoje = !!idioma && useAppStore.getState().getHabitsForDate(agora).some(item => item.id === habit?.id);

  const nome = idioma?.nome ?? (idiomas.length ? 'Escolha o idioma da vez' : 'Nenhum idioma ainda');
  const situacao = !idioma ? '' : feito ? 'Estudado hoje' : hoje ? 'Falta estudar hoje' : 'Sem estudo hoje';
  const estudando = idioma ? contar(idioma, topicosDe(idioma)).estudando : 0;
  const semana = idioma ? [`${minutosNaSemana(habits, idioma.id, agora)} min na semana`, estudando ? `${estudando} em estudo` : null].filter(Boolean).join(' · ') : '';

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="ar" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/idiomas" aria-label={[`Idiomas: ${nome}`, semana, situacao].filter(Boolean).join('. ') + '.'}>Idiomas</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const selo = <span className="sp-treino-selo" data-feito={feito ? '' : undefined} aria-hidden="true">{feito ? <Check size={26} /> : <Languages size={26} />}</span>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{situacao && <small>{situacao}</small>}</div>;
  const botao = idioma && hoje && !feito && <Link className="ds-elo sp-marcar sp-treino-botao" to="/ciclos"><Languages size={14} aria-hidden="true" />Estudar</Link>;

  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}{selo}
    <p className="sp-treino-legenda">{feito ? 'Estudado hoje' : nome}</p></div>;

  if (tamanho === '2x1') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className="sp-linha-larga">{selo}{texto}{botao}</div>{semana && <p className="sp-treino-mais">{semana}</p>}</div>;

  return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}>{selo}{texto}</div>
    {semana && <p className="sp-treino-mais">{semana}</p>}{botao}</div>;
}
