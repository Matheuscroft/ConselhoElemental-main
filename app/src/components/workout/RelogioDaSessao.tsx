import { useEffect, useId, useRef, useState } from 'react';
import { beat } from '@/lib/motion/motion';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { formatDuracaoFalada } from '@/lib/fitness-kit/format';
import '@/pages/oficio.css';
import './relogio-da-sessao.css';

const CX = 100, CY = 132, SEGMENTOS = 30, VOLTA = 300, INICIO = 210;
const ponto = (grau: number, raio: number) => {
  const rad = (grau - 90) * Math.PI / 180;
  return [CX + raio * Math.cos(rad), CY + raio * Math.sin(rad)] as const;
};
const duracaoMs = () => Math.round(beat('settle').duration * 1000);

/** Viva só quando a peça está na tela e a aba está à vista. */
function useViva(alvo: React.RefObject<Element | null>) {
  const [naTela, setNaTela] = useState(true), [aberta, setAberta] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const el = alvo.current;
    const olho = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entrada]) => setNaTela(entrada.isIntersecting)) : null;
    if (el) olho?.observe(el);
    const aba = () => setAberta(!document.hidden);
    document.addEventListener('visibilitychange', aba);
    return () => { olho?.disconnect(); document.removeEventListener('visibilitychange', aba); };
  }, [alvo]);
  return naTela && aberta;
}

type Props = {
  /** Segundos de treino já contados (sem as pausas). */
  segundos: number;
  pausado: boolean;
  /** Séries concluídas e total: acendem o arco de reserva. */
  concluidas: number;
  total: number;
  /** Tocar na coroa pausa ou retoma o relógio (o mesmo handler do botão do cabeçalho). */
  aoAlternarPausa: () => void;
};

/**
 * O tempo da sessão como um relógio de bolso de dar corda: o ponteiro dos segundos corre, o volante oscila e o arco acende com as séries.
 * Tocar no relógio gira a coroa e pausa ou retoma. Com movimento reduzido, os ponteiros só saltam a cada segundo e o volante fica parado.
 */
export function RelogioDaSessao({ segundos, pausado, concluidas, total, aoAlternarPausa }: Props) {
  const gid = useId().replace(/\W/g, '');
  const raiz = useRef<HTMLDivElement>(null);
  const reduzido = useMotionPreference();
  const viva = useViva(raiz) && !reduzido;
  const [corda, setCorda] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);

  const acesos = total > 0 ? Math.round(Math.min(1, concluidas / total) * SEGMENTOS) : 0;
  const oscila = viva && !pausado;
  const parado = pausado || reduzido;
  const segGrau = segundos * 6, minGrau = segundos / 10, horaGrau = segundos / 120;

  const alternar = () => {
    aoAlternarPausa();
    if (reduzido) return;
    setCorda(true);
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => setCorda(false), duracaoMs() * 2);
  };

  const rotulo = `Relógio da sessão: ${formatDuracaoFalada(segundos)} decorridos${pausado ? ', pausado' : ''}. ${concluidas} de ${total} séries. Toque para ${pausado ? 'retomar' : 'pausar'}`;

  const indices = Array.from({ length: 12 }, (_, i) => {
    const longo = i % 3 === 0, [x1, y1] = ponto(i * 30, longo ? 56 : 59), [x2, y2] = ponto(i * 30, 63);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="rel-indice" data-longo={longo || undefined} />;
  });
  const reserva = Array.from({ length: SEGMENTOS }, (_, i) => {
    const grau = INICIO + (i + .5) * VOLTA / SEGMENTOS, [x1, y1] = ponto(grau, 47), [x2, y2] = ponto(grau, 52);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="rel-reserva" data-aceso={i < acesos || undefined} style={{ ['--i' as string]: i }} />;
  });
  const elos = [0, 1, 2, 3].map(i => i % 2
    ? <rect key={i} x="97.2" y={20 - i * 8.2 + 8} width="5.6" height="9" rx="2.8" className="rel-elo" />
    : <rect key={i} x="95" y={20 - i * 8.2 + 8} width="10" height="6" rx="3" className="rel-elo" />);

  return <div ref={raiz} className="rel-bolso trr-relogio" data-estado={pausado ? 'pausa' : 'turno'} data-corda={corda || undefined}>
    <button type="button" className="rel-botao trr-botao" aria-label={rotulo} onClick={alternar}>
      <svg viewBox="0 0 200 224" className="rel-svg" aria-hidden="true" focusable="false">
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
        <g className="rel-ponteiro" style={{ transform: `rotate(${horaGrau}deg)` }} data-parado={parado || undefined}>
          <path d={`M${CX - 2.6} ${CY + 6} L${CX} ${CY - 34} L${CX + 2.6} ${CY + 6} Z`} />
        </g>
        <g className="rel-ponteiro" style={{ transform: `rotate(${minGrau}deg)` }} data-parado={parado || undefined} data-minutos>
          <path d={`M${CX - 1.8} ${CY + 8} L${CX} ${CY - 50} L${CX + 1.8} ${CY + 8} Z`} />
        </g>
        <g className="rel-ponteiro trr-segundos" style={{ transform: `rotate(${segGrau}deg)` }} data-parado={parado || undefined}>
          <line x1={CX} y1={CY + 14} x2={CX} y2={CY - 58} />
          <circle cx={CX} cy={CY + 14} r="2.4" />
        </g>
        <circle cx={CX} cy={CY} r="3.4" className="rel-pino" />
        <path d={`M${CX - 56} ${CY - 22} A60 60 0 0 1 ${CX + 30} ${CY - 54} Q${CX - 10} ${CY - 40} ${CX - 56} ${CY - 22} Z`} fill={`url(#${gid}brilho)`} />
      </svg>
    </button>
  </div>;
}
