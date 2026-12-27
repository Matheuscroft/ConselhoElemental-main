import { Wind } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LIGACOES } from '@/lib/sopro/ligacoes';

/** Em Ciclos, a prática do Altar que tem guia no Sopro. Anotar lá conclui o ciclo aqui, com os pontos de sempre (ADR-039). */
export const GuiaDoCiclo = ({ para }: { para: string }) => <Link className="ds-elo" to={para} state={{ de: LIGACOES.foco.de }}><Wind size={16} aria-hidden="true" />Fazer com o guia</Link>;
