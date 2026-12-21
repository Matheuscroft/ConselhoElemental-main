import { MODALIDADES, SITUACOES_DO_CURSO, tipoDe, type Modalidade, type SituacaoDoCurso, type TipoDeCurso } from '@/lib/liceu/tipos';
import { dataCurta } from './comum';
import { ICONES_DO_TIPO } from './icones';
import './carteirinha.css';

/** Em qual período a pessoa está e quantos o curso tem. `atual` nulo: nenhum em curso. */
export interface Posicao { atual: number | null; total: number; /** "semestres" */ plural: string }

/**
 * O curso como documento, que se preenche enquanto a pessoa cadastra: carteira de estudante e, no curso concluído,
 * diploma. Só uma prévia: os mesmos dados estão nos campos, então o leitor de tela não a lê.
 */
export function Carteirinha({ nome, tipo, instituicao, modalidade, situacao, titulo, conclusao, previsao, posicao }: {
  nome: string; tipo: TipoDeCurso; instituicao: string; modalidade: Modalidade; situacao: SituacaoDoCurso; titulo: string;
  conclusao?: string; previsao?: string; posicao?: Posicao | null;
}) {
  const Icone = ICONES_DO_TIPO[tipo], curso = nome.trim(), escola = instituicao.trim(), grau = titulo.trim();

  if (situacao === 'concluido') return <div key="diploma" className="diploma" aria-hidden="true">
    <span className="diploma-topo">{escola || 'Instituição'}</span>
    <strong data-vazio={grau || curso ? undefined : ''}>{grau || curso || 'Nome do curso'}</strong>
    <span className="diploma-corpo">{grau && curso ? curso : tipoDe(tipo).nome}</span>
    <small>{conclusao ? `Concluído em ${dataCurta(conclusao)}` : 'Curso concluído'}</small>
    <i className="diploma-lacre"><Icone size={18} /></i>
  </div>;

  const rodape = posicao ? (posicao.atual ? `${posicao.atual}º de ${posicao.total} ${posicao.plural}` : `${posicao.total} ${posicao.plural}`)
    : previsao ? `Até ${dataCurta(previsao)}` : null;
  return <div key="carteira" className="carteirinha" data-situacao={situacao} aria-hidden="true">
    <span className="carteirinha-topo"><span>Carteira de estudante</span><em>{SITUACOES_DO_CURSO.find(item => item.id === situacao)?.nome}</em></span>
    <i className="carteirinha-retrato"><Icone size={30} /></i>
    <span className="carteirinha-dados">
      <small data-vazio={escola ? undefined : ''}>{escola || 'Instituição'}</small>
      <strong data-vazio={curso ? undefined : ''}>{curso || 'Nome do curso'}</strong>
      <span>{tipoDe(tipo).nome} · {MODALIDADES.find(item => item.id === modalidade)?.nome}</span>
      {grau && <span className="carteirinha-titulo">{grau}</span>}
    </span>
    {rodape && <span className="carteirinha-pe">
      <span>{rodape}</span>
      {posicao && <span className="carteirinha-fita">{Array.from({ length: posicao.total }, (_, i) =>
        <i key={i} data-estado={!posicao.atual || i + 1 > posicao.atual ? undefined : i + 1 === posicao.atual ? 'atual' : 'feito'} />)}</span>}
    </span>}
  </div>;
}
