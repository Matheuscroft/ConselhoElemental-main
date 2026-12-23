import type { CSSProperties } from 'react';
import { retratoDaFerramenta, type FerramentaId } from '@/lib/espelho/ferramentas';
import { Mini } from './Mini';

/**
 * O espelho de mão, fotografado do 3D do módulo: a moldura apagada, a mesma com as contas acesas (recortada conforme o prazo corre)
 * e, no vidro, a ferramenta do cuidado sob a névoa. Sem WebGL no painel.
 */
export function MiniEspelho({ ferramenta, fracao }: { ferramenta: FerramentaId; fracao: number }) {
  return <Mini nome="espelho" className="mi-espelho"><span className="me-corpo" style={{ '--fracao': Math.min(1, Math.max(0, fracao)) } as CSSProperties}>
    <span className="me-vidro"><img src={retratoDaFerramenta(ferramenta)} alt="" loading="lazy" decoding="async" /><i /></span>
    <img src="/painel/espelho.webp" alt="" width={302} height={477} loading="lazy" decoding="async" />
    <img className="me-luz" src="/painel/espelho-luz.webp" alt="" width={302} height={477} loading="lazy" decoding="async" />
  </span></Mini>;
}
