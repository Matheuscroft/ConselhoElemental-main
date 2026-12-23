import { useContext, useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { apagarFotosDoEspelho, enviarFotoDoEspelho, reduzirFotoDoEspelho, urlDaFotoDoEspelho } from '@/lib/espelho/foto';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { MAX_FOTOS } from '@/lib/espelho/tipos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

/** Apaga do servidor fotos que deixaram de ser usadas. Sem internet, o arquivo só sobra (a conta apaga a pasta inteira ao ser excluída). */
export function useDescartarFotosDoEspelho() {
  const conta = useContext(AccountConnectionContext);
  return (fotos: readonly string[]) => {
    if (!conta || !fotos.length) return;
    conta.account().then(({ client }) => apagarFotosDoEspelho(client as unknown as ClienteDeArquivos, fotos)).catch(() => {});
  };
}

/** O endereço temporário de uma foto do espaço privado. */
export function useEnderecoDaFoto(foto: string) {
  const conta = useContext(AccountConnectionContext);
  const [url, setUrl] = useState<string | null>(null), [falhou, setFalhou] = useState(false);
  useEffect(() => {
    let vivo = true;
    if (!conta) return;
    conta.account().then(({ client }) => urlDaFotoDoEspelho(client as unknown as ClienteDeArquivos, foto))
      .then(endereco => { if (!vivo) return; if (endereco) setUrl(endereco); else setFalhou(true); })
      .catch(() => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
  }, [conta, foto]);
  return { semConta: !conta, url, falhou };
}

/** Uma foto do espaço privado, aberta por um endereço temporário. Nunca aparece fora do Espelho. */
export function FotoDoEspelho({ foto, alt }: { foto: string; alt: string }) {
  const { semConta, url, falhou } = useEnderecoDaFoto(foto);
  if (semConta) return <p className="liceu-nota">Entre na conta para ver a foto.</p>;
  if (falhou) return <p className="liceu-nota">Não foi possível abrir a foto. Confira a internet.</p>;
  return url ? <img className="liceu-foto espelho-foto" src={url} alt={alt} /> : <p className="liceu-nota">Abrindo a foto…</p>;
}

/** As fotos de um grupo (referência ou resultado): ver, juntar e tirar. Enviar manda ao servidor na hora; quem guarda a lista é a folha. */
export function CampoDeFotos({ rotulo, fotos, aoMudar, aoEnviar, max = MAX_FOTOS }: {
  max?: number; rotulo: string; fotos: readonly string[]; aoMudar: (fotos: string[]) => void; aoEnviar: (foto: string) => void;
}) {
  const conta = useContext(AccountConnectionContext);
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  const juntar = async (arquivo: File | undefined) => {
    if (!arquivo || !conta) return;
    setOcupado(true); setErro('');
    try {
      const reduzida = await reduzirFotoDoEspelho(arquivo);
      const { client, userId } = await conta.account();
      const enviada = await enviarFotoDoEspelho(client as unknown as ClienteDeArquivos, userId, reduzida);
      aoEnviar(enviada);
      aoMudar([...fotos, enviada]);
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível guardar a foto.'); } finally { setOcupado(false); }
  };
  return <fieldset className="ds-campo espelho-fotos"><legend>{rotulo}</legend>
    {fotos.length > 0 && <ul className="espelho-fotos-lista">{fotos.map((foto, indice) => <li key={foto}>
      <FotoDoEspelho foto={foto} alt={`${rotulo} ${indice + 1}`} />
      <button type="button" className="ds-elo" aria-label={`Tirar ${rotulo.toLowerCase()} ${indice + 1}`} onClick={() => aoMudar(fotos.filter(outra => outra !== foto))}><X size={14} aria-hidden="true" />Tirar</button>
    </li>)}</ul>}
    {!conta ? <small>Para guardar fotos, entre na sua conta.</small>
      : fotos.length >= max ? <small>{max === 1 ? 'Uma foto. Tire esta para trocar.' : `Até ${max} fotos.`}</small>
        : <label className="ds-elo liceu-arquivo"><Camera size={16} aria-hidden="true" />{ocupado ? 'Enviando…' : 'Juntar foto'}
          <input type="file" accept="image/*" className="sr-only" disabled={ocupado} aria-label={`Juntar foto: ${rotulo}`}
            onChange={e => { const arquivo = e.target.files?.[0]; e.target.value = ''; void juntar(arquivo); }} /></label>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </fieldset>;
}
