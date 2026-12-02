/**
 * How a test client turns a Supabase `rpc(name, args)` call into SQL on the test database: the old
 * single-archive functions and the per-record `sync_push`/`sync_pull` (ADR-005).
 */
export function rpcSql(name, args) {
  if (name === 'sync_push') return { sql: 'select public.sync_push($1,$2,$3::jsonb) as value', params: [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] };
  if (name === 'sync_pull') return { sql: 'select public.sync_pull($1,$2,$3) as value', params: [args.p_expected_user_id, args.p_since, args.p_limit] };
  const params = name === 'progress_account_read' ? [args.p_expected_user_id]
    : name === 'progress_account_receipt' ? [args.p_expected_user_id, args.p_operation_id]
    : [args.p_expected_user_id, args.p_expected_revision, args.p_operation_id, args.p_archive, args.p_all_profiles_confirmed];
  return { sql: `select public.${name}(${params.map((_, i) => '$' + (i + 1)).join(',')}) as value`, params };
}

/** The account's rows now (not deleted), for assertions. */
export async function accountRows(db, userId) {
  const tables = ['profile', 'actions', 'goals', 'goal_items', 'sequences', 'sequence_items', 'events', 'drafts', 'custom_areas',
    'workout_exercises', 'workout_templates', 'workout_sessions', 'body_measurements', 'workout_ratings'];
  const rows = [];
  for (const table of tables) {
    const result = await db.query(`select id, data from progress_sync.${table} where user_id=$1 and deleted_at is null`, [userId]);
    for (const row of result.rows) rows.push({ table, id: row.id, data: row.data });
  }
  return rows;
}
export const draftTitles = rows => rows.filter(row => row.table === 'drafts').map(row => row.data.title).sort();
