import { useEffect, useId, useState } from 'react';
import { LogIn, LogOut, Pause, Play } from 'lucide-react';
import { ConviteDoSopro } from '@/components/sopro/Convite';
import { entradaEscrita, saidaDoEsquecido, saidaEscrita, sugerirEntrada, sugerirSaida, turnoEsquecido, type Esquecido, type Sugestao } from '@/lib/oficio/ponto';
import { useNaTela } from '@/components/foco/na-tela';
import { useAppStore } from '@/stores/appStore';
import { continuarTurno } from './vigia-do-ponto';
import '@/pages/oficio.css';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { RelogioDeBolso } from './RelogioDeBolso';
import { BolsoVivo } from './BolsoVivo';

const doisDigitos = (valor: number) => String(valor).padStart(2, '0');
const relogio = (segundos: number) => `${doisDigitos(Math.floor(segundos / 3600))}:${doisDigitos(Math.floor(segundos % 3600 / 60))}:${doisDigitos(segundos % 60)}`;
const hora = (data: string | Date) => new Date(data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

type Pergunta = { acao: 'entrar' | 'sair'; previsto: Date; toque: Date; sentido: 'cedo' | 'tarde' };

/** "Quando você começou?" / "Quando você saiu?": o previsto, o toque ou outro horário. Nada é registrado antes da resposta. */
function Confirmacao({ pergunta, aoEscolher, aoEscrever, aoCancelar }: { pergunta: Pergunta; aoEscolher: (quando: Date) => void; aoEscrever: (texto: string) => void; aoCancelar: () => void }) {
  const id = useId(), [outro, setOutro] = useState('');
  const entrando = pergunta.acao === 'entrar';
  const previsto = <button key="previsto" type="button" className="ds-botao" data-tipo={pergunta.sentido === 'tarde' ? 'primario' : 'secundario'} onClick={() => aoEscolher(pergunta.previsto)}>{entrando ? 'Comecei' : 'Saí'} às {hora(pergunta.previsto)} (previsto)</button>;
  const agora = <button key="agora" type="button" className="ds-botao" data-tipo={pergunta.sentido === 'cedo' ? 'primario' : 'secundario'} onClick={() => aoEscolher(pergunta.toque)}>{entrando ? 'Comecei' : 'Saí'} agora ({hora(pergunta.toque)})</button>;
  return <div className="oficio-confirmacao" role="group" aria-labelledby={`${id}-pergunta`}>
    <p id={`${id}-pergunta`} className="oficio-janela">{entrando ? 'Quando você começou?' : 'Quando você saiu?'}</p>
    {/* Quem saiu antes provavelmente saiu agora; quem tocou depois provavelmente esqueceu. */}
    <div className="oficio-ponto-botoes">{pergunta.sentido === 'cedo' ? [agora, previsto] : [previsto, agora]}</div>
    <div className="oficio-campo ds-campo"><span>Outro horário</span><CarrosselDeHora rotulo="Outro horário" value={outro} onChange={setOutro} /></div>
    <div className="oficio-ponto-botoes">
      {outro && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoEscrever(outro)}>Usar {outro}</button>}
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button>
    </div>
  </div>;
}

const dataEHora = (data: string | Date) => new Date(data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Turno que ficou aberto: o relógio não corre, e nada é creditado até a pessoa dizer quando saiu (ou descartar). */
function TurnoEsquecido({ entrada, caso, aoSair, aoEscrever, aoContinuar, aoDescartar }: {
  entrada: string; caso: Esquecido; aoSair: (quando: Date) => void; aoEscrever: (texto: string) => void; aoContinuar: () => void; aoDescartar: () => void;
}) {
  const id = useId(), [dia, setDia] = useState(() => entrada.slice(0, 10)), [horario, setHorario] = useState(''), [descartando, setDescartando] = useState(false);
  const outro = horario ? `${dia}T${horario}` : '';
  const previsto = caso.previsto;
  return <div className="oficio-confirmacao" role="group" aria-labelledby={`${id}-pergunta`}>
    <p id={`${id}-pergunta`} className="oficio-janela">Quando você saiu?</p>
    <p className="oficio-dica">O turno de {dataEHora(entrada)} ficou aberto. Nada é contado até você responder.</p>
    <div className="oficio-ponto-botoes">
      {previsto && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoSair(previsto)}>Saí às {hora(previsto)} (previsto)</button>}
      {caso.podeContinuar && <button type="button" className="ds-elo" onClick={aoContinuar}>Ainda estou trabalhando</button>}
    </div>
    <div className="oficio-campo ds-campo"><span>Outro dia e hora</span><div className="oficio-dia-e-hora"><CampoDeData rotulo="Dia da saída" required value={dia} onChange={setDia} /><CarrosselDeHora rotulo="Hora da saída" value={horario} onChange={setHorario} /></div></div>
    <div className="oficio-ponto-botoes">
      {outro && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoEscrever(outro)}>Usar esse horário</button>}
      <button type="button" className="ds-elo" onClick={() => descartando ? aoDescartar() : setDescartando(true)}>{descartando ? 'Confirmar: apagar o turno' : 'Descartar o turno'}</button>
    </div>
  </div>;
}

/**
 * O ponto: Entrar, Pausa, Voltar, Sair (ADR-008). Usa o cronômetro dos Ciclos. A pausa não desconta: o turno vale da entrada à saída.
 * Um turno que passa da meia-noite conta no dia em que começou. Até 15 minutos do previsto vale o previsto; além disso, o app pergunta.
 */
