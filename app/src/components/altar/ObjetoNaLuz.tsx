/** O objeto no meio da cerimônia, que se acende a cada passo. Com foto, é a foto; sem ela ou sem internet, o desenho. */
import { useContext, useEffect, useState, type CSSProperties } from 'react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { urlDaFotoDoObjeto } from '@/lib/altar/foto';
import { desenhoNaMesa } from '@/lib/altar/mesa';
import type { Consagrado } from '@/lib/altar/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';

export type ObjetoDaCerimonia = Pick<Consagrado, 'nome' | 'tipo' | 'foto'>;

export function ObjetoNaLuz({ objeto, luz }: { objeto: ObjetoDaCerimonia; luz: number }) {
  const conta = useContext(AccountConnectionContext), [url, setUrl] = useState<string | null>(null), { foto } = objeto, desenho = desenhoNaMesa(objeto);
  useEffect(() => {
    if (!conta || !foto) return;
    let vivo = true;
    conta.account().then(({ client }) => urlDaFotoDoObjeto(client as unknown as ClienteDeArquivos, foto)).then(achado => { if (vivo) setUrl(achado); }).catch(() => {});
    return () => { vivo = false; };
  }, [conta, foto]);
  return <div className="altar-na-luz" style={{ '--luz': luz } as CSSProperties} aria-hidden="true">
    {foto && url ? <img className="altar-na-luz-foto" src={url} alt="" draggable={false} onError={() => setUrl(null)} /> : desenho ? <img src={desenho} alt="" draggable={false} /> : <span className="altar-sem-desenho">✦</span>}
  </div>;
}
