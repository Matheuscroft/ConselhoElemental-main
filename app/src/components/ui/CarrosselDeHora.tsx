import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Clock } from 'lucide-react';
import { CampoHora } from '@/components/cycles/CampoHora';
import './carrossel-de-hora.css';

const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const DE_CINCO = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/** Uma fileira que gira: o número do meio é o escolhido. Toque, arraste ou setas do teclado. */
function Fileira({ rotulo, itens, valor, aoEscolher }: { rotulo: string; itens: readonly string[]; valor: string; aoEscolher: (valor: string) => void }) {
  const trilho = useRef<HTMLUListElement>(null), pausa = useRef<ReturnType<typeof setTimeout>>(), primeira = useRef(true);
  const centrar = (indice: number, suave: boolean) => {
    const caixa = trilho.current, item = caixa?.children[indice] as HTMLElement | undefined;
    if (caixa && item) caixa.scrollTo({ left: item.offsetLeft - (caixa.clientWidth - item.clientWidth) / 2, behavior: suave ? 'smooth' : 'auto' });
  };
  useEffect(() => {
    centrar(Math.max(0, itens.indexOf(valor)), !primeira.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    primeira.current = false;
  }, [valor, itens]);
  useEffect(() => () => clearTimeout(pausa.current), []);
  // Quando o dedo solta e a fileira para, o número que ficou no meio passa a valer.
  const aoRolar = () => {
    clearTimeout(pausa.current);
    pausa.current = setTimeout(() => {
      const caixa = trilho.current;
      if (!caixa) return;
      const meio = caixa.scrollLeft + caixa.clientWidth / 2;
      const distancias = Array.from(caixa.children, filho => Math.abs((filho as HTMLElement).offsetLeft + (filho as HTMLElement).clientWidth / 2 - meio));
      const perto = itens[distancias.indexOf(Math.min(...distancias))];
      if (perto && perto !== valor) aoEscolher(perto);
    }, 160);
  };
  const andar = (passo: number) => aoEscolher(itens[(Math.max(0, itens.indexOf(valor)) + passo + itens.length) % itens.length]);
  return <div className="hora-fileira">
    <small aria-hidden="true">{rotulo}</small>
    <ul ref={trilho} role="listbox" aria-label={rotulo} aria-orientation="horizontal" tabIndex={0} onScroll={aoRolar}
      onKeyDown={event => { if (event.key === 'ArrowRight') { event.preventDefault(); andar(1); } else if (event.key === 'ArrowLeft') { event.preventDefault(); andar(-1); } }}>
      {itens.map(item => <li key={item} role="option" aria-selected={item === valor} onClick={() => aoEscolher(item)}>{item}</li>)}
    </ul>
  </div>;
}

/**
 * Hora do dia como ficha que abre um carrossel de hora e minuto (minutos de 5 em 5). O minuto exato
 * continua nos seletores de baixo. `value` e `onChange` usam "HH:MM".
 */
export function CarrosselDeHora({ value, onChange, rotulo, inicialAberto = false }: {
  value: string; onChange: (value: string) => void; rotulo: string; inicialAberto?: boolean;
}) {
  const [aberto, setAberto] = useState(inicialAberto);
  const [hora, minuto] = /^([01]\d|2[0-3]):([0-5]\d)$/.test(value) ? value.split(':') : ['', ''];
  const minutos = !minuto || DE_CINCO.includes(minuto) ? DE_CINCO : [...DE_CINCO, minuto].sort();
  return <>
    <button type="button" className="hora-ficha" aria-expanded={aberto} aria-label={`${rotulo}: ${value || 'sem horário'}`} onClick={() => setAberto(!aberto)}>
      <Clock size={16} aria-hidden="true" /><b>{value || '--:--'}</b><ChevronDown size={16} aria-hidden="true" />
    </button>
    {aberto && <div className="hora-carrossel">
      <Fileira rotulo="Hora" itens={HORAS} valor={hora || '08'} aoEscolher={h => onChange(`${h}:${minuto || '00'}`)} />
      <Fileira rotulo="Minuto" itens={minutos} valor={minuto || '00'} aoEscolher={m => onChange(`${hora || '08'}:${m}`)} />
      <div className="hora-exata"><span>Minuto exato</span><CampoHora rotulo={rotulo} value={value} onChange={onChange} /></div>
    </div>}
  </>;
}
