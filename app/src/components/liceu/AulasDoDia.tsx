import { useState } from 'react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { aulasDoDia, aulasRegistradas, semAulaEm } from '@/lib/liceu/grade';
import { cursosDe, type Anotacao, type Marca } from '@/lib/liceu/tipos';
import { idDaAnotacaoDeAula } from '@/lib/liceu/conteudos';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { useAppStore } from '@/stores/appStore';
import { tentar } from './comum';
import '@/pages/liceu.css';

const MARCAS: { id: Marca; nome: string }[] = [{ id: 'fui', nome: 'Fui' }, { id: 'faltei', nome: 'Faltei' }, { id: 'nao_teve', nome: 'Não teve' }];

/** As aulas de um dia, em ordem de horário, cada uma com fui, faltei ou não teve e o conteúdo do dia (opcional). */
export function AulasDoDia({ date }: { date: Date }) {
  const itens = useAppStore(state => state.liceuItens), registros = useAppStore(state => state.liceuRegistros);
  const [erro, setErro] = useState('');
  useCalendarioLocal();
  const dia = dailyDateKey(date), futuro = dia > dailyDateKey(new Date());
  const marcadas = new Map(aulasRegistradas(registros, dia).map(item => [item.horarioId, item]));
  const previstas = aulasDoDia(itens, dia).filter(aula => dia >= aula.curso.cadastro);
  // Uma aula marcada cujo horário mudou depois continua aparecendo.
  const porId = new Map(itens.map(item => [item.id, item]));
  const linhas = [
    ...previstas.map(aula => ({ horarioId: aula.horario.id, hora: aula.horario.inicio, sala: aula.horario.sala, disciplinaId: aula.disciplina.id, disciplina: aula.disciplina.nome, curso: aula.curso.nome })),
    ...[...marcadas.values()].filter(registro => !previstas.some(aula => aula.horario.id === registro.horarioId)).map(registro => {
      const horario = porId.get(registro.horarioId), disciplina = porId.get(registro.paiId), curso = porId.get(registro.cursoId);
      return { horarioId: registro.horarioId, hora: horario?.kind === 'horario' ? horario.inicio : '', sala: undefined,
        disciplinaId: registro.paiId, disciplina: disciplina?.kind === 'disciplina' ? disciplina.nome : 'Aula', curso: curso?.kind === 'curso' ? curso.nome : '' };
    }),
  ].sort((a, b) => a.hora.localeCompare(b.hora));
  const paradas = [...new Set(cursosDe(itens).filter(curso => curso.situacao === 'cursando').flatMap(curso => semAulaEm(itens, curso, dia) ?? []))];

  if (!linhas.length) return <p className="liceu liceu-nota">{paradas.length ? `${paradas.join(' · ')}. Sem aula.` : 'Sem aula na grade neste dia.'}</p>;
  return <div className="liceu">
    <ul className="liceu-lista" style={{ gap: 0 }}>{linhas.map(linha => {
      const registro = marcadas.get(linha.horarioId);
      const marcar = (marca: Marca | null, conteudo?: string) => setErro(tentar(() => useAppStore.getState().marcarAula(linha.horarioId, dia, marca, conteudo)));
      const anotacao = porId.get(idDaAnotacaoDeAula(linha.horarioId, dia)) as Anotacao | undefined;
      return <li key={linha.horarioId} className="liceu-aula">
        <span><strong>{linha.hora}</strong> {[linha.disciplina, registro?.conteudo, linha.sala].filter(Boolean).join(' · ')}
          {linha.curso && linha.curso !== linha.disciplina && <small> · {linha.curso}</small>}</span>
        <div className="liceu-marcas" role="group" aria-label={`Presença em ${linha.disciplina}`}>{MARCAS.map(marca => <button key={marca.id} type="button" disabled={futuro}
          aria-pressed={registro?.marca === marca.id} onClick={() => marcar(registro?.marca === marca.id ? null : marca.id)}>{marca.nome}</button>)}</div>
        {!futuro && porId.has(linha.disciplinaId) && <details>
          <summary>{anotacao ? 'Anotação da aula' : 'Anotar'}</summary>
          <label className="liceu-form"><span className="sr-only">Anotação da aula de {linha.disciplina}</span>
            <textarea key={anotacao?.texto} defaultValue={anotacao?.texto ?? ''} maxLength={10000}
              onBlur={evento => { if (evento.target.value.trim() !== (anotacao?.texto ?? '')) setErro(tentar(() => useAppStore.getState().anotarAula(linha.horarioId, dia, linha.disciplinaId, evento.target.value))); }} /></label>
        </details>}
        {registro && <label className="liceu-form"><span className="sr-only">Conteúdo da aula de {linha.disciplina}</span>
          <input defaultValue={registro.conteudo ?? ''} placeholder="Conteúdo do dia (opcional)" maxLength={500}
            onBlur={evento => { if (evento.target.value.trim() !== (registro.conteudo ?? '')) marcar(registro.marca, evento.target.value); }} /></label>}
      </li>;
    })}</ul>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
