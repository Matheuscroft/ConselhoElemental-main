import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import {
  andarNaGrade, ANOS_POR_LINHA, casasDoMes, chaveDoDia, DIAS_DA_SEMANA, diaLivre, lerDia, linhasDeAnos, MESES, mesLivre,
} from '@/lib/calendario/passos';
import './data-em-passos.css';

type Passo = 'ano' | 'mes' | 'dia';

/**
 * A date in three touches: the year on a drum, the month on a dial, the day on the sheet of its month. The three
 * words at the top are the date being written; touching one goes back to it. Made for the birth date and meant to
 * be the one calendar of the app: `marca` draws whatever a page wants to say about a day, under its number.
 */
export function DataEmPassos({ rotulo, value, onChange, min, max, anoInicial, marca, aoMudarPasso, recolhe = false }: {
  readonly rotulo: string;
  /** "AAAA-MM-DD", or empty. */
  readonly value: string;
  readonly onChange: (valor: string) => void;
  readonly min?: string;
  readonly max?: string;
  /** Year in view when nothing was chosen yet. */
  readonly anoInicial?: number;
  readonly marca?: (ano: number, mes: number, dia: number) => ReactNode;
  readonly aoMudarPasso?: (passo: Passo) => void;
  /** Once the day is chosen only the date stays; touching any of its words opens that part again. */
  readonly recolhe?: boolean;
}) {
  const escolhida = lerDia(value);
  const [ano, setAno] = useState<number | null>(escolhida?.ano ?? null);
  const [mes, setMes] = useState<number | null>(escolhida?.mes ?? null);
  const [passo, setPasso] = useState<Passo>(escolhida ? 'dia' : 'ano');
  const [recolhida, setRecolhida] = useState(recolhe && !!escolhida);
  const [sentido, setSentido] = useState<1 | -1>(1);
  const raiz = useRef<HTMLDivElement>(null);
  const pelaMao = useRef(false);

  const agora = new Date().getFullYear();
  const deAno = lerDia(min)?.ano ?? agora - 110, ateAno = lerDia(max)?.ano ?? agora + 10;
  const linhas = useMemo(() => linhasDeAnos(deAno, ateAno), [deAno, ateAno]);
  const limites = { min, max };
  const anoEmVista = ano ?? Math.min(ateAno, Math.max(deAno, anoInicial ?? agora));

  // o tambor abre já no ano provável, e quem chega a um passo pelo toque continua dele no teclado
  useEffect(() => {
    const caixa = raiz.current;
    if (!caixa) return;
    if (passo === 'ano') {
      const rolo = caixa.querySelector<HTMLElement>('.dep-anos'), alvo = caixa.querySelector<HTMLElement>(`[data-ano="${anoEmVista}"]`)?.parentElement;
      if (rolo && alvo) rolo.scrollTop = alvo.offsetTop - (rolo.clientHeight - alvo.offsetHeight) / 2;
    }
    if (pelaMao.current) caixa.querySelector<HTMLElement>('[data-casa][tabindex="0"]')?.focus({ preventScroll: true });
    pelaMao.current = false;
    // só quando o passo muda: depois disso o rolo é da pessoa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo]);

  const ir = (novo: Passo) => {
    setRecolhida(false);
    if (novo === passo) return;
    const ordem: Passo[] = ['ano', 'mes', 'dia'];
    setSentido(ordem.indexOf(novo) > ordem.indexOf(passo) ? 1 : -1);
    pelaMao.current = true;
    setPasso(novo); aoMudarPasso?.(novo);
  };
  const escolherAno = (a: number) => { setAno(a); if (value) onChange(''); ir('mes'); };
  const escolherMes = (m: number) => { setMes(m); if (value) onChange(''); ir('dia'); };

  const aoTeclar = (e: KeyboardEvent<HTMLDivElement>, colunas: number) => {
    const casas = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-casa]'));
    const vagas = e.currentTarget.dataset.vagas ? Number(e.currentTarget.dataset.vagas) : 0;
    const i = casas.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const alvo = andarNaGrade(i + vagas, e.key, colunas, [...Array.from({ length: vagas }, () => false), ...casas.map((c) => !c.disabled)]);
    if (alvo === null) return;
    e.preventDefault();
    casas[alvo - vagas].focus();
  };

  const casas = ano !== null && mes !== null ? casasDoMes(ano, mes) : [];
  const vagas = casas.findIndex((c) => c !== null);
  const primeiroLivre = casas.find((d) => d !== null && ano !== null && mes !== null && diaLivre(chaveDoDia(ano, mes, d), limites));
  const diaFoco = escolhida && escolhida.ano === ano && escolhida.mes === mes ? escolhida.dia : primeiroLivre;
  const mesFoco = mes !== null && ano !== null && mesLivre(ano, mes, limites) ? mes : MESES.findIndex((_, i) => ano !== null && mesLivre(ano, i, limites));

  return (
    <div ref={raiz} className="dep" role="group" aria-label={rotulo} data-passo={passo} data-sentido={sentido} data-recolhida={recolhida || undefined}>
      <div className="dep-data">
        <button type="button" data-vez={(passo === 'ano' && !recolhida) || undefined} aria-label={ano === null ? 'Escolher o ano' : `Ano ${ano}. Trocar`} onClick={() => ir('ano')}>{ano ?? 'Ano'}</button>
        <span aria-hidden="true" />
        <button type="button" data-vez={(passo === 'mes' && !recolhida) || undefined} disabled={ano === null} aria-label={mes === null ? 'Escolher o mês' : `Mês de ${MESES[mes]}. Trocar`} onClick={() => ir('mes')}>{mes === null ? 'Mês' : MESES[mes]}</button>
        <span aria-hidden="true" />
        <button type="button" data-vez={(passo === 'dia' && !recolhida) || undefined} disabled={ano === null || mes === null} aria-label={escolhida ? `Dia ${escolhida.dia}. Trocar` : 'Escolher o dia'} onClick={() => ir('dia')}>{escolhida ? escolhida.dia : 'Dia'}</button>
      </div>

      {passo === 'ano' ? (
        <div className="dep-anos" key="ano" onKeyDown={(e) => aoTeclar(e, ANOS_POR_LINHA)} data-vagas={linhas[0]?.findIndex((a) => a !== null) || undefined}>
          {linhas.map((linha, i) => (
            <div className="dep-anos-linha" key={linha.find((a) => a !== null) ?? i}>
              {linha.map((a, j) => (a === null ? <span key={`v${j}`} /> : (
                <button key={a} type="button" data-casa="" data-ano={a} data-decada={a % 10 === 0 || undefined} aria-pressed={a === ano} tabIndex={a === anoEmVista ? 0 : -1} onClick={() => escolherAno(a)}>{a}</button>
              )))}
            </div>
          ))}
        </div>
      ) : null}

      {passo === 'mes' && ano !== null ? (
        <div className="dep-meses" key="mes" onKeyDown={(e) => aoTeclar(e, 3)}>
          <span className="dep-meses-ano" aria-hidden="true">{ano}</span>
          {MESES.map((nome, i) => (
            <button key={nome} type="button" data-casa="" aria-label={nome} aria-pressed={i === mes} disabled={!mesLivre(ano, i, limites)} tabIndex={i === mesFoco ? 0 : -1} style={{ '--i': i } as CSSProperties} onClick={() => escolherMes(i)}>{nome.slice(0, 3)}</button>
          ))}
        </div>
      ) : null}

      {passo === 'dia' && !recolhida && ano !== null && mes !== null ? (
        <div className="dep-dias" key="dia" data-vagas={vagas || undefined} onKeyDown={(e) => aoTeclar(e, 7)}>
          {DIAS_DA_SEMANA.map((d) => <span key={d} className="dep-semana" aria-hidden="true">{d[0]}</span>)}
          {casas.map((d, i) => {
            if (d === null) return <span key={`v${i}`} />;
            const valor = chaveDoDia(ano, mes, d);
            return (
              <button key={d} type="button" data-casa="" aria-label={`${d} de ${MESES[mes]} de ${ano}, ${DIAS_DA_SEMANA[i % 7]}`} aria-pressed={valor === value} disabled={!diaLivre(valor, limites)}
                tabIndex={d === diaFoco ? 0 : -1} style={{ '--i': i } as CSSProperties} onClick={() => { onChange(valor); if (recolhe) { setRecolhida(true); raiz.current?.querySelector<HTMLElement>('.dep-data button:last-child')?.focus({ preventScroll: true }); } }}>
                <span>{d}</span>{marca?.(ano, mes, d)}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default DataEmPassos;
