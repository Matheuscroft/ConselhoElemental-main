import { createPortal } from 'react-dom';
import { Copy, Printer, Send } from 'lucide-react';
import { toast } from 'sonner';
import { papelEmTexto, type Papel } from '@/lib/bestiario/papel';

const podeMandar = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

function Conteudo({ papel }: { papel: Papel }) {
  return <>{papel.secoes.map(({ titulo, linhas }, indice) => <section key={indice}><h4>{titulo}</h4><ul>{linhas.map((linha, posicao) => <li key={posicao}>{linha}</li>)}</ul></section>)}</>;
}

/**
 * Um papel do Bestiário pronto para sair: a pessoa lê tudo antes de mandar, copiar ou imprimir. O app não manda nada sozinho. A cópia
 * para a impressora fica escondida na tela e é a única coisa que aparece no papel.
 */
export function PapelParaMandar({ papel }: { papel: Papel }) {
  const copiar = async () => { try { await navigator.clipboard.writeText(papelEmTexto(papel)); toast.success('Texto copiado.'); } catch { toast.error('Não deu para copiar.'); } };
  const mandar = async () => { try { await navigator.share({ title: papel.titulo, text: papelEmTexto(papel) }); } catch (erro) { if (!(erro instanceof DOMException && erro.name === 'AbortError')) toast.error('Não deu para mandar.'); } };
  if (!papel.secoes.length) return <p className="liceu-nota bestiario-quieto">Ainda não há nada anotado para pôr aqui.</p>;
  return <>
    <article className="bestiario-papel" aria-label="Como vai ficar"><header><h3>{papel.titulo}</h3>{papel.apoio && <p>{papel.apoio}</p>}</header><Conteudo papel={papel} /></article>
    <div className="liceu-acoes liceu-acoes-centro">
      {podeMandar() && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => void mandar()}><Send size={16} aria-hidden="true" />Mandar</button>}
      <button type="button" className="ds-botao" data-tipo={podeMandar() ? 'secundario' : 'primario'} onClick={() => void copiar()}><Copy size={16} aria-hidden="true" />Copiar</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Imprimir</button>
    </div>
    {typeof document !== 'undefined' && createPortal(<div className="bestiario-impresso" aria-hidden="true"><h3>{papel.titulo}</h3>{papel.apoio && <p>{papel.apoio}</p>}<Conteudo papel={papel} /></div>, document.body)}
  </>;
}
