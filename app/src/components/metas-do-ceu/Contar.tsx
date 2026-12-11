import { useId, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { contar, frase, perdida, LIMITE_DO_ALVO, type Contagem, type Fontes, type Ligacao, type Perdida, type TipoDeLigacao } from '@/lib/metas-do-ceu/contagem';
import type { MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';

const mensagem = (falha: unknown) => falha instanceof Error ? falha.message : 'Não foi possível guardar.';

/** Lê o que a meta conta, na hora; nada é gravado (ADR-015, fase 2). */
export function useContagem(meta: MetaDoCeu | undefined): Contagem | Perdida | null {
  const tasks = useAppStore(state => state.tasks);
  const habits = useAppStore(state => state.habits);
  const quests = useAppStore(state => state.quests);
  const projects = useAppStore(state => state.projects);
  const books = useAppStore(state => state.books);
  const nativeHistory = useWorkoutStore(state => state.nativeHistory);
  return useMemo(() => {
    if (!meta?.ligacao) return null;
    const fontes: Fontes = { tasks, habits, quests, projects, books, nativeHistory };
    return contar(meta.ligacao, meta.inicio, meta.fim, fontes, meta.alvo);
  }, [meta, tasks, habits, quests, projects, books, nativeHistory]);
}

/** O andamento: a frase e, com número desejado, uma régua. Chegar ao número não fecha a meta. */
export function Andamento({ meta }: { readonly meta: MetaDoCeu }) {
  const contagem = useContagem(meta);
  const ligarMeta = useAppStore(state => state.ligarMeta);
  if (!contagem) return null;
  if (perdida(contagem)) {
    return (
      <div className="mc-andamento" data-perdida="">
        <p className="mc-prazo">O que esta meta contava foi apagado. Ela segue com a sua avaliação.</p>
        {!meta.fechamento ? <div className="mc-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => ligarMeta(meta.id, null)}>Parar de contar</button></div> : null}
      </div>
    );
  }
  const parte = contagem.alvo ? Math.min(1, contagem.feito / contagem.alvo) : 0;
  const chegou = !!contagem.alvo && contagem.feito >= contagem.alvo;
  return (
    <div className="mc-andamento" data-chegou={chegou || undefined}>
      <p className="mc-conta"><strong>{frase(contagem)}</strong>{chegou && !meta.fechamento ? <span> Chegou ao número. Fechar continua com você.</span> : null}</p>
      {contagem.alvo ? <span className="mc-regua" role="img" aria-label={`${Math.round(parte * 100)}% do número`} style={{ '--mc-parte': parte } as CSSProperties}><span /></span> : null}
    </div>
  );
}

const OPCOES: readonly { tipo: TipoDeLigacao; nome: string; ajuda: string }[] = [
  { tipo: 'ciclo', nome: 'Dias de um ciclo', ajuda: 'Cada dia em que você concluiu o ciclo.' },
  { tipo: 'trilha', nome: 'Passos de uma obra ou jornada', ajuda: 'Encargos concluídos e dias de ciclo feitos dentro dela.' },
  { tipo: 'encargos', nome: 'Encargos concluídos', ajuda: 'Todos os encargos que você concluiu.' },
  { tipo: 'treinos', nome: 'Treinos', ajuda: 'Os treinos terminados no app.' },
  { tipo: 'livros', nome: 'Livros terminados', ajuda: 'Uma releitura terminada conta de novo.' },
];

/** Escolher o que a meta conta e, se quiser, quantas vezes. */
export function EscolherContagem({ meta, aoTerminar }: { readonly meta: MetaDoCeu; readonly aoTerminar: () => void }) {
  const id = useId();
  const ligarMeta = useAppStore(state => state.ligarMeta);
  const habits = useAppStore(state => state.habits);
  const quests = useAppStore(state => state.quests);
  const projects = useAppStore(state => state.projects);
  const atual = meta.ligacao;
  const [tipo, setTipo] = useState<TipoDeLigacao | null>(atual?.tipo ?? null);
  const [ciclo, setCiclo] = useState(atual?.tipo === 'ciclo' ? atual.id : '');
  const [trilha, setTrilha] = useState(atual?.tipo === 'trilha' ? `${atual.de}:${atual.id}` : '');
  const [alvo, setAlvo] = useState(meta.alvo ? String(meta.alvo) : '');
  const [erro, setErro] = useState('');

  const ciclos = useMemo(() => habits.filter(item => item.title).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')), [habits]);
  const trilhas = useMemo(() => [
    ...projects.filter(item => item.status !== 'archived').map(item => ({ valor: `project:${item.id}`, nome: `Obra: ${item.title}` })),
    ...quests.map(item => ({ valor: `quest:${item.id}`, nome: `Jornada: ${item.title}` })),
  ].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), [projects, quests]);

  const salvar = (evento: FormEvent) => {
    evento.preventDefault();
    if (!tipo) { setErro('Escolha o que contar.'); return; }
    let ligacao: Ligacao;
    if (tipo === 'ciclo') ligacao = { tipo, id: ciclo };
    else if (tipo === 'trilha') { const [de, ...resto] = trilha.split(':'); ligacao = { tipo, de: de as 'project' | 'quest', id: resto.join(':') }; }
    else ligacao = { tipo };
    const numero = alvo.trim() ? Number(alvo) : undefined;
    try { ligarMeta(meta.id, ligacao, numero); aoTerminar(); } catch (falha) { setErro(mensagem(falha)); }
  };

  return (
    <form className="mc-fechar" onSubmit={salvar} noValidate>
      <fieldset>
        <legend>O que esta meta conta sozinha?</legend>
        {OPCOES.map(opcao => {
          const vazia = (opcao.tipo === 'ciclo' && !ciclos.length) || (opcao.tipo === 'trilha' && !trilhas.length);
          return (
            <label key={opcao.tipo} className="mc-saida" data-escolhida={tipo === opcao.tipo || undefined} data-vazia={vazia || undefined}>
              <input type="radio" name={`${id}-tipo`} value={opcao.tipo} checked={tipo === opcao.tipo} disabled={vazia} onChange={() => { setTipo(opcao.tipo); setErro(''); }} />
              <span><strong>{opcao.nome}</strong><small>{vazia ? (opcao.tipo === 'ciclo' ? 'Você ainda não tem ciclos.' : 'Você ainda não tem obras nem jornadas.') : opcao.ajuda}</small></span>
            </label>
          );
        })}
      </fieldset>
      {tipo === 'ciclo' ? (
        <div className="ds-campo"><label className="mc-rotulo" htmlFor={`${id}-ciclo`}>Qual ciclo</label>
          <select id={`${id}-ciclo`} value={ciclo} onChange={evento => { setCiclo(evento.target.value); setErro(''); }}>
            <option value="">Escolha</option>
            {ciclos.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select></div>
      ) : null}
      {tipo === 'trilha' ? (
        <div className="ds-campo"><label className="mc-rotulo" htmlFor={`${id}-trilha`}>Qual obra ou jornada</label>
          <select id={`${id}-trilha`} value={trilha} onChange={evento => { setTrilha(evento.target.value); setErro(''); }}>
            <option value="">Escolha</option>
            {trilhas.map(item => <option key={item.valor} value={item.valor}>{item.nome}</option>)}
          </select></div>
      ) : null}
      <div className="ds-campo">
        <label className="mc-rotulo" htmlFor={`${id}-alvo`}>Quantas vezes até o fim do período (opcional)</label>
        <input id={`${id}-alvo`} type="number" inputMode="numeric" min={1} max={LIMITE_DO_ALVO} step={1} value={alvo} onChange={evento => { setAlvo(evento.target.value); setErro(''); }} />
      </div>
      {erro ? <p className="mc-erro" role="alert">{erro}</p> : null}
      <div className="mc-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoTerminar}>Cancelar</button>
        {atual ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { ligarMeta(meta.id, null); aoTerminar(); }}>Parar de contar</button> : null}
      </div>
    </form>
  );
}
