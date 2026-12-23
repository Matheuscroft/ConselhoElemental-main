/** As setas de um palco em fila: a da ponta some. */
export function Setas({ escolhido, ultimo, antes, depois, aoEscolher }: { escolhido: number; ultimo: number; antes: string; depois: string; aoEscolher: (qual: number) => void }) {
  return <>
    {escolhido > 0 && <button type="button" className="ev-seta" data-lado="antes" aria-label={antes} onClick={() => aoEscolher(escolhido - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg></button>}
    {escolhido < ultimo && <button type="button" className="ev-seta" data-lado="depois" aria-label={depois} onClick={() => aoEscolher(escolhido + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg></button>}
  </>;
}
