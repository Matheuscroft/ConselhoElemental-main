import type { CSSProperties, ReactNode } from 'react';
import { corDoGrupo, type FaseDoAr, type GrupoDoSopro, type PortaDoSopro } from '@/lib/sopro/praticas';

/** Os traços do Sopro (rascunho; o desenho final passa por Fábio). As linhas pegam a cor de `--cor`. */
const ARCOS: Readonly<Record<PortaDoSopro, ReactNode>> = {
  respirar: <><g strokeWidth="2"><path d="M14 58c14-12 26 10 42-2s8-26-3-24-8 15 2 14"/><path d="M10 76c20-12 34 10 58-3s14-31 0-30-10 18 1 17"/><path d="M20 94c16-9 28 7 48-2"/></g></>,
  ouvir: <><g strokeWidth="2"><circle cx="50" cy="66" r="7"/><path d="M34 52a21 21 0 0 0 0 28M66 52a21 21 0 0 1 0 28"/><path d="M24 43a34 34 0 0 0 0 46M76 43a34 34 0 0 1 0 46" opacity=".65"/><path d="M14 35a47 47 0 0 0 0 62M86 35a47 47 0 0 1 0 62" opacity=".35"/></g></>,
  meditar: <><g strokeWidth="2"><circle cx="50" cy="44" r="8"/><path d="M50 54c-12 1-16 12-18 26M50 54c12 1 16 12 18 26M24 94c0-10 12-13 26-13s26 3 26 13c-14 5-38 5-52 0zM32 80l12 7M68 80l-12 7"/><path d="M50 26v-6M66 31l4-5M34 31l-4-5" opacity=".6"/></g></>,
  imaginar: <><g strokeWidth="2"><path d="M18 62c18-20 46-20 64 0-18 20-46 20-64 0z"/><circle cx="50" cy="62" r="11"/><path d="M50 55l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="currentColor" stroke="none"/><path d="M50 40v-9M71 45l5-8M29 45l-5-8M50 84v8M71 79l5 8M29 79l-5 8" opacity=".6"/></g></>,
};
export const DesenhoDoArco = ({ id }: { id: PortaDoSopro }) => <svg viewBox="0 0 100 112" aria-hidden="true" focusable="false">{ARCOS[id]}</svg>;

const MINIS: Readonly<Record<GrupoDoSopro, ReactNode>> = {
  respirar: <><path d="M4 9c4-3 7 3 11 0s2-6-1-5M4 14c5-3 9 3 14 0s3-7 0-6M6 19c4-2 7 2 11 0"/></>,
  ouvir: <><circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/></>,
  meditar: <><circle cx="12" cy="6" r="2.4"/><path d="M12 9c-4 0-5 4-5 7M12 9c4 0 5 4 5 7M4 19c0-3 4-3 8-3s8 0 8 3c-4 2-12 2-16 0z"/></>,
  imaginar: <><path d="M3 12c5-6 13-6 18 0-5 6-13 6-18 0z"/><circle cx="12" cy="12" r="3"/></>,
  noite: <><path d="M19 14A8 8 0 0 1 10 5a8 8 0 1 0 9 9z"/></>,
};
export const SeloDoGrupo = ({ id, tamanho = 48 }: { id: GrupoDoSopro; tamanho?: number }) =>
  <span className="sopro-selo" style={{ '--cor': corDoGrupo(id), '--t': `${tamanho}px` } as CSSProperties} aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">{MINIS[id]}</svg></span>;

