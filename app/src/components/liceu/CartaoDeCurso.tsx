import { Link } from 'react-router-dom';
import { SITUACOES_DO_CURSO, progressoDoCurso, tipoDe, type Curso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { dataCurta } from './comum';
import '@/pages/liceu.css';

/** O curso numa lista (Liceu e Grandes Obras): nome, situação e progresso. Abre a página do curso. */
export function CartaoDeCurso({ curso }: { curso: Curso }) {
  const itens = useAppStore(state => state.liceuItens);
  const progresso = progressoDoCurso(itens, curso);
  return <Link className="liceu-cartao" to={`/liceu/${curso.id}`}>
    <strong>{curso.nome}</strong>
    <small>{[tipoDe(curso.tipo).nome, curso.instituicao, SITUACOES_DO_CURSO.find(item => item.id === curso.situacao)?.nome,
      curso.previsao && curso.situacao === 'cursando' ? `previsão ${dataCurta(curso.previsao)}` : null].filter(Boolean).join(' · ')}</small>
    {progresso && <><span className="liceu-barra" aria-hidden="true"><i style={{ width: `${progresso.parte}%` }} /></span><small>{progresso.parte}% concluído</small></>}
  </Link>;
}
