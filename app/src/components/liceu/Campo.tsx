import { useId, type ReactNode } from 'react';

export interface Falha { campo: string; mensagem: string }
type Marca = { 'aria-invalid'?: true; 'aria-describedby'?: string };

/** Um campo com o erro logo abaixo dele. */
export function Campo({ nome, falha, children }: { nome: string; falha: Falha | null; children: (marca: Marca) => ReactNode }) {
  const id = useId(), aqui = falha?.campo === nome ? falha : null;
  return <div className="liceu-comerro" data-campo={nome}>
    {children(aqui ? { 'aria-invalid': true, 'aria-describedby': id } : {})}
    {aqui && <p id={id} className="liceu-erro" role="alert">{aqui.mensagem}</p>}
  </div>;
}
