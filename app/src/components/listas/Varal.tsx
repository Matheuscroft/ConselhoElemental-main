import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useChegadaGrimorio } from '@/components/grimorio/useChegadaGrimorio';
import { useNaTela } from '@/components/ui/useNaTela';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { prazoNaEtiqueta } from '@/lib/alimentacao/em-casa';
import { DO_PARA_VENCER, ROTA_PARA_ANOTAR, rotaDoItem, type ItemAVencer } from '@/lib/listas/vencer';
import type { Retrato as Figura } from '@/lib/listas/retratos';
import { Retrato } from './Retrato';

/** O que a mola faz com cada etiqueta: puxa de volta, freia e nunca passa do limite, em graus. */
const PUXA = 95, FREIA = 5.2, LIMITE = 24, ARRASTO = 1.4;

/**
 * O varal na praça da feira: cada item é uma etiqueta de papel, do mais urgente ao mais distante, que corre pela vara e balança com o dedo.
 * É só a vista: a lista logo abaixo diz tudo de novo em texto, então o varal não entra no teclado nem no leitor de telas.
 */
export function Varal({ itens, hoje, figura, aoSair }: { itens: readonly ItemAVencer[]; hoje: string; figura: (item: ItemAVencer) => Figura; aoSair: () => void }) {
  const palco = useRef<HTMLDivElement>(null), trilho = useRef<HTMLUListElement>(null), chegou = useChegadaGrimorio(palco, 'listas-varal'), naTela = useNaTela(palco), parado = useMotionPreference();
  useEffect(() => {
    const lista = trilho.current;
    if (!lista || parado) return;
    let quadro = 0, antes = 0, ultimo = lista.scrollLeft; const angulo: number[] = [], giro: number[] = [];
    const andar = (agora: number) => {
      const dt = Math.min(.032, (agora - antes) / 1000 || .016), andou = lista.scrollLeft - ultimo; antes = agora; ultimo = lista.scrollLeft;
      let mexe = andou !== 0;
      // Cada uma tem o seu peso, então nenhuma balança igual à vizinha.
      ([...lista.children] as HTMLElement[]).forEach((etiqueta, i) => {
        const peso = 1 + (i * 37 % 10) / 22; let v = giro[i] ?? 0, a = angulo[i] ?? 0;
        // O papel fica para trás de quem o puxa.
        v -= andou * ARRASTO / peso + (a * PUXA / peso + v * FREIA) * dt; a += v * dt; if (Math.abs(a) > LIMITE) { a = Math.sign(a) * LIMITE; v = 0; }
        if (Math.abs(a) + Math.abs(v) < .12) { a = 0; v = 0; } else mexe = true;
        giro[i] = v; angulo[i] = a; etiqueta.style.setProperty('--balanco', `${a.toFixed(2)}deg`);
      });
      quadro = mexe ? requestAnimationFrame(andar) : 0;
    };
    const acordar = () => { if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(andar); } };
    lista.addEventListener('scroll', acordar, { passive: true });
    return () => { lista.removeEventListener('scroll', acordar); cancelAnimationFrame(quadro); };
  }, [parado]);
  // No computador não há dedo: o mouse puxa o varal, e puxar não conta como tocar na etiqueta.
  const puxao = useRef<{ x: number; de: number; andou: boolean } | null>(null);
  const pegar = (evento: PointerEvent<HTMLUListElement>) => { puxao.current = evento.pointerType === 'mouse' && evento.button === 0 ? { x: evento.clientX, de: evento.currentTarget.scrollLeft, andou: false } : null; };
  const puxar = (evento: PointerEvent<HTMLUListElement>) => {
    const p = puxao.current, lista = evento.currentTarget;
    if (!p || !(evento.buttons & 1)) return;
    if (!p.andou && Math.abs(evento.clientX - p.x) > 6) { p.andou = true; lista.dataset.puxando = ''; lista.setPointerCapture(evento.pointerId); }
    if (p.andou) lista.scrollLeft = p.de - (evento.clientX - p.x);
  };
  const largar = (evento: PointerEvent<HTMLUListElement>) => { delete evento.currentTarget.dataset.puxando; };
  return <div ref={palco} className="li-varal" data-chegou={chegou ? '' : undefined} data-fora={naTela ? undefined : ''} aria-hidden="true">
    <span className="li-varal-lume" />
    <ul ref={trilho} onPointerDown={pegar} onPointerMove={puxar} onPointerUp={largar} onPointerCancel={largar} onClickCapture={evento => { if (puxao.current?.andou) { evento.preventDefault(); evento.stopPropagation(); } puxao.current = null; }}>
      {itens.map((item, i) => <li key={`${item.modulo}:${item.id}`} style={{ '--i': itens.length - i } as CSSProperties} data-quando={item.dia < hoje ? 'passou' : item.dia === hoje ? 'hoje' : undefined}>
        <Link to={rotaDoItem(item)} state={DO_PARA_VENCER} tabIndex={-1} draggable={false} onClick={aoSair}><Retrato qual={figura(item)} /><strong data-longo={/\S{11}/.test(item.nome) ? '' : undefined}><span>{item.nome}</span></strong><b>{prazoNaEtiqueta(item.dia, hoje)}</b></Link></li>)}
      <li style={{ '--i': 0 } as CSSProperties} data-nova=""><Link to={ROTA_PARA_ANOTAR} state={DO_PARA_VENCER} tabIndex={-1} draggable={false} onClick={aoSair}><Plus /><strong><span>Anotar</span></strong></Link></li>
    </ul>
  </div>;
}
