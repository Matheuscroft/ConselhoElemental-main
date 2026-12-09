import { useId, useState } from 'react';
import { ArrowLeft, Info } from 'lucide-react';
import { AguaDoHumor, ReguaDoHumor } from './AguaDoHumor';
import { Semana } from './Semana';
import { EMOCOES, MOTIVOS, degrauDe, nomeDaEnergia, emocoesDaRegua, type EntradaMare, type RegistroMare } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';

type Passo = 'regua' | 'emocoes' | 'motivos' | 'nota' | 'resultado';
const PASSOS: Passo[] = ['regua', 'emocoes', 'motivos', 'nota'];
/** A régua da energia: do cinza-azulado apagado ao dourado aceso, sem vermelho. */
const CORES_DA_ENERGIA = ['#46506a', '#56627f', '#68789a', '#7d93b3', '#8fb0b8', '#b5c27c', '#e0c25a'];
const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';
const alternar = (lista: readonly string[], id: string) => lista.includes(id) ? lista.filter(item => item !== id) : [...lista, id];

/**
 * O registro passo a passo (ADR-007): quando, régua, emoções, motivos, nota e o resultado com a semana.
 * Nada aqui sugere diagnóstico; todo passo depois da régua pode ser pulado. `editando` corrige um registro que já existe.
 */