export function PontoDoOficio({ oficioId, registradoHoje = 0, previstoHoje = 0, vivo = false }: { oficioId: string; /** Na tela do Ofício, o relógio é o 3D e a barra de foco sai de cima dele. */ vivo?: boolean; /** Minutos já fechados hoje e minutos previstos, para o arco de reserva do relógio. */ registradoHoje?: number; previstoHoje?: number }) {
  const turnos = useAppStore(state => state.workShifts);
  const trabalho = useAppStore(state => state.workJobs.find(item => item.id === oficioId)), excecoes = useAppStore(state => state.workExceptions);
  const aberto = turnos.find(item => item.oficioId === oficioId && !item.saida);
  const pausa = aberto?.pausas.find(item => !item.ate), pausado = !!pausa;
  // Com o relógio 3D na tela, a pausa é a dele: a barra de foco do mesmo turno sai de cima.
  const noCronometro = useAppStore(state => state.habits.find(item => item.id === state.timer.entityId)?.sourceRefId === oficioId);
  useNaTela(vivo && aberto && noCronometro ? 'foco' : null);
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

  const esquecido = aberto && trabalho ? turnoEsquecido(trabalho, excecoes, aberto, new Date(agora)) : null;
  if (aberto && esquecido) return <div className="oficio-ponto">
    <p className="oficio-ponto-estado" role="status"><strong>Turno sem saída</strong></p>
    <TurnoEsquecido key={aberto.id} entrada={aberto.entrada} caso={esquecido} aoSair={quando => registrar('sair', quando)}
      aoEscrever={texto => agir(() => registrar('sair', saidaDoEsquecido(texto, new Date(aberto.entrada), new Date())))}
      aoContinuar={() => continuarTurno(aberto.id)} aoDescartar={() => agir(() => useAppStore.getState().removeTurnoRegistrado(aberto.id))} />
    {erro && <p className="oficio-erro" role="alert">{erro}</p>}
  </div>;

  const decorrido = aberto ? Math.max(0, Math.floor((agora - new Date(aberto.entrada).getTime()) / 1000)) : 0;
  const horasFaladas = `${Math.floor(decorrido / 3600)}h${doisDigitos(Math.floor(decorrido % 3600 / 60))}`;
  const alternar = () => agir(() => pausado ? voltarAoPonto(oficioId) : pausarPonto(oficioId));
  const pausadoEm = pausa ? new Date(pausa.de).getTime() : null;
  const trabalhados = registradoHoje + (aberto ? decorrido / 60 : 0);
  return <div className="oficio-ponto" data-vivo={vivo || undefined} data-em-turno={!!aberto || undefined}>
    {vivo ? <>
      <BolsoVivo emTurno={!!aberto} segundos={aberto ? decorrido : registradoHoje * 60} agora={agora} pausadoEm={pausadoEm} trabalhados={trabalhados} previstos={previstoHoje}
        legenda={aberto ? `${pausado ? 'Em pausa' : 'Em turno'} desde ${hora(pausa?.de ?? aberto.entrada)}` : registradoHoje > 0 ? 'Feito hoje · fora de turno' : 'Fora de turno'}
        aoAlternar={alternar} aoEntrar={!aberto && !pergunta ? () => tocar('entrar') : undefined} />
      <p className="sr-only" role="status">{aberto ? pausado ? 'Turno em pausa.' : 'Em turno.' : 'Fora de turno.'}</p>
    </> : <>
    <RelogioDeBolso instante={pausadoEm ?? agora} decorrido={aberto ? decorrido : null} decorridoFalado={horasFaladas} pausado={pausado} trabalhados={trabalhados} previstos={previstoHoje}
      aoEntrar={!aberto && !pergunta ? () => tocar('entrar') : undefined} />
    {aberto
      ? <p className="oficio-ponto-estado" role="status"><span className="oficio-relogio" aria-label="Tempo decorrido">{relogio(decorrido)}</span><span><strong>{pausado ? 'Em pausa' : 'Em turno'}</strong> desde {hora(aberto.entrada)}</span></p>
      : <p className="oficio-ponto-estado"><span className="oficio-relogio">Fora de turno.</span></p>}
    </>}
    {pergunta
      ? <Confirmacao pergunta={pergunta} aoEscolher={quando => registrar(pergunta.acao, quando)} aoEscrever={escrever} aoCancelar={() => { setPergunta(null); setErro(''); }} />
      : <div className="oficio-ponto-botoes">
        {!aberto && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => tocar('entrar')}><LogIn size={16} aria-hidden="true" />Entrar</button>}
        {aberto && !vivo && !pausado && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={alternar}><Pause size={16} aria-hidden="true" />Pausa</button>}
        {aberto && !vivo && pausado && <button type="button" className="ds-botao" data-tipo="primario" onClick={alternar}><Play size={16} aria-hidden="true" />Voltar</button>}
        {aberto && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => tocar('sair')}><LogOut size={16} aria-hidden="true" />Sair</button>}
      </div>}
    {aviso && <p className="oficio-dica" role="status">{aviso}</p>}
    {aberto && pausado && !pergunta && <ConviteDoSopro id="oficio" de={vivo ? undefined : { para: '/ciclos', nome: 'Ciclos' }} />}
    {aberto && <p className="oficio-dica">A pausa não desconta: o turno vale da entrada até a saída.</p>}
    {aberto && !aberto.pausas.length && decorrido > 6 * 3600 && <p className="oficio-dica" role="status">Já são mais de 6 h sem pausa registrada. Quando der, descanse um pouco.</p>}
    {erro && <p className="oficio-erro" role="alert">{erro}</p>}
  </div>;
}
