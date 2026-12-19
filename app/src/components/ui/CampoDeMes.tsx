import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import './seletor.css';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const chave = (ano: number, mes: number) => `${ano}-${String(mes + 1).padStart(2, '0')}`;
const ler = (valor?: string) => {
  const partes = /^(\d{4})-(\d{2})$/.exec(valor ?? '');
  return partes ? { ano: Number(partes[1]), mes: Number(partes[2]) - 1 } : null;
};
const agora = () => { const d = new Date(); return chave(d.getFullYear(), d.getMonth()); };

/** "dez 2026". */
export function mesCurto(valor: string) {
  const d = ler(valor);
  return d ? `${MESES[d.mes].slice(0, 3)} ${d.ano}` : '';
}

type Props = {
  rotulo: string;
  value?: string;
  defaultValue?: string;
  onChange?: (valor: string) => void;
  name?: string;
  id?: string;
  min?: string;
  max?: string;
  /** Sem `required`, a folha oferece "Sem mês" para limpar. */
  required?: boolean;
  vazio?: string;
  disabled?: boolean;
};

/**
 * Mês e ano no padrão do app. Substitui o `input type="month"`: a ficha mostra o mês e sobe uma folha
 * com os doze meses do ano; o título do ano abre a lista de anos, para datas distantes.
 * `value` e `onChange` usam "AAAA-MM", como o campo nativo.
 */
export function CampoDeMes({ rotulo, value, defaultValue, onChange, name, id, min, max, required, vazio = 'Escolher', disabled }: Props) {
  const [interno, setInterno] = useState(defaultValue ?? '');
  const atual = value ?? interno;
  const [aberto, setAberto] = useState(false);
  const [vista, setVista] = useState<'meses' | 'anos'>('meses');
  const anoInicial = () => (ler(atual) ?? ler(max && agora() > max ? max : min && agora() < min ? min : agora())!).ano;
  const [ano, setAno] = useState(anoInicial);
  const anos = useRef<HTMLDivElement>(null);
  useEffect(() => { if (vista === 'anos') anos.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'center' }); }, [vista]);

  const escolher = (valor: string) => { if (value === undefined) setInterno(valor); onChange?.(valor); setAberto(false); };
  const fora = (valor: string) => Boolean((min && valor < min) || (max && valor > max));
  const anoAgora = new Date().getFullYear();
  const deAno = ler(min)?.ano ?? anoAgora - 100, ateAno = ler(max)?.ano ?? anoAgora + 10;
  const listaDeAnos = Array.from({ length: ateAno - deAno + 1 }, (_, i) => ateAno - i);
  const deste = agora();

  return <>
    <button id={id} type="button" className="seletor-ficha data-ficha" disabled={disabled} aria-haspopup="dialog" data-vazio={atual ? undefined : ''}
      aria-label={`${rotulo}: ${atual ? mesCurto(atual) : 'sem mês'}`} onClick={() => { setAno(anoInicial()); setVista('meses'); setAberto(true); }}>
      <CalendarDays size={18} aria-hidden="true" /><span>{atual ? mesCurto(atual) : vazio}</span><ChevronDown size={18} aria-hidden="true" />
    </button>
    {name && <input type="hidden" name={name} value={atual} />}
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetContent side="bottom" className="elemental-system seletor-folha data-folha">
        <SheetHeader><SheetTitle>{rotulo}</SheetTitle><SheetDescription>{vista === 'meses' ? 'Toque no mês.' : 'Toque no ano.'}</SheetDescription></SheetHeader>
        <div className="data-mes">
          <button type="button" aria-label="Ano anterior" disabled={vista === 'anos' || ano <= deAno} onClick={() => setAno(ano - 1)}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" className="data-titulo" aria-expanded={vista === 'anos'} aria-label={`${ano}. Escolher o ano`}
            onClick={() => setVista(vista === 'meses' ? 'anos' : 'meses')}>{ano}<ChevronDown size={16} aria-hidden="true" /></button>
          <button type="button" aria-label="Próximo ano" disabled={vista === 'anos' || ano >= ateAno} onClick={() => setAno(ano + 1)}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
        {vista === 'anos'
          ? <div ref={anos} className="data-anos" role="group" aria-label="Anos">
            {listaDeAnos.map(item => <button key={item} type="button" aria-pressed={item === ano} onClick={() => { setAno(item); setVista('meses'); }}>{item}</button>)}
          </div>
          : <div className="data-anos data-meses" role="group" aria-label={`Meses de ${ano}`}>
            {MESES.map((nome, i) => {
              const valor = chave(ano, i);
              return <button key={valor} type="button" disabled={fora(valor)} aria-pressed={valor === atual} aria-current={valor === deste ? 'date' : undefined}
                aria-label={`${nome} de ${ano}`} onClick={() => escolher(valor)}>{nome.slice(0, 3)}</button>;
            })}
          </div>}
        <div className="data-atalhos">
          {!fora(deste) && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => escolher(deste)}>Este mês</button>}
          {!required && atual && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => escolher('')}>Sem mês</button>}
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
