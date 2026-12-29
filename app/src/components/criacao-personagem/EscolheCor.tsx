import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { hexDe, hexDeHsv, hsvDe, lerHex, rgbDe, type Rgb } from '@/lib/personagem3d/opcoes';

const CANAIS = [['R', 'Vermelho'], ['G', 'Verde'], ['B', 'Azul']] as const;
/** Quanto do raio da roda é o anel de brilho, medido no desenho (roda de 160). */
const RAIO = 160 / 2, DISCO = 58, ANEL = 71;
/** O brilho ocupa três quartos do anel e deixa a base livre, para o mínimo e o máximo não se tocarem. */
const INICIO = -135, ARCO = 270;

/**
 * A cor livre: roda de matiz e intensidade com um anel de brilho em volta, barras R, G e B, o código e uma fileira de
 * tons naturais. Tudo escreve a mesma cor, e ela muda no personagem enquanto o dedo arrasta (`onMudar`); `onSoltar`
 * marca o fim do gesto, para o Desfazer voltar a escolha inteira.
 */
export function EscolheCor({ rotulo, valor, tons, onMudar, onSoltar }: {
  rotulo: string; valor: string; tons: readonly string[]; onMudar: (hex: string) => void; onSoltar: () => void;
}) {
  const [texto, setTexto] = useState<string | null>(null);
  const alca = useRef<'disco' | 'anel' | null>(null);
  // No preto e no cinza a matiz some da conta; a roda lembra a última posição para o ponteiro não pular.
  const [lembrada, setLembrada] = useState<[number, number, number]>(() => hsvDe(valor));
  const [h, s, v] = hexDeHsv(...lembrada) === valor ? lembrada : hsvDe(valor);
  const rgb = rgbDe(valor);

  const muda = (nh: number, ns: number, nv: number) => { setLembrada([nh, ns, nv]); onMudar(hexDeHsv(nh, ns, nv)); };
  const aponta = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), k = (RAIO * 2) / r.width;
    const x = (e.clientX - r.left) * k - RAIO, y = (e.clientY - r.top) * k - RAIO, d = Math.hypot(x, y);
    alca.current ??= d > (DISCO + ANEL) / 2 - 1 ? 'anel' : 'disco';
    if (alca.current === 'disco') { muda((Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1, Math.min(1, d / DISCO), Math.max(v, 0.06)); return; }
    const g = (Math.atan2(x, -y) * 180) / Math.PI;
    muda(h, s, Math.min(1, Math.max(0, (g - INICIO) / ARCO)));
  };
  const solta = () => { if (alca.current) { alca.current = null; onSoltar(); } };
  const tecla = (e: KeyboardEvent) => {
    const passo = e.shiftKey ? 0.1 : 0.02;
    const q = { ArrowLeft: [-passo, 0, 0], ArrowRight: [passo, 0, 0], ArrowUp: [0, passo, 0], ArrowDown: [0, -passo, 0], PageUp: [0, 0, 0.05], PageDown: [0, 0, -0.05] }[e.key];
    if (!q) return;
    e.preventDefault();
    muda((h + q[0] + 1) % 1, Math.min(1, Math.max(0, s + q[1])), Math.min(1, Math.max(0, v + q[2])));
    onSoltar();
  };
  const guardaTexto = () => {
    const cor = texto === null ? null : lerHex(texto);
    if (cor && cor !== valor) { onMudar(cor); onSoltar(); }
    setTexto(null);
  };

  const a = h * 2 * Math.PI, b = ((INICIO + v * ARCO) * Math.PI) / 180;
  const px = (n: number) => `${((n + RAIO) / (RAIO * 2)) * 100}%`;
  return (
    <div className="cp3-cor" role="group" aria-label={rotulo} style={{ '--cor': valor, '--cor-viva': hexDeHsv(h, s, 1), '--brilho': v } as CSSProperties}>
      <div className="cp3-roda" role="slider" tabIndex={0} aria-label={`${rotulo}: roda de cores`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(h * 360)}
        aria-valuetext={`matiz ${Math.round(h * 360)} graus, intensidade ${Math.round(s * 100)}%, brilho ${Math.round(v * 100)}%`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aponta(e); }}
        onPointerMove={(e) => { if (alca.current) aponta(e); }} onPointerUp={solta} onPointerCancel={solta} onKeyDown={tecla}>
        <span className="cp3-anel" aria-hidden="true" />
        <span className="cp3-disco" aria-hidden="true" />
        <i className="cp3-ponta" aria-hidden="true" style={{ left: px(Math.sin(a) * s * DISCO), top: px(-Math.cos(a) * s * DISCO), background: hexDeHsv(h, s, Math.max(v, 0.35)) }} />
        <i className="cp3-ponta" data-anel aria-hidden="true" style={{ left: px(Math.sin(b) * ANEL), top: px(-Math.cos(b) * ANEL), background: valor }} />
      </div>

      <div className="cp3-barras">
        {CANAIS.map(([letra, nome], i) => {
          const com = (x: number) => hexDe(rgb.map((q, k) => (k === i ? x : q)) as unknown as Rgb);
          return (
            <label key={letra} className="cp3-barra" style={{ '--de': com(0), '--ate': com(255), '--em': rgb[i] / 255 } as CSSProperties}>
              <span aria-hidden="true">{letra}</span>
              <input type="range" min={0} max={255} value={rgb[i]} aria-label={`${rotulo}: ${nome.toLowerCase()}`} onChange={(e) => onMudar(com(Number(e.target.value)))} onPointerUp={onSoltar} onKeyUp={onSoltar} />
              <output>{rgb[i]}</output>
            </label>
          );
        })}
        <label className="cp3-codigo">
          <span>Código</span>
          <input type="text" value={texto ?? valor.toUpperCase()} maxLength={7} spellCheck={false} autoComplete="off" autoCapitalize="characters" enterKeyHint="done"
            aria-label={`${rotulo}: código da cor`} aria-invalid={texto !== null && !lerHex(texto)}
            onFocus={(e) => { setTexto(valor.toUpperCase()); e.currentTarget.select(); }} onChange={(e) => setTexto(e.target.value)} onBlur={guardaTexto}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        </label>
      </div>

      <div className="cp3-tons" role="group" aria-label="Tons naturais">
        {tons.map((tom, i) => (
          <button key={tom} type="button" aria-label={`Tom natural ${i + 1} de ${tons.length}`} aria-pressed={tom === valor} style={{ '--tom': tom } as CSSProperties} onClick={() => { onMudar(tom); onSoltar(); }} />
        ))}
      </div>
    </div>
  );
}
