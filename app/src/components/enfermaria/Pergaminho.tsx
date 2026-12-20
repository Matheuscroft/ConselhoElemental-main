import { useId, useState } from 'react';
import { Paperclip, Pill } from 'lucide-react';

type Props = {
  titulo: string;
  quando: string;
  validade?: { texto: string; vencida: boolean } | null;
  nomes: string[];
  anotacao?: string;
  arquivos: number;
  aoAbrir: () => void;
};

/**
 * A receita como um pergaminho enrolado: rolos nas pontas, papel de fibras, e o toque o desenrola.
 * Só mostra o que a receita já guarda; "Abrir" leva ao mesmo lugar de sempre.
 */
export function Pergaminho({ titulo, quando, validade, nomes, anotacao, arquivos, aoAbrir }: Props) {
  const [aberto, setAberto] = useState(false), corpo = useId();
  return <li className="enf-pergaminho" data-aberto={aberto || undefined}>
    <button type="button" className="enf-perg-cabeca" aria-expanded={aberto} aria-controls={corpo} onClick={() => setAberto(!aberto)}>
      <span className="enf-rolo" data-lado="cima" aria-hidden="true" />
      <span className="enf-perg-faixa">
        <span className="enf-perg-selo" aria-hidden="true"><Pill size={16} /></span>
        <span className="enf-perg-titulo"><strong>{titulo}</strong>{validade && <small>{validade.texto}</small>}</span>
        <em>{quando}{arquivos > 0 && <Paperclip size={12} aria-label="com arquivo" />}</em>
      </span>
    </button>
    <div className="enf-perg-vao" id={corpo}>
      <div className="enf-perg-miolo">
        <div className="enf-perg-papel">
          <dl className="enf-perg-dados">
            <div><dt>Dia</dt><dd>{quando}</dd></div>
            {validade && <div data-vencida={validade.vencida || undefined}><dt>Validade</dt><dd>{validade.texto}</dd></div>}
          </dl>
          {nomes.length > 0 ? <ul className="enf-perg-itens" aria-label="Itens ligados">{nomes.map(nome => <li key={nome}><Pill size={14} aria-hidden="true" />{nome}</li>)}</ul>
            : <p className="enf-perg-vazio">Sem itens ligados</p>}
          {anotacao && <p className="enf-perg-nota">{anotacao}</p>}
          <button type="button" className="enf-perg-abrir" onClick={aoAbrir}>Abrir receita</button>
        </div>
      </div>
    </div>
    <span className="enf-rolo" data-lado="baixo" aria-hidden="true" />
  </li>;
}
