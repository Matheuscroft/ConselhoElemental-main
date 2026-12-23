import { retratoDaFerramenta, retratoDoProduto, type FerramentaId } from '@/lib/espelho/ferramentas';
import './espelho-vivo.css';

/** A ferramenta de um cuidado, ou o frasco de um `produto`, já pronto em imagem. Com `fracao`, um aro de contas mostra quanto do prazo passou. Decorativo. */
export function Retrato({ ferramenta = 'pente', produto, fracao, tamanho }: { ferramenta?: FerramentaId; /** O tipo do produto. */ produto?: string; fracao?: number; tamanho?: 'grande' }) {
  return <span className="ev-retrato" data-tamanho={tamanho} data-cheio={!produto && fracao !== undefined && fracao >= 1 ? '' : undefined} data-produto={produto ? '' : undefined} aria-hidden="true">
    {fracao !== undefined && <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" /><circle cx="32" cy="32" r="30" pathLength={1} strokeDasharray={`${Math.max(.001, fracao)} 1`} /></svg>}
    <img src={produto ? retratoDoProduto(produto) : retratoDaFerramenta(ferramenta)} alt="" width={240} height={240} decoding="async" draggable={false} />
  </span>;
}
