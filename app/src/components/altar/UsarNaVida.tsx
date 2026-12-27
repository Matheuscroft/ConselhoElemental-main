/** A folha que leva uma ideia ou uma festa do Altar para o dia: vira encargo, ritual ou atalho. */
import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/ui/Folha';
import { RITUAL_DO_DIA } from '@/lib/altar/guias';
import type { Cena } from '@/lib/altar/guias/tipos';
import { LIMITES } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { somarDias } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';

const QUANDO = [{ id: 'hoje', nome: 'Hoje' }, { id: 'amanha', nome: 'Amanhã' }, { id: 'livre', nome: 'Sem data' }] as const;

/** Um gesto pequeno que vira encargo. Vai só o texto do gesto: crença é assunto do Altar, e não dos Encargos. */
export function UsarNaVida({ cena, inicial = '', aoFechar }: { cena: Pick<Cena, 'nome' | 'observe' | 'gestos' | 'modelo' | 'atalho'>; /** A frase que a pessoa já escreveu. */ inicial?: string; aoFechar: () => void }) {
  const [gesto, setGesto] = useState(inicial), [quando, setQuando] = useState<typeof QUANDO[number]['id']>('hoje'), [erro, setErro] = useState('');
  const levar = () => {
    const hoje = dailyDateKey(new Date()), title = gesto.trim();
    const falha = tentar(() => { if (!title) throw new Error('Escolha ou escreva um gesto.'); useAppStore.getState().addTask({ title, dueDate: quando === 'livre' ? null : quando === 'hoje' ? hoje : somarDias(hoje, 1) }); });
    setErro(falha);
    if (!falha) { toast('O gesto está nos Encargos.'); aoFechar(); }
  };
  return <Folha titulo={cena.nome} descricao="Um gesto pequeno já basta." aoFechar={aoFechar} className="liceu modulo-altar">
    <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); levar(); }}>
      <p className="altar-frase">{cena.observe}</p>
      <div className="ds-campo"><span>Ideias de gesto</span><div className="cenas-gestos" role="group" aria-label="Ideias de gesto">{cena.gestos.map(item => <button key={item} type="button" aria-pressed={gesto === item} onClick={() => setGesto(item)}>{item}</button>)}</div></div>
      <label className="ds-campo"><span>O seu gesto</span><input value={gesto} maxLength={LIMITES.nome} onChange={e => setGesto(e.target.value)} placeholder="Escreva o seu ou toque numa ideia" /></label>
      <div className="ds-campo"><span>Quando</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Quando">{QUANDO.map(item => <button key={item.id} type="button" aria-pressed={quando === item.id} onClick={() => setQuando(item.id)}>{item.nome}</button>)}</div></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario"><CalendarPlus size={16} aria-hidden="true" />Levar para os Encargos</button></div>
      <p className="liceu-nota">Vai só o texto do gesto. Nada diz de onde ele veio.</p>
      <nav className="compendio-ligacoes" aria-label="Outros jeitos">
        <Link className="ds-elo" to={`/altar?aba=rituais&modelo=${cena.modelo ?? RITUAL_DO_DIA}`}>Fazer como ritual</Link>
        {cena.atalho && <Link className="ds-elo" to={cena.atalho.para}>{cena.atalho.rotulo}</Link>}
      </nav>
    </form>
  </Folha>;
}
