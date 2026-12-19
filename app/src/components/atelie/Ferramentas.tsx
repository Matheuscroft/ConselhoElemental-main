import { useEffect, useRef, useState } from 'react';
import { tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import {
  POSES_DO_CROQUI, bpmDasBatidas, blocoAtual, blocosValidos, detectarFrequencia, ehAcento, ferramentasDoTipo, intervaloDoTempo, limitarBpm,
  minutosDaPratica, notaDaFrequencia, planoDoCroqui, poseAtual, totalDosBlocos, type Bloco, type NotaAfinada, type PoseDoCroqui,
} from '@/lib/atelie/ferramentas';
import { TIPOS_DE_SESSAO, type Arte, type TipoDeSessao } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import { Seletor } from '@/components/ui/Seletor';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

type ContextoDeSom = AudioContext;
const novoContexto = (): ContextoDeSom | null => {
  const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Classe ? new Classe() : null;
};
const bipe = (contexto: ContextoDeSom, quando: number, hz: number, duracao = 0.05, volume = 0.4) => {
  const oscilador = contexto.createOscillator(), ganho = contexto.createGain();
  oscilador.frequency.value = hz; ganho.gain.setValueAtTime(volume, quando); ganho.gain.exponentialRampToValueAtTime(0.001, quando + duracao);
  oscilador.connect(ganho).connect(contexto.destination); oscilador.start(quando); oscilador.stop(quando + duracao + 0.02);
};
const relogio = (segundos: number) => `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, '0')}`;

/** Metrônomo: o som é agendado um pouco à frente do relógio, para não escorregar. */
function Metronomo() {
  const [bpm, setBpm] = useState(80), [tempos, setTempos] = useState(4), [tocando, setTocando] = useState(false), [atual, setAtual] = useState(-1);
  const [batidas, setBatidas] = useState<number[]>([]);
  const estado = useRef({ bpm, tempos });
  useEffect(() => { estado.current = { bpm, tempos }; }, [bpm, tempos]);
  useEffect(() => {
    if (!tocando) return;
    const contexto = novoContexto();
    if (!contexto) { setTocando(false); return; }
    let indice = 0, proximo = contexto.currentTime + 0.05;
    const olhar = window.setInterval(() => {
      while (proximo < contexto.currentTime + 0.15) {
        const { bpm: atualBpm, tempos: atualTempos } = estado.current;
        const forte = ehAcento(indice, atualTempos);
        bipe(contexto, proximo, forte ? 1320 : 880);
        const mostrar = indice % atualTempos, quando = (proximo - contexto.currentTime) * 1000;
        window.setTimeout(() => setAtual(mostrar), Math.max(0, quando));
        proximo += intervaloDoTempo(atualBpm); indice++;
      }
    }, 25);
    return () => { window.clearInterval(olhar); void contexto.close(); setAtual(-1); };
  }, [tocando]);
  const bater = () => {
    const agora = Date.now(), lista = [...batidas.filter(instante => agora - instante < 3000), agora];
    setBatidas(lista); const achado = bpmDasBatidas(lista); if (achado) setBpm(achado);
  };
  return <div className="liceu-form">
    <label className="ds-campo atelie-faixa"><span>Andamento: {bpm} BPM</span><input type="range" min={30} max={300} value={bpm} onChange={e => setBpm(limitarBpm(Number(e.target.value)))} aria-label="Andamento em BPM" /></label>
    <div className="liceu-duas">
      <label className="ds-campo"><span>Tempos por compasso</span><Seletor rotulo="Tempos por compasso" value={String(tempos)} onChange={valor => setTempos(Number(valor))} opcoes={[2, 3, 4, 5, 6, 7, 8, 9, 12].map(n => ({ valor: String(n), rotulo: String(n) }))} /></label>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={bater}>Bater o andamento</button>
    </div>
    <div className="atelie-tempos" aria-hidden="true">{Array.from({ length: tempos }, (_, i) => <span key={i} data-ativo={atual === i || undefined} data-forte={i === 0 || undefined} />)}</div>
    <button type="button" className="ds-botao" data-tipo="primario" aria-pressed={tocando} onClick={() => setTocando(!tocando)}>{tocando ? 'Parar' : 'Tocar'}</button>
  </div>;
}

/** Afinador pelo microfone: nada sai do aparelho. */
function Afinador() {
  const [ligado, setLigado] = useState(false), [nota, setNota] = useState<NotaAfinada | null>(null), [erro, setErro] = useState(''), [la, setLa] = useState(440);
  const laAtual = useRef(la);
  useEffect(() => { laAtual.current = la; }, [la]);
  useEffect(() => {
    if (!ligado) return;
    let parou = false, fluxo: MediaStream | null = null, contexto: ContextoDeSom | null = null, quadro = 0;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador não deixa usar o microfone.');
        fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        if (parou) { fluxo.getTracks().forEach(faixa => faixa.stop()); return; }
        contexto = novoContexto();
        if (!contexto) throw new Error('Este navegador não toca nem ouve som.');
        const analisador = contexto.createAnalyser(); analisador.fftSize = 4096;
        contexto.createMediaStreamSource(fluxo).connect(analisador);
        const amostras = new Float32Array(analisador.fftSize);
        const ler = () => {
          analisador.getFloatTimeDomainData(amostras);
          const hz = detectarFrequencia(amostras, contexto!.sampleRate);
          setNota(hz ? notaDaFrequencia(hz, laAtual.current) : null);
          quadro = window.setTimeout(ler, 120);
        };
        ler();
      } catch (falha) { setErro(falha instanceof Error && falha.name === 'NotAllowedError' ? 'Sem permissão para o microfone.' : falha instanceof Error ? falha.message : 'Não foi possível abrir o microfone.'); setLigado(false); }
    })();
    return () => { parou = true; window.clearTimeout(quadro); fluxo?.getTracks().forEach(faixa => faixa.stop()); void contexto?.close(); setNota(null); };
  }, [ligado]);
  const centavos = nota?.centavos ?? 0;
  return <div className="liceu-form">
    <p className="atelie-afinador" role="status" aria-live="polite">{ligado ? (nota ? <><strong>{nota.nome}{nota.oitava}</strong> <small>{Math.round(nota.frequencia * 10) / 10} Hz · {centavos === 0 ? 'afinado' : centavos > 0 ? `${centavos} acima` : `${-centavos} abaixo`}</small></> : 'Toque uma nota…') : 'Desligado'}</p>
    <div className="atelie-agulha" aria-hidden="true"><span style={{ left: `${50 + Math.max(-50, Math.min(50, centavos)) }%` }} data-afinado={nota && Math.abs(centavos) <= 5 || undefined} /></div>
    <label className="ds-campo"><span>Lá central (Hz)</span><input inputMode="numeric" value={la} onChange={e => { const n = Number(e.target.value); if (n >= 400 && n <= 480) setLa(n); else if (e.target.value === '') setLa(440); }} /></label>
    <button type="button" className="ds-botao" data-tipo="primario" aria-pressed={ligado} onClick={() => { setErro(''); setLigado(!ligado); }}>{ligado ? 'Desligar o microfone' : 'Ligar o microfone'}</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}

