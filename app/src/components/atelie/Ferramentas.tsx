import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PalcoDoTempo } from '@/components/foco/PalcoDoTempo';
import { useGiro } from '@/components/foco/PecaViva';
import { tentar } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import {
  POSES_DO_CROQUI, bpmDasBatidas, blocoAtual, blocosValidos, detectarFrequencia, ehAcento, ferramentasDoTipo, intervaloDoTempo, limitarBpm,
  minutosDaPratica, notaDaFrequencia, planoDoCroqui, poseAtual, totalDosBlocos, type Bloco, type NotaAfinada, type PoseDoCroqui,
} from '@/lib/atelie/ferramentas';
import { type Arte } from '@/lib/atelie/tipos';
import { atividadesDe } from '@/lib/atelie/atividades';
import { chaveDoRelogio } from '@/lib/atelie/relogios';
import { camadasDosBlocos, pigmento, type Tinta } from '@/lib/atelie/tintas';
import { ClepsidraViva } from './ClepsidraViva';
import { useSino } from '@/components/foco/useSino';
import { useNaTela } from '@/components/foco/na-tela';
import { relogio, useRelogio, useRelogios } from './relogio';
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

const BLOCOS_INICIAIS: Bloco[] = [{ nome: 'Aquecimento', minutos: 10 }, { nome: 'Técnica', minutos: 15 }, { nome: 'Repertório', minutos: 20 }];

/** O palco do relógio de tinta dentro das ferramentas. Mudou `marco` (o bloco, a pose), a tinta espirra. */
function TintaNaFerramenta({ marco, rodando, comecou, segundos, legenda, coisa, aoAlternar, ...peca }: {
  marco: number; rodando: boolean; comecou: boolean; segundos: number; legenda: ReactNode; coisa: string; aoAlternar: () => void; tintas: readonly Tinta[]; fracao: number; cumprido?: boolean; viradas?: number;
}) {
  const palco = useRef<HTMLDivElement>(null), [visto, setVisto] = useState(marco), [rajada, setRajada] = useState({ n: 0, forca: 1 });
  const espirrar = (forca: number) => setRajada(antes => ({ n: antes.n + 1, forca })), { giro, maos } = useGiro(() => espirrar(.6));
  if (marco !== visto) { setVisto(marco); if (rodando) espirrar(.9); }
  return <PalcoDoTempo embutido palco={palco} nomeDaPeca="o relógio de tinta" coisa={coisa} maos={maos} segundos={segundos} legenda={legenda} correndo={rodando} comecou={comecou} aoAlternar={aoAlternar} estilo={{ '--tp-luz': '228 81 42' } as CSSProperties}>
    <ClepsidraViva elemento="fogo" {...peca} correndo={rodando} palco={palco} giro={giro} rajada={rajada} />
  </PalcoDoTempo>;
}

