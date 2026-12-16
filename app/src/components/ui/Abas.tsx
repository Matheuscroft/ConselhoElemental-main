/** Abas de uma página: poucas, curtas, com as setas do teclado. O conteúdo é de quem chama. */
export function Abas<T extends string>({ abas, ativa, aoMudar, rotulo, base }: {
  abas: ReadonlyArray<{ id: T; rotulo: string }>; ativa: T; aoMudar: (id: T) => void; rotulo: string; base: string;
}) {
  return <div role="tablist" aria-label={rotulo} className="abas-pagina" onKeyDown={event => {
    const passo = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!passo) return;
    event.preventDefault();
    const proxima = abas[(abas.findIndex(a => a.id === ativa) + passo + abas.length) % abas.length];
    aoMudar(proxima.id);
    document.getElementById(`${base}-aba-${proxima.id}`)?.focus();
  }}>
    {abas.map(aba => <button key={aba.id} id={`${base}-aba-${aba.id}`} type="button" role="tab" aria-selected={aba.id === ativa} tabIndex={aba.id === ativa ? 0 : -1} onClick={() => aoMudar(aba.id)}>{aba.rotulo}</button>)}
  </div>;
}
