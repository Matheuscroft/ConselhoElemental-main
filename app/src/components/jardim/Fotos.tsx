import { useContext, useEffect, useState } from 'react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { apagarFotosDasPlantas, urlDaFotoDaPlanta } from '@/lib/jardim/foto';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { apagarNotas } from '@/lib/morada/arquivos';

/**
 * Apaga do servidor o que deixou de ser usado: as fotos do diário e as notas fiscais que vieram da Morada, cada uma no seu espaço.
 * Sem internet, o arquivo só sobra (a conta apaga a pasta inteira ao ser excluída).
 */
export function useDescartarDoJardim() {
  const conta = useContext(AccountConnectionContext);
  return (arquivos: readonly string[]) => {
    if (!conta || !arquivos.length) return;
    conta.account().then(({ client }) => {
      const cliente = client as unknown as ClienteDeArquivos;
      return Promise.all([apagarFotosDasPlantas(cliente, arquivos), apagarNotas(cliente, arquivos)]);
    }).catch(() => {});
  };
}

/** Uma foto do diário, aberta por um endereço temporário. */
export function FotoDaPlanta({ foto, alt }: { foto: string; alt: string }) {
  const conta = useContext(AccountConnectionContext), [url, setUrl] = useState<string | null>(null), [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!conta) return;
    let vivo = true;
    conta.account().then(({ client }) => urlDaFotoDaPlanta(client as unknown as ClienteDeArquivos, foto))
      .then(endereco => { if (!vivo) return; if (endereco) setUrl(endereco); else setFalhou(true); })
      .catch(() => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
  }, [conta, foto]);
  if (!conta) return <p className="liceu-nota">Entre na conta para ver a foto.</p>;
  if (falhou) return <p className="liceu-nota">Não foi possível abrir a foto. Confira a internet.</p>;
  return url ? <img className="espelho-foto" src={url} alt={alt} draggable={false} onError={() => setFalhou(true)} /> : <p className="liceu-nota">Abrindo a foto…</p>;
}
