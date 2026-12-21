import { useState } from 'react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { boletim, calendarioDoCurso, faltasDe, regrasDe, type ItemDoCalendario } from '@/lib/liceu/notas';
import { disciplinasDe, periodosDe, type Curso, type Recesso } from '@/lib/liceu/tipos';
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { useAppStore } from '@/stores/appStore';
import { dataCurta, nota, numero, tentar } from './comum';
import { Adicionar } from './Adicionar';
import { avaliacoesDe } from './Desempenho';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';

const TIPOS_DE_DATA = [
  { id: 'recesso', nome: 'Recesso (sem aula)' }, { id: 'ferias', nome: 'Férias (sem aula)' }, { id: 'sem-aula', nome: 'Ponto facultativo ou sem aula' }, { id: 'evento', nome: 'Evento (tem aula)' },
] as const;

/** O calendário acadêmico: o que vem, o que passou e o cadastro de datas. */
export function CalendarioDoCurso({ curso }: { curso: Curso }) {
  const itens = useAppStore(state => state.liceuItens), tarefas = useAppStore(state => state.tasks);
  const [erro, setErro] = useState('');
  const encargos = tarefas.flatMap(task => {
    const dia = operationalDateKey(task.dueDate ?? null);
    return task.sourceModule === 'modulo_liceu' && dia ? [{ id: task.id, titulo: task.title, dia, disciplinaId: task.sourceRefId ?? '' }] : [];
  });
  const datas = calendarioDoCurso(itens, curso.id, encargos);
  const hoje = dailyDateKey(new Date());
  const proximas = datas.filter(item => item.ate >= hoje), passadas = datas.filter(item => item.ate < hoje);
  const apagaveis = new Set(itens.filter((item): item is Recesso => item.kind === 'recesso' && item.paiId === curso.id).map(item => item.id));

  const linha = (item: ItemDoCalendario) => <li key={item.id} className="liceu-linha">
    <span>{dataCurta(item.de)}{item.ate !== item.de ? ` a ${dataCurta(item.ate)}` : ''} · {item.nome}</span>
    {apagaveis.has(item.id) && <button type="button" className="ds-elo" aria-label={`Apagar ${item.nome}`} onClick={() => useAppStore.getState().removerRecesso(item.id)}>Apagar</button>}
  </li>;

  return <details>
    <summary>Calendário ({proximas.length})</summary>
    <div className="liceu-form">
      {proximas.length ? <ul className="liceu-lista" style={{ gap: 0 }}>{proximas.map(linha)}</ul> : <p className="liceu-nota">Nenhuma data pela frente.</p>}
      {passadas.length > 0 && <details><summary>Já passaram ({passadas.length})</summary><ul className="liceu-lista" style={{ gap: 0 }}>{passadas.map(linha)}</ul></details>}
      <Adicionar rotulo="Adicionar data">{fechar => <form className="liceu-duas" onSubmit={evento => {
        evento.preventDefault();
        const dados = new FormData(evento.currentTarget), de = String(dados.get('de'));
        const falha = tentar(() => useAppStore.getState().addRecesso(curso.id, { nome: String(dados.get('nome')), de, ate: String(dados.get('ate')) || de, tipo: String(dados.get('tipo')) as Recesso['tipo'] }));
        setErro(falha); if (!falha) fechar();
      }}>
        <label className="ds-campo"><span>O que é</span><Seletor rotulo="O que é" name="tipo" defaultValue="recesso" opcoes={TIPOS_DE_DATA.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
        <label className="ds-campo"><span>Nome</span><input name="nome" maxLength={60} placeholder="Semana de provas…" /></label>
        <label className="ds-campo"><span>De</span><CampoDeData rotulo="De" name="de" required /></label>
        <label className="ds-campo"><span>Até</span><CampoDeData rotulo="Até" name="ate" /></label>
        <button type="submit" className="ds-botao liceu-inteira" data-tipo="primario">Pôr no calendário</button>
      </form>}</Adicionar>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </div>
  </details>;
}

/** As regras de aprovação do curso. Cada disciplina pode trocar a própria média e o limite de faltas. */
export function RegrasDeAprovacao({ curso }: { curso: Curso }) {
  const [erro, setErro] = useState('');
  const regras = regrasDe(curso);
  const salvar = (mudanca: Parameters<ReturnType<typeof useAppStore.getState>['definirRegras']>[1]) => setErro(tentar(() => useAppStore.getState().definirRegras(curso.id, mudanca)));
  const campo = (rotulo: string, chave: 'notaMaxima' | 'mediaMinima' | 'mediaAposRecuperacao' | 'frequenciaMinima') => {
    const texto = nota(regras[chave]);
    return <label className="ds-campo"><span>{rotulo}</span><input key={texto} defaultValue={texto} inputMode="decimal"
      onBlur={evento => { if (evento.target.value.trim() !== texto) salvar({ [chave]: numero(evento.target.value) }); }} /></label>;
  };
  return <details>
    <summary>Regras de aprovação</summary>
    <div className="liceu-form">
      <div className="liceu-duas">
        {campo('Nota máxima', 'notaMaxima')}
        {campo('Média para passar', 'mediaMinima')}
        {campo('Frequência mínima (%)', 'frequenciaMinima')}
        <label className="ds-campo"><span>Recuperação</span><Seletor rotulo="Recuperação" value={regras.recuperacao} onChange={valor => salvar({ recuperacao: valor === 'substitui' ? 'substitui' : 'media' })}
          opcoes={[{ valor: 'media', rotulo: 'Faz média com a nota' }, { valor: 'substitui', rotulo: 'Substitui a média, se for maior' }]} /></label>
        {regras.recuperacao === 'media' && campo('Média depois da recuperação', 'mediaAposRecuperacao')}
      </div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </div>
  </details>;
}

/** Disciplinas encerradas, com a média, as faltas e o que aconteceu. */
export function Historico({ curso }: { curso: Curso }) {
  const itens = useAppStore(state => state.liceuItens), registros = useAppStore(state => state.liceuRegistros), tarefas = useAppStore(state => state.tasks);
  const periodos = new Map(periodosDe(itens, curso.id).map(item => [item.id, item.nome]));
  const todas = disciplinasDe(itens, curso.id);
  const encerradas = todas.filter(item => !item.oculta && (item.situacao === 'concluida' || item.situacao === 'reprovada'));
  if (!encerradas.length) return null;
  return <details>
    <summary>Histórico ({encerradas.length})</summary>
    <ul className="liceu-lista" style={{ gap: 0 }}>{encerradas.map(item => {
      const quadro = boletim(avaliacoesDe(tarefas, item.id), regrasDe(curso, item));
      const { faltas } = faltasDe(itens, registros, curso, item);
      const media = quadro.final ?? quadro.media;
      const porque = item.motivoDaReprovacao ? ` por ${item.motivoDaReprovacao}` : '';
      return <li key={item.id} className="liceu-linha"><span>{item.nome}<small> · {[periodos.get(item.paiId),
        item.aproveitadaDe ? 'aproveitada' : item.situacao === 'concluida' ? 'concluída' : `reprovada${porque}`,
        item.tentativaDe ? 'nova tentativa' : null, media !== null ? `média ${nota(media)}` : null, faltas ? `${faltas} faltas` : null].filter(Boolean).join(' · ')}</small></span></li>;
    })}</ul>
  </details>;
}
