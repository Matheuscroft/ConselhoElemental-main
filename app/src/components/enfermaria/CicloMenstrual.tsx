/** Ciclo menstrual (ADR-037): ligar, anotar o dia, o mês, os ciclos anteriores e os ajustes. Não paga e não recomenda. */
import { Check, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CampoDeData } from '@/components/ui/CampoDeData';
import {
  FLUXOS, NOTA_DO_CICLO, ROTA_DO_CICLO, SINTOMAS, ajustesDoCiclo, cicloLigado, diaEscrito, diasMenstruaisDe, estadoDoCiclo, previsaoFalada, type EntradaDoDia,
} from '@/lib/enfermaria/ciclo-menstrual';
import type { DiaMenstrual } from '@/lib/enfermaria/tipos';
import { diasEntre } from '@/lib/temporal/ultima-vez';
import { useWeekStartsOnPreference } from '@/lib/temporal/preferences';
import { useAppStore } from '@/stores/appStore';
import { AnelDoCiclo } from './AnelDoCiclo';
import { Erro } from './Pecas';
import { useAbrirJanela, useEnfermaria } from './comum';

const loja = () => useAppStore.getState();
const mensagem = (erro: unknown) => erro instanceof Error ? erro.message : 'Não deu para guardar.';
const numero = (texto: string) => texto.trim() ? Number(texto) : undefined;
const data = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;

/** Na Enfermaria. Desligado, é só um convite: nada foi perguntado nem gravado. */
export function PortaDoCiclo() {
  const { registros, hoje } = useEnfermaria(), ligado = cicloLigado(registros), { diaDoCiclo } = estadoDoCiclo(registros, hoje);
  return <Link className="ds-moldura enf-boca-porta" to={ROTA_DO_CICLO}><span><strong>Ciclo menstrual</strong><small>{!ligado ? 'Para quem quiser acompanhar' : diaDoCiclo ? `Dia ${diaDoCiclo}` : 'Nada anotado ainda'}</small></span><ChevronRight size={20} aria-hidden="true" /></Link>;
}

function CampoDoCostume({ valor, aoMudar }: { valor: string; aoMudar: (valor: string) => void }) {
  return <label className="ds-campo"><span>Costuma vir a cada quantos dias? (opcional)</span><input inputMode="numeric" value={valor} maxLength={2} autoComplete="off" placeholder="28" onChange={e => aoMudar(e.target.value.replace(/\D/g, ''))} /></label>;
}

export function LigarCiclo() {
  const { registros, hoje } = useEnfermaria(), antes = ajustesDoCiclo(registros), [ultima, setUltima] = useState(''), [costume, setCostume] = useState(antes?.costume ? String(antes.costume) : ''), [erro, setErro] = useState('');
  const guardados = diasMenstruaisDe(registros).length;
  return <section className="ds-moldura enf-secao" aria-labelledby="ciclo-ligar">
    <h2 id="ciclo-ligar" className="ds-titulo-ornado">Acompanhar</h2>
    <form className="enf-form" onSubmit={evento => {
      evento.preventDefault();
      try { loja().ligarCicloMenstrual({ ultima: ultima || undefined, costume: numero(costume) }); } catch (e) { return setErro(mensagem(e)); }
      toast('Pronto. O cartão está no Santuário, e você pode tirá-lo de lá.');
    }}>
      <p className="enf-texto">Anote os dias, o fluxo e como você se sentiu. O app estima quando deve vir a próxima.</p>
      {guardados > 0 && <p className="enf-nota">O que você anotou antes continua aqui e volta ao ligar.</p>}
      <label className="ds-campo"><span>Quando começou a última? (opcional)</span><CampoDeData rotulo="Quando começou a última" max={hoje} value={ultima} onChange={valor => { setUltima(valor); setErro(''); }} /></label>
      <CampoDoCostume valor={costume} aoMudar={valor => { setCostume(valor); setErro(''); }} />
      <p className="enf-nota">Fica na sua conta, como o resto da Enfermaria. Não vira aviso nem recado, e dá para desligar ou apagar quando quiser.</p>
      <Erro texto={erro} />
      <button type="submit" className="ds-botao enf-principal" data-tipo="primario">Acompanhar meu ciclo</button>
    </form>
  </section>;
}

