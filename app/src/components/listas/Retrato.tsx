import { COLUNAS_DOS_RETRATOS, RETRATOS, type Retrato as Figura } from '@/lib/listas/retratos';
import type { Querer } from '@/lib/listas/tipos';

/** A figura de um item, recortada da folha de retratos. Decorativa: o nome está sempre ao lado. */
export function Retrato({ qual, apagado }: { qual: Figura; apagado?: boolean }) {
  const i = RETRATOS.indexOf(qual), linhas = Math.ceil(RETRATOS.length / COLUNAS_DOS_RETRATOS);
  return <span className="li-retrato" data-apagado={apagado ? '' : undefined} aria-hidden="true"
    style={{ backgroundPosition: `${(i % COLUNAS_DOS_RETRATOS) / (COLUNAS_DOS_RETRATOS - 1) * 100}% ${Math.floor(i / COLUNAS_DOS_RETRATOS) / (linhas - 1) * 100}%` }} />;
}

/** A estrela de um desejo: a mesma do pote, do tamanho e da cor de quanto se quer. */
export const EstrelaDoQuerer = ({ querer }: { querer: Querer }) => <svg className="li-estrela" data-querer={querer} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path d="M10.7 2.9a1.5 1.5 0 0 1 2.6 0l2.3 4.6 5 .8a1.5 1.5 0 0 1 .8 2.5l-3.6 3.6.8 5a1.5 1.5 0 0 1-2.1 1.6L12 18.7 7.5 21a1.5 1.5 0 0 1-2.1-1.6l.8-5-3.6-3.6a1.5 1.5 0 0 1 .8-2.5l5-.8Z" /></svg>;