/** A figura de cada prática que não usa a própria cena. */
const FIGURAS: Readonly<Record<string, ReactNode>> = {
  narinas: <><path d="M60 16c-2 18-20 30-20 43 0 10 10 13 15 7 2-2 3-2 5-2s3 0 5 2c5 6 15 3 15-7 0-13-18-25-20-43z"/><path d="M24 80c14 0 23-7 25-17M44 60l5 4 4-5M71 63c2 10 11 17 25 17M91 75l6 5-6 5" opacity=".7"/></>,
  zumbido: <><ellipse cx="64" cy="52" rx="21" ry="14"/><path d="M56 39v26M66 38v28M76 41v22"/><circle cx="38" cy="51" r="6.5"/><path d="M34 45l-5-8M39 44l1-9"/><path d="M58 37c-6-14 4-22 10-16 5 5 2 12-2 16M70 38c3-13 14-16 17-9 3 6-6 11-12 12" opacity=".7"/><path d="M92 58c5 4 9-4 14 0M92 68c4 3 7-3 11 0" opacity=".45"/></>,
  barriga: <><path d="M52 12c-2 12-14 16-16 30-2 16 2 28 6 40M74 12c2 10 8 14 9 22"/><path d="M83 34c12 10 14 28 0 40-2 3-2 5-2 8"/><path d="M100 40c7 9 7 20 0 29M110 34c10 13 10 28 0 41" opacity=".5"/><path d="M36 60c10 4 22 2 32-3 6-2 9 4 3 7-10 6-22 8-33 6" /></>,
  despertar: <><circle cx="60" cy="33" r="7"/><path d="M60 43v22M60 65l-9 19M60 65l9 19M60 46C46 44 38 32 34 16M60 46c14-2 22-14 26-30"/><path d="M60 14V6M44 15l-4-7M76 15l4-7" opacity=".55"/></>,
  redor: <><path d="M38 62c-9-6-13-17-9-28 5-13 21-17 32-9 10 8 10 20 3 28-6 6-6 8-7 13-2 8-12 9-16 3"/><path d="M39 38c2-7 14-8 17 0 2 6-6 8-6 14"/><path d="M80 26c6 9 6 22 0 31M91 19c9 14 9 32 0 45" opacity=".6"/></>,
  tigela: <><path d="M28 42h64c0 20-13 30-32 30S28 62 28 42zM48 76h24"/><path d="M99 22 82 42"/><circle cx="101" cy="19" r="4"/><path d="M48 32c-4-5 4-8 0-14M62 32c-4-5 4-8 0-14" opacity=".6"/></>,
  nota: <><path d="M8 45c7-26 15-26 22 0s15 26 22 0 15-26 22 0 15 26 22 0 9-20 16-14"/><path d="M8 45h104" opacity=".35"/></>,
  chuva: <><path d="M36 40a14 14 0 0 1 3-27 18 18 0 0 1 34 3 12 12 0 0 1 8 24zM42 48l-4 9M58 48l-4 9M74 48l-4 9"/><path d="M16 72c8-6 14-6 22 0s14 6 22 0 14-6 22 0 14 6 22 0" opacity=".7"/></>,
  mantra: <><path d="M60 14a31 31 0 0 0 0 62 31 31 0 0 0 0-62z" strokeDasharray=".1 9.6" strokeWidth="7"/><path d="M60 76v9M55 85h10"/></>,
  musica: <><path d="M46 64V24l34-8v40"/><circle cx="38" cy="64" r="8"/><circle cx="72" cy="56" r="8"/><path d="M46 36l34-8" opacity=".6"/></>,
  atencao: <><path d="M10 52c14-10 26 6 42-2M12 66c14-9 24 5 38-1"/><circle cx="80" cy="45" r="6"/><circle cx="80" cy="45" r="15" opacity=".6"/><circle cx="80" cy="45" r="25" opacity=".3"/></>,
  bondade: <><path d="M60 72C38 58 32 46 36 35c4-10 18-11 24 0 6-11 20-10 24 0 4 11-2 23-24 37z"/><path d="M22 30c-4 9-4 20 0 30M98 30c4 9 4 20 0 30" opacity=".5"/></>,
  silencio: <><path d="M22 60c0-9 16-14 38-14s38 5 38 14-16 14-38 14-38-5-38-14z"/><path d="M42 58c0-4 8-7 18-7s18 3 18 7-8 7-18 7-18-3-18-7z" opacity=".5"/><circle cx="60" cy="26" r="9"/></>,
  andando: <><path d="M44 78c-7-1-9-8-7-15s2-10 0-15 1-13 8-13 9 7 8 14-2 9-1 16-2 14-8 13z"/><path d="M76 54c-7 0-8-8-6-15s2-9 1-14 2-12 9-12 8 7 7 14-3 9-2 15-3 13-9 12z" opacity=".65"/></>,
};
export const figuraDa = (id: string) => FIGURAS[id];

const suave = (x: number) => x * x * (3 - 2 * x);
/** O desenho do ritmo: sobe quando o ar entra e desce quando sai, na proporção de cada tempo. */
export function OndaDoRitmo({ ritmo }: { ritmo: readonly FaseDoAr[] }) {
  const fases = ritmo.length > 2 ? ritmo : [...ritmo, ...ritmo], soma = fases.reduce((total, fase) => total + fase.segundos, 0), alto = (ar: number) => 74 - 56 * ar;
  let x = 8, y = alto(0), d = `M${x} ${y}`;
  for (const fase of fases) {
    const nx = x + fase.segundos / soma * 104, ny = alto(fase.ar);
    if (fase.treme) for (let k = 1; k <= 14; k++) d += `L${(x + (nx - x) * k / 14).toFixed(1)} ${(y + (ny - y) * suave(k / 14) + (k < 14 ? (k % 2 ? -4 : 4) : 0)).toFixed(1)}`;
    else d += `C${((x + nx) / 2).toFixed(1)} ${y} ${((x + nx) / 2).toFixed(1)} ${ny} ${nx.toFixed(1)} ${ny}`;
    x = nx; y = ny;
  }
  return <><path d="M8 82h104" opacity=".25" /><path d={d} /></>;
}
