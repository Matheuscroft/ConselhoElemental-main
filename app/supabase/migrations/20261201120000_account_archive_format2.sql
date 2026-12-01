-- Accept format 2 archives next to format 1 (Matheus, 01/12/2026; backlog items 11c + 12d).
-- Format 2 (`schemaVersion` 2) saves each thing once: the main store drops the derived
-- `actions` list and `executionLogs`, and carries `events` (everything executed) instead.
-- Format 1 keeps exactly its current checks; every other check applies to both formats.
-- Only the validator body changes: no data, gate, grants or other routines are touched, and
-- the function keeps its ACL. The patch refuses to run if the validator text has changed.
begin;
do $upgrade$
declare
  definition text;
  version_check text := 'b->''schemaVersion'' is distinct from ''1''::jsonb';
  versions_accepted text := '(b->''schemaVersion'' is distinct from ''1''::jsonb and b->''schemaVersion'' is distinct from ''2''::jsonb)';
  parsed text := 'b := doc::jsonb;';
  format2_lists text := 'b := doc::jsonb;
  -- Format 2: the main store carries `events` instead of `actions` and `executionLogs`.
  if b->''schemaVersion'' = ''2''::jsonb then
    core_lists := array[''events'',''accounts'',''customAreas'',''tasks'',''habits'',''cycleSequences'',''sequenceMemberships'',''commitments'',''projects'',''quests'',''drafts''];
  end if;';
begin
  definition := pg_catalog.pg_get_functiondef('progress_private.validate_archive(text)'::regprocedure);
  if (length(definition) - length(replace(definition, version_check, ''))) / length(version_check) <> 1
    or (length(definition) - length(replace(definition, parsed, ''))) / length(parsed) <> 1 then
    raise exception 'progress_validator_format_anchor_changed' using errcode='55000';
  end if;
  execute replace(replace(definition, version_check, versions_accepted), parsed, format2_lists);
end $upgrade$;
commit;
