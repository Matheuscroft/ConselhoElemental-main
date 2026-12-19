import { Link } from 'react-router-dom';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { pluralDaDivisao, trilhaDoCurso } from '@/lib/liceu/estrutura';
import { SITUACOES_DO_CURSO, periodoDoCurso, progressoDoCurso, tipoDe, type Curso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { dataCurta } from './comum';
import { ICONES_DO_TIPO } from './NovoCurso';
import '@/pages/liceu.css';

/**
 * O curso numa lista (Liceu e Grandes Obras): nome, o título a caminho, a trilha dos períodos (feitos, o atual e os que
 * faltam) ou a barra de progresso, e a situação. Abre a página do curso.
 */
export function CartaoDeCurso({ curso }: { curso: Curso }) {
  const itens = useAppStore(state => state.liceuItens);
  const hoje = dailyDateKey(new Date());
  const trilha = trilhaDoCurso(itens, curso, hoje);
  const progresso = trilha.length ? null : progressoDoCurso(itens, curso);
  const Icone = ICONES_DO_TIPO[curso.tipo] ?? ICONES_DO_TIPO.livre;
  const divisao = periodoDoCurso(curso) ?? 'Período';
  const atual = trilha.findIndex(item => item.situacao === 'atual');
  const feitos = trilha.filter(item => item.situacao === 'feito').length;
  const ondeEsta = !trilha.length ? null
    : curso.situacao === 'concluido' ? `${trilha.length} ${pluralDaDivisao(divisao)}, todos feitos`
    : atual >= 0 ? `${atual + 1}º de ${trilha.length} ${pluralDaDivisao(divisao)}`
    : `${feitos} de ${trilha.length} ${pluralDaDivisao(divisao)} feitos`;
  const situacao = SITUACOES_DO_CURSO.find(item => item.id === curso.situacao)?.nome;
  return <Link className="liceu-cartao liceu-curso" to={`/liceu/${curso.id}`} data-situacao={curso.situacao}>
    <span className="liceu-curso-cabeca">
      <span className="liceu-curso-icone" aria-hidden="true"><Icone size={20} /></span>
      <span>
        <strong>{curso.nome}</strong>
        <small>{[tipoDe(curso.tipo).nome, curso.instituicao].filter(Boolean).join(', ')}</small>
      </span>
    </span>
    {curso.titulo && curso.situacao !== 'concluido' && curso.situacao !== 'interrompido' && <small className="liceu-curso-titulo">Vai dar o título de {curso.titulo}</small>}
    {trilha.length > 0 && <ol className="liceu-trilha liceu-trilha-fina" aria-label={ondeEsta ?? undefined}>
      {trilha.map(item => <li key={item.periodo.id} data-estado={item.situacao} title={item.periodo.nome} />)}
    </ol>}
    {progresso && <span className="liceu-barra" aria-hidden="true"><i style={{ width: `${progresso.parte}%` }} /></span>}
    <small>{[ondeEsta ?? (progresso ? `${progresso.parte}% concluído` : null), curso.situacao !== 'cursando' ? situacao : null,
      curso.previsao && curso.situacao === 'cursando' ? `termina em ${dataCurta(curso.previsao).slice(3)}` : null].filter(Boolean).join(' · ')}</small>
  </Link>;
}
