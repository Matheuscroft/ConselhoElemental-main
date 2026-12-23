import { useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { minutosDe, type Cronometro } from '@/lib/arcadia/cronometro';
import { horas } from '@/lib/arcadia/regras';
import { LIMITES, filaDe, tipoDaFila, type ItemDaFila, type MomentoDeLazer, type SituacaoDaFila, type SubareaDoLazer } from '@/lib/arcadia/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { Cantos } from './Cantos';
import { IlhaViva } from './IlhaViva';
import { Quanto } from './Quanto';
import './balao.css';

const DURACOES = [30, 60, 120, 180];

/**
 * Dois toques: o que foi e "Feito". Duração, título, dia e nota são opcionais. Serve para registrar, para corrigir um momento
 * (`momento`), para registrar a partir de um item da fila (`daFila`) e para guardar o tempo do cronômetro (`cronometro`).
 * `aoComecar` liga o cronômetro no lugar de registrar. Com `ilha`, a ilha viva vem em cima e o formulário
 * volta limpo depois de guardar ou de começar. Quem salva recebe o item como estava antes, para desfazer.
 */
export function Registrar({ ilha = false, momento, daFila, cronometro, aoComecar, aoSalvar }: {
  ilha?: boolean; momento?: MomentoDeLazer; daFila?: ItemDaFila; cronometro?: Cronometro; aoComecar?: (subarea: SubareaDoLazer, filaId?: string) => void; aoSalvar: (salvo: MomentoDeLazer, itemAntes?: ItemDaFila) => void;
}) {
  const itens = filaDe(useAppStore(state => state.arcadiaItens)), doTempo = cronometro && itens.find(item => item.id === cronometro.filaId);
  const [subarea, setSubarea] = useState<SubareaDoLazer | undefined>(momento?.subarea ?? cronometro?.subarea ?? (daFila && tipoDaFila(daFila.tipo).subarea));
  const [filaId, setFilaId] = useState(momento?.filaId ?? daFila?.id ?? doTempo?.id), [terminou, setTerminou] = useState(false);
  const [minutos, setMinutos] = useState(() => momento?.minutos ? String(momento.minutos) : cronometro ? String(minutosDe(cronometro, Date.now())) : '');
  const [titulo, setTitulo] = useState(momento?.titulo ?? daFila?.titulo ?? doTempo?.titulo ?? ''), [nota, setNota] = useState(momento?.nota ?? '');
  const [dia, setDia] = useState(momento?.dia ?? cronometro?.dia ?? dailyDateKey(new Date())), [erro, setErro] = useState(''), [guardados, setGuardados] = useState(0), folha = useRef<HTMLFormElement>(null);

  const daSubarea = momento ? [] : itens.filter(item => item.situacao !== 'feito' && tipoDaFila(item.tipo).subarea === subarea).slice(0, 6);
  const ligado = momento ? undefined : itens.find(item => item.id === filaId);
  const longo = ligado ? tipoDaFila(ligado.tipo).longo : false;

  const escolher = (id?: SubareaDoLazer) => {
    if (ilha && id && !subarea) folha.current?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    setErro('');
    setSubarea(id);
    // Trocar o que foi solta o item da fila (e o título que veio dele).
    if (ligado && tipoDaFila(ligado.tipo).subarea !== id) { if (titulo === ligado.titulo) setTitulo(''); setFilaId(undefined); }
  };
  const ligar = (item: ItemDaFila) => {
    const soltar = filaId === item.id;
    setFilaId(soltar ? undefined : item.id);
    setTerminou(false);
    setTitulo(soltar ? '' : item.titulo);
  };
  const limpar = () => { setSubarea(undefined); setFilaId(undefined); setTerminou(false); setMinutos(''); setTitulo(''); setNota(''); setDia(dailyDateKey(new Date())); };
  const salvar = () => {
    if (!subarea) return setErro('Escolha o que foi.');
    let salvo: MomentoDeLazer | undefined;
    const situacao: SituacaoDaFila | undefined = ligado ? (longo && !terminou ? 'andamento' : 'feito') : undefined;
    const falha = tentar(() => {
      salvo = useAppStore.getState().guardarLazer({ id: momento?.id, dia, subarea, minutos: minutos ? Number(minutos) : undefined, titulo, nota, filaId: momento ? filaId : ligado?.id }, situacao);
    });
    setErro(falha);
    if (!salvo) return;
    if (ilha) { limpar(); setGuardados(guardados + 1); }
    aoSalvar(salvo, ligado);
  };

  const feito = <button type="submit" className={`ds-botao${aoComecar ? '' : ' arcadia-principal'}`} data-tipo="primario">{momento ? 'Salvar' : 'Feito'}</button>;
  const guardar = subarea && aoComecar ? <div className="arcadia-duas">
    <button type="button" aria-label="Começar agora, com o cronômetro" className="ds-botao" data-tipo="secundario" onClick={() => { aoComecar(subarea, ligado?.id); if (ilha) limpar(); }}><Timer size={18} aria-hidden="true" />Começar</button>{feito}
  </div> : feito;

  return <form ref={folha} className="arcadia-form arc-registro" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    {ilha && <IlhaViva escolhido={subarea} aoEscolher={escolher} rajadas={guardados} />}
    {cronometro && <Quanto nome="a duração" valor={Number(minutos) || 0} texto={horas(Number(minutos) || 0)} passo={5} maximo={LIMITES.minutos} aoMudar={valor => setMinutos(String(valor))} />}
    <Cantos rotulo="O que foi" escolhido={subarea} aoEscolher={escolher} />
    {subarea && <div className="arcadia-form arc-abre" key={ilha ? subarea : 'aberto'}>
      {daSubarea.length > 0 && <fieldset className="arcadia-grupo"><legend>Da sua fila</legend>
        <div className="ds-fichas ds-fichas--linha">{daSubarea.map(item => <button key={item.id} type="button" aria-pressed={filaId === item.id} onClick={() => ligar(item)}>{item.titulo}</button>)}</div>
      </fieldset>}
      {longo && <label className="arcadia-marcar"><input type="checkbox" checked={terminou} onChange={evento => setTerminou(evento.target.checked)} /><span>Terminei {ligado?.titulo}</span></label>}
      {!cronometro && <fieldset className="arcadia-grupo"><legend>Quanto tempo (opcional)</legend>
        <div className="ds-fichas ds-fichas--linha">{DURACOES.map(valor => <button key={valor} type="button" aria-pressed={minutos === String(valor)}
          onClick={() => setMinutos(minutos === String(valor) ? '' : String(valor))}>{horas(valor)}</button>)}</div>
      </fieldset>}
      {/* Na página e ao parar, o Feito fica à vista, antes do que é opcional. */}
      {(ilha || cronometro) && guardar}
      <details open={Boolean(momento)}><summary>Mais detalhes</summary><div className="arcadia-form">
        <label className="ds-campo"><span>Título</span><input value={titulo} maxLength={LIMITES.titulo} placeholder="Ex.: Praia do Forte" onChange={evento => setTitulo(evento.target.value)} /></label>
        <div className="arcadia-duas">
          <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required max={dailyDateKey(new Date())} value={dia} onChange={setDia} /></label>
          <label className="ds-campo"><span>Minutos</span><input inputMode="numeric" value={minutos} maxLength={4} placeholder="Ex.: 90" onChange={evento => setMinutos(evento.target.value.replace(/\D/g, ''))} /></label>
        </div>
        <label className="ds-campo"><span>Nota</span><textarea value={nota} maxLength={LIMITES.nota} onChange={evento => setNota(evento.target.value)} /></label>
      </div></details>
    </div>}
    {erro && <p className="arcadia-erro" role="alert">{erro}</p>}
    {subarea && !ilha && !cronometro && guardar}
  </form>;
}
