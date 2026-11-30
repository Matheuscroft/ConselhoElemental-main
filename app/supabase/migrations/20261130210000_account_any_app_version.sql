-- Accept progress saved by any app version from 0.1.85 on (Matheus, 30/11/2026).
-- Until now the validator listed every reviewed app version (0.1.85 … 0.1.145),
-- so each new version number stopped all saves until a migration added it. The
-- archive format is guarded by `schemaVersion` (still exactly 1) and by the
-- structural checks around it, which are unchanged. Only the app-version list goes.
-- No data, gate, grants or scoring changes; the function keeps its ACL.
begin;
do $upgrade$
declare definition text; head text := '''^0[.]1[.](8[5-9]|9[0-9]|10'; tail text := '|145)$'''; first int; last int;
begin
  definition := pg_catalog.pg_get_functiondef('progress_private.validate_archive(text)'::regprocedure);
  if (length(definition) - length(replace(definition, head, ''))) / length(head) <> 1
    or (length(definition) - length(replace(definition, tail, ''))) / length(tail) <> 1 then
    raise exception 'progress_validator_allowlist_changed' using errcode='55000';
  end if;
  first := position(head in definition);
  last := position(tail in definition) + length(tail);
  if last <= first then raise exception 'progress_validator_allowlist_changed' using errcode='55000'; end if;
  execute substring(definition from 1 for first - 1)
    || '''^(0[.]1[.](8[5-9]|9[0-9]|[1-9][0-9]{2,})|0[.]([2-9]|[1-9][0-9]+)[.][0-9]+|[1-9][0-9]*[.][0-9]+[.][0-9]+)$'''
    || substring(definition from last);
end $upgrade$;
commit;
