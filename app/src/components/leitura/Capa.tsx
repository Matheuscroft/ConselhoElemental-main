import { useContext, useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { urlDaCapa, type ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { ehFoto } from '@/lib/leitura/livros';

export function Capa({ capa, aoFalhar }: { capa: string | null; aoFalhar?: (endereco: string) => void }) {
  const conta = useContext(AccountConnectionContext);
  const [falhou, setFalhou] = useState('');
  const [foto, setFoto] = useState<{ capa: string; url: string } | null>(null);

  // A foto fica num espaço privado: pede um endereço temporário. Sem internet, fica o desenho do livro.
  useEffect(() => {
    if (!conta || !ehFoto(capa)) return;
    let vale = true;
    conta.account()
      .then(({ client }) => urlDaCapa(client as unknown as ClienteDeArquivos, capa))
      .then(url => { if (vale && url) setFoto({ capa, url }); })
      .catch(() => {});
    return () => { vale = false; };
  }, [capa, conta]);

  const endereco = ehFoto(capa) ? (foto?.capa === capa ? foto.url : null) : capa;
  return <div className="biblioteca-capa">
    {endereco && falhou !== endereco ? <img src={endereco} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => { setFalhou(endereco); aoFalhar?.(endereco); }} /> : <BookOpen size={28} aria-hidden="true" />}
  </div>;
}
