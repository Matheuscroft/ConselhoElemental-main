import { useEffect, useRef, useState } from 'react';
import { lerIsbn } from '@/lib/leitura/livros';

/** O leitor do próprio navegador (Chrome do Android). No iPhone não existe: entra a biblioteca. */
type Detector = { detect(fonte: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type ComDetector = { BarcodeDetector?: { new (opcoes: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> } };

const SEM_CAMERA = 'Não consegui abrir a câmera. Libere o acesso no navegador ou digite o número do ISBN.';

/**
 * Lê o código de barras da contracapa pela câmera e devolve o ISBN. Só o EAN-13 que é ISBN (978 ou 979)
 * vale: o código de preço ao lado é ignorado. A imagem não sai do aparelho.
 */
export function LeitorDeCodigo({ aoLer, aoFechar }: { aoLer: (isbn: string) => void; aoFechar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [erro, setErro] = useState('');
  // A câmera abre uma vez; a resposta usa sempre a função mais nova do formulário.
  const aoLerAtual = useRef(aoLer);
  useEffect(() => { aoLerAtual.current = aoLer; });

  useEffect(() => {
    let fechado = false;
    let parar = () => {};
    const achar = (texto: string) => {
      const isbn = lerIsbn(texto);
      if (!isbn || isbn.length !== 13 || fechado) return;
      fechado = true;
      parar();
      navigator.vibrate?.(40);
      aoLerAtual.current(isbn);
    };

    void (async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const soltar = () => stream.getTracks().forEach(track => track.stop());
      const alvo = video.current;
      if (fechado || !alvo) { soltar(); return; }
      parar = soltar;

      const Nativo = (window as unknown as ComDetector).BarcodeDetector;
      if (Nativo && (await Nativo.getSupportedFormats()).includes('ean_13')) {
        const detector = new Nativo({ formats: ['ean_13'] });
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

      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
      const leitor = new BrowserMultiFormatReader(new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]]]));
      const controles = await leitor.decodeFromStream(stream, alvo, resultado => { if (resultado) achar(resultado.getText()); });
      parar = () => { controles.stop(); soltar(); };
      if (fechado) parar();
    })().catch(() => { parar(); if (!fechado) setErro(SEM_CAMERA); });

    return () => { fechado = true; parar(); };
  }, []);

  return <div className="biblioteca-leitor">
    {erro ? <p className="biblioteca-erro" role="alert">{erro}</p> : <>
      <video ref={video} muted playsInline aria-label="Imagem da câmera" />
      <p className="biblioteca-nota" role="status">Aponte para o código de barras da contracapa.</p>
    </>}
    <button type="button" className="ds-elo" onClick={aoFechar}>Fechar câmera</button>
  </div>;
}