export function RegistroDeMare({ dia, editando, aoFechar }: { dia: Date; editando?: RegistroMare; aoFechar: () => void }) {
  const id = useId();
  const mares = useAppStore(state => state.mares);
  const [passo, setPasso] = useState<Passo>('regua');
  // Uma só avaliação, que vale para o dia inteiro: os registros antigos de "agora" continuam como estão.
  const tipo: EntradaMare['tipo'] = editando?.tipo ?? 'dia';
  const [valor, setValor] = useState(editando?.valor ?? 0);
  const [energia, setEnergia] = useState<number | null>(editando?.energia ?? null);
  const [emocoes, setEmocoes] = useState<string[]>(editando?.emocoes ?? []);
  const [motivos, setMotivos] = useState<string[]>(editando?.motivos ?? []);
  const [nota, setNota] = useState(editando?.nota ?? '');
  const [todas, setTodas] = useState(false), [explicar, setExplicar] = useState(false);
  const [erro, setErro] = useState(''), [salvo, setSalvo] = useState<RegistroMare | null>(null);
  const indice = PASSOS.indexOf(passo as typeof PASSOS[number]);
  const entrada = (): EntradaMare => ({ tipo, valor, energia, emocoes, motivos, nota });

  const salvar = () => {
    try {
      const { addMare, updateMare } = useAppStore.getState();
      setSalvo(editando ? updateMare(editando.id, entrada()) : addMare(entrada(), dia));
      setErro(''); setPasso('resultado');
    } catch (error) { setErro(erroDe(error)); }
  };
  const voltar = () => { setErro(''); if (indice > 0) setPasso(PASSOS[indice - 1]); else aoFechar(); };
  const seguir = () => setPasso(PASSOS[indice + 1]);

  const cabeca = <header className="mare-passo-topo">
    <button type="button" className="ds-elo" onClick={voltar}><ArrowLeft size={16} aria-hidden="true" />{indice > 0 ? 'Voltar' : 'Cancelar'}</button>
    <span className="mare-passo-conta" aria-hidden="true">{passo === 'resultado' ? '' : `${indice + 1} de ${PASSOS.length}`}</span>
    <button type="button" className="ds-elo mare-info" aria-expanded={explicar} aria-controls={`${id}-info`} aria-label="Humor e emoção, qual a diferença?" onClick={() => setExplicar(valor => !valor)}><Info size={16} aria-hidden="true" /></button>
  </header>;
  const explicacao = explicar && <div id={`${id}-info`} className="mare-explica" role="note">
    <p><strong>Humor</strong> é o tom de fundo, difuso: dura de horas a dias e não precisa de um motivo.</p>
    <p><strong>Emoção</strong> é a reação a algo: dura de segundos a minutos. Nomear o que você sente é só um jeito de se observar; aqui não há certo nem errado.</p>
    <p>Na Maré, o humor é a régua e as emoções são as etiquetas.</p>
  </div>;

  if (passo === 'resultado' && salvo) {
    const dados = degrauDe(salvo.valor);
    return <section className="mare-registro" aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`} className="mare-titulo">{editando ? 'Registro atualizado' : 'Registrado'}</h2>
      <AguaDoHumor valor={salvo.valor} tamanho={190} energia={salvo.energia} />
      <p className="mare-degrau"><strong>{dados.nome}</strong>{salvo.energia !== null && ` · ${nomeDaEnergia(salvo.energia).toLowerCase()}`}</p>
      {salvo.emocoes.length > 0 && <ul className="mare-chips" aria-label="Emoções do registro">{salvo.emocoes.map(item => <li key={item}>{EMOCOES.find(emocao => emocao.id === item)?.nome}</li>)}</ul>}
      <Semana registros={mares} fim={new Date()} />
      <div className="mare-acoes"><button type="button" className="ds-botao" onClick={aoFechar}>Concluir</button></div>
    </section>;
  }

  return <section className="mare-registro" aria-labelledby={`${id}-t`}>
    {cabeca}{explicacao}
    {passo === 'regua' && <>
      <h2 id={`${id}-t`} className="mare-titulo">Como você está se sentindo?</h2>
      <AguaDoHumor valor={valor} tamanho={210} energia={energia} />
      <p className="mare-degrau" aria-live="polite"><strong>{degrauDe(valor).nome}</strong></p>
      <ReguaDoHumor valor={valor} aoMudar={novo => { setValor(novo); setEmocoes(atual => atual.filter(item => emocoesDaRegua(novo, true).some(emocao => emocao.id === item))); }} />
      <div className="mare-energia">
        {energia === null
          ? <button type="button" className="ds-elo" onClick={() => setEnergia(0)}>Informar a energia</button>
          : <>
            <p className="mare-degrau" aria-live="polite">Energia: <strong>{nomeDaEnergia(energia)}</strong></p>
            <ReguaDoHumor valor={energia} aoMudar={setEnergia} rotulo="Energia" nomeDe={nomeDaEnergia} cores={CORES_DA_ENERGIA} pontas={['Sem energia', 'Muita energia']} />
            <button type="button" className="ds-elo" onClick={() => setEnergia(null)}>Não informar a energia</button>
          </>}
      </div>
      <div className="mare-acoes"><button type="button" className="ds-botao" onClick={seguir}>Continuar</button></div>
    </>}
    {passo === 'emocoes' && <>
      <h2 id={`${id}-t`} className="mare-titulo">O que você está sentindo?</h2>
      <p className="mare-dica">Pode escolher mais de uma. Pular também vale.</p>
      <ul className="mare-chips mare-chips-escolha" aria-label="Emoções">
        {emocoesDaRegua(valor, todas).map(item => <li key={item.id}><button type="button" aria-pressed={emocoes.includes(item.id)} onClick={() => setEmocoes(atual => alternar(atual, item.id))}>{item.nome}</button></li>)}
      </ul>
      <button type="button" className="ds-elo" onClick={() => setTodas(valor => !valor)}>{todas ? 'Ver só as próximas da régua' : 'Ver todas'}</button>
      <div className="mare-acoes"><button type="button" className="ds-botao" onClick={seguir}>{emocoes.length ? 'Continuar' : 'Pular'}</button></div>
    </>}
    {passo === 'motivos' && <>
      <h2 id={`${id}-t`} className="mare-titulo">O que mais pesa nisso?</h2>
      <p className="mare-dica">Cada motivo está ligado a uma área da sua vida, para você ver depois o que costuma pesar.</p>
      <ul className="mare-chips mare-chips-escolha" aria-label="Motivos">
        {MOTIVOS.map(item => <li key={item.id}><button type="button" aria-pressed={motivos.includes(item.id)} onClick={() => setMotivos(atual => alternar(atual, item.id))}>{item.nome}</button></li>)}
      </ul>
      <div className="mare-acoes"><button type="button" className="ds-botao" onClick={seguir}>{motivos.length ? 'Continuar' : 'Pular'}</button></div>
    </>}
    {passo === 'nota' && <>
      <h2 id={`${id}-t`} className="mare-titulo">Quer deixar uma nota?</h2>
      <label className="mare-nota">Nota (opcional)
        <textarea rows={4} maxLength={1000} value={nota} onChange={evento => setNota(evento.target.value)} placeholder="O que aconteceu, o que você percebeu…" /></label>
      <p className="mare-dica">A nota fica só com você: não aparece em notificações e não vai para a IA sem você pedir.</p>
      {erro && <p className="mare-erro" role="alert">{erro}</p>}
      <div className="mare-acoes"><button type="button" className="ds-botao" onClick={salvar}>{editando ? 'Salvar alterações' : 'Salvar'}</button></div>
    </>}
    {erro && passo !== 'nota' && <p className="mare-erro" role="alert">{erro}</p>}
  </section>;
}
