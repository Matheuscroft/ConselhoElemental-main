import { retratoDaFerramenta, type FerramentaId } from '@/lib/espelho/ferramentas';
import './espelho-vivo.css';

/** A ferramenta de um cuidado, já pronta em imagem. Com `fracao`, um aro de contas mostra quanto do prazo passou. Decorativo. */
export function Retrato({ ferramenta, fracao, tamanho }: { ferramenta: FerramentaId; fracao?: number; tamanho?: 'grande' }) {
  return <span className="ev-retrato" data-tamanho={tamanho} data-cheio={fracao !== undefined && fracao >= 1 ? '' : undefined} aria-hidden="true">
    {fracao !== undefined && <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" /><circle cx="32" cy="32" r="30" pathLength={1} strokeDasharray={`${Math.max(.001, fracao)} 1`} /></svg>}
    <img src={retratoDaFerramenta(ferramenta)} alt="" width={240} height={240} decoding="async" draggable={false} />
  </span>;
}
