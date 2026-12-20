import { useState } from 'react';

export type DiaDaSemana = {
  chave: string;
  /** "seg" e "14", já separados. */
  nome: string;
  numero: string;
  feito: number;
  previsto: number;
  /** Texto curto quando não há horas previstas (folga, férias...). */
  motivo: string;
  hoje: boolean;
};

const MIN = 8, TOPO = 66;
const horasEm = (minutos: number) => `${Math.floor(minutos / 60)}h${String(Math.round(minutos % 60)).padStart(2, '0')}`;
const n = (x: number) => Math.round(x * 100) / 100;

/**
 * A semana como um perfil de montanha: a altura de cada dia é proporcional às horas trabalhadas.
 * Cada coluna desenha a sua fatia do perfil (a fatia estica junto quando a coluna abre) e tocar num dia a alarga como um acordeão.
 */
export function SemanaEmCristas({ dias, formatar = horasEm, semRotulos = false, rotulo: rotuloDaLista = 'Últimos sete dias' }: {
  dias: DiaDaSemana[];
  /** Como escrever o valor de um dia (padrão: horas e minutos, "1h20"). */
  formatar?: (minutos: number) => string;
  /** Esconde o nome e o número do dia, quando outra faixa logo abaixo já os mostra. */
  semRotulos?: boolean;
  /** Nome da lista para o leitor de tela. */
  rotulo?: string;
}) {
  const [aberto, setAberto] = useState(() => Math.max(0, dias.findIndex(dia => dia.hoje)));
  const teto = Math.max(1, ...dias.map(dia => Math.max(dia.feito, dia.previsto)));
  const altura = (min: number) => MIN + (min / teto) * (TOPO - MIN);
  const y = (min: number) => 100 - altura(min);
  const meio = (a: number, b: number) => (a + b) / 2;
  return <ul className="of-cristas" aria-label={rotuloDaLista}>
    {dias.map((dia, i) => {
      const yc = y(dia.feito), yp = y(dia.previsto);
      const esq = i === 0 ? yc : meio(y(dias[i - 1].feito), yc), dir = i === dias.length - 1 ? yc : meio(yc, y(dias[i + 1].feito));
      const pesq = i === 0 ? yp : meio(y(dias[i - 1].previsto), yp), pdir = i === dias.length - 1 ? yp : meio(yp, y(dias[i + 1].previsto));
      const perfil = (a: number, c: number, b: number) => `M0 ${n(a)} C25 ${n(a)} 25 ${n(c)} 50 ${n(c)} C75 ${n(c)} 75 ${n(b)} 100 ${n(b)}`;
      const linha = perfil(esq, yc, dir), fantasma = perfil(pesq, yp, pdir);
      const abre = i === aberto;
      const detalhe = dia.previsto ? `de ${formatar(dia.previsto)}` : dia.motivo;
      const rotulo = `${dia.nome} ${dia.numero}${dia.hoje ? ', hoje' : ''}: ${dia.feito ? formatar(dia.feito) : 'nada registrado'}${detalhe ? `, ${detalhe}` : ''}`;
      return <li key={dia.chave} className="of-coluna" data-aberto={abre || undefined} data-hoje={dia.hoje || undefined}>
        <button type="button" className="of-dia" aria-expanded={abre} aria-label={rotulo} onClick={() => setAberto(abre ? -1 : i)}>
          <span className="of-pico" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
              <path d={`${fantasma}`} className="of-previsto" />
              <path d={`${linha} L100 100 L0 100 Z`} className="of-massa" />
              <path d={linha} className="of-linha" />
            </svg>
            <i className="of-ponto" style={{ bottom: `${n(altura(dia.feito))}%` }} />
            <span className="of-leitura"><b>{formatar(dia.feito)}</b><small>{detalhe}</small></span>
          </span>
          {!semRotulos && <span className="of-rotulo" aria-hidden="true"><small>{dia.nome}</small><b>{dia.numero}</b></span>}
        </button>
      </li>;
    })}
  </ul>;
}
