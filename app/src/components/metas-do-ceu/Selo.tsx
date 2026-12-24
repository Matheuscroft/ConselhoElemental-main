import { estacaoPeloNome } from '@/components/cycles/ceu/estacao-no-dia';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { JoiaMini } from '@/components/temporal/celestial/JoiaMini';
import { LuaMini } from '@/components/temporal/celestial/LuaMini';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { SIGNOS, elementoDoSigno } from '@/lib/astrologia/zodiaco';
import { temSelo } from '@/lib/metas-do-ceu/ano';
import type { MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { nomeDaEstacao, periodoEm, type TipoDeMeta } from '@/lib/metas-do-ceu/periodos';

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

/** O disco do período: o signo mostra o glifo dele, a estação a joia que a marca na roda do ano, a Lua o disco dela cheio e o ano o número. */
export function DiscoDoPeriodo({ tipo, inicio, hemisferio, grande = false, ganho = false, rotulo }: { readonly tipo: TipoDeMeta; readonly inicio: string; /** O da meta: dá o nome da estação. */ readonly hemisferio?: 'north' | 'south'; readonly grande?: boolean; /** Um selo ganho, em latão cheio. */ readonly ganho?: boolean; /** Sem ele, o disco é só desenho. */ readonly rotulo?: string }) {
  const signo = tipo === 'sign' ? periodoEm('sign', inicio).signo ?? 0 : null, elemento = signo !== null ? elementoDoSigno(signo) : tipo === 'season' ? estacaoPeloNome(nomeDaEstacao(inicio, hemisferio ?? savedHemisphere())).elemento : undefined;
  return (
    <span className="mc-selo" data-tipo={tipo} data-ganho={ganho || undefined} data-grande={grande || undefined} data-element={elemento}
      {...(rotulo ? { role: 'img', 'aria-label': rotulo, title: rotulo } : { 'aria-hidden': true })}>
      {tipo === 'year' ? <span className="mc-selo-ano">{inicio.slice(2, 4)}</span>
        : tipo === 'moon' ? <LuaMini volta={180} />
          : tipo === 'season' && elemento ? <JoiaMini elemento={elemento} /> : <GlifoCeu signo={SIGNOS[signo ?? 0]} size={grande ? 24 : 20} />}
    </span>
  );
}

/** O selo de uma meta cumprida (ADR-015, fase 3). Só visual, calculado do fechamento: some ao reabrir e nunca paga XP nem Prana. */
export function Selo({ meta, grande = false }: { readonly meta: MetaDoCeu; readonly grande?: boolean }) {
  return temSelo(meta) ? <DiscoDoPeriodo tipo={meta.tipo} inicio={meta.inicio} hemisferio={meta.hemisferio} grande={grande} ganho rotulo={nomeDoSelo(meta)} /> : null;
}
