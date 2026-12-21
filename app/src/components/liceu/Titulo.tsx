import { GRAUS, GRAUS_DO_TIPO, titulosSugeridos, type Grau } from '@/lib/liceu/estrutura';
import type { TipoDeCurso } from '@/lib/liceu/tipos';
import '@/pages/liceu.css';

/** Botões de escolha única, do tamanho de um dedo. */
export function Fichas<T extends string>({ rotulo, opcoes, valor, aoEscolher }: { rotulo: string; opcoes: readonly { id: T; nome: string }[]; valor: T | undefined; aoEscolher: (id: T) => void }) {
  return <div className="liceu-fichas" role="group" aria-label={rotulo}>
    {opcoes.map(opcao => <button key={opcao.id} type="button" aria-pressed={valor === opcao.id} onClick={() => aoEscolher(opcao.id)}>{opcao.nome}</button>)}
  </div>;
}

/**
 * O título que o curso dá: o grau (os do tipo primeiro) e o texto, que o app sugere e a pessoa escolhe ou reescreve.
 * Quando o título muda com o gênero, as duas formas aparecem e nenhuma vem marcada.
 */
export function CampoDeTitulo({ tipo, nomeDoCurso, grau, titulo, neutro, aoMudar }: {
  tipo: TipoDeCurso; nomeDoCurso: string; grau?: Grau; titulo: string; /** Ninguém escolheu ainda: "Sem título" não vem marcado. */ neutro?: boolean; aoMudar: (grau: Grau | undefined, titulo: string) => void;
}) {
  const doTipo = GRAUS_DO_TIPO[tipo];
  const outros = GRAUS.filter(item => !doTipo.includes(item.id));
  const [mostrarOutros, sugestoes] = [!!grau && !doTipo.includes(grau), titulosSugeridos(grau, nomeDoCurso)];
  const escolher = (novo: Grau | 'nenhum') => {
    if (novo === 'nenhum') return aoMudar(undefined, '');
    const opcoes = titulosSugeridos(novo, nomeDoCurso);
    aoMudar(novo, opcoes.length === 1 ? opcoes[0] : '');
  };
  return <div className="liceu-form">
    <Fichas rotulo="Grau" valor={grau ?? (titulo || neutro ? undefined : 'nenhum')} aoEscolher={escolher}
      opcoes={[...GRAUS.filter(item => doTipo.includes(item.id)), ...(mostrarOutros ? GRAUS.filter(item => item.id === grau) : []), { id: 'nenhum' as const, nome: 'Sem título' }]} />
    <details>
      <summary>Outro grau</summary>
      <Fichas rotulo="Outros graus" valor={grau} aoEscolher={escolher} opcoes={outros} />
    </details>
    {sugestoes.length > 1 && <Fichas rotulo="Forma do título" valor={sugestoes.find(item => item === titulo)} aoEscolher={valor => aoMudar(grau, valor)}
      opcoes={sugestoes.map(item => ({ id: item, nome: item }))} />}
    <label className="ds-campo"><span>Título{grau ? '' : ' (opcional)'}</span><input value={titulo} onChange={e => aoMudar(grau, e.target.value)} maxLength={160} placeholder={sugestoes[0] ?? 'Bacharel em Geografia'} /></label>
  </div>;
}
