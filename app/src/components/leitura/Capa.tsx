import { useContext, useEffect, useState } from 'react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { urlDaCapa, type ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { ehFoto } from '@/lib/leitura/livros';

/** Sem capa, o livro ganha uma de couro com o título, num dos quatro tons, sempre o mesmo para o mesmo título. */
const tomDe = (texto: string) => [...texto].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) % 4, 0);

export function Capa({ capa, titulo, autor, aoFalhar }: { capa: string | null; titulo?: string; autor?: string; aoFalhar?: (endereco: string) => void }) {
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
  const imagem = endereco && falhou !== endereco;
  return <div className="biblioteca-capa" data-tom={tomDe(titulo ?? '')} data-sem-imagem={imagem ? undefined : ''}>
    {imagem
      ? <img src={endereco} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => { setFalhou(endereco); aoFalhar?.(endereco); }} />
      : <span className="biblioteca-capa-couro" aria-hidden="true"><b>{titulo || 'Livro'}</b>{autor && <i>{autor}</i>}</span>}
  </div>;
}
