import { useContext, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { apagarFotosDoEspelhoDaConta } from '@/lib/espelho/foto';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { temFotos } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';

/**
 * "Apagar tudo do Espelho" (ADR-024, Privacidade), em dois passos. As fotos saem primeiro, pela pasta inteira da conta: se o
 * servidor não confirmar, nada é apagado, para não sobrar arquivo que ninguém mais enxerga.
 */
export function ApagarTudo() {
  const conta = useContext(AccountConnectionContext);
  const [confirmando, setConfirmando] = useState(false), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');

  const apagar = async () => {
    setOcupado(true); setErro('');
    try {
      if (conta) {
        const { client, userId } = await conta.account();
        await apagarFotosDoEspelhoDaConta(client as unknown as ClienteDeArquivos, userId);
      } else if (temFotos(useAppStore.getState().espelhoItens)) {
        throw new Error('Há fotos guardadas na sua conta. Entre nela para apagar tudo.');
      }
      // A folha de ajustes some junto: sem registros, o Espelho volta à primeira abertura.
      useAppStore.getState().apagarTudoDoEspelho();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível apagar. Confira a internet e tente de novo.');
      setOcupado(false);
    }
  };

  return <div className="espelho-apagar">
    {!confirmando ? <button type="button" className="ds-elo" onClick={() => setConfirmando(true)}><Trash2 size={16} aria-hidden="true" />Apagar tudo do Espelho</button> : <>
      <p role="alert"><strong>Apagar tudo do Espelho?</strong> Somem os ajustes, cuidados, rotinas, profissionais, visitas, produtos, peças, looks, diário, desejos e todas as fotos. Não dá para desfazer.</p>
      <p className="liceu-nota">Ficam os pontos já ganhos, o histórico nos Ciclos, os encargos já criados e os gastos lançados no Cofre.</p>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="fantasma" disabled={ocupado} onClick={() => { setConfirmando(false); setErro(''); }}>Manter</button>
        <button type="button" className="ds-botao" data-tipo="secundario" disabled={ocupado} onClick={() => void apagar()}>{ocupado ? 'Apagando…' : 'Apagar de vez'}</button>
      </div>
    </>}
  </div>;
}
