import { useMemo } from 'react';
import { lerAstrologia, type AstrologiaSettings } from '@/lib/astrologia/nascimento';
import { lerAlimentacao } from '@/lib/alimentacao/dia';
import { lerRepouso } from '@/lib/repouso/noites';
import { setBirthDatePreference, useZodiacPreference } from '@/lib/sanctuary/zodiac';
import { useAppStore } from '@/stores/appStore';

/**
 * Lê e grava os dados do mapa (ADR-013). A data é a preferência que o app já tem; a conta guarda uma cópia dela
 * para o mapa abrir em outro aparelho.
 */
export function useAstrologia() {
  const bruto = useAppStore(state => state.user.astrologia);
  const repouso = useAppStore(state => state.user.repouso);
  const alimentacao = useAppStore(state => state.user.alimentacao);
  const { birthDate, setBirthDate } = useZodiacPreference();
  const dados = useMemo(() => lerAstrologia(bruto), [bruto]);
  const nascimento = birthDate ?? dados.nascimento ?? lerRepouso(repouso).nascimento ?? lerAlimentacao(alimentacao).nascimento ?? null;

  const salvar = (data: string, novos: Omit<AstrologiaSettings, 'nascimento'>) => {
    setBirthDate(data);
    useAppStore.getState().updateUser({ astrologia: { ...novos, nascimento: data } });
  };

  /** Dado sensível: sai do aparelho e da conta. A data é usada por outros módulos, por isso é uma escolha à parte. */
  const apagar = (tambemAData: boolean) => {
    const { user, updateUser } = useAppStore.getState();
    updateUser({ astrologia: {} });
    if (!tambemAData) return;
    setBirthDate(null);
    setBirthDatePreference(null);
    if (user.repouso) {
      const resto = { ...user.repouso };
      delete resto.nascimento;
      updateUser({ repouso: resto });
    }
    if (user.alimentacao) {
      const resto = { ...user.alimentacao };
      delete resto.nascimento;
      updateUser({ alimentacao: resto });
    }
  };

  return { dados, nascimento, salvar, apagar };
}
