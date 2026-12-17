import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AguaDoHumor, usaMovimentoReduzido } from './AguaDoHumor';
import { FlorViva } from './FlorViva';
import { chaveDoDia, dataDaChave, degrauDe, valorDoDia, type RegistroMare } from '@/lib/mare/registros';

/** Quantos dias entram de cada vez quando a pessoa chega perto do começo da fila. */
const LEVA = 30;
/** O lado de um dia na fila e quanto a flor do lado encolhe. */
const PASSO = 156, PEQUENA = .4;
const mais = (chave: string, dias: number) => { const d = dataDaChave(chave); return chaveDoDia(new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias, 12)); };
export const nomeDoDia = (chave: string, hoje: string) => {
  const data = dataDaChave(chave), curta = data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
  if (chave === hoje) return `Hoje, ${curta}`;
  if (chave === mais(hoje, -1)) return `Ontem, ${curta}`;
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
  return `${semana[0].toUpperCase()}${semana.slice(1)}, ${curta}`;
};

/**
 * Os dias numa fila que desliza: a flor de cada um, a do meio grande e viva, as vizinhas pequenas dos lados.
 * Arrastar passa os dias; tocar numa vizinha vai até ela; tocar na do meio chama `aoTocar`. Setas no teclado e nos botões.
 */
export function DiasDaMare({ registros, hoje, selecionado, pausada, energia, aoEscolher, aoTocar }: {
  registros: readonly RegistroMare[]; hoje: string; selecionado: string; pausada: boolean; energia: number | null; aoEscolher: (dia: string) => void; aoTocar: () => void;
}) {
  const palco = useRef<HTMLDivElement>(null), fila = useRef<HTMLDivElement>(null), viva = useRef<HTMLDivElement>(null);
  const [inicio, setInicio] = useState(() => mais(selecionado, -LEVA));
  const [visto, setVisto] = useState(selecionado);
  const primeiro = selecionado < mais(inicio, 3) ? mais(selecionado, -LEVA) : inicio;
  const dias = useMemo(() => { const lista: string[] = []; for (let dia = primeiro; dia <= hoje; dia = mais(dia, 1)) lista.push(dia); return lista; }, [primeiro, hoje]);
  const valores = useMemo(() => new Map(dias.map(dia => [dia, valorDoDia(registros, dia)])), [dias, registros]);
  const indice = Math.max(0, dias.indexOf(selecionado));
  const quadro = useRef(0), parada = useRef<ReturnType<typeof setTimeout>>(undefined), indo = useRef<string | null>(null), chegou = useRef(selecionado), pronto = useRef(false);

  // O tamanho de cada flor sai da distância até o meio; a viva fica no lugar da mais próxima.
  const arrumar = useCallback(() => {
    const caixa = fila.current;
    if (!caixa) return;
    const p = caixa.scrollLeft / PASSO, perto = Math.max(0, Math.min(dias.length - 1, Math.round(p)));
    const escala = (k: number) => { const d = Math.min(1, Math.abs(k - p)); return 1 - (1 - PEQUENA) * d * (2 - d); };
    caixa.querySelectorAll<HTMLElement>('[data-k]').forEach(no => {
      const k = Number(no.dataset.k);
      if (Math.abs(k - p) < 3) { no.style.setProperty('--escala', escala(k).toFixed(3)); no.toggleAttribute('data-meio', k === perto); }
    });
    if (viva.current) { viva.current.style.left = `${perto * PASSO}px`; viva.current.style.setProperty('--escala', escala(perto).toFixed(3)); }
    setVisto(dias[perto]);
  }, [dias]);

  const rolar = () => {
    cancelAnimationFrame(quadro.current); quadro.current = requestAnimationFrame(arrumar);
    clearTimeout(parada.current);
    parada.current = setTimeout(() => {
      const caixa = fila.current;
      if (!caixa) return;
      const dia = dias[Math.max(0, Math.min(dias.length - 1, Math.round(caixa.scrollLeft / PASSO)))];
      if (indo.current && indo.current !== dia) return;
      indo.current = null;
      if (dia !== selecionado) { chegou.current = dia; aoEscolher(dia); }
      if (dias.indexOf(dia) < 4) setInicio(mais(primeiro, -LEVA));
    }, 140);
  };
  // Um dia escolhido fora da fila (calendário, botões) leva a fila até ele; dias novos no começo não tiram a fila do lugar.
  const comprimento = useRef(dias.length);
  useLayoutEffect(() => {
    const caixa = fila.current;
    if (!caixa) return;
    const cresceu = comprimento.current !== dias.length; comprimento.current = dias.length;
    const longe = Math.abs(caixa.scrollLeft / PASSO - indice);
    if (!pronto.current || cresceu || longe > 5 || usaMovimentoReduzido()) caixa.scrollLeft = indice * PASSO;
    else if (chegou.current !== selecionado) { indo.current = selecionado; caixa.scrollTo({ left: indice * PASSO, behavior: 'smooth' }); }
    chegou.current = selecionado; pronto.current = true;
    arrumar();
  }, [indice, selecionado, dias.length, arrumar]);
  useEffect(() => () => { cancelAnimationFrame(quadro.current); clearTimeout(parada.current); }, []);

  const centro = dias.indexOf(visto);
  const ir = (passo: number) => { const alvo = dias[indice + passo]; if (alvo) aoEscolher(alvo); };
  const teclas = (evento: KeyboardEvent) => {
    const passo = evento.key === 'ArrowLeft' ? -1 : evento.key === 'ArrowRight' ? 1 : 0;
    if (passo) { evento.preventDefault(); ir(passo); fila.current?.focus({ preventScroll: true }); }
  };
  const valor = valores.get(visto) ?? null;

  return <div ref={palco} className="mare-dias" data-indo={visto !== selecionado ? '' : undefined}>
    <div className="mare-dias-nome">
      <button type="button" className="mare-redondo" data-quieto="" aria-label="Dia anterior" disabled={indice <= 0} onClick={() => ir(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
      <h2 aria-live="polite">{nomeDoDia(visto, hoje)}</h2>
      <button type="button" className="mare-redondo" data-quieto="" aria-label="Próximo dia" disabled={selecionado >= hoje} onClick={() => ir(1)}><ChevronRight size={20} aria-hidden="true" /></button>
    </div>
    <div ref={fila} className="mare-fila" role="group" aria-label="Dias, com a água de cada um. Use as setas." tabIndex={0} onScroll={rolar} onKeyDown={teclas}>
      <div className="mare-fila-curso" style={{ inlineSize: dias.length * PASSO }}>
        {dias.map((dia, k) => Math.abs(k - centro) > 12 ? null : <button key={dia} type="button" data-k={k} tabIndex={-1} className="mare-fila-dia" style={{ left: k * PASSO, inlineSize: PASSO }}
          aria-label={`${nomeDoDia(dia, hoje)}: ${valores.get(dia) === null ? 'sem registro' : degrauDe(valores.get(dia) as number).nome}`}
          onClick={() => { if (dia === selecionado) aoTocar(); else aoEscolher(dia); }}>
          <AguaDoHumor valor={valores.get(dia) ?? null} titulo="" /><small aria-hidden="true">{dataDaChave(dia).getDate()}</small></button>)}
        <div ref={viva} className="mare-fila-viva" style={{ inlineSize: PASSO }} aria-hidden="true">
          <FlorViva valor={valor} energia={visto === selecionado ? energia : null} chave={visto} pausada={pausada} tinge={palco} rotulo="" /></div>
      </div>
    </div>
  </div>;
}
