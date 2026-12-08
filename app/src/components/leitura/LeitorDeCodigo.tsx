import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { lerIsbn } from '@/lib/leitura/livros';

/** O leitor do próprio navegador (Chrome do Android). No iPhone não existe: entra a biblioteca. */
type Detector = { detect(fonte: HTMLVideoElement | ImageBitmap): Promise<{ rawValue: string }[]> };
type ComDetector = { BarcodeDetector?: { new (opcoes: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> } };
/** Foco e zoom não estão nos tipos do navegador. */
type Ajustes = { focusMode?: string[]; zoom?: { min: number; max: number } };

const SEM_CAMERA = 'Não consegui abrir a câmera. Libere o acesso no navegador, tire uma foto do código ou digite o ISBN.';

/** Só o EAN-13 que é ISBN (978 ou 979) vale: o código de preço ao lado é ignorado. */
const isbnDe = (texto: string) => {
  const isbn = lerIsbn(texto);
  return isbn && isbn.length === 13 ? isbn : null;
};

async function detectorNativo(): Promise<Detector | null> {
  const Nativo = (window as unknown as ComDetector).BarcodeDetector;
  return Nativo && (await Nativo.getSupportedFormats()).includes('ean_13') ? new Nativo({ formats: ['ean_13'] }) : null;
}

async function leitorDaBiblioteca() {
  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
  return new BrowserMultiFormatReader(new Map<number, unknown>([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]], [DecodeHintType.TRY_HARDER, true]]));
}

/** O ISBN numa foto do código, tirada pela câmera do próprio aparelho (que foca bem de perto). */
export async function isbnNaFoto(arquivo: Blob): Promise<string | null> {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  try {
    const nativo = await detectorNativo();
    if (nativo) {
      const achado = (await nativo.detect(imagem)).map(codigo => isbnDe(codigo.rawValue)).find(Boolean);
      if (achado) return achado;
    }
    const leitor = await leitorDaBiblioteca();
    // A foto inteira é grande demais para a biblioteca: tenta em dois tamanhos.
    for (const lado of [1600, 1000]) {
      const escala = Math.min(1, lado / Math.max(imagem.width, imagem.height));
      const tela = document.createElement('canvas');
      tela.width = Math.max(1, Math.round(imagem.width * escala));
      tela.height = Math.max(1, Math.round(imagem.height * escala));
      tela.getContext('2d')?.drawImage(imagem, 0, 0, tela.width, tela.height);
      try { const isbn = isbnDe(leitor.decodeFromCanvas(tela).getText()); if (isbn) return isbn; }
      catch { /* nada nesse tamanho */ }
    }
    return null;
  } finally { imagem.close(); }
}

/**
 * Lê o código de barras da contracapa e devolve o ISBN: ao vivo pela câmera ou por uma foto. A imagem
 * não sai do aparelho.
 */
export function LeitorDeCodigo({ aoLer, aoFechar }: { aoLer: (isbn: string) => void; aoFechar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  // A câmera abre uma vez; a resposta usa sempre a função mais nova do formulário.
  const aoLerAtual = useRef(aoLer);
  useEffect(() => { aoLerAtual.current = aoLer; });

  useEffect(() => {
    let fechado = false;
    let parar = () => {};
    const achar = (texto: string) => {
      const isbn = isbnDe(texto);
      if (!isbn || fechado) return;
      fechado = true;
      parar();
      navigator.vibrate?.(40);
      aoLerAtual.current(isbn);
    };

    void (async () => {
      // Imagem grande: dá para ler o código segurando o livro mais longe, onde a lente consegue focar.
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      const soltar = () => stream.getTracks().forEach(track => track.stop());
      const alvo = video.current;
      if (fechado || !alvo) { soltar(); return; }
      parar = soltar;

      // Foco contínuo e um pouco de zoom, onde o aparelho deixa; onde não deixa, nada muda.
      const trilha = stream.getVideoTracks()[0];
      const pode = (trilha?.getCapabilities?.() ?? {}) as Ajustes;
      const ajustes = [
        ...(pode.focusMode?.includes('continuous') ? [{ focusMode: 'continuous' }] : []),
        ...(pode.zoom ? [{ zoom: Math.min(pode.zoom.max, Math.max(pode.zoom.min, 2)) }] : []),
      ];
      if (ajustes.length) await trilha.applyConstraints({ advanced: ajustes as MediaTrackConstraintSet[] }).catch(() => {});

      const detector = await detectorNativo();
      if (detector) {
        alvo.srcObject = stream;
        await alvo.play();
        let timer = 0;
        parar = () => { window.clearTimeout(timer); soltar(); };
        const olhar = async () => {
          const codigos = await detector.detect(alvo).catch(() => []);
          codigos.forEach(codigo => achar(codigo.rawValue));
          if (!fechado) timer = window.setTimeout(olhar, 200);
        };
        if (fechado) parar(); else void olhar();
        return;
      }

      const leitor = await leitorDaBiblioteca();
      const controles = await leitor.decodeFromStream(stream, alvo, resultado => { if (resultado) achar(resultado.getText()); });
      parar = () => { controles.stop(); soltar(); };
      if (fechado) parar();
    })().catch(() => { parar(); if (!fechado) setErro(SEM_CAMERA); });

    return () => { fechado = true; parar(); };
  }, []);

  const lerFoto = async (foto: File | undefined) => {
    if (!foto) return;
    setAviso('Lendo a foto…');
    const isbn = await isbnNaFoto(foto).catch(() => null);
    if (isbn) aoLerAtual.current(isbn);
    else setAviso('Não achei o código na foto. Enquadre só as barras, com boa luz, ou digite o ISBN.');
  };

  return <div className="biblioteca-leitor">
    {erro ? <p className="biblioteca-erro" role="alert">{erro}</p> : <>
      <video ref={video} muted playsInline aria-label="Imagem da câmera" />
      <p className="biblioteca-nota">Aponte para o código de barras. Se ficar embaçado, afaste um pouco o livro ou tire uma foto do código.</p>
    </>}
    <p className="biblioteca-mensagem" role="status">{aviso}</p>
    <div className="biblioteca-acoes">
      <button type="button" className="ds-elo" onClick={() => arquivo.current?.click()}><Camera size={16} aria-hidden="true" />Tirar foto do código</button>
      <button type="button" className="ds-elo" onClick={aoFechar}>Fechar câmera</button>
    </div>
    <input ref={arquivo} type="file" accept="image/*" capture="environment" hidden onChange={event => { void lerFoto(event.target.files?.[0]); event.target.value = ''; }} />
  </div>;
}
