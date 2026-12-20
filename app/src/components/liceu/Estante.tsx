import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { trilhaDoCurso } from '@/lib/liceu/estrutura';
import { aulasDoDia } from '@/lib/liceu/grade';
import { SITUACOES_DO_CURSO, progressoDoCurso, tipoDe, type Curso, type TipoDeCurso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { DIAS } from './comum';
import './estante.css';

/** Altura e largura da lombada pelo tipo: o que é longo é alto e grosso, o curso curto é fino. */
const PORTE: Record<TipoDeCurso, { h: number; w: number }> = {
  escola: { h: 150, w: 50 }, tecnico: { h: 142, w: 46 }, graduacao: { h: 170, w: 58 }, especializacao: { h: 152, w: 48 }, mestrado: { h: 162, w: 54 },
  livre: { h: 124, w: 40 }, video: { h: 118, w: 38 }, idiomas: { h: 134, w: 44 }, preparatorio: { h: 146, w: 52 },
};
const POR_PRATELEIRA = 4;
const hash = (texto: string) => [...texto].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) >>> 0, 7);

interface Livro { curso: Curso; pct: number; proxima: string | null }

/** A próxima aula do curso nos próximos 14 dias, escrita curta; `null` sem horário cadastrado. */
function proximaAula(itens: ReturnType<typeof useAppStore.getState>['liceuItens'], curso: Curso): string | null {
  const base = new Date();
  for (let i = 0; i < 14; i++) {
    const dia = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const aula = aulasDoDia(itens, dailyDateKey(dia)).find(item => item.curso.id === curso.id);
    if (aula) return `${i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : DIAS[dia.getDay()]}, ${aula.horario.inicio}, ${aula.disciplina.nome}`;
  }
  return null;
}

/**
 * A estante de cursos: cada curso é uma lombada em pé, com a fita marcadora descendo até onde a pessoa chegou. Tocar numa
 * lombada puxa o livro e abre o cartão do curso; tocar de novo (ou em outra) recoloca. No fim, a lombada fantasma abre o cadastro.
 */
export function Estante({ cursos, aoNovo }: { cursos: Curso[]; aoNovo: () => void }) {
  const itens = useAppStore(state => state.liceuItens);
  const [aberto, setAberto] = useState<string | null>(null);
  const hoje = dailyDateKey(new Date());
  const livros = useMemo<Livro[]>(() => cursos.map(curso => {
    const trilha = trilhaDoCurso(itens, curso, hoje);
    const pct = curso.situacao === 'concluido' ? 100
      : trilha.length ? Math.round(trilha.filter(item => item.situacao === 'feito').length / trilha.length * 100) : progressoDoCurso(itens, curso)?.parte ?? 0;
    return { curso, pct, proxima: curso.situacao === 'cursando' ? proximaAula(itens, curso) : null };
  }), [cursos, itens, hoje]);
  useEffect(() => {
    if (!aberto) return;
    const tecla = (evento: KeyboardEvent) => { if (evento.key === 'Escape') setAberto(null); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [aberto]);

  const prateleiras: (Livro | null)[][] = [];
  const todos: (Livro | null)[] = [...livros, null];
  for (let i = 0; i < todos.length; i += POR_PRATELEIRA) prateleiras.push(todos.slice(i, i + POR_PRATELEIRA));

  return <div className="lz-estante" data-vazia={livros.length ? undefined : ''}>
    {prateleiras.map((linha, n) => {
      const puxado = linha.find(livro => livro && livro.curso.id === aberto) ?? null;
      return <div className="lz-nicho" key={n}>
        <div className="lz-fileira">
          {linha.map(livro => {
            if (!livro) return <button key="novo" type="button" className="lz-lombada lz-fantasma" aria-label="Novo curso" onClick={aoNovo}><Plus size={20} aria-hidden="true" /></button>;
            const { curso, pct } = livro, h = hash(curso.id), porte = PORTE[curso.tipo] ?? PORTE.livre;
            const estilo = { '--lz-h': `${porte.h + (h % 3) * 5}px`, '--lz-w': `${porte.w + ((h >> 3) % 3) * 3}px`, '--lz-pct': pct / 100 } as CSSProperties;
            return <button key={curso.id} type="button" className="lz-lombada" data-cor={h % 4} data-puxado={aberto === curso.id || undefined} data-situacao={curso.situacao}
              style={estilo} aria-expanded={aberto === curso.id} aria-controls={`lz-cartao-${curso.id}`}
              aria-label={`${curso.nome}, ${tipoDe(curso.tipo).nome.toLowerCase()}, ${pct}% concluído`} onClick={() => setAberto(aberto === curso.id ? null : curso.id)}>
              <span className="lz-titulo" aria-hidden="true" data-longo={curso.nome.length > 9 ? '' : undefined}><b>{curso.nome}</b></span>
              <i className="lz-fita" aria-hidden="true" />
            </button>;
          })}
        </div>
        <div className="lz-tabua" aria-hidden="true" />
        {puxado && <Cartao livro={puxado} />}
      </div>;
    })}
  </div>;
}

function Cartao({ livro }: { livro: Livro }) {
  const { curso, pct, proxima } = livro;
  const situacao = SITUACOES_DO_CURSO.find(item => item.id === curso.situacao)?.nome;
  return <div className="lz-cartao ds-pane" id={`lz-cartao-${curso.id}`} role="group" aria-label={curso.nome}>
    <strong className="lz-cartao-nome">{curso.nome}</strong>
    <small>{[tipoDe(curso.tipo).nome, curso.instituicao, curso.situacao !== 'cursando' ? situacao : null].filter(Boolean).join(', ')}</small>
    <span className="lz-cartao-barra" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
    <span className="lz-cartao-pct">{pct}% concluído</span>
    {proxima && <small>Próxima aula: {proxima}</small>}
    <Link className="ds-botao" data-tipo="secundario" to={`/liceu/${curso.id}`}>Abrir curso</Link>
  </div>;
}
