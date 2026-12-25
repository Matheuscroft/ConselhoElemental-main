import { useMemo } from 'react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { gradeDaSemana, nomesCurtos, proximaAula } from '@/lib/liceu/pagina';
import type { Curso } from '@/lib/liceu/tipos';
import { useAppStore } from '@/stores/appStore';
import { DIAS } from './comum';
import './pagina-do-curso.css';

const doisDigitos = (valor: number) => String(valor).padStart(2, '0');

/** A grade desenhada: uma coluna por dia, uma linha por hora de começo, com o dia de hoje aceso e a próxima aula por extenso. Tocar numa aula abre a disciplina. */
export function GradeDaSemana({ curso, aoAbrir }: { curso: Curso; /** Sem ela, as aulas não se tocam (curso de uma disciplina só). */ aoAbrir?: (disciplinaId: string) => void }) {
  const itens = useAppStore(state => state.liceuItens), agora = new Date(), semana = agora.getDay();
  const hoje = dailyDateKey(agora), hora = `${doisDigitos(agora.getHours())}:${doisDigitos(agora.getMinutes())}`;
  const grade = useMemo(() => curso.situacao === 'cursando' ? gradeDaSemana(itens, curso.id, hoje) : null, [itens, curso, hoje]);
  const proxima = useMemo(() => grade ? proximaAula(itens, curso.id, hoje, hora) : null, [grade, itens, curso.id, hoje, hora]);
  if (!grade) return null;
  const curtos = nomesCurtos([...new Map(grade.linhas.flatMap(linha => linha.casas.flat()).map(({ disciplina }) => [disciplina.id, disciplina])).values()]);
  const quando = () => {
    const { aula, dias, acontecendo } = proxima!, dia = DIAS[aula.horario.diaDaSemana];
    if (acontecendo) return `até ${aula.horario.fim}`;
    return `${dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : dias < 7 ? dia : `${dia}, em ${dias} dias`}, ${aula.horario.inicio}`;
  };

  return <section className="ds-moldura" aria-labelledby="liceu-grade">
    <h2 id="liceu-grade" className="ds-titulo-ornado">Sua semana</h2>
    {proxima && <p className="liceu-proxima"><small>{proxima.acontecendo ? 'Aula agora' : 'Próxima aula'}</small>
      <strong>{proxima.aula.disciplina.nome}</strong><span>{[quando(), proxima.aula.horario.sala && `sala ${proxima.aula.horario.sala}`].filter(Boolean).join(' · ')}</span></p>}
    <table className="liceu-grade" data-dias={grade.dias.length}>
      <caption className="sr-only">Grade de aulas da semana</caption>
      <thead><tr><td />{grade.dias.map(dia => <th key={dia} scope="col" data-hoje={dia === semana || undefined}><abbr title={DIAS[dia]}>{DIAS[dia].slice(0, 3)}</abbr></th>)}</tr></thead>
      <tbody>{grade.linhas.map(linha => <tr key={linha.inicio}><th scope="row">{linha.inicio}</th>
        {linha.casas.map((casa, i) => <td key={grade.dias[i]} data-hoje={grade.dias[i] === semana || undefined}>{casa.map(({ horario, disciplina }) => {
          const inteiro = `${disciplina.nome}, ${DIAS[horario.diaDaSemana]}, das ${horario.inicio} às ${horario.fim}${horario.sala ? `, sala ${horario.sala}` : ''}`;
          const dentro = <>{curtos.get(disciplina.id)!.split(' ').map((palavra, qual) => <span key={qual}>{palavra}</span>)}<small>{horario.fim}</small></>;
          return aoAbrir ? <button key={horario.id} type="button" className="liceu-grade-aula" aria-label={inteiro} title={inteiro} onClick={() => aoAbrir(disciplina.id)}>{dentro}</button>
            : <span key={horario.id} className="liceu-grade-aula" title={inteiro}>{dentro}</span>;
        })}</td>)}</tr>)}</tbody>
    </table>
  </section>;
}
