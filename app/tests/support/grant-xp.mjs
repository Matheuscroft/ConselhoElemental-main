/**
 * XP with an origin, for tests (item 12: every XP comes from an executed event).
 * Creates a cycle and a completion that paid `amount` to `elementId`, then lets
 * the store derive the balances from the ledger.
 */
export function grantXp(store, amount, elementId) {
  const habit = store.getState().addHabit({ title: `Origem do XP (${elementId})`, elementId, recurrenceType: 'DAILY', recurrenceConfig: {} });
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const completion = { id: crypto.randomUUID(), habitId: habit.id, completionDate: now.toISOString(), dateKey, timeSpentMinutes: 0,
    scoreEarned: 0, xpAwarded: amount, xpElementId: elementId, xpRuleset: 'cycle-xp-v1' };
  store.setState(state => ({ habits: state.habits.map(item => item.id === habit.id ? { ...item, completions: [...(item.completions ?? []), completion] } : item) }));
  store.getState().refreshDerived();
  // As a real completion does: the profile's score and streak follow.
  store.getState().recomputeUserProgress();
  return habit;
}
