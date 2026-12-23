import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import './seletor.css';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const INICIAIS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const chave = (ano: number, mes: number, dia: number) => `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
const ler = (valor?: string) => {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
  return partes ? { ano: Number(partes[1]), mes: Number(partes[2]) - 1, dia: Number(partes[3]) } : null;
};
const hoje = () => { const d = new Date(); return chave(d.getFullYear(), d.getMonth(), d.getDate()); };

/** "Qua 16 dez 2026", curto o bastante para caber na ficha a 375 px. */
export function dataCurta(valor: string) {
  const d = ler(valor);
  if (!d) return '';
  return `${SEMANA[new Date(d.ano, d.mes, d.dia).getDay()]} ${d.dia} ${MESES[d.mes].slice(0, 3)} ${d.ano}`;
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
  /** Sem `required`, a folha oferece "Sem data" para limpar. */
  required?: boolean;
  vazio?: string;
  disabled?: boolean;
  /** Erro de validação: vira `aria-invalid` e aponta para a mensagem pelo id em `descritoPor`. */
  invalido?: boolean;
  descritoPor?: string;
};

/**
 * Data no padrão do app. Substitui o `input type="date"`: a ficha mostra o dia e sobe uma folha
 * com o mês; o título do mês abre os anos, para datas distantes como a de nascimento.
 * `value` e `onChange` usam "AAAA-MM-DD", como o campo nativo.
 */
export function CampoDeData({ rotulo, value, defaultValue, onChange, name, id, min, max, required, vazio = 'Escolher', disabled, invalido, descritoPor }: Props) {
  const [interno, setInterno] = useState(defaultValue ?? '');
  const atual = value ?? interno;
  const [aberto, setAberto] = useState(false);
  const [vista, setVista] = useState<'dias' | 'anos'>('dias');
  const inicial = () => { const d = ler(atual) ?? ler(max && hoje() > max ? max : min && hoje() < min ? min : hoje())!; return { ano: d.ano, mes: d.mes }; };
  const [mes, setMes] = useState(inicial);
  const anos = useRef<HTMLDivElement>(null);
  useEffect(() => { if (vista === 'anos') anos.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'center' }); }, [vista]);

  const escolher = (valor: string) => { if (value === undefined) setInterno(valor); onChange?.(valor); setAberto(false); };
  const fora = (valor: string) => Boolean((min && valor < min) || (max && valor > max));
  const andar = (passo: number) => setMes(({ ano, mes: m }) => { const d = new Date(ano, m + passo, 1); return { ano: d.getFullYear(), mes: d.getMonth() }; });
  const primeiro = new Date(mes.ano, mes.mes, 1).getDay(), total = new Date(mes.ano, mes.mes + 1, 0).getDate();
  const dias = [...Array.from({ length: primeiro }, () => null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const deHoje = hoje();
  const anoAgora = new Date().getFullYear();
  const deAno = ler(min)?.ano ?? anoAgora - 100, ateAno = ler(max)?.ano ?? anoAgora + 10;
  const listaDeAnos = Array.from({ length: ateAno - deAno + 1 }, (_, i) => ateAno - i);
  const mesAntes = chave(mes.ano, mes.mes, 1) <= (min ?? ''), mesDepois = Boolean(max) && chave(mes.ano, mes.mes, total) >= max!;

  return <>
    <button id={id} type="button" className="seletor-ficha data-ficha" disabled={disabled} aria-haspopup="dialog" data-vazio={atual ? undefined : ''}
      aria-invalid={invalido || undefined} aria-describedby={descritoPor}
      aria-label={`${rotulo}: ${atual ? dataCurta(atual) : 'sem data'}`} onClick={() => { setMes(inicial()); setVista('dias'); setAberto(true); }}>
      <CalendarDays size={18} aria-hidden="true" /><span>{atual ? <><span className="data-longa">{dataCurta(atual).slice(0, -5)}<i> {atual.slice(0, 4)}</i></span><span className="data-numerica">{atual.slice(8)}/{atual.slice(5, 7)}/{atual.slice(2, 4)}</span></> : vazio}</span><ChevronDown size={18} aria-hidden="true" />
    </button>
    {name && <input type="hidden" name={name} value={atual} />}
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetContent side="bottom" className="elemental-system seletor-folha data-folha">
        <SheetHeader><SheetTitle>{rotulo}</SheetTitle><SheetDescription>{vista === 'dias' ? 'Toque no dia.' : 'Toque no ano.'}</SheetDescription></SheetHeader>
        <div className="data-mes">
          <button type="button" aria-label="Mês anterior" disabled={vista === 'anos' || mesAntes} onClick={() => andar(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" className="data-titulo" aria-expanded={vista === 'anos'} aria-label={`${MESES[mes.mes]} de ${mes.ano}. Escolher o ano`}
            onClick={() => setVista(vista === 'dias' ? 'anos' : 'dias')}>{MESES[mes.mes]} {mes.ano}<ChevronDown size={16} aria-hidden="true" /></button>
          <button type="button" aria-label="Próximo mês" disabled={vista === 'anos' || mesDepois} onClick={() => andar(1)}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
        {vista === 'anos'
          ? <div ref={anos} className="data-anos" role="group" aria-label="Anos">
            {listaDeAnos.map(ano => <button key={ano} type="button" aria-pressed={ano === mes.ano} onClick={() => { setMes(atual => ({ ...atual, ano })); setVista('dias'); }}>{ano}</button>)}
          </div>
          : <div className="data-grade" role="group" aria-label={`${MESES[mes.mes]} de ${mes.ano}`}>
            {INICIAIS.map((letra, i) => <span key={i} aria-hidden="true">{letra}</span>)}
            {dias.map((dia, i) => {
              if (dia === null) return <span key={`v${i}`} aria-hidden="true" />;
              const valor = chave(mes.ano, mes.mes, dia);
              return <button key={valor} type="button" disabled={fora(valor)} aria-pressed={valor === atual} aria-current={valor === deHoje ? 'date' : undefined}
                aria-label={`${dia} de ${MESES[mes.mes]} de ${mes.ano}`} onClick={() => escolher(valor)}>{dia}</button>;
            })}
          </div>}
        <div className="data-atalhos">
          {!fora(deHoje) && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => escolher(deHoje)}>Hoje</button>}
          {!required && atual && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => escolher('')}>Sem data</button>}
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
