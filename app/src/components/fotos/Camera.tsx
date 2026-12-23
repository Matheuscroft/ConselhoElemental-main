/**
 * A câmera das fotos para comparar (Espelho, Boca e Jardim): uma moldura, a foto anterior por cima, bem clara, e a escolha de uma foto do
 * aparelho. Não sabe onde a foto é guardada: quem usa recebe a imagem pronta em `aoGuardar`.
 */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { ImagePlus, Layers2, SwitchCamera } from 'lucide-react';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { SEM_AJUSTE, ZOOM_MAXIMO, arrastar, recortar, type Encaixe } from '@/lib/fotos/encaixe';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import '@/components/espelho/espelho-vivo.css';
import '@/components/espelho/fotos.css';

export interface Moldura { cx: number; cy: number; rx: number; ry: number }
interface Tirada { blob: Blob; url: string; doAparelho: boolean }

const SETAS: Record<string, readonly [number, number]> = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] };
const LADO_DO_ENCAIXE = 1600;

/** `ajustar`: depois da foto, dá para aproximar, arrastar e dizer o dia de uma foto antiga. `deTras`: começa pela câmera de trás. */
export function Camera({ quadro, moldura, anterior, ajustar, deTras, aoGuardar }: {
  quadro: { largura: number; altura: number }; moldura: Moldura; anterior?: ReactNode; ajustar?: boolean; deTras?: boolean; aoGuardar: (foto: Blob, dia: string) => Promise<void>;
}) {
  const proporcao = quadro.largura / quadro.altura, hoje = dailyDateKey(new Date());
  const video = useRef<HTMLVideoElement>(null), foto = useRef<HTMLImageElement>(null), viva = useRef(true), dedo = useRef<{ x: number; y: number } | null>(null);
  const [frente, setFrente] = useState(!deTras), [sombra, setSombra] = useState(true);
  const [pronta, setPronta] = useState(false), [falhaDaCamera, setFalhaDaCamera] = useState('');
  const semCamera = !navigator.mediaDevices?.getUserMedia ? 'Este navegador não abre a câmera aqui. Escolha uma foto do aparelho.' : falhaDaCamera;
  // A câmera fecha ao fotografar e ao virar; o botão volta a esperar a imagem.
  const religar = () => { setPronta(false); setFalhaDaCamera(''); };
  const [tirada, setTirada] = useState<Tirada | null>(null), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  const [tamanho, setTamanho] = useState<{ largura: number; altura: number } | null>(null), [encaixe, setEncaixe] = useState<Encaixe>(SEM_AJUSTE), [dia, setDia] = useState(hoje);

  useEffect(() => { viva.current = true; return () => { viva.current = false; }; }, []);
  useEffect(() => () => { if (tirada) URL.revokeObjectURL(tirada.url); }, [tirada]);
  useEffect(() => {
    if (tirada) return;
    let fluxo: MediaStream | null = null, cancelado = false;
    const pedido = navigator.mediaDevices?.getUserMedia?.({ video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 1440 }, height: { ideal: 1920 } }, audio: false });
    if (!pedido) return;
    pedido.then(async recebido => {
      if (cancelado) { recebido.getTracks().forEach(faixa => faixa.stop()); return; }
      fluxo = recebido;
      if (video.current) { video.current.srcObject = recebido; await video.current.play().catch(() => {}); setPronta(true); }
    }).catch(() => { if (!cancelado) setFalhaDaCamera('A câmera não abriu. Confira a permissão ou escolha uma foto do aparelho.'); });
    return () => { cancelado = true; fluxo?.getTracks().forEach(faixa => faixa.stop()); };
  }, [frente, tirada]);

  const mostrar = (blob: Blob, doAparelho: boolean) => { setTamanho(null); setEncaixe(SEM_AJUSTE); setDia(hoje); setErro(''); setTirada({ blob, url: URL.createObjectURL(blob), doAparelho }); };
  const desenhar = (origem: CanvasImageSource, largura: number, altura: number, como: Encaixe, lado: number, aoFim: (blob: Blob | null) => void) => {
    const r = recortar(largura, altura, proporcao, como), tela = document.createElement('canvas');
    tela.width = Math.round(Math.min(lado, r.largura)); tela.height = Math.round(tela.width / proporcao);
    tela.getContext('2d')?.drawImage(origem, r.x, r.y, r.largura, r.altura, 0, 0, tela.width, tela.height);
    tela.toBlob(aoFim, 'image/jpeg', .92);
  };
  /** Guarda o mesmo recorte que a tela mostra, sem espelhar. */
  const fotografar = () => {
    const origem = video.current;
    if (origem?.videoWidth) desenhar(origem, origem.videoWidth, origem.videoHeight, SEM_AJUSTE, Infinity, blob => { if (blob && viva.current) mostrar(blob, false); });
  };
  const encaixada = () => new Promise<Blob>((resolver, recusar) => {
    if (!foto.current || !tamanho) return recusar(new Error('Não consegui ler essa imagem. Tente outra foto.'));
    desenhar(foto.current, tamanho.largura, tamanho.altura, encaixe, LADO_DO_ENCAIXE, blob => blob ? resolver(blob) : recusar(new Error('Não consegui ler essa imagem. Tente outra foto.')));
  });
  const guardar = async () => {
    if (!tirada || ocupado) return;
    if (!dia) return setErro('Escolha o dia da foto.');
    setOcupado(true); setErro('');
    try { await aoGuardar(ajustar ? await encaixada() : tirada.blob, dia); }
    catch (falha) { if (viva.current) { setErro(falha instanceof Error ? falha.message : 'Não foi possível guardar a foto.'); setOcupado(false); } }
  };

  const mexer = (dx: number, dy: number) => { if (tamanho) setEncaixe(atual => arrastar(tamanho.largura, tamanho.altura, proporcao, atual, dx, dy)); };
  const pegar = (e: PointerEvent<HTMLDivElement>) => { dedo.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const levar = (e: PointerEvent<HTMLDivElement>) => {
    if (!dedo.current) return;
    const caixa = e.currentTarget.getBoundingClientRect();
    mexer((e.clientX - dedo.current.x) / caixa.width, (e.clientY - dedo.current.y) / caixa.height);
    dedo.current = { x: e.clientX, y: e.clientY };
  };
  const largar = () => { dedo.current = null; };
  const teclar = (e: KeyboardEvent) => { const seta = SETAS[e.key]; if (seta) { e.preventDefault(); mexer(...seta); } };
  const mexendo = Boolean(ajustar && tirada), r = tamanho && recortar(tamanho.largura, tamanho.altura, proporcao, encaixe);
  const lugar: CSSProperties | undefined = mexendo && tamanho && r ? {
    inlineSize: `${tamanho.largura / r.largura * 100}%`, blockSize: `${tamanho.altura / r.altura * 100}%`, left: `${-r.x / r.largura * 100}%`, right: 'auto', top: `${-r.y / r.altura * 100}%`, bottom: 'auto',
  } : undefined;
  const { cx, cy, rx, ry } = moldura, { largura: L, altura: A } = quadro;
  const guia = <>
    {sombra && anterior && <div className="espelho-sombra" aria-hidden="true">{anterior}</div>}
    <svg viewBox={`0 0 ${L} ${A}`} aria-hidden="true"><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /><path d={`M${L / 2} 8v18M${L / 2} ${A - 26}v18M8 ${A / 2}h18M${L - 26} ${A / 2}h18`} /></svg>
  </>;
  const botaoDaSombra = anterior ? <button type="button" className="ft-lado" aria-pressed={sombra} onClick={() => setSombra(!sombra)}><Layers2 size={22} aria-hidden="true" />A anterior</button> : <span />;

  return <>
    <div className="ft-moldura ft-camera"><div className="espelho-camera" data-espelhada={!tirada && frente ? '' : undefined} data-mexendo={mexendo || undefined}
      {...(mexendo ? { role: 'group', tabIndex: 0, 'aria-label': 'Encaixe da foto: arraste ou use as setas', onPointerDown: pegar, onPointerMove: levar, onPointerUp: largar, onPointerCancel: largar, onKeyDown: teclar } : {})}>
      {tirada ? <><img ref={foto} src={tirada.url} alt={tirada.doAparelho ? 'A foto escolhida' : 'A foto que acabou de tirar'} style={lugar} draggable={false}
        onLoad={e => setTamanho({ largura: e.currentTarget.naturalWidth, altura: e.currentTarget.naturalHeight })} onError={() => setErro('Não consegui ler essa imagem. Tente outra foto.')} />{mexendo && guia}</> : <>
        <video ref={video} playsInline muted aria-label="Imagem da câmera" />{guia}
      </>}
    </div></div>
    {semCamera && !tirada && <p className="liceu-nota ev-centro" role="status">{semCamera}</p>}
    {mexendo && <>
      <p className="liceu-nota ev-centro">Aproxime e arraste até encaixar na moldura.</p>
      <div className="ft-ajuste"><label className="ds-campo"><span>Aproximar</span><input type="range" min={1} max={ZOOM_MAXIMO} step={.05} value={encaixe.zoom} aria-valuetext={`${encaixe.zoom.toFixed(1).replace('.', ',')} vezes`} onChange={e => { const zoom = Number(e.target.value); setEncaixe(atual => ({ ...atual, zoom })); }} /></label>{botaoDaSombra}</div>
      {tirada?.doAparelho && <label className="ds-campo"><span>Dia da foto</span><CampoDeData rotulo="Dia da foto" required max={hoje} value={dia} onChange={valor => { setDia(valor); setErro(''); }} /><small>Se a foto é antiga, mude o dia.</small></label>}
    </>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {tirada ? <div className="ev-ficha-acoes">
      <button type="button" className="ds-botao" data-tipo="fantasma" disabled={ocupado} onClick={() => { religar(); setTirada(null); setErro(''); }}>{ajustar && tirada.doAparelho ? 'Escolher outra' : 'Tirar de novo'}</button>
      <button type="button" className="ds-botao" data-tipo="primario" disabled={ocupado || (ajustar && !tamanho)} onClick={() => void guardar()}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
    </div> : <>
      {!semCamera && <div className="ft-disparo">
        <button type="button" className="ft-lado" onClick={() => { religar(); setFrente(!frente); }}><SwitchCamera size={22} aria-hidden="true" />{frente ? 'De trás' : 'Da frente'}</button>
        <button type="button" className="ft-botao" aria-label="Fotografar" disabled={!pronta} onClick={fotografar}><i /></button>
        {botaoDaSombra}
      </div>}
      <label className="ds-elo liceu-arquivo ft-arquivo"><ImagePlus size={16} aria-hidden="true" />Escolher do aparelho
        <input type="file" accept="image/*" className="sr-only" aria-label="Escolher uma foto do aparelho"
          onChange={evento => { const arquivo = evento.target.files?.[0]; evento.target.value = ''; if (arquivo) mostrar(arquivo, true); }} /></label>
    </>}
  </>;
}