/** Quanto tempo passou, parando e voltando sem perder a conta. */
function useRelogio() {
  const [segundos, setSegundos] = useState(0), [rodando, setRodando] = useState(false);
  const base = useRef({ inicio: 0, antes: 0 });
  useEffect(() => {
    if (!rodando) return;
    base.current.inicio = Date.now();
    const passo = window.setInterval(() => setSegundos(base.current.antes + (Date.now() - base.current.inicio) / 1000), 250);
    return () => { window.clearInterval(passo); base.current.antes += (Date.now() - base.current.inicio) / 1000; };
  }, [rodando]);
  const zerar = () => { setRodando(false); base.current = { inicio: 0, antes: 0 }; setSegundos(0); };
  return { segundos, rodando, alternar: () => setRodando(!rodando), zerar };
}

/** Cronômetro de prática com blocos (aquecimento, técnica, repertório…). Ao fim, preenche a sessão do dia; quem paga é a sessão. */
function Cronometro({ arte }: { arte: Arte }) {
  const [blocos, setBlocos] = useState<Bloco[]>([{ nome: 'Aquecimento', minutos: 10 }, { nome: 'Técnica', minutos: 15 }, { nome: 'Repertório', minutos: 20 }]);
  const [tipo, setTipo] = useState<TipoDeSessao>('pratica'), [erro, setErro] = useState(''), [aviso, setAviso] = useState('');
  const { segundos, rodando, alternar, zerar } = useRelogio();
  const validos = blocosValidos(blocos), noBloco = blocoAtual(validos, segundos), minutos = minutosDaPratica(segundos);
  const avisado = useRef(-1);
  useEffect(() => {
    if (!rodando || !noBloco || avisado.current === noBloco.indice) return;
    if (avisado.current >= 0) { const contexto = novoContexto(); if (contexto) { bipe(contexto, contexto.currentTime, 660, 0.3); window.setTimeout(() => void contexto.close(), 600); } }
    avisado.current = noBloco.indice;
  }, [rodando, noBloco]);
  const registrar = () => {
    const falha = tentar(() => useAppStore.getState().registrarSessao(arte.id, { dia: dailyDateKey(new Date()), tipo, minutos, foco: validos.map(bloco => bloco.nome).join(', ').slice(0, 200) || undefined }));
    setErro(falha); if (!falha) { setAviso(`${minutos} min registrados como sessão.`); zerar(); avisado.current = -1; }
  };
  return <div className="liceu-form">
    {blocos.map((bloco, i) => <div key={i} className="liceu-duas">
      <label className="ds-campo"><span>Bloco {i + 1}</span><input value={bloco.nome} maxLength={60} onChange={e => setBlocos(antes => antes.map((outro, j) => j === i ? { ...outro, nome: e.target.value } : outro))} /></label>
      <label className="ds-campo"><span>Minutos</span><input inputMode="numeric" value={bloco.minutos || ''} onChange={e => setBlocos(antes => antes.map((outro, j) => j === i ? { ...outro, minutos: Number(e.target.value) || 0 } : outro))} /></label>
    </div>)}
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setBlocos(antes => [...antes, { nome: '', minutos: 10 }])} disabled={blocos.length >= 10}>Mais um bloco</button>
      {blocos.length > 1 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setBlocos(antes => antes.slice(0, -1))}>Tirar o último</button>}
    </div>
    <p className="atelie-afinador" role="timer">{relogio(segundos)}{noBloco ? <small> · {validos[noBloco.indice].nome}, faltam {relogio(noBloco.faltam)}</small> : validos.length && segundos > 0 ? <small> · blocos concluídos ({totalDosBlocos(validos)} min)</small> : null}</p>
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={alternar}>{rodando ? 'Pausar' : segundos > 0 ? 'Continuar' : 'Começar'}</button>
      {segundos > 0 && !rodando && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { zerar(); avisado.current = -1; }}>Zerar</button>}
    </div>
    {segundos > 0 && !rodando && <div className="liceu-duas">
      <label className="ds-campo"><span>Registrar como</span><Seletor rotulo="Registrar como" value={tipo} onChange={valor => setTipo(valor as TipoDeSessao)} opcoes={TIPOS_DE_SESSAO.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      <button type="button" className="ds-botao" data-tipo="secundario" disabled={minutos < 1} onClick={registrar}>Registrar {minutos} min</button>
    </div>}
    {aviso && <p className="liceu-nota" role="status">{aviso}</p>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}

/** Croqui rápido: poses de 30 s, 1 min ou 5 min, uma depois da outra. */
function Croqui() {
  const [pose, setPose] = useState<PoseDoCroqui>(60), [quantidade, setQuantidade] = useState(10);
  const plano = planoDoCroqui(pose, quantidade), { segundos, rodando, alternar, zerar } = useRelogio();
  const agora = poseAtual(plano, segundos), anterior = useRef(1);
  useEffect(() => {
    if (!rodando) return;
    if (agora.acabou) { alternar(); return; }
    if (agora.numero !== anterior.current) { anterior.current = agora.numero; const contexto = novoContexto(); if (contexto) { bipe(contexto, contexto.currentTime, 880, 0.25); window.setTimeout(() => void contexto.close(), 500); } }
  }, [rodando, agora.acabou, agora.numero]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="liceu-form">
    <div className="liceu-duas">
      <label className="ds-campo"><span>Tempo de cada pose</span><Seletor rotulo="Tempo de cada pose" value={String(pose)} disabled={rodando} onChange={valor => setPose(Number(valor) as PoseDoCroqui)} opcoes={POSES_DO_CROQUI.map(valor => ({ valor: String(valor), rotulo: valor < 60 ? `${valor} s` : `${valor / 60} min` }))} /></label>
      <label className="ds-campo"><span>Poses</span><input inputMode="numeric" value={quantidade} disabled={rodando} onChange={e => setQuantidade(Number(e.target.value) || 1)} /></label>
    </div>
    <p className="atelie-afinador" role="timer">{agora.acabou && segundos > 0 ? 'Sessão de croqui concluída' : <>Pose {agora.numero} de {plano.poses}<small> · faltam {relogio(agora.faltam)} · total {relogio(plano.totalSegundos)}</small></>}</p>
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { if (agora.acabou) { zerar(); anterior.current = 1; } else alternar(); }}>{rodando ? 'Pausar' : agora.acabou && segundos > 0 ? 'Recomeçar' : segundos > 0 ? 'Continuar' : 'Começar'}</button>
      {segundos > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { zerar(); anterior.current = 1; }}>Zerar</button>}
    </div>
  </div>;
}

const TITULOS = { metronomo: 'Metrônomo', afinador: 'Afinador', cronometro: 'Cronômetro de prática', croqui: 'Croqui rápido' } as const;

/** As ferramentas que servem ao tipo da arte. Rodam no próprio aparelho e não pagam: só a sessão registrada paga. */
export function Ferramentas({ arte }: { arte: Arte }) {
  const lista = ferramentasDoTipo(arte.tipo);
  return <div className="liceu atelie liceu-form">{lista.map(qual => <details key={qual}>
    <summary>{TITULOS[qual]}</summary>
    {qual === 'metronomo' && <Metronomo />}{qual === 'afinador' && <Afinador />}{qual === 'cronometro' && <Cronometro arte={arte} />}{qual === 'croqui' && <Croqui />}
  </details>)}</div>;
}
