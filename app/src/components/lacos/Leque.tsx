import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { faz } from '@/lib/lacos/datas';
import { ultimaVezFalou } from '@/lib/lacos/regras';
import { CIRCULOS, type Circulo, type Pessoa } from '@/lib/lacos/tipos';
import { useAbrirJanela, useLacos } from './comum';
import { Convite } from './Pecas';

/** Quanto o dedo precisa andar para virar a carta, e quanto antes disso já conta como arrasto (e não como toque). */
const LIMIAR = 48, TOQUE = 6;
const COR: Record<Circulo, string> = {
  familia: 'var(--element-terra)', amor: 'var(--element-fogo)', amigos: 'var(--element-agua)', outros: 'var(--element-ar)', bichos: 'rgb(var(--el-gold))',
};

/** Viva só quando o baralho está na tela e a aba está à vista. */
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

/** Distância assinada na roda: a carta mais perto, para a esquerda (negativa) ou para a direita. */
const distancia = (i: number, atual: number, total: number) => { const r = (i - atual + total) % total; return r > total / 2 ? r - total : r; };

/**
 * As pessoas em leque: a da frente inteira, as de trás abertas para os lados. A ordem é a alfabética de propósito:
 * nunca sugere quem é mais próximo. Arrastar, as setas e os botões trazem outra carta; tocar na da frente abre a pessoa.
 */
export function Leque({ pessoas }: { pessoas: Pessoa[] }) {
  const abrir = useAbrirJanela(), lacos = useLacos(), navegar = useNavigate();
  const caixa = useRef<HTMLDivElement>(null);
  const reduzido = useMotionPreference();
  const viva = useViva(caixa) && !reduzido;
  const [atual, setAtual] = useState(0);
  const arrasto = useRef<{ x: number; id: number; moveu: boolean } | null>(null);
  const [puxando, setPuxando] = useState(0);
  const total = pessoas.length;
  const posicao = total ? Math.min(atual, total - 1) : 0;

  if (total === 0) return <div className="leque leque-vazio" aria-label="Pessoas: nenhuma ainda">
    <span className="leque-sombra" aria-hidden="true" data-lado="-1" /><span className="leque-sombra" aria-hidden="true" data-lado="1" />
    <div className="leque-carta-vazia"><Convite icone={<ArcaneIcon name="aguaQuieta" size={26} />} texto="A água está quieta. Comece por alguém de quem você quer lembrar." acao="Nova pessoa" aoAgir={() => abrir({ tipo: 'pessoa' })} /></div>
  </div>;

  const ir = (passo: number) => setAtual((posicao + passo + total) % total);
  const frente = pessoas[posicao];
  const teclas = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
  };
  const solta = (e: PointerEvent) => {
    const a = arrasto.current;
    arrasto.current = null; setPuxando(0);
    if (!a || e.pointerId !== a.id) return;
    const dx = e.clientX - a.x;
    if (Math.abs(dx) >= LIMIAR && total > 1) ir(dx < 0 ? 1 : -1);
  };

  return <div className="leque-peca">
    <div ref={caixa} className="leque" role="group" aria-roledescription="baralho" aria-label={`Pessoas, ${posicao + 1} de ${total}: ${frente.apelido}`}
      tabIndex={0} data-viva={viva ? '' : undefined} data-puxando={puxando !== 0 ? '' : undefined} style={{ '--puxao': `${puxando}px` } as React.CSSProperties}
      onKeyDown={teclas}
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
      {pessoas.map((p, i) => {
        const d = distancia(i, posicao, total), lado = Math.abs(d);
        const circulo = CIRCULOS.find(c => c.id === p.circulo)?.nome ?? '', ultimo = ultimaVezFalou(lacos, p.id);
        return <article key={p.id} className="leque-carta ds-pane" data-frente={d === 0 ? '' : undefined} data-oculta={lado > 2 ? '' : undefined}
          aria-hidden={d === 0 ? undefined : true} style={{ '--d': d, '--lado': lado, '--cor': COR[p.circulo], zIndex: 10 - lado } as React.CSSProperties}
          onClick={e => { if (d !== 0) setAtual(i); else if (!(e.target as HTMLElement).closest('a')) navegar(`/lacos/pessoa/${p.id}`); }}>
          <span className="leque-medalhao" aria-hidden="true"><span>{p.apelido.charAt(0).toUpperCase()}</span></span>
          <h3 className="leque-nome">{d === 0 ? <Link to={`/lacos/pessoa/${p.id}`}>{p.apelido}</Link> : p.apelido}</h3>
          <p className="leque-relacao">{p.vinculo ? `${p.vinculo}, ${circulo}` : circulo}</p>
          {ultimo && <p className="leque-quando">Último momento: {faz(ultimo, lacos.hoje)}</p>}
        </article>;
      })}
    </div>
    <div className="leque-controle" data-curto="">
      <button type="button" className="ds-botao" data-tipo="fantasma" disabled={total < 2} onClick={() => ir(-1)}>Anterior</button>
      <p className="leque-pontos" aria-hidden="true">{pessoas.map((p, i) => <i key={p.id} data-atual={i === posicao ? '' : undefined} />)}<small>{posicao + 1} de {total}</small></p>
      <button type="button" className="ds-botao" data-tipo="fantasma" disabled={total < 2} onClick={() => ir(1)}>Próxima</button>
    </div>
  </div>;
}
