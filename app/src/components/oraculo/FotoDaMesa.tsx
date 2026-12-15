import { useEffect, useId, useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { MENSAGEM_DA_FOTO, apagarFoto, fotosDisponiveis, guardarFoto, lerFoto } from '@/lib/oraculo/foto-da-mesa';

/** A foto da mesa de uma leitura física (ADR-014, fase 4). Fica só neste aparelho. */
export function FotoDaMesa({ leitura }: { leitura: string }) {
  const id = useId(), escolher = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState<{ url: string; largura: number; altura: number } | null>(null);
  const [ocupado, setOcupado] = useState(false), [aviso, setAviso] = useState('');

  const mostrar = (imagem: Blob, largura: number, altura: number) => setFoto(antes => {
    if (antes) URL.revokeObjectURL(antes.url);
    return { url: URL.createObjectURL(imagem), largura, altura };
  });
  useEffect(() => {
    let vivo = true;
    void lerFoto(leitura).then(achada => { if (vivo && achada) mostrar(achada.imagem, achada.largura, achada.altura); });
    return () => { vivo = false; setFoto(antes => { if (antes) URL.revokeObjectURL(antes.url); return null; }); };
  }, [leitura]);

  if (!fotosDisponiveis()) return null;

  const aoEscolher = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setOcupado(true); setAviso('');
    const resultado = await guardarFoto(leitura, arquivo);
    setOcupado(false);
    if (resultado.ok) { mostrar(resultado.foto.imagem, resultado.foto.largura, resultado.foto.altura); setAviso('Foto guardada neste aparelho.'); }
    else setAviso(MENSAGEM_DA_FOTO[resultado.motivo]);
  };
  const tirar = async () => {
    await apagarFoto(leitura);
    setFoto(antes => { if (antes) URL.revokeObjectURL(antes.url); return null; });
    setAviso('Foto apagada.');
  };

  return <section className="orac-foto-mesa" aria-labelledby={`${id}-titulo`}>
    <h3 id={`${id}-titulo`}>Foto da mesa</h3>
    {foto && <img src={foto.url} width={foto.largura} height={foto.altura} alt="Foto da mesa desta leitura" />}
    <p className="orac-nota">A foto fica só neste aparelho: não vai para a sua conta nem para a cópia de segurança, e não aparece em outro aparelho.</p>
    <input ref={escolher} type="file" accept="image/*" hidden onChange={event => { void aoEscolher(event.target.files?.[0]); event.target.value = ''; }} />
    <div className="orac-acoes">
      <button type="button" className="ds-elo" disabled={ocupado} onClick={() => escolher.current?.click()}><Camera size={16} aria-hidden="true" />{ocupado ? 'Guardando…' : foto ? 'Trocar a foto' : 'Guardar uma foto da mesa'}</button>
      {foto && <button type="button" className="ds-elo" disabled={ocupado} onClick={() => void tirar()}><Trash2 size={16} aria-hidden="true" />Apagar a foto</button>}
    </div>
    <p className="orac-nota" role="status">{aviso}</p>
  </section>;
}
