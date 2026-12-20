import { ClipboardCopy } from 'lucide-react';

type Props = { texto: string; impressao: string; aviso: string; aoCopiar: () => void };

/**
 * O resumo para o médico num recibo: a impressora tem a fenda, o papel desliza para fora e o texto
 * continua sendo o mesmo, selecionável. Muda a escolha, imprime outra via.
 */
export function ReciboDoMedico({ texto, impressao, aviso, aoCopiar }: Props) {
  return <div className="enf-recibo">
    <div className="enf-impressora ds-pane" aria-hidden="true">
      <span className="enf-impressora-luz" />
      <span className="enf-impressora-fenda" />
    </div>
    <div className="enf-recibo-saida">
      <div className="enf-recibo-papel" key={impressao}>
        <pre className="enf-resumo" tabIndex={0} aria-label="Resumo para o médico">{texto}</pre>
        <span className="enf-recibo-barras" aria-hidden="true" />
      </div>
    </div>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoCopiar}><ClipboardCopy size={16} aria-hidden="true" />Copiar</button>
    {aviso && <p className="enf-nota" role="status">{aviso}</p>}
  </div>;
}
