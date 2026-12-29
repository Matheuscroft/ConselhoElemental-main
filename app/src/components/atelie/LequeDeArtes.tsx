import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { musaDe, type Arte, type RegistroDoAtelie } from '@/lib/atelie/tipos';
import { MedalhaoDaMusa, MusaInteira } from './Musas';
import '@/pages/atelie.css';

/** Quanto o dedo precisa andar para virar uma carta, e quanto antes disso já conta como arrasto (e não como toque). */
const LIMIAR = 44, TOQUE = 6, MAXIMO = 7;

/** O par de cores de cada musa: o miolo luminoso e a borda funda. Só variáveis do tema. */
const CORES: Record<string, [string, string]> = {
  euterpe: ['var(--element-fogo)', 'rgb(var(--el-gold))'],
  polimnia: ['var(--element-agua)', 'var(--element-ar)'],
  terpsicore: ['var(--element-ar)', 'var(--element-agua)'],
  melpomene: ['var(--element-terra)', 'var(--element-agua)'],
  talia: ['rgb(var(--el-gold))', 'var(--element-fogo)'],
  caliope: ['var(--element-terra)', 'rgb(var(--el-gold))'],
  erato: ['var(--element-fogo)', 'var(--element-ar)'],
  'atena-ergane': ['var(--element-terra)', 'var(--element-fogo)'],
};

function useViva(alvo: React.RefObject<HTMLElement | null>) {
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

const dataCurta = (dia: string) => dia.split('-').reverse().slice(0, 2).join('/');

/**
 * As artes em leque preso numa dobradiça abaixo, como cartas na mão. A escolhida sobe para fora do arco; tocar noutra a escolhe,
 * tocar na escolhida abre a arte. Arrastar de lado e as setas giram o leque. Mostra as sete mais recentes.
 */
export function LequeDeArtes({ artes, registros, sequenciaDe, musaEmFoco, aoNova }: {
  artes: readonly Arte[]; registros: readonly RegistroDoAtelie[]; sequenciaDe: (arte: Arte) => number; musaEmFoco?: string | null; aoNova: () => void;
}) {
  const navegar = useNavigate(), caixa = useRef<HTMLDivElement>(null);
  const reduzido = useMotionPreference(), viva = useViva(caixa) && !reduzido;
  const mostradas = artes.slice(-MAXIMO), total = mostradas.length;
  const [atual, setAtual] = useState(Math.max(0, total - 1)), [puxando, setPuxando] = useState(0);
  const arrasto = useRef<{ x: number; id: number; moveu: boolean } | null>(null);
  const posicao = total ? Math.min(atual, total - 1) : 0;

  if (total === 0) return <div className="atelie-leque atelie-leque-vazio">
    <span className="atelie-leque-sombra" aria-hidden="true" data-lado="-1" /><span className="atelie-leque-sombra" aria-hidden="true" data-lado="0" /><span className="atelie-leque-sombra" aria-hidden="true" data-lado="1" />
    <div className="ds-convite atelie-leque-convite">
      <span className="ds-convite-medalhao" aria-hidden="true"><MedalhaoDaMusa musa="euterpe" /></span>
      <h2>Escolha a primeira arte</h2>
      <p>Toque numa musa acima, ou comece pelo tipo: violão, canto, desenho, dança, escrita.</p>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={aoNova}>Nova arte</button>
    </div>
  </div>;

  const ir = (passo: number) => setAtual(((posicao + passo) % total + total) % total);
  const escolhida = mostradas[posicao];
  const passo = total > 5 ? 12 : 16;
  const teclas = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
  };
  const solta = (e: PointerEvent) => {
    const a = arrasto.current;
    arrasto.current = null; setPuxando(0);
    if (!a || e.pointerId !== a.id || !a.moveu) return;
    const dx = e.clientX - a.x, n = Math.min(3, Math.round(Math.abs(dx) / LIMIAR));
    if (n) ir(dx < 0 ? n : -n);
  };

  return <div className="atelie-leque">
    <div ref={caixa} className="atelie-leque-roda" role="group" aria-roledescription="leque" aria-label={`Suas artes, ${posicao + 1} de ${total}: ${escolhida.nome}`}
      data-viva={viva ? '' : undefined} data-puxando={puxando !== 0 ? '' : undefined} data-foco={musaEmFoco ? '' : undefined}
      style={{ '--passo': `${passo}deg`, '--puxao': `${puxando / 9}deg` } as CSSProperties} onKeyDown={teclas}
      onPointerDown={e => { if (e.pointerType === 'mouse' && e.button !== 0) return; arrasto.current = { x: e.clientX, id: e.pointerId, moveu: false }; }}
      onPointerMove={e => {
        const a = arrasto.current;
        if (!a || e.pointerId !== a.id) return;
        const dx = e.clientX - a.x;
        if (!a.moveu && Math.abs(dx) < TOQUE) return;
        if (!a.moveu) { a.moveu = true; e.currentTarget.setPointerCapture(e.pointerId); }
        setPuxando(Math.max(-120, Math.min(120, dx)));
      }}
      onPointerUp={solta} onPointerCancel={() => { arrasto.current = null; setPuxando(0); }}>
      {mostradas.map((arte, i) => {
        const bruta = (i - posicao + total) % total, d = bruta > total / 2 ? bruta - total : bruta, frente = d === 0, musa = musaDe(arte.musa), [c1, c2] = CORES[arte.musa ?? ''] ?? CORES.euterpe;
        const ultima = registros.filter(item => item.paiId === arte.id).reduce<string | null>((m, item) => !m || item.dia > m ? item.dia : m, null);
        const sequencia = sequenciaDe(arte);
        const faixa = sequencia > 1 ? `Sequência de ${sequencia}` : ultima ? `Última sessão ${dataCurta(ultima)}` : '';
        return <button key={arte.id} type="button" className="atelie-leque-carta ds-pane" data-frente={frente ? '' : undefined} data-destaque={musaEmFoco && arte.musa === musaEmFoco ? '' : undefined}
          data-apagada={musaEmFoco && arte.musa !== musaEmFoco ? '' : undefined} tabIndex={frente ? 0 : -1}
          aria-label={frente ? `${arte.nome}, aberta: tocar para abrir` : `${arte.nome}: escolher`} aria-current={frente ? 'true' : undefined}
          style={{ '--d': d, '--c1': c1, '--c2': c2, zIndex: 10 - Math.abs(d) } as CSSProperties}
          onClick={() => { if (arrasto.current?.moveu) return; if (frente) navegar(`/atelie/${arte.id}`); else setAtual(i); }}>
          <MusaInteira musa={arte.musa} />
          <span className="atelie-leque-brilho" aria-hidden="true" />
          {!musa && <MedalhaoDaMusa musa={undefined} tamanho="pequeno" />}
          <span className="atelie-leque-nome">{arte.nome}</span>
          {musa && <span className="atelie-leque-musa">{musa.nome}</span>}
          {faixa && <span className="atelie-leque-faixa">{faixa}</span>}
        </button>;
      })}
    </div>
    <div className="atelie-leque-controle">
      <p className="atelie-leque-pontos" aria-hidden="true">{mostradas.map((arte, i) => <i key={arte.id} data-atual={i === posicao ? '' : undefined} />)}<small>{posicao + 1} de {total}</small></p>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoNova}><Plus size={16} aria-hidden="true" />Nova arte</button>
    </div>
  </div>;
}
