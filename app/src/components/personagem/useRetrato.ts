import { useEffect, useSyncExternalStore } from 'react';
import { chaveDoRetrato, estadoDoRetrato, garanteRetrato, ouveRetratos, type ComDetalhes, type EstadoDoRetrato } from '@/lib/personagem/retrato';

/** A foto do personagem criado em 3D, `fazendo` enquanto ela não chega, ou `null` para usar as imagens prontas. */
export function useRetrato(mago: ComDetalhes | null): EstadoDoRetrato {
  const chave = mago ? chaveDoRetrato(mago) : null;
  const estado = useSyncExternalStore(ouveRetratos, () => estadoDoRetrato(chave));
  // a chave resume o personagem inteiro
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (mago) garanteRetrato(mago); }, [chave]);
  return estado;
}
