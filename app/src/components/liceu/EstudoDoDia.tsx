import { useState } from 'react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { estudosDoDia } from '@/lib/liceu/registros';
import { cursosDe, disciplinasDe } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { tempo, tentar } from './comum';
import '@/pages/liceu.css';
import { Seletor } from '@/components/ui/Seletor';

/** Os minutos de estudo de um dia, por disciplina. O ciclo é um só: os pontos saem da soma do dia. */
export function EstudoDoDia({ date }: { date: Date }) {
  const itens = useAppStore(state => state.liceuItens), registros = useAppStore(state => state.liceuRegistros);
  const [disciplina, setDisciplina] = useState(''), [minutos, setMinutos] = useState('30'), [erro, setErro] = useState('');
  const dia = dailyDateKey(date);
  const feitos = estudosDoDia(registros, dia);
  const nomes = new Map(itens.flatMap(item => item.kind === 'disciplina' ? [[item.id, item.nome] as const] : []));
  const grupos = cursosDe(itens).filter(curso => curso.situacao === 'cursando')
    .map(curso => ({ curso, disciplinas: disciplinasDe(itens, curso.id).filter(item => item.situacao === 'cursando' && !item.idiomaId && !item.arteId) }))
    .filter(grupo => grupo.disciplinas.length);
  if (dia > dailyDateKey(new Date())) return <p className="liceu liceu-nota">O estudo se registra no dia, ou depois.</p>;

  return <div className="liceu liceu-form">
    {feitos.length > 0 && <ul className="liceu-lista" style={{ gap: 0 }}>{feitos.map(item => <li key={item.id} className="liceu-linha">
      <span>{item.paiId ? nomes.get(item.paiId) ?? 'Disciplina removida' : 'Sem disciplina'} · {tempo(item.minutos)}</span>
      <button type="button" className="ds-elo" aria-label={`Apagar ${tempo(item.minutos)} de estudo`} onClick={() => useAppStore.getState().removerEstudo(item.id)}>Apagar</button>
    </li>)}</ul>}
    <form className="liceu-duas liceu-estudo-form" onSubmit={evento => { evento.preventDefault(); setErro(tentar(() => useAppStore.getState().registrarEstudoDoLiceu(dia, disciplina || null, Number(minutos)))); }}>
      <label className="ds-campo"><span>Disciplina</span><Seletor rotulo="Disciplina" value={disciplina} onChange={setDisciplina}
        opcoes={[{ valor: '', rotulo: 'Sem disciplina' }, ...grupos.flatMap(grupo => grupo.disciplinas.map(item => ({ valor: item.id, rotulo: item.nome, detalhe: grupo.curso.nome })))]} /></label>
      <label className="ds-campo"><span>Minutos</span><input type="number" inputMode="numeric" min={1} max={1440} value={minutos} onChange={evento => setMinutos(evento.target.value)} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario">Registrar estudo</button>
    </form>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
