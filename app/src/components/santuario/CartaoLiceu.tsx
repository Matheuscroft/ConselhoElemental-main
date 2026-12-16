import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { aulasDoDia, aulasRegistradas } from '@/lib/liceu/grade';
import { cursosDe, progressoDoCurso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/** O atalho do Liceu no Santuário: a próxima aula de hoje, ou o progresso do curso. */
export function CartaoLiceu({ tamanho }: { tamanho: TamanhoCartao }) {
  const itens = useAppStore(state => state.liceuItens), registros = useAppStore(state => state.liceuRegistros);
  useCalendarioLocal();
  const agora = new Date(), dia = dailyDateKey(agora);
  const aulas = aulasDoDia(itens, dia);
  const marcadas = new Set(aulasRegistradas(registros, dia).map(item => item.id));
  const proxima = aulas.find(aula => !marcadas.has(aula.id));
  const curso = cursosDe(itens).find(item => item.situacao === 'cursando');
  const progresso = curso ? progressoDoCurso(itens, curso) : null;

  const nome = proxima ? `${proxima.horario.inicio} ${proxima.disciplina.nome}` : aulas.length ? 'Aulas marcadas' : curso?.nome ?? 'Nenhum curso ainda';
  const detalhe = aulas.length ? `${marcadas.size} de ${aulas.length} marcadas` : progresso ? `${progresso.parte}% concluído` : curso ? 'Sem aula hoje' : '';

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="liceu" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/liceu" aria-label={`Liceu: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Liceu</Link></h3>
  </header>;
  const selo = <span className="sp-treino-selo" aria-hidden="true"><ArcaneIcon name="liceu" size={26} /></span>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div>;

  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}{selo}<p className="sp-treino-legenda">{nome}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}>{selo}{texto}</div></div>;
}
