import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { beat } from '@/lib/motion/motion';
import { useMotionPreference } from '@/components/motion/useMotionPreference';

const CX = 100, CY = 132, SEGMENTOS = 30, VOLTA = 300, INICIO = 210;
const ponto = (grau: number, raio: number) => {
  const rad = (grau - 90) * Math.PI / 180;
  return [CX + raio * Math.cos(rad), CY + raio * Math.sin(rad)] as const;
};
const duracaoMs = (nome: 'settle' | 'reveal') => Math.round(beat(nome).duration * 1000);

/** Viva só quando a peça está na tela e a aba está à vista. */
function useViva(alvo: React.RefObject<Element | null>) {
  const [naTela, setNaTela] = useState(true), [aberta, setAberta] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const el = alvo.current;
    const olho = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((avisos) => setNaTela(avisos[avisos.length - 1].isIntersecting)) : null;
    if (el) olho?.observe(el);
    const aba = () => setAberta(!document.hidden);
    document.addEventListener('visibilitychange', aba);
    return () => { olho?.disconnect(); document.removeEventListener('visibilitychange', aba); };
  }, [alvo]);
  return naTela && aberta;
}

type Props = {
  /** Segundos do turno aberto; null quando está fora de turno. */
  decorrido: number | null;
  /** A hora que os ponteiros mostram em turno, em ms: agora ou, na pausa, quando ela começou. */
  instante?: number;
  /** Texto de "há 1h20" para o leitor de tela, só em turno. */
  decorridoFalado?: string;
  pausado?: boolean;
  /** Minutos trabalhados hoje (já com o turno aberto somado) e minutos previstos. */
  trabalhados: number;
  previstos: number;
  /** Fora de turno, com Entrar disponível: o relógio vira o botão que dá corda. */
  aoEntrar?: () => void;
};

/**
 * O relógio de bolso do turno: parado fora de turno (tocar dá corda e entra), com os ponteiros na hora de verdade em turno.
 * O arco de reserva mostra horas de hoje ÷ previstas. O volante só oscila em turno ou enquanto se dá corda.
 */
