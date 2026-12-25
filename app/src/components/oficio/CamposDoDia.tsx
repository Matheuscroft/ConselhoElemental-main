import { useId, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { camposDo, detalhesDoDia, emHoras, familiaDo, usadosAntes, type Campo, type ValorDoCampo } from '@/lib/oficio/campos';
import { chaveDoDia, dataDaChave, somarDiasNaChave, type Oficio } from '@/lib/oficio/jornada';
import { useAppStore } from '@/stores/appStore';
import './campos.css';

const nomeDoDia = (dia: string, hoje: string) => dia === hoje ? 'Hoje' : dia === somarDiasNaChave(hoje, -1) ? 'Ontem'
  : dataDaChave(dia).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }).replace('.', '');
/** De 15 em 15 minutos; depois de 3 h, de 30 em 30. */
const passoDoTempo = (valor: number, soma: boolean) => (soma ? valor >= 180 : valor > 180) ? 30 : 15;

/** Quantidade ou tempo com menos e mais, para tocar durante o turno; a quantidade também se digita. */
function Medida({ campo, valor, aoMudar }: { campo: Campo; valor: number; aoMudar: (valor: number) => void }) {
  const id = useId(), tempo = campo.tipo === 'minutos', passo = campo.passo ?? 1;
  return <div className="oficio-medida" role="group" aria-labelledby={id}>
    <span id={id}>{campo.nome}</span>
    <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Menos: ${campo.nome}`} disabled={valor <= 0} onClick={() => aoMudar(valor - (tempo ? passoDoTempo(valor, false) : passo))}><Minus size={18} aria-hidden="true" /></button>
    {tempo ? <output aria-live="polite">{valor ? emHoras(valor) : '–'}</output>
      : <input key={valor} type="number" inputMode="numeric" min={0} max={99999} aria-labelledby={id} placeholder="–" defaultValue={valor || ''} onBlur={evento => { if (Number(evento.target.value) !== valor) aoMudar(Number(evento.target.value)); }} />}
    <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Mais: ${campo.nome}`} onClick={() => aoMudar(valor + (tempo ? passoDoTempo(valor, true) : passo))}><Plus size={18} aria-hidden="true" /></button>
  </div>;
}

function UmCampo({ campo, valor, antes, aoMudar }: { campo: Campo; valor: ValorDoCampo | undefined; antes: string[]; aoMudar: (valor: unknown) => void }) {
  if (campo.tipo === 'numero' || campo.tipo === 'minutos') return <Medida campo={campo} valor={typeof valor === 'number' ? valor : 0} aoMudar={aoMudar} />;
  if (campo.tipo === 'sim-nao') return <div className="ds-fichas ds-fichas--linha"><button type="button" aria-pressed={valor === true} onClick={() => aoMudar(valor !== true)}>{valor === true && <Check size={16} aria-hidden="true" />}{campo.nome}</button></div>;
  if (campo.tipo === 'escolha') return <fieldset className="ds-campo oficio-escolha"><legend>{campo.nome}</legend>
    <div className="ds-fichas ds-fichas--linha">{campo.opcoes?.map(opcao => <button key={opcao} type="button" aria-pressed={valor === opcao} onClick={() => aoMudar(valor === opcao ? '' : opcao)}>{opcao}</button>)}</div></fieldset>;
  const texto = typeof valor === 'string' ? valor : '';
  return <div className="oficio-texto">
    <label className="ds-campo"><span>{campo.nome}</span><input key={texto} defaultValue={texto} maxLength={80} autoComplete="off" onBlur={evento => { if (evento.target.value.trim() !== texto) aoMudar(evento.target.value); }} /></label>
    {!texto && antes.length > 0 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label={`${campo.nome}: usados antes`}>{antes.map(item => <button key={item} type="button" onClick={() => aoMudar(item)}>{item}</button>)}</div>}
  </div>;
}

/** Os campos da profissão no dia (ADR-008): opcionais, para tocar durante o turno ou completar depois, até 7 dias atrás. Nunca mudam pontos. */
export function CamposDoDia({ oficio, aoPersonalizar }: { oficio: Oficio; aoPersonalizar: () => void }) {
  const id = useId(), turnos = useAppStore(state => state.workShifts), hoje = chaveDoDia(new Date());
  const dele = turnos.filter(item => item.oficioId === oficio.id), limite = somarDiasNaChave(hoje, -7);
  // O turno que virou a noite é do dia em que começou: é nele que se anota enquanto estiver aberto.
  const doPonto = dele.find(item => !item.saida)?.dia ?? hoje;
  const [escolhido, setEscolhido] = useState<string | null>(null), [erro, setErro] = useState('');
  const comTurno = [...new Set(dele.filter(item => item.dia >= limite && item.dia <= hoje).map(item => item.dia))];
  const dias = [...new Set([doPonto, ...comTurno])].sort().reverse(), dia = escolhido && dias.includes(escolhido) ? escolhido : doPonto;
  const campos = camposDo(oficio), familia = familiaDo(oficio), valores = detalhesDoDia(dele, oficio.id, dia), podeAnotar = comTurno.includes(dia) || dele.some(item => item.dia === dia);
  const anotar = (campoId: string, valor: unknown) => { try { setErro(''); useAppStore.getState().anotarNoDia(oficio.id, dia, campoId, valor); } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível anotar.'); } };

  return <section className="ds-moldura" aria-labelledby={`${id}-campos`}>
    <h2 id={`${id}-campos`} className="ds-titulo-ornado">Anotações do trabalho</h2>
    {!campos.length ? <>
      <p className="oficio-dica">Quer acompanhar algo do seu trabalho? Crie os seus campos: obra, clientes, quilômetros, o que fizer sentido.</p>
      <div className="oficio-acoes oficio-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={aoPersonalizar}><Plus size={16} aria-hidden="true" />Criar um campo</button></div>
    </> : <>
      {dias.length > 1 && <div className="ds-fichas ds-fichas--linha oficio-dias-anotados" role="group" aria-label="Dia">{dias.map(item => <button key={item} type="button" aria-pressed={item === dia} onClick={() => setEscolhido(item)}>{nomeDoDia(item, hoje)}</button>)}</div>}
      {podeAnotar ? <div className="oficio-campos">{campos.map(campo => <UmCampo key={`${dia}-${campo.id}`} campo={campo} valor={valores[campo.id]} antes={campo.tipo === 'texto' ? usadosAntes(dele, oficio.id, campo.id) : []} aoMudar={valor => anotar(campo.id, valor)} />)}</div>
        : <p className="oficio-dica">Ao entrar no turno ou concluir o dia, você pode anotar: {campos.map(campo => campo.nome.toLocaleLowerCase('pt-BR')).join(', ')}.</p>}
      {erro && <p className="oficio-erro" role="alert">{erro}</p>}
      <p className="oficio-dica">Tudo opcional, e nada aqui muda os pontos.{familia?.dica && podeAnotar ? ` ${familia.dica}` : ''}</p>
      <div className="oficio-acoes oficio-acoes-centro"><button type="button" className="ds-elo" onClick={aoPersonalizar}>Escolher os campos</button></div>
    </>}
  </section>;
}