export function EstadoDoCiclo() {
  const { registros, hoje } = useEnfermaria(), estado = estadoDoCiclo(registros, hoje), { diaDoCiclo, menstruada, previsao, tamanho } = estado, semPrevisao = ajustesDoCiclo(registros)?.semPrevisao;
  return <section className="ds-moldura enf-secao ciclo-estado" aria-label="Seu ciclo hoje">
    <AnelDoCiclo dia={diaDoCiclo} tamanho={tamanho} menstruada={menstruada} />
    <p className="ciclo-dia">{diaDoCiclo ? <><strong>Dia {diaDoCiclo}</strong><small>{menstruada ? 'Menstruação' : 'Contado do começo da última'}</small></> : <><strong>Nada anotado ainda</strong><small>Marque abaixo quando vier, ou toque num dia do mês.</small></>}</p>
    {previsao ? <p className="ciclo-previsao">{previsaoFalada(previsao, hoje)}<small>{previsao.por === 'ciclos' ? 'Estimativa pelos ciclos que você anotou.' : 'Estimativa pelo que você disse; com dois ciclos anotados, passa a usar os seus.'}</small></p>
      : diaDoCiclo && !semPrevisao ? <p className="enf-nota ciclo-previsao">{diaDoCiclo > 90 ? 'Sem previsão: a última anotada já faz tempo.' : 'A previsão aparece com dois ciclos anotados, ou se você disser nos ajustes de quantos em quantos dias costuma vir.'}</p> : null}
  </section>;
}

