import { useContext } from 'react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { apagarFotosDosObjetos } from '@/lib/altar/foto';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';

/** Apaga do espaço privado o que deixou de ser usado. Sem internet, o arquivo só sobra (a conta apaga a pasta inteira ao ser excluída). */
export function useDescartarFotosDosObjetos() {
  const conta = useContext(AccountConnectionContext);
  return (arquivos: readonly string[]) => {
    if (!conta || !arquivos.length) return;
    conta.account().then(({ client }) => apagarFotosDosObjetos(client as unknown as ClienteDeArquivos, arquivos)).catch(() => {});
  };
}
