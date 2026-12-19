import { useState } from 'react';
import { boletim, faltasDe, regrasDe, type Boletim } from '@/lib/liceu/notas';
import { periodosDe, type Curso, type Disciplina } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import type { Task } from '@/types';
import { nota, numero, tentar } from './comum';
import { Seletor } from '@/components/ui/Seletor';

const SITUACOES: Record<Boletim['situacao'], string> = {
  'sem-nota': 'Sem nota ainda', 'em-curso': 'Em andamento', aprovada: 'Na média', recuperacao: 'Em recuperação', abaixo: 'Abaixo da média',
};
export const avaliacoesDe = (tarefas: readonly Task[], disciplinaId: string) =>
  tarefas.filter(task => task.sourceModule === 'modulo_liceu' && task.sourceRefId === disciplinaId && task.liceu).map(task => task.liceu!);

/** Um campo numérico que salva ao sair; vazio volta ao padrão. */
export function CampoNumerico({ rotulo, valor, padrao, aoSalvar }: { rotulo: string; valor?: number; padrao?: string; aoSalvar: (valor: number | undefined) => void }) {
  const texto = valor === undefined ? '' : nota(valor);
  return <label className="ds-campo"><span>{rotulo}</span><input key={texto} defaultValue={texto} placeholder={padrao} inputMode="decimal"
    onBlur={evento => { const campo = evento.target; if (campo.value.trim() !== texto) { aoSalvar(numero(campo.value)); } }} /></label>;
}

/** Nota, peso e etapa de um encargo. Lançar nota não conclui o encargo nem dá ponto. */
export function NotaDoEncargo({ task, comEtapa, aoErro }: { task: Task; comEtapa: boolean; aoErro: (erro: string) => void }) {
  const dados = task.liceu!;
  const salvar = (mudanca: { nota?: number; peso?: number; etapa?: number }) => aoErro(tentar(() => useAppStore.getState().anotarNota(task.id, mudanca)));
  return <div className="liceu-duas liceu-nota-do-encargo" role="group" aria-label={`Nota de ${task.title}`}>
    <CampoNumerico rotulo="Nota" valor={dados.nota} aoSalvar={valor => salvar({ nota: valor })} />
    {dados.tipo !== 'recuperacao' && <CampoNumerico rotulo="Peso" valor={dados.peso} padrao={dados.tipo === 'tarefa' ? 'não conta' : '1'} aoSalvar={valor => salvar({ peso: valor })} />}
    {comEtapa && dados.tipo !== 'recuperacao' && <label className="ds-campo"><span>Etapa</span><Seletor rotulo="Etapa" value={dados.etapa ? String(dados.etapa) : ''} onChange={valor => salvar({ etapa: valor ? Number(valor) : undefined })}
      opcoes={[{ valor: '', rotulo: '—' }, ...[1, 2, 3, 4].map(etapa => ({ valor: String(etapa), rotulo: `${etapa}ª` }))]} /></label>}
  </div>;
}

