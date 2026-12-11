import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { SIGNOS, elementoDoSigno } from '@/lib/astrologia/zodiaco';
import { temSelo } from '@/lib/metas-do-ceu/ano';
import type { MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { nomeDaEstacao, periodoEm } from '@/lib/metas-do-ceu/periodos';

/** O nome do selo: "Selo de Capricórnio", "Selo do Verão", "Selo da Lua de 8 de dezembro", "Selo de 2027". */
export function nomeDoSelo(meta: MetaDoCeu): string {
  if (meta.tipo === 'year') return `Selo de ${meta.inicio.slice(0, 4)}`;
  if (meta.tipo === 'season') return `Selo do ${nomeDaEstacao(meta.inicio, meta.hemisferio ?? 'south')}`.replace('do Primavera', 'da Primavera');
  if (meta.tipo === 'moon') {
    const [, mes, dia] = meta.inicio.split('-').map(Number);
    return `Selo da Lua de ${dia} de ${new Date(2000, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long' })}`;
  }
  return `Selo de ${SIGNOS[periodoEm('sign', meta.inicio).signo ?? 0]}`;
}

/**
 * O selo de uma meta cumprida (ADR-015, fase 3). Só visual, calculado do fechamento: some ao reabrir e nunca paga XP
 * nem Prana. O signo mostra o seu glifo, a estação o do signo que a abre, a Lua o disco cheio e o ano o número.
 */
export function Selo({ meta, grande = false }: { readonly meta: MetaDoCeu; readonly grande?: boolean }) {
  if (!temSelo(meta)) return null;
  const signo = meta.tipo === 'sign' || meta.tipo === 'season' ? periodoEm('sign', meta.inicio).signo ?? 0 : null;
  return (
    <span className="mc-selo" data-tipo={meta.tipo} data-grande={grande || undefined} data-element={signo === null ? undefined : elementoDoSigno(signo)}
      role="img" aria-label={nomeDoSelo(meta)} title={nomeDoSelo(meta)}>
      {meta.tipo === 'year' ? <span className="mc-selo-ano">{meta.inicio.slice(2, 4)}</span>
        : meta.tipo === 'moon' ? <GlifoCeu fase="cheia" size={grande ? 24 : 20} />
          : <GlifoCeu signo={SIGNOS[signo ?? 0]} size={grande ? 24 : 20} />}
    </span>
  );
}
