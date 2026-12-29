import { useRetrato } from '@/components/personagem/useRetrato';
import { enderecoDoRosto } from '@/lib/espelho/rosto';
import { temBarba } from '@/lib/personagem/personagem';
import type { ComDetalhes } from '@/lib/personagem/retrato';

/** O rosto sem 3D: a foto da pessoa, se este aparelho já tiver uma, ou o retrato pronto. */
export function RostoParado({ mago, className }: { mago: ComDetalhes; className?: string }) {
  const retrato = useRetrato(mago, 'perto');
  if (retrato === 'fazendo') return null;
  if (retrato) return <img className={className} src={retrato.url} alt="" />;
  return <><img className={className} src={enderecoDoRosto(mago.forma)} alt="" />{mago.barba && temBarba(mago) && <img className={className} src={enderecoDoRosto('barba')} alt="" />}</>;
}
