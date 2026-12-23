import { useContext, useState } from 'react';
import { dataCurta } from '@/components/liceu/comum';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import type { Planta } from '@/lib/jardim/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { tipoDaNota, urlDaNota } from '@/lib/morada/arquivos';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** O que a ficha da Morada sabia de uma planta que veio de lá: só leitura, e só o que existir. */
export function DaMorada({ planta }: { planta: Planta }) {
  const conta = useContext(AccountConnectionContext), [erro, setErro] = useState(''), dados = planta.daMorada, ficha = dados?.ficha;
  if (!dados) return null;
  const linha = [dados.marca, dados.modelo, ficha?.compra && `Comprada em ${dataCurta(ficha.compra)}`, ficha?.valor && reais(ficha.valor), ficha?.loja, ficha?.garantiaAte && `Garantia até ${dataCurta(ficha.garantiaAte)}`].filter(Boolean).join(' · ');
  const abrir = async (arquivo: string) => {
    if (!conta) return;
    // A janela abre no toque, antes da espera: depois dela o celular a bloquearia.
    const janela = window.open('', '_blank');
    setErro('');
    try {
      const { client } = await conta.account(), url = await urlDaNota(client as unknown as ClienteDeArquivos, arquivo);
      if (!url) throw new Error('sem endereço');
      if (janela) { janela.opener = null; janela.location.href = url; } else setErro('O navegador bloqueou a janela. Libere e tente de novo.');
    } catch { janela?.close(); setErro('Não foi possível abrir o arquivo. Confira a internet.'); }
  };
  return <div className="jardim-ficha">
    {linha && <p className="liceu-nota">{linha}</p>}
    {ficha?.manual && <p className="liceu-nota"><a className="ds-elo" href={ficha.manual} target="_blank" rel="noopener noreferrer">Manual</a></p>}
    {!!ficha?.notas?.length && <p className="liceu-nota">Nota fiscal: {conta ? ficha.notas.map((arquivo, indice) => <button key={arquivo} type="button" className="ds-elo" onClick={() => void abrir(arquivo)}>{tipoDaNota(arquivo) === 'pdf' ? 'PDF' : 'Foto'} {indice + 1}</button>) : 'entre na sua conta para ver.'}</p>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
