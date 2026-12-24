/** A foto de um objeto consagrado (ADR-031, fase 3), no espaço privado da conta. Sem conta ou sem internet, a ficha funciona igual. */
import { useContext, useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { enviarFotoDoObjeto, reduzirFotoDoObjeto, urlDaFotoDoObjeto } from '@/lib/altar/foto';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';

export function FotoDoObjeto({ foto, alt }: { foto: string; alt: string }) {
  const conta = useContext(AccountConnectionContext), [achado, setAchado] = useState<{ foto: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!conta) return;
    let vivo = true;
    conta.account().then(({ client }) => urlDaFotoDoObjeto(client as unknown as ClienteDeArquivos, foto))
      .then(url => { if (vivo) setAchado({ foto, url }); }).catch(() => { if (vivo) setAchado({ foto, url: null }); });
    return () => { vivo = false; };
  }, [conta, foto]);
  const daVez = achado?.foto === foto ? achado : null;
  if (!conta) return <p className="liceu-nota">Entre na conta para ver a foto.</p>;
  if (daVez && !daVez.url) return <p className="liceu-nota">Não foi possível abrir a foto. Confira a internet.</p>;
  return daVez?.url ? <img className="altar-foto" src={daVez.url} alt={alt} draggable={false} onError={() => setAchado({ foto, url: null })} /> : <p className="liceu-nota">Abrindo a foto…</p>;
}

/** Escolher ou tirar a foto no formulário. Quem chama apaga do espaço privado a que não for usada. */
export function CampoDaFoto({ foto, nome, aoEnviar, aoTirar }: { foto?: string; nome: string; aoEnviar: (foto: string) => void; aoTirar: () => void }) {
  const conta = useContext(AccountConnectionContext), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  const enviar = async (arquivo: File | undefined) => {
    if (!arquivo || !conta) return;
    setOcupado(true); setErro('');
    try {
      const reduzida = await reduzirFotoDoObjeto(arquivo), { client, userId } = await conta.account();
      aoEnviar(await enviarFotoDoObjeto(client as unknown as ClienteDeArquivos, userId, reduzida));
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível guardar a foto.'); } finally { setOcupado(false); }
  };
  return <div className="ds-campo"><span>Foto (opcional)</span>
    {foto && <FotoDoObjeto foto={foto} alt={nome || 'Objeto'} />}
    {conta ? <div className="altar-botoes">
      <label className="ds-botao liceu-arquivo" data-tipo="secundario" aria-disabled={ocupado || undefined}><Camera size={16} aria-hidden="true" />{ocupado ? 'Enviando…' : foto ? 'Trocar foto' : 'Juntar foto'}
        <input type="file" accept="image/*" className="sr-only" disabled={ocupado} onChange={evento => { const arquivo = evento.target.files?.[0]; evento.target.value = ''; void enviar(arquivo); }} /></label>
      {foto && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoTirar}><X size={16} aria-hidden="true" />Tirar</button>}
    </div> : <small>Para guardar fotos, entre na sua conta.</small>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
