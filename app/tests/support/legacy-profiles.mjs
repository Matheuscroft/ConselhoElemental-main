/**
 * Several profiles inside one account, as versions before 01/12/2026 could create them (item 14:
 * the app no longer offers it; Matheus, 01/12/2026). Saved progress, backups and devices from those
 * versions may still hold that shape, so the sync, merge, backup and restore tests build it with
 * these helpers, which reproduce exactly what the removed store actions did. Test-only.
 */
const PROFILE_KEYS = ['executionLogs', 'user', 'onboarding', 'customAreas', 'customSubareas', 'linkedSubareasByAreaId', 'actions', 'tasks', 'habits',
  'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts'];
const AVATAR = '🧙‍♂️';

const capture = (state, profile) => ({
  ...Object.fromEntries(PROFILE_KEYS.map(key => [key, state[key]])),
  user: { ...state.user, id: profile.id === state.currentAccountId ? state.user.id : crypto.randomUUID(), name: profile.name, avatar: profile.avatar },
  onboarding: { ...state.onboarding, avatar: profile.avatar },
});
const empty = profile => ({
  executionLogs: [],
  user: { pranaLevel: 100, id: crypto.randomUUID(), name: profile.name, avatar: profile.avatar, xp_fire: 0, xp_earth: 0, xp_water: 0, xp_air: 0,
    totalScore: 0, streak: 0, longestStreak: 0, joinedAt: profile.createdAt },
  onboarding: { step: 0, selectedAreas: [], avatar: profile.avatar, isComplete: false },
  customAreas: [], customSubareas: {}, linkedSubareasByAreaId: {}, actions: [], tasks: [], habits: [],
  cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [],
});
const hasProgressWithoutProfile = state =>
  [state.actions, state.tasks, state.habits, state.projects, state.quests, state.drafts, state.executionLogs, state.cycleSequences, state.commitments]
    .some(list => Array.isArray(list) && list.length > 0) || state.customAreas.length > 0 || (state.user.totalScore ?? 0) > 0;

/** Gives `store.getState()` the old `createAccount(name, importCurrentData)` and `switchAccount(id)`. */
export function installLegacyProfiles(store) {
  const createAccount = (name, importCurrentData = true) => {
    const trimmed = String(name ?? '').trim();
    if (!trimmed) throw new Error('Nome da conta e obrigatorio');
    const profile = { id: crypto.randomUUID(), name: trimmed, avatar: AVATAR, createdAt: new Date(), lastLoginAt: new Date() };
    store.setState(state => {
      const accountDataById = { ...state.accountDataById };
      let accounts = state.accounts;
      const current = state.accounts.find(account => account.id === state.currentAccountId);
      if (current) accountDataById[current.id] = capture(state, current);
      else if (!importCurrentData && hasProgressWithoutProfile(state)) {
        const kept = { id: crypto.randomUUID(), name: state.user.name?.trim() || 'Perfil anterior', avatar: AVATAR, createdAt: new Date(), lastLoginAt: new Date() };
        accountDataById[kept.id] = capture(state, kept);
        accounts = [...accounts, kept];
      }
      const data = importCurrentData ? capture(state, profile) : empty(profile);
      return { accounts: [...accounts, profile], currentAccountId: profile.id, accountDataById: { ...accountDataById, [profile.id]: data }, ...data };
    });
    return profile;
  };
  const switchAccount = accountId => {
    store.setState(state => {
      const target = state.accounts.find(account => account.id === accountId);
      if (!target) return state;
      const accountDataById = { ...state.accountDataById };
      const current = state.accounts.find(account => account.id === state.currentAccountId);
      if (current) accountDataById[current.id] = capture(state, current);
      const next = accountDataById[accountId] || empty(target);
      return {
        accounts: state.accounts.map(account => account.id === accountId ? { ...account, lastLoginAt: new Date() } : account),
        currentAccountId: accountId, accountDataById: { ...accountDataById, [accountId]: next }, ...next, executionLogs: next.executionLogs ?? [],
      };
    });
  };
  // Attached without a write: some tests count every storage write.
  Object.assign(store.getState(), { createAccount, switchAccount });
  return store;
}
