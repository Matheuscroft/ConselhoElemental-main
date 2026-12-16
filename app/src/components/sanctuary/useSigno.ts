import { useMemo } from 'react';
import { nascimentoDaConta, parseBirthDate, useZodiacPreference, zodiacProfileAt } from '@/lib/sanctuary/zodiac';
import { useAppStore } from '@/stores/appStore';

/**
 * The person's sign on this device: the date kept here or, without one, the
 * copy their account already carries (Astrolábio, Repouso, Caldeirão). Without
 * that second step a new phone, or the app added to the home screen, showed a
 * gold aura to someone the Astrolábio already knew. Read only: never writes to
 * the account.
 */
export function useSigno() {
  const { profile, birthDate, setBirthDate } = useZodiacPreference();
  const daConta = useAppStore((state) => nascimentoDaConta(state.user));
  const perfilDaConta = useMemo(() => {
    const data = parseBirthDate(daConta);
    return data ? zodiacProfileAt(data) : null;
  }, [daConta]);
  return { profile: profile ?? perfilDaConta, birthDate: birthDate ?? daConta, setBirthDate };
}