export function RelogioDeBolso({ decorrido, instante, decorridoFalado, pausado = false, trabalhados, previstos, aoEntrar }: Props) {
  const gid = useId().replace(/\W/g, '');
  const raiz = useRef<HTMLDivElement>(null);
  const reduzido = useMotionPreference();
  const viva = useViva(raiz) && !reduzido;
  const [corda, setCorda] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);

  const emTurno = decorrido !== null;
  const razao = previstos > 0 ? Math.min(1, trabalhados / previstos) : 0;
  const acesos = Math.round(razao * SEGMENTOS);
  // Graus desde a meia-noite, sem voltar a zero a cada volta: assim o ponteiro nunca anda para trás. Fora de turno, 10h10.
  const hora = emTurno && instante !== undefined ? new Date(instante) : null, minutos = hora ? hora.getHours() * 60 + hora.getMinutes() + hora.getSeconds() / 60 : 610;
  const minutoGrau = minutos * 6, horaGrau = minutos / 2;
  const oscila = viva && ((emTurno && !pausado) || corda);

  const darCorda = () => {
    if (!aoEntrar || corda) return;
    if (reduzido) { aoEntrar(); return; }
    setCorda(true);
    espera.current = setTimeout(() => { setCorda(false); aoEntrar(); }, duracaoMs('settle') * 2);
  };

  const rotulo = emTurno ? `Relógio do turno: em turno há ${decorridoFalado ?? 'pouco'}${pausado ? ', em pausa' : ''}. Hoje ${Math.round(razao * 100)}% do previsto`
    : aoEntrar ? 'Relógio do turno: fora de turno. Toque para entrar' : 'Relógio do turno: fora de turno';

  const indices = Array.from({ length: 12 }, (_, i) => {
    const longo = i % 3 === 0, [x1, y1] = ponto(i * 30, longo ? 56 : 59), [x2, y2] = ponto(i * 30, 63);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="rel-indice" data-longo={longo || undefined} />;
  });
  const reserva = Array.from({ length: SEGMENTOS }, (_, i) => {
    const grau = INICIO + (i + .5) * VOLTA / SEGMENTOS, [x1, y1] = ponto(grau, 47), [x2, y2] = ponto(grau, 52);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="rel-reserva" data-aceso={i < acesos || undefined} style={{ '--i': i } as CSSProperties} />;
  });
  const elos = [0, 1, 2, 3].map(i => i % 2
    ? <rect key={i} x="97.2" y={20 - i * 8.2 + 8} width="5.6" height="9" rx="2.8" className="rel-elo" />
    : <rect key={i} x="95" y={20 - i * 8.2 + 8} width="10" height="6" rx="3" className="rel-elo" />);

  const peca = <svg viewBox="0 0 200 224" className="rel-svg" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${gid}lat`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--rel-lat-claro)' }} /><stop offset=".45" style={{ stopColor: 'var(--rel-lat-meio)' }} /><stop offset="1" style={{ stopColor: 'var(--rel-lat-escuro)' }} />
      </linearGradient>
      <radialGradient id={`${gid}mos`} cx=".4" cy=".3" r=".9">
        <stop offset="0" style={{ stopColor: 'var(--rel-mostrador-claro)' }} /><stop offset="1" style={{ stopColor: 'var(--rel-mostrador)' }} />
      </radialGradient>
      <linearGradient id={`${gid}brilho`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <g className="rel-corrente">{elos}</g>
    <circle cx="100" cy="42" r="15" className="rel-argola" />
    <g className="rel-coroa-grupo">
      <rect x="90" y="46" width="20" height="16" rx="3" fill={`url(#${gid}lat)`} />
      <g className="rel-coroa-estrias">{[0, 1, 2, 3, 4].map(i => <line key={i} x1={93.5 + i * 3.4} y1="48" x2={93.5 + i * 3.4} y2="60" />)}</g>
    </g>
    <circle cx={CX} cy={CY} r="76" fill={`url(#${gid}lat)`} />
    <circle cx={CX} cy={CY} r="76" className="rel-aro" />
    <circle cx={CX} cy={CY} r="70" fill={`url(#${gid}lat)`} className="rel-bisel" />
    <circle cx={CX} cy={CY} r="66" fill={`url(#${gid}mos)`} />
    <circle cx={CX} cy={CY} r="66" className="rel-fio" />
    {indices}
    <g className="rel-reservas" data-corda={corda || undefined}>{reserva}</g>
    <g className="rel-janela">
      <circle cx={CX} cy={CY + 31} r="15.5" className="rel-janela-aro" />
      <circle cx={CX} cy={CY + 31} r="13.5" className="rel-janela-fundo" />
      <g className="rel-volante" data-oscila={oscila || undefined}>
        <circle cx={CX} cy={CY + 31} r="10" className="rel-volante-aro" />
        <line x1={CX - 10} y1={CY + 31} x2={CX + 10} y2={CY + 31} className="rel-volante-raio" />
        <line x1={CX} y1={CY + 21} x2={CX} y2={CY + 41} className="rel-volante-raio" />
        <circle cx={CX} cy={CY + 31} r="2" className="rel-eixo" />
        <circle cx={CX + 10} cy={CY + 31} r="1.8" className="rel-eixo" />
        <circle cx={CX - 10} cy={CY + 31} r="1.8" className="rel-eixo" />
      </g>
    </g>
    <g className="rel-ponteiro" style={{ transform: `rotate(${horaGrau}deg)` }} data-parado={!emTurno || pausado || undefined}>
      <path d={`M${CX - 2.6} ${CY + 6} L${CX} ${CY - 34} L${CX + 2.6} ${CY + 6} Z`} />
    </g>
    <g className="rel-ponteiro" style={{ transform: `rotate(${minutoGrau}deg)` }} data-parado={!emTurno || pausado || undefined} data-minutos>
      <path d={`M${CX - 1.8} ${CY + 8} L${CX} ${CY - 50} L${CX + 1.8} ${CY + 8} Z`} />
    </g>
    <circle cx={CX} cy={CY} r="3.4" className="rel-pino" />
    <path d={`M${CX - 56} ${CY - 22} A60 60 0 0 1 ${CX + 30} ${CY - 54} Q${CX - 10} ${CY - 40} ${CX - 56} ${CY - 22} Z`} fill={`url(#${gid}brilho)`} />
  </svg>;

  return <div ref={raiz} className="rel-bolso" data-estado={emTurno ? (pausado ? 'pausa' : 'turno') : 'parado'} data-corda={corda || undefined}>
    {aoEntrar && !emTurno
      ? <button type="button" className="rel-botao" aria-label={rotulo} onClick={darCorda}>{peca}</button>
      : <div className="rel-botao" role="img" aria-label={rotulo}>{peca}</div>}
  </div>;
}