/** Cronômetro de prática com blocos (aquecimento, técnica, repertório…): cada bloco é uma camada de tinta. Ao fim, preenche a sessão do dia; quem paga é a sessão. */
function Cronometro({ arte }: { arte: Arte }) {
  const { segundos, rodando, guardado, ligar, pausar, recomecar, anotar } = useRelogio(chaveDoRelogio('blocos', arte.id)), { preparar, tocar } = useSino();
  useNaTela(chaveDoRelogio('blocos', arte.id));
  const blocos = guardado?.blocos ?? BLOCOS_INICIAIS, atividades = atividadesDe(arte.tipo);
  const mudar = (novos: Bloco[]) => anotar({ blocos: novos });
  const [atividade, setAtividade] = useState(atividades[0].id), [erro, setErro] = useState(''), [aviso, setAviso] = useState('');
  const validos = blocosValidos(blocos), tintas = camadasDosBlocos(validos);
  const noBloco = blocoAtual(validos, segundos), minutos = minutosDaPratica(segundos), total = totalDosBlocos(validos) * 60, comecou = rodando || segundos > 0, indice = noBloco?.indice ?? validos.length;
  const avisado = useRef(indice);
  useEffect(() => { if (rodando && indice > avisado.current) tocar(indice === validos.length ? 523 : 660); avisado.current = indice; }); // cada troca de bloco toca uma vez
  const registrar = () => {
    const falha = tentar(() => useAppStore.getState().registrarSessao(arte.id, { dia: dailyDateKey(new Date()), tipo: 'pratica', atividade, minutos, foco: validos.map(bloco => bloco.nome).join(', ').slice(0, 200) || undefined }));
    setErro(falha); if (!falha) { setAviso(`${minutos} min registrados como sessão.`); recomecar(); }
  };
  const legenda = !validos.length ? 'Dê minutos a um bloco' : !comecou ? `${validos.length === 1 ? '1 bloco' : `${validos.length} blocos`}, ${total / 60} min` : noBloco ? `${validos[noBloco.indice].nome} · faltam ${relogio(Math.ceil(noBloco.faltam))}` : `Blocos concluídos · +${relogio(segundos - total)}`;
  return <div className="liceu-form">
    <TintaNaFerramenta marco={indice} rodando={rodando} comecou={comecou} segundos={segundos} legenda={legenda} coisa="a prática" tintas={tintas} fracao={total ? Math.min(1, segundos / total) : 0} cumprido={comecou && !noBloco}
      aoAlternar={() => { if (rodando) return pausar(); setAviso(''); preparar(); ligar(); }} />
    {comecou ? <ol className="atelie-camadas">{validos.map((bloco, i) => <li key={i} data-agora={i === indice || undefined} data-feito={i < indice || undefined}><i aria-hidden="true" style={{ background: pigmento(i) }} /><span>{bloco.nome}</span><small>{i < indice ? 'feito' : `${bloco.minutos} min`}</small></li>)}</ol> : <>
      {blocos.map((bloco, i) => <div key={i} className="atelie-bloco">
        <i aria-hidden="true" style={{ background: pigmento(i) }} />
        <input aria-label={`Nome do bloco ${i + 1}`} value={bloco.nome} maxLength={60} placeholder={`Bloco ${i + 1}`} onChange={e => mudar(blocos.map((outro, j) => j === i ? { ...outro, nome: e.target.value } : outro))} />
        <label><input inputMode="numeric" aria-label={`Minutos do bloco ${i + 1}`} value={bloco.minutos || ''} onChange={e => mudar(blocos.map((outro, j) => j === i ? { ...outro, minutos: Math.max(0, Number(e.target.value) || 0) } : outro))} /><span aria-hidden="true">min</span></label>
      </div>)}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => mudar([...blocos, { nome: '', minutos: 10 }])} disabled={blocos.length >= 10}>Mais um bloco</button>
        {blocos.length > 1 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => mudar(blocos.slice(0, -1))}>Tirar o último</button>}
      </div>
    </>}
    {segundos > 0 && !rodando && <>
      <label className="ds-campo"><span>O que foi</span><Seletor rotulo="O que foi" value={atividade} onChange={setAtividade} opcoes={atividades.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      <div className="liceu-duas">
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={recomecar}>Zerar</button>
        <button type="button" className="ds-botao" data-tipo="secundario" disabled={minutos < 1} onClick={registrar}>Registrar {minutos} min</button>
      </div>
    </>}
    {aviso && <p className="liceu-nota" role="status">{aviso}</p>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}

/** Croqui rápido: poses de 30 s, 1 min ou 5 min, uma depois da outra. Cada pose enche o vidro uma vez, numa cor. */
function Croqui({ arte }: { arte: Arte }) {
  const { segundos, rodando, guardado, ligar, pausar, recomecar, anotar } = useRelogio(chaveDoRelogio('croqui', arte.id)), { preparar, tocar } = useSino();
  const pose = guardado?.pose ?? 60, quantidade = guardado?.quantidade ?? 10, plano = planoDoCroqui(pose, quantidade), agora = poseAtual(plano, segundos), comecou = rodando || segundos > 0, fim = agora.acabou && comecou;
  const tintas: Tinta[] = [{ cor: pigmento(agora.numero - 1), ate: 1 }];
  const passo = fim ? plano.poses + 1 : agora.numero, avisado = useRef(passo);
  useEffect(() => { if (rodando && passo > avisado.current) tocar(fim ? 523 : 880); avisado.current = passo; if (rodando && fim) pausar(); }); // cada pose toca uma vez, e o fim para o relógio
  return <div className="liceu-form">
    <TintaNaFerramenta marco={passo} rodando={rodando} comecou={comecou && !fim} segundos={fim ? plano.totalSegundos : Math.ceil(agora.faltam)} coisa="o croqui" tintas={tintas} fracao={fim ? 1 : 1 - agora.faltam / plano.segundosPorPose} cumprido={fim} viradas={agora.numero}
      legenda={fim ? `${plano.poses === 1 ? 'Pose concluída' : `${plano.poses} poses concluídas`}` : `Pose ${agora.numero} de ${plano.poses} · total ${relogio(plano.totalSegundos)}`}
      aoAlternar={() => { if (rodando) return pausar(); preparar(); if (fim) recomecar(); ligar(); }} />
    {!comecou && <div className="liceu-duas">
      <label className="ds-campo"><span>Tempo de cada pose</span><Seletor rotulo="Tempo de cada pose" value={String(pose)} onChange={valor => anotar({ pose: Number(valor) as PoseDoCroqui })} opcoes={POSES_DO_CROQUI.map(valor => ({ valor: String(valor), rotulo: valor < 60 ? `${valor} s` : `${valor / 60} min` }))} /></label>
      <label className="ds-campo"><span>Poses</span><input inputMode="numeric" value={quantidade || ''} onChange={e => anotar({ quantidade: Math.max(0, Math.min(60, Number(e.target.value) || 0)) })} /></label>
    </div>}
    {comecou && !rodando && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={recomecar}>{fim ? 'Mudar as poses' : 'Zerar'}</button>}
  </div>;
}

const TITULOS = { metronomo: 'Metrônomo', afinador: 'Afinador', cronometro: 'Cronômetro de prática', croqui: 'Croqui rápido' } as const;

/** Uma ferramenta: só monta quando aberta, e abre sozinha se o relógio dela ficou andando. */
function Ferramenta({ qual, arte }: { qual: keyof typeof TITULOS; arte: Arte }) {
  const relogios = useRelogios(), guardado = qual === 'cronometro' ? relogios[chaveDoRelogio('blocos', arte.id)] : qual === 'croqui' ? relogios[chaveDoRelogio('croqui', arte.id)] : undefined;
  const [aberta, setAberta] = useState(guardado?.desde != null);
  return <details open={aberta} onToggle={evento => setAberta(evento.currentTarget.open)}>
    <summary>{TITULOS[qual]}</summary>
    {aberta && (qual === 'metronomo' ? <Metronomo /> : qual === 'afinador' ? <Afinador /> : qual === 'cronometro' ? <Cronometro arte={arte} /> : <Croqui arte={arte} />)}
  </details>;
}

/** As ferramentas que servem ao tipo da arte. Rodam no próprio aparelho e não pagam: só a sessão registrada paga. */
export function Ferramentas({ arte }: { arte: Arte }) {
  return <div className="liceu atelie liceu-form liceu-fios">{ferramentasDoTipo(arte.tipo).map(qual => <Ferramenta key={qual} qual={qual} arte={arte} />)}</div>;
}