/** Média, o que falta tirar, faltas e, para a reprovada, a nova tentativa. */
export function Desempenho({ curso, disciplina }: { curso: Curso; disciplina: Disciplina }) {
  const itens = useAppStore(state => state.liceuItens), registros = useAppStore(state => state.liceuRegistros), tarefas = useAppStore(state => state.tasks);
  const [erro, setErro] = useState(''), [periodo, setPeriodo] = useState('');
  const loja = useAppStore.getState();
  const rodar = (acao: () => unknown) => setErro(tentar(acao));
  const regras = regrasDe(curso, disciplina);
  const quadro = boletim(avaliacoesDe(tarefas, disciplina.id), regras);
  const faltas = faltasDe(itens, registros, curso, disciplina);
  const periodos = periodosDe(itens, curso.id);
  const refeita = itens.some(item => item.kind === 'disciplina' && item.tentativaDe === disciplina.id);

  return <details>
    <summary>Notas e faltas{quadro.media !== null ? ` · média ${nota(quadro.final ?? quadro.media)}` : ''}{faltas.faltas ? ` · ${faltas.faltas} ${faltas.faltas === 1 ? 'falta' : 'faltas'}` : ''}</summary>
    <div className="liceu-form">
      <p className="liceu-nota"><strong>{SITUACOES[quadro.situacao]}</strong>
        {quadro.media !== null && ` · média ${nota(quadro.media)}`}{quadro.final !== null && ` · depois da recuperação ${nota(quadro.final)}`} · para passar, {nota(regras.mediaMinima)}</p>
      {quadro.precisa !== null && <p className="liceu-nota">{quadro.inalcancavel
        ? `Mesmo com ${nota(regras.notaMaxima)} no que falta, a média não chega a ${nota(regras.mediaMinima)}.`
        : quadro.precisa === 0 ? 'A média já está garantida.'
          : `Falta tirar ${nota(quadro.precisa)} ${quadro.semNota === 1 ? 'na avaliação sem nota' : `em cada uma das ${quadro.semNota} sem nota`}.`}</p>}
      {quadro.precisaNaRecuperacao !== null && <p className="liceu-nota">Na recuperação, é preciso tirar {nota(quadro.precisaNaRecuperacao)}.</p>}

      <p className="liceu-nota">Faltas: <strong>{faltas.faltas}</strong>{faltas.limite === null
        ? '. Diga o limite, ou as datas do período, para ver quantas restam.'
        : ` de ${faltas.limite}. ${faltas.restam! < 0 ? `Passou ${-faltas.restam!} do limite.` : `Ainda ${faltas.restam === 1 ? 'resta 1' : `restam ${faltas.restam}`}.`}`}</p>
      <div className="liceu-duas">
        <CampoNumerico rotulo="Limite de faltas (aulas)" valor={disciplina.limiteDeFaltas} padrao={faltas.limite === null ? '' : `${faltas.limite}, pela frequência`}
          aoSalvar={valor => rodar(() => loja.updateDisciplina(disciplina.id, { limiteDeFaltas: valor }))} />
        <CampoNumerico rotulo="Faltas antes do cadastro" valor={disciplina.faltasAntes} padrao="0" aoSalvar={valor => rodar(() => loja.updateDisciplina(disciplina.id, { faltasAntes: valor }))} />
        <CampoNumerico rotulo="Média desta disciplina" valor={disciplina.mediaMinima} padrao="a do curso" aoSalvar={valor => rodar(() => loja.updateDisciplina(disciplina.id, { mediaMinima: valor }))} />
      </div>

      {disciplina.situacao === 'reprovada' && <>
        <div className="ds-campo liceu-campo"><span>Reprovou por</span><Seletor forma="trilho" rotulo="Reprovou por" value={disciplina.motivoDaReprovacao ?? ''} onChange={valor => rodar(() => loja.updateDisciplina(disciplina.id, { motivoDaReprovacao: valor === 'nota' || valor === 'falta' ? valor : undefined }))}
          opcoes={[{ valor: '', rotulo: 'Não dizer' }, { valor: 'nota', rotulo: 'Nota' }, { valor: 'falta', rotulo: 'Falta' }]} /></div>
        {refeita ? <p className="liceu-nota">Já há uma nova tentativa desta disciplina.</p> : <div className="liceu-duas">
          {periodos.length > 0 && <label className="ds-campo"><span>Refazer em</span><Seletor rotulo="Refazer em" value={periodo} onChange={setPeriodo}
            opcoes={[{ valor: '', rotulo: 'Sem período' }, ...periodos.map(item => ({ valor: item.id, rotulo: item.nome }))]} /></label>}
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => rodar(() => loja.refazerDisciplina(disciplina.id, periodo || null))}>Refazer a disciplina</button>
        </div>}
      </>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    </div>
  </details>;
}
