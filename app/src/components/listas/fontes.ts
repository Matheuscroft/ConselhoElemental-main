import { useMemo } from 'react';
import { readBoticaSettings } from '@/lib/botica/itens';
import type { FontesDasListas } from '@/lib/listas/origens';
import { useAppStore } from '@/stores/appStore';

/** De onde vêm os pedidos dos outros módulos. Mudou o nome lá, muda na lista. */
export function useFontesDasListas(): FontesDasListas {
  const espelhoItens = useAppStore(state => state.espelhoItens), botica = useAppStore(state => state.user.botica);
  const pantryFoods = useAppStore(state => state.pantryFoods), moradaItens = useAppStore(state => state.moradaItens);
  return useMemo(() => ({ espelhoItens, botica: readBoticaSettings(botica), pantryFoods, moradaItens }), [espelhoItens, botica, pantryFoods, moradaItens]);
}
