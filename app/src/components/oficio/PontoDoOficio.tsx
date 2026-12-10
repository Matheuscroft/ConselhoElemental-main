import { useEffect, useId, useState } from 'react';
import { LogIn, LogOut, Pause, Play } from 'lucide-react';
import { entradaEscrita, saidaEscrita, sugerirEntrada, sugerirSaida, type Sugestao } from '@/lib/oficio/ponto';
import { useAppStore } from '@/stores/appStore';
import '@/pages/oficio.css';

const doisDigitos = (valor: number) => String(valor).padStart(2, '0');
const relogio = (segundos: number) => `${doisDigitos(Math.floor(segundos / 3600))}:${doisDigitos(Math.floor(segundos % 3600 / 60))}:${doisDigitos(segundos % 60)}`;
const hora = (data: string | Date) => new Date(data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

type Pergunta = { acao: 'entrar' | 'sair'; previsto: Date; toque: Date; sentido: 'cedo' | 'tarde' };

/** "Quando você começou?" / "Quando você saiu?": o previsto, o toque ou outro horário. Nada é registrado antes da resposta. */
function Confirmacao({ pergunta, aoEscolher, aoEscrever, aoCancelar }: { pergunta: Pergunta; aoEscolher: (quando: Date) => void; aoEscrever: (texto: string) => void; aoCancelar: () => void }) {
  const id = useId(), [outro, setOutro] = useState('');
  const entrando = pergunta.acao === 'entrar';
  const previsto = <button key="previsto" type="button" className={pergunta.sentido === 'tarde' ? 'ds-botao' : 'ds-elo'} onClick={() => aoEscolher(pergunta.previsto)}>{entrando ? 'Comecei' : 'Saí'} às {hora(pergunta.previsto)} (previsto)</button>;
  const agora = <button key="agora" type="button" className={pergunta.sentido === 'cedo' ? 'ds-botao' : 'ds-elo'} onClick={() => aoEscolher(pergunta.toque)}>{entrando ? 'Comecei' : 'Saí'} agora ({hora(pergunta.toque)})</button>;
  return <div className="oficio-confirmacao" role="group" aria-labelledby={`${id}-pergunta`}>
    <p id={`${id}-pergunta`} className="oficio-janela">{entrando ? 'Quando você começou?' : 'Quando você saiu?'}</p>
    {/* Quem saiu antes provavelmente saiu agora; quem tocou depois provavelmente esqueceu. */}
    <div className="oficio-ponto-botoes">{pergunta.sentido === 'cedo' ? [agora, previsto] : [previsto, agora]}</div>
    <label>Outro horário<input type="time" value={outro} onChange={evento => setOutro(evento.target.value)} /></label>
    <div className="oficio-ponto-botoes">
      {outro && <button type="button" className="ds-botao" onClick={() => aoEscrever(outro)}>Usar {outro}</button>}
      <button type="button" className="ds-elo" onClick={aoCancelar}>Cancelar</button>
    </div>
  </div>;
}

/**
 * O ponto: Entrar, Pausa, Voltar, Sair (ADR-008). Usa o cronômetro dos Ciclos. A pausa não desconta: o turno vale da entrada à saída.
 * Um turno que passa da meia-noite conta no dia em que começou. Até 15 minutos do previsto vale o previsto; além disso, o app pergunta.
 */
export function PontoDoOficio({ oficioId }: { oficioId: string }) {
  const turnos = useAppStore(state => state.workShifts);
  const aberto = turnos.find(item => item.oficioId === oficioId && !item.saida);
  const pausado = !!aberto?.pausas.some(item => !item.ate);
  const [agora, setAgora] = useState(() => Date.now()), [erro, setErro] = useState(''), [aviso, setAviso] = useState('');
  const [pergunta, setPergunta] = useState<Pergunta | null>(null);
  useEffect(() => {
    if (!aberto) return;
    const intervalo = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [aberto]);
  const agir = (acao: () => unknown) => { try { setErro(''); acao(); return true; } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível registrar.'); return false; } };
  const { pausarPonto, voltarAoPonto } = useAppStore.getState();

  const registrar = (acao: Pergunta['acao'], quando: Date) => {
    const feito = agir(() => { const estado = useAppStore.getState(); if (acao === 'entrar') estado.entrarNoPonto(oficioId, quando); else estado.sairDoPonto(oficioId, quando); });
    if (feito) setPergunta(null);
    return feito;
  };
  const tocar = (acao: Pergunta['acao']) => {
    const estado = useAppStore.getState(), oficio = estado.workJobs.find(item => item.id === oficioId), toque = new Date();
    if (!oficio) return;
    const sugestao: Sugestao = acao === 'entrar' ? sugerirEntrada(oficio, estado.workExceptions, estado.workShifts, toque)
      : aberto ? sugerirSaida(oficio, estado.workExceptions, aberto, toque) : { tipo: 'agora' };
    setAviso('');
    if (sugestao.tipo === 'perguntar') { setErro(''); setPergunta({ acao, previsto: sugestao.quando, toque, sentido: sugestao.sentido }); return; }
    if (registrar(acao, sugestao.tipo === 'previsto' ? sugestao.quando : toque) && sugestao.tipo === 'previsto')
      setAviso(`${acao === 'entrar' ? 'Entrada' : 'Saída'} contada no horário previsto, ${hora(sugestao.quando)}.`);
  };
  const escrever = (texto: string) => {
    if (!pergunta) return;
    const toque = new Date();
    agir(() => registrar(pergunta.acao, pergunta.acao === 'entrar' || !aberto ? entradaEscrita(texto, toque) : saidaEscrita(texto, new Date(aberto.entrada), toque)));
  };

  const decorrido = aberto ? Math.max(0, Math.floor((agora - new Date(aberto.entrada).getTime()) / 1000)) : 0;
  return <div className="oficio-ponto">
    {aberto
      ? <p className="oficio-ponto-estado" role="status"><strong>{pausado ? 'Em pausa' : 'Em turno'}</strong> desde {hora(aberto.entrada)} <span className="oficio-relogio" aria-label="Tempo decorrido">{relogio(decorrido)}</span></p>
      : <p className="oficio-ponto-estado">Fora de turno.</p>}
    {pergunta
      ? <Confirmacao pergunta={pergunta} aoEscolher={quando => registrar(pergunta.acao, quando)} aoEscrever={escrever} aoCancelar={() => { setPergunta(null); setErro(''); }} />
      : <div className="oficio-ponto-botoes">
        {!aberto && <button type="button" className="ds-botao" onClick={() => tocar('entrar')}><LogIn size={16} aria-hidden="true" />Entrar</button>}
        {aberto && !pausado && <button type="button" className="ds-elo" onClick={() => agir(() => pausarPonto(oficioId))}><Pause size={16} aria-hidden="true" />Pausa</button>}
        {aberto && pausado && <button type="button" className="ds-botao" onClick={() => agir(() => voltarAoPonto(oficioId))}><Play size={16} aria-hidden="true" />Voltar</button>}
        {aberto && <button type="button" className="ds-elo" onClick={() => tocar('sair')}><LogOut size={16} aria-hidden="true" />Sair</button>}
      </div>}
    {aviso && <p className="oficio-dica" role="status">{aviso}</p>}
    {aberto && <p className="oficio-dica">A pausa não desconta: o turno vale da entrada até a saída.</p>}
    {aberto && !aberto.pausas.length && decorrido > 6 * 3600 && <p className="oficio-dica" role="status">Já são mais de 6 h sem pausa registrada. Quando der, descanse um pouco.</p>}
    {erro && <p className="oficio-erro" role="alert">{erro}</p>}
  </div>;
}
