import { useMemo, useState } from 'react';
import { AguaDoHumor } from './AguaDoHumor';
import { mareMaisComum, mesesDaMare, pontosDaMare } from '@/lib/mare/leituras';
import { mesDe } from '@/lib/mare/padroes';
import { chaveDoDia, dataDaChave, degrauDe, type RegistroMare } from '@/lib/mare/registros';

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DE_CADA_VEZ = 4;

/** Os meses em flores, do atual para trás, rolando sem trocar de página. Tocar num dia abre aquele dia. */
export function CalendarioDaMare({ registros, selecionado, aoEscolher }: { registros: readonly RegistroMare[]; selecionado: string; aoEscolher: (dia: string) => void }) {
  const hoje = chaveDoDia(new Date());
  const [quantos, setQuantos] = useState(DE_CADA_VEZ);
  const meses = useMemo(() => mesesDaMare(registros, dataDaChave(hoje)), [registros, hoje]);
  const vistos = useMemo(() => meses.slice(0, quantos).map(({ ano, mes }) => {
    const chave = `${ano}-${String(mes + 1).padStart(2, '0')}`, doMes = registros.filter(item => item.dia.startsWith(chave)), pontos = pontosDaMare(doMes);
    return { chave, nome: new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), semanas: mesDe(registros.filter(item => item.dia.slice(0, 7) === chave), ano, mes), dias: pontos.length, comum: mareMaisComum(pontos) };
  }), [meses, quantos, registros]);
  return <div className="mare-calendario">
    {vistos.map(mes => <section key={mes.chave} className="ds-moldura mare-mes" aria-label={mes.nome}>
      <header><h2 className="ds-titulo-ornado">{mes.nome}</h2><p>{mes.dias === 0 ? 'Sem registros' : <>{mes.dias} {mes.dias === 1 ? 'dia' : 'dias'}{mes.comum !== null && mes.dias > 1 && <> · mais comum: {degrauDe(mes.comum).nome.toLowerCase()}</>}</>}</p></header>
      <div className="mare-mes-semana" data-cabeca="" aria-hidden="true">{SEMANA.map((letra, i) => <span key={i}>{letra}</span>)}</div>
      {mes.semanas.map((semana, i) => <div key={i} className="mare-mes-semana">{semana.map(celula => !celula.doMes ? <span key={celula.dia} /> : <button key={celula.dia} type="button" disabled={celula.dia > hoje}
        aria-current={celula.dia === hoje ? 'date' : undefined} aria-pressed={celula.dia === selecionado} data-vazio={celula.valor === null ? '' : undefined} onClick={() => aoEscolher(celula.dia)}
        aria-label={`${Number(celula.dia.slice(8))} de ${mes.nome}: ${celula.valor === null ? 'sem registro' : `${degrauDe(celula.valor).nome}${celula.registros > 1 ? `, ${celula.registros} registros` : ''}`}`}>
        {celula.valor === null ? <i aria-hidden="true" /> : <AguaDoHumor valor={celula.valor} tamanho={44} titulo="" />}
        <b aria-hidden="true">{Number(celula.dia.slice(8))}{celula.registros > 1 && <u>{celula.registros}</u>}</b></button>)}</div>)}
    </section>)}
    {meses.length > quantos && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setQuantos(n => n + DE_CADA_VEZ)}>Ver meses mais antigos</button>}
  </div>;
}
