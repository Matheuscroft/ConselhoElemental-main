import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { TorreSimples } from '@/components/idiomas/TorreSimples';
import { completionDay } from '@/lib/cycles/completion-day';
import { andaresDe } from '@/lib/idiomas/torre';
import { useMapas } from '@/lib/idiomas/useMapas';
import { findStudyHabit, idiomaDaVez, minutosNaSemana } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';

const SEM_JANELAS = [[], [], [], [], [], []] as const;

/** O atalho do estudo no painel do Santuário: a torre do idioma da vez, com as janelas já acesas, e se o dia está feito. Marcar continua em Ciclos. */
export function CartaoIdiomas({ tamanho }: { tamanho: TamanhoCartao }) {
  const habits = useAppStore(state => state.habits), idiomas = useAppStore(state => state.idiomas);
  const agora = new Date();
  const daVez = idiomaDaVez(habits, idiomas, agora), habit = findStudyHabit(habits), sessao = habit?.completions.find(item => completionDay(item).toDateString() === agora.toDateString()), feito = !!sessao;
  // Depois da sessão a vez já passou ao próximo: o cartão mostra o que foi estudado hoje.
  const idioma = idiomas.find(item => item.id === sessao?.estudo?.idiomaId) ?? daVez;
  const pronto = useMapas([idioma?.codigo ?? null]), andares = idioma && pronto ? andaresDe(idioma) : [];
  const hoje = !!idioma && useAppStore.getState().getHabitsForDate(agora).some(item => item.id === habit?.id);

  const nome = idioma?.nome ?? (idiomas.length ? 'Escolha o idioma da vez' : 'Nenhum idioma ainda');
  /** Sem nada cadastrado, o cartão vira um convite: texto quieto e um sinal de mais. */
  const vazio = idiomas.length === 0;
  const situacao = !idioma ? '' : feito ? 'Estudado hoje' : hoje ? 'Falta estudar hoje' : 'Sem estudo hoje';
  const estudando = andares.reduce((soma, item) => soma + item.conta.estudando, 0);
  const semana = idioma ? [`${minutosNaSemana(habits, idioma.id, agora)} min na semana`, estudando ? `${estudando} em estudo` : null].filter(Boolean).join(' · ') : '';

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="ar" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/idiomas" aria-label={[`Idiomas: ${nome}`, semana, situacao].filter(Boolean).join('. ') + '.'}>Idiomas</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const selo = <span className="sp-idi-torre" data-feito={feito ? '' : undefined} aria-hidden="true"><TorreSimples andares={andares.length ? andares.map(item => item.janelas) : SEM_JANELAS} />{feito && <Check size={14} />}</span>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{situacao && <small>{situacao}</small>}</div>;
  const botao = idioma && hoje && !feito && <Link className="ds-botao sp-marcar sp-treino-botao" data-tipo="secundario" data-curto="" to="/ciclos">Estudar</Link>;

  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <span className="sp-canto-baixo">{selo}</span>
    <p className="sp-valor" data-texto><strong>{idioma ? nome : 'Começar'}</strong>{situacao && <small>{situacao}</small>}</p></div>;

  if (tamanho === '2x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-linha-larga">{selo}{texto}{botao}</div>{semana && <p className="sp-treino-mais">{semana}</p>}</div>;

  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}>{selo}{texto}</div>
    {semana && <p className="sp-treino-mais">{semana}</p>}{botao}</div>;
}
