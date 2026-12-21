import './passos-do-guia.css';

/**
 * Cabeçalho de um passo a passo: "Passo X de N" (anunciado) e a barrinha de progresso.
 * Com `aoIr`, cada trecho da barra vira botão e leva ao passo (usado ao editar algo já cadastrado).
 */
export function PassosDoGuia({ titulos, atual, aoIr }: { titulos: readonly string[]; atual: number; aoIr?: (passo: number) => void }) {
  return <>
    <p className="ds-passos-conta" role="status">Passo {atual + 1} de {titulos.length}<span className="sr-only">: {titulos[atual]}</span></p>
    <ol className="ds-passos" data-navegavel={aoIr ? '' : undefined} aria-hidden={aoIr ? undefined : true} aria-label={aoIr ? 'Passos' : undefined}>
      {titulos.map((titulo, i) => <li key={titulo} data-feito={i < atual ? '' : undefined} data-atual={i === atual ? '' : undefined}>
        {aoIr && <button type="button" aria-label={`Ir ao passo ${i + 1}: ${titulo}`} aria-current={i === atual ? 'step' : undefined} onClick={() => aoIr(i)} />}
      </li>)}
    </ol>
  </>;
}