/** Cada toque já guarda. A nota guarda ao sair do campo. */
function FormDoDia({ dia }: { dia: string }) {
  const registro = useAppStore(state => state.saudeRegistros.find((r): r is DiaMenstrual => r.kind === 'nota' && 'ciclo' in r && r.ciclo === 'dia' && r.dia === dia));
  const [nota, setNota] = useState(registro?.nota ?? ''), [erro, setErro] = useState(''), escrita = useRef(nota);
  const guardar = (parte: EntradaDoDia) => {
    const agora = diasMenstruaisDe(loja().saudeRegistros).find(d => d.dia === dia);
    try { loja().guardarDiaMenstrual(dia, { fluxo: agora?.fluxo, sintomas: agora?.sintomas, nota: escrita.current, ...parte }); setErro(''); } catch (e) { setErro(mensagem(e)); }
  };
  const guardarNota = () => { const antes = diasMenstruaisDe(loja().saudeRegistros).find(d => d.dia === dia)?.nota ?? ''; if (escrita.current.trim() !== antes && cicloLigado(loja().saudeRegistros)) guardar({}); };
  const aoSair = useRef(guardarNota);
  useEffect(() => { aoSair.current = guardarNota; });
  useEffect(() => () => aoSair.current(), []);
  const sintomas = registro?.sintomas ?? [];
  return <div className="enf-form">
    <div className="ciclo-escolha" role="group" aria-label="Menstruação"><span>Menstruação</span><div className="ds-fichas ds-fichas--linha">{FLUXOS.map(item => { const marcado = registro?.fluxo === item.id; return <button key={item.id} type="button" aria-pressed={marcado} onClick={() => guardar({ fluxo: marcado ? undefined : item.id })}>{marcado && <Check size={16} aria-hidden="true" />}{item.nome}</button>; })}</div></div>
    <div className="ciclo-escolha" role="group" aria-label="Como você se sentiu"><span>Como você se sentiu</span><div className="ds-fichas ds-fichas--linha">{SINTOMAS.map(item => { const marcado = sintomas.includes(item.id); return <button key={item.id} type="button" aria-pressed={marcado} onClick={() => guardar({ sintomas: marcado ? sintomas.filter(id => id !== item.id) : [...sintomas, item.id] })}>{marcado && <Check size={16} aria-hidden="true" />}{item.nome}</button>; })}</div></div>
    <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={2} value={nota} maxLength={NOTA_DO_CICLO} onChange={e => { setNota(e.target.value); escrita.current = e.target.value; }} onBlur={guardarNota} /></label>
    <Erro texto={erro} />
  </div>;
}
export function DiaDeHoje() {
  const { hoje } = useEnfermaria();
  return <section className="ds-moldura enf-secao" aria-labelledby="ciclo-hoje"><h2 id="ciclo-hoje" className="ds-titulo-ornado">Hoje</h2><FormDoDia key={hoje} dia={hoje} /></section>;
}
export function JanelaDoDia({ dia, aoSair }: { dia: string; aoSair: () => void }) {
  return <><FormDoDia dia={dia} /><button type="button" className="ds-botao" data-tipo="primario" onClick={aoSair}>Pronto</button></>;
}

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'], MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const mudarMes = (mes: string, passo: number) => { const [ano, m] = mes.split('-').map(Number), novo = new Date(ano, m - 1 + passo, 1); return `${novo.getFullYear()}-${String(novo.getMonth() + 1).padStart(2, '0')}`; };
export function MesDoCiclo() {
  const { registros, hoje } = useEnfermaria(), abrir = useAbrirJanela(), { weekStartsOn } = useWeekStartsOnPreference(), [mes, setMes] = useState(hoje.slice(0, 7));
  const anotados = new Map(diasMenstruaisDe(registros).map(d => [d.dia, d])), { previsao } = estadoDoCiclo(registros, hoje), [ano, m] = mes.split('-').map(Number);
  const vazios = (new Date(ano, m - 1, 1).getDay() - weekStartsOn + 7) % 7, dias = Array.from({ length: new Date(ano, m, 0).getDate() }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`), nome = MES.format(new Date(ano, m - 1, 15));
  return <section className="ds-moldura enf-secao" aria-labelledby="ciclo-mes">
    <header className="ciclo-topo-mes"><button type="button" aria-label="Mês anterior" onClick={() => setMes(mudarMes(mes, -1))}><ChevronLeft size={20} aria-hidden="true" /></button>
      <h2 id="ciclo-mes" aria-live="polite">{nome[0].toUpperCase() + nome.slice(1)}</h2>
      <button type="button" aria-label="Próximo mês" disabled={mes >= mudarMes(hoje.slice(0, 7), 2)} onClick={() => setMes(mudarMes(mes, 1))}><ChevronRight size={20} aria-hidden="true" /></button></header>
    <div className="ciclo-grade" aria-hidden="true">{SEMANA.map((_, i) => <span key={i}>{SEMANA[(i + weekStartsOn) % 7]}</span>)}</div>
    <div className="ciclo-grade">{Array.from({ length: vazios }, (_, i) => <i key={`v${i}`} />)}{dias.map(dia => {
      const d = anotados.get(dia), previsto = !!previsao && dia > hoje && dia >= previsao.de && dia <= previsao.ate, outros = !!(d?.sintomas?.length || d?.nota);
      const fala = [diaEscrito(dia), dia === hoje && 'hoje', d?.fluxo && `menstruação: ${FLUXOS.find(f => f.id === d.fluxo)?.nome.toLowerCase()}`, outros && 'com anotação', previsto && 'pode começar'].filter(Boolean).join(', ');
      return <button key={dia} type="button" disabled={dia > hoje} data-fluxo={d?.fluxo} data-previsto={previsto || undefined} data-hoje={dia === hoje || undefined} aria-label={fala} onClick={() => abrir({ tipo: 'dia-menstrual', dia })}>{Number(dia.slice(8))}{outros && <b aria-hidden="true" />}</button>;
    })}</div>
    <p className="ciclo-legenda"><span><i data-fluxo="medio" />Menstruação</span><span><i data-fluxo="escape" />Escape</span>{previsao && <span><i data-previsto="" />Pode começar</span>}<span><b />Anotação</span></p>
  </section>;
}

export function CiclosAnteriores() {
  const { registros, hoje } = useEnfermaria(), lista = estadoDoCiclo(registros, hoje).menstruacoes.slice().reverse();
  if (!lista.length) return null;
  const linhas = lista.map(({ inicio, fim, ciclo }) => { const dias = diasEntre(inicio, fim) + 1; return <li key={inicio} className="ciclo-linha"><span><strong>{data(inicio)}</strong><small>{dias === 1 ? '1 dia anotado' : `${dias} dias de menstruação`}</small></span><small>{ciclo ? `ciclo de ${ciclo} dias` : 'ciclo atual'}</small></li>; });
  return <section className="ds-moldura enf-secao" aria-labelledby="ciclo-antes"><h2 id="ciclo-antes" className="ds-titulo-ornado">Seus ciclos</h2><ul className="enf-lista">{linhas.slice(0, 6)}</ul>
    {linhas.length > 6 && <details><summary>Mais antigos ({linhas.length - 6})</summary><ul className="enf-lista">{linhas.slice(6)}</ul></details>}</section>;
}

export function AjustesDoCicloMenstrual() {
  const { registros } = useEnfermaria(), abrir = useAbrirJanela(), ajustes = ajustesDoCiclo(registros), [costume, setCostume] = useState(ajustes?.costume ? String(ajustes.costume) : ''), [semPrevisao, setSemPrevisao] = useState(!!ajustes?.semPrevisao), [erro, setErro] = useState('');
  return <details className="ds-moldura enf-secao"><summary>Ajustes</summary><form className="enf-form" onSubmit={evento => {
    evento.preventDefault();
    try { loja().mudarAjustesDoCiclo({ costume: numero(costume), semPrevisao }); } catch (e) { return setErro(mensagem(e)); }
    setErro(''); toast('Guardado.');
  }}>
    <CampoDoCostume valor={costume} aoMudar={valor => { setCostume(valor); setErro(''); }} />
    <label className="enf-marcar"><input type="checkbox" checked={!semPrevisao} onChange={e => setSemPrevisao(!e.target.checked)} /><span>Mostrar previsão<small>Desligue na gravidez, no uso contínuo de anticoncepcional, na menopausa ou quando não quiser ver.</small></span></label>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="secundario">Guardar</button>
    <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().desligarCicloMenstrual(); toast('Desligado. O que você anotou fica guardado.'); }}>Desligar</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({ tipo: 'confirmar', titulo: 'Apagar tudo do ciclo?', rotulo: 'Apagar', texto: 'Os dias, as notas e os ajustes do ciclo saem de todos os seus aparelhos. Não dá para desfazer.', aoConfirmar: () => loja().apagarCicloMenstrual() })}><Trash2 size={16} aria-hidden="true" />Apagar tudo</button>
    </div>
  </form></details>;
}
