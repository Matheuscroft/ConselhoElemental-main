/**
 * How a test client turns a Supabase `rpc(name, args)` call into SQL on the test database:
 * the per-record `sync_push`/`sync_pull` (ADR-005) and the account functions the app calls.
 */
export function rpcSql(name, args) {
  if (name === 'sync_push') return { sql: 'select public.sync_push($1,$2,$3::jsonb) as value', params: [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] };
  if (name === 'sync_pull') return { sql: 'select public.sync_pull($1,$2,$3) as value', params: [args.p_expected_user_id, args.p_since, args.p_limit] };
  if (name === 'account_delete_self') return { sql: 'select public.account_delete_self($1,$2) as value', params: [args.p_expected_user_id, args.p_confirmation] };
  if (name === 'account_was_deleted') return { sql: 'select public.account_was_deleted($1) as value', params: [args.p_user_id] };
  throw new Error(`rpc desconhecida no teste: ${name}`);
}

/** The account's rows now (not deleted), for assertions. */
export async function accountRows(db, userId) {
  const tables = ['books', 'profile', 'actions', 'goals', 'goal_items', 'sequences', 'sequence_items', 'events', 'drafts', 'custom_areas',
    'workout_exercises', 'workout_templates', 'workout_sessions', 'body_measurements', 'workout_ratings', 'mood_entries',
    'work_jobs', 'work_exceptions', 'work_shifts', 'sleep_entries', 'food_entries', 'pantry_foods', 'languages', 'oracle_entries', 'period_goals', 'astro_entries', 'finance_items', 'finance_entries'];
  const rows = [];
  for (const table of tables) {
    const result = await db.query(`select id, data from progress_sync.${table} where user_id=$1 and deleted_at is null`, [userId]);
    for (const row of result.rows) rows.push({ table, id: row.id, data: row.data });
  }
  return rows;
}
export const draftTitles = rows => rows.filter(row => row.table === 'drafts').map(row => row.data.title).sort();
