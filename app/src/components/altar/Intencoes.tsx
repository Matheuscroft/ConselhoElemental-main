/** Intenção num encargo, ciclo ou treino (ADR-031, fase 4). Escrita aqui, aparece na hora de executar e no diário. Não muda pontos. */
import { useMemo, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { TIPOS_DE_ALVO, alvoDe, intencoesDe, oferecidos, type TipoDeAlvo } from '@/lib/altar/camada';
import { MODULO_DO_ALTAR, naRotina } from '@/lib/altar/pontos';
import { LIMITES, type Intencao } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';

const nomeDoTipo = (alvo: string) => TIPOS_DE_ALVO.find(tipo => alvo.startsWith(`${tipo.id}:`))?.nome ?? '';

export function Intencoes() {
  const itens = useAppStore(state => state.altarItens), tasks = useAppStore(state => state.tasks), intencoes = intencoesDe(itens), [folha, setFolha] = useState<{ intencao?: Intencao } | null>(null);
  // O encargo já concluído sai daqui; ele continua no diário.
  const abertas = intencoes.filter(item => !item.alvo.startsWith('encargo:') || tasks.some(task => `encargo:${task.id}` === item.alvo && !task.isCompleted));
  return <section className="ds-moldura" aria-labelledby="altar-intencoes">
    <h2 id="altar-intencoes" className="ds-titulo-ornado">Intenções</h2>
    {abertas.length > 0 ? <ul className="liceu-lista liceu-fios">{abertas.map(item => <li key={item.id} className="altar-linha">
      <div><strong>{item.frase}</strong><small>{nomeDoTipo(item.alvo)} · {item.nome}</small></div>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Mudar a intenção de ${item.nome}`} onClick={() => setFolha({ intencao: item })}><Pencil size={16} aria-hidden="true" /></button>
    </li>)}</ul> : <p className="liceu-nota altar-quieto">Ofereça um encargo, um ciclo ou um treino a alguém ou a algo.</p>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Pôr uma intenção</button></div>
    {folha && <FolhaDaIntencao intencao={folha.intencao} aoFechar={() => setFolha(null)} />}
  </section>;
}

function FolhaDaIntencao({ intencao, aoFechar }: { intencao?: Intencao; aoFechar: () => void }) {
  const tasks = useAppStore(state => state.tasks), habits = useAppStore(state => state.habits), treinos = useWorkoutStore(state => state.templates), hoje = dailyDateKey(new Date());
  const [tipo, setTipo] = useState<TipoDeAlvo>('encargo'), [alvo, setAlvo] = useState(''), [frase, setFrase] = useState(intencao?.frase ?? ''), [erro, setErro] = useState('');
  const opcoes = useMemo(() => (tipo === 'encargo' ? tasks.filter(item => !item.isCompleted).map(item => ({ valor: item.id, rotulo: item.title }))
    : tipo === 'ciclo' ? habits.filter(item => !item.parentId && item.sourceModule !== MODULO_DO_ALTAR && naRotina(item.recurrenceConfig, hoje)).map(item => ({ valor: item.id, rotulo: item.title }))
      : treinos.map(item => ({ valor: item.id, rotulo: item.name }))).sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR')), [tipo, tasks, habits, treinos, hoje]);
  const gravar = (texto: string) => {
    const nome = intencao?.nome ?? opcoes.find(item => item.valor === alvo)?.rotulo;
    const falha = tentar(() => { if (!nome) throw new Error('Escolha onde pôr a intenção.'); if (!intencao && !texto.trim()) throw new Error('Escreva a intenção.'); useAppStore.getState().porIntencao(intencao?.alvo ?? alvoDe(tipo, alvo), nome, texto); });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{intencao ? intencao.nome : 'Pôr uma intenção'}</SheetTitle><SheetDescription>A frase aparece na tela quando você começar. Não muda os pontos.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); gravar(frase); }}>
        {!intencao && <>
          <div className="ds-campo"><span>Em quê</span><Seletor forma="trilho" rotulo="Em quê" opcoes={TIPOS_DE_ALVO.map(item => ({ valor: item.id, rotulo: item.nome }))} value={tipo} onChange={valor => { setTipo(valor as TipoDeAlvo); setAlvo(''); }} /></div>
          {opcoes.length ? <div className="ds-campo"><span>Qual</span><Seletor rotulo="Qual" vazio="Escolha" opcoes={opcoes} value={alvo} onChange={setAlvo} /></div> : <p className="liceu-nota">Nada por aqui ainda.</p>}
        </>}
        <label className="ds-campo"><span>A intenção</span><input value={frase} maxLength={LIMITES.texto} onChange={e => setFrase(e.target.value)} placeholder="Ofereço a quem precisa de força" /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {intencao && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => gravar('')}>Tirar a intenção</button>}</div>
      </form>
    </SheetContent>
  </Sheet>;
}

const MOSTRAR = 12;
/** No diário: o que foi feito com uma intenção. Vem dos próprios encargos, ciclos e treinos; nada é copiado. */
export function FeitoComIntencao({ hoje }: { hoje: string }) {
  const itens = useAppStore(state => state.altarItens), tasks = useAppStore(state => state.tasks), habits = useAppStore(state => state.habits), treinos = useWorkoutStore(state => state.nativeHistory);
  const lista = useMemo(() => oferecidos(itens, { tasks, habits, treinos }, dailyDateKey), [itens, tasks, habits, treinos]);
  if (!lista.length) return null;
  return <section className="ds-moldura" aria-labelledby="altar-oferecido">
    <h2 id="altar-oferecido" className="ds-titulo-ornado">Feito com intenção</h2>
    <ul className="liceu-lista liceu-fios">{lista.slice(0, MOSTRAR).map(item => <li key={`${item.dia}:${item.nome}`} className="altar-linha"><div><strong>{item.nome}</strong><small>{item.frase}</small></div><small>{item.dia === hoje ? 'Hoje' : dataCurta(item.dia)}</small></li>)}</ul>
  </section>;
}
