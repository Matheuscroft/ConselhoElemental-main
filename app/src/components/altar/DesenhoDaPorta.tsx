import type { ReactNode } from 'react';
import type { PonteId } from '@/lib/altar/explorar';
import type { GrupoDeCaminho } from '@/lib/altar/caminhos';

/** Os símbolos das nove portas e das pontes, num traço só, em 48 × 48. A cor vem de quem chama. Rascunho: o visual final é de Fábio. */
const TRACOS: Readonly<Record<GrupoDeCaminho | PonteId, ReactNode>> = {
  bruxaria: <><circle cx="24" cy="24" r="8" /><path d="M12 14a11 11 0 1 0 0 20 13 13 0 0 1 0-20zM36 14a11 11 0 1 1 0 20 13 13 0 0 0 0-20z" /></>,
  hermetica: <><circle cx="24" cy="21" r="7" /><path d="M15 7c1 5 5 7 9 7s8-2 9-7M24 28v14M18 35h12" /></>,
  asiatica: <path d="M24 12c6 6 6 16 0 24-6-8-6-18 0-24zM24 36c-10 0-14-6-14-14 6 0 11 4 14 14zM24 36c10 0 14-6 14-14-6 0-11 4-14 14zM8 37c8 5 24 5 32 0" />,
  antiga: <path d="M9 15 24 7l15 8zM11 38h26M8 42h32M14 18v18M21 18v18M27 18v18M34 18v18" />,
  popular: <path d="M24 42V12M24 20c-7 0-10-4-10-9 6 0 10 3 10 9zM24 20c7 0 10-4 10-9-6 0-10 3-10 9zM24 31c-7 0-10-4-10-9 6 0 10 3 10 9zM24 31c7 0 10-4 10-9-6 0-10 3-10 9z" />,
  afro: <><ellipse cx="24" cy="11" rx="12" ry="4" /><path d="M12 11c0 12 4 18 5 30h14c1-12 5-18 5-30M13 21c6 4 16 4 22 0M17 14l2 9M24 15v9M31 14l-2 9" /></>,
  indigena: <><ellipse cx="24" cy="19" rx="9" ry="11" /><path d="M24 30v13M15 17c6 3 12 3 18 0M16 22l4 3 4-3 4 3 4-3M24 8V3M20 8l-3-4M28 8l3-4" /></>,
  crista: <path d="M18 42V24h12v18zM14 42h20M24 24v-3M24 21c-5-4-3-9 0-14 3 5 5 10 0 14z" />,
  moderna: <path d="M24 5v38M5 24h38M11 11l26 26M37 11 11 37M21 8l3-3 3 3M21 40l3 3 3-3M8 21l-3 3 3 3M40 21l3 3-3 3M11 15v-4h4M33 11h4v4M37 33v4h-4M15 37h-4v-4" />,
  elementos: <path d="M24 6c8 11 12 17 12 23a12 12 0 0 1-24 0c0-6 4-12 12-23z" />,
  som: <path d="M8 20v8M16 13v22M24 7v34M32 13v22M40 20v8" />,
  corpo: <><circle cx="24" cy="11" r="5" /><path d="M24 16v14M10 38c4-6 9-8 14-8s10 2 14 8M24 20l-10 8M24 20l10 8M8 41h32" /></>,
  ceu: <path d="M31 8a17 17 0 1 0 9 24A15 15 0 0 1 31 8zM38 10v6M35 13h6" />,
  espiritos: <path d="M24 40C10 36 6 22 8 9c8 3 14 9 16 18 2-9 8-15 16-18 2 13-2 27-16 31z" />,
  ervas: <path d="M10 38C8 20 18 9 39 9c1 20-9 31-25 28M10 40 30 19" />,
  selos: <><circle cx="24" cy="24" r="17" /><path d="M15 30l9-16 9 16zM24 14v20" /></>,
  protecao: <path d="M24 6l15 5c0 15-5 25-15 31C14 36 9 26 9 11z" />,
  pocoes: <><path d="M19 6h10M21 6v11L10 36a4 4 0 0 0 4 6h20a4 4 0 0 0 4-6L27 17V6M14 30h20" /><circle cx="21" cy="36" r="1.6" /><circle cx="28" cy="35" r="1.6" /></>,
  energia: <><circle cx="24" cy="24" r="5" /><path d="M24 12a12 12 0 0 1 12 12M36 24a12 12 0 0 1-12 12M24 36a12 12 0 0 1-12-12M24 4a20 20 0 0 1 20 20M24 44A20 20 0 0 1 4 24" /></>,
  sopro: <path d="M6 18h23a6 6 0 1 0-6-6M6 26h32a6 6 0 1 1-6 6M6 34h15a5 5 0 1 1-5 5" />,
  opostos: <path d="M24 5l16 28H8zM24 43 8 15h32z" />,
  sonhos: <><path d="M7 40V24M7 35h34v5M41 35c0-6-4-8-10-8H17v8" /><circle cx="12" cy="30" r="2.6" /><path d="M36 6a8 8 0 1 0 5 13 9 9 0 0 1-5-13zM20 21h.1M23 15h.1" /></>,
};
export const DesenhoDaPorta = ({ id }: { id: GrupoDeCaminho | PonteId }) => <svg className="porta-desenho" viewBox="0 0 48 48" aria-hidden="true">{TRACOS[id]}</svg>;
