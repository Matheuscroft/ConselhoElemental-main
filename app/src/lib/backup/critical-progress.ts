import { readProfileReminders } from '@/lib/reminders/profile-reminder-codec';
import type { ProgressSnapshot } from './progress-backup';
import type { ElementId } from '@/types';
import { auditWorkouts } from './fitness-audit';
import { auditProgressLinks } from './progress-links';
import { recordedShares } from '@/lib/cycles/area-split';

export interface ProgressIssue { path: string; message: string }
export interface CriticalProgressAudit { issues: ProgressIssue[]; truncated: boolean }
type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const elements = ['fogo', 'terra', 'agua', 'ar'] satisfies ElementId[];
const element = (value: unknown) => typeof value === 'string' && (elements as string[]).includes(value);
const nestedLists = ['tasks', 'habits', 'projects', 'quests', 'missions', 'actions', 'childItems', 'childHabits', 'completions', 'dailyEntries'];
const rootLists = ['tasks', 'habits', 'projects', 'quests', 'actions', 'drafts', 'executionLogs', 'cycleSequences', 'sequenceMemberships', 'commitments', 'customAreas'];
const validDate = (value: unknown) => typeof value === 'string' && value.trim() !== '' && Number.isFinite(Date.parse(value));
const validDayKey = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && validDate(value) && new Date(value).toISOString().slice(0, 10) === value;
const positive = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0;
const nonnegative = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const nonempty = (value: unknown) => typeof value === 'string' && value.trim() !== '';

/** Read-only critical-field audit, AFTER envelope/checksum validation.
 * Deliberately not a complete domain schema, migration or permission to restore.
 * Unknown properties are preserved. No IDs, rewards or defaults are synthesized.
 */
export function auditCriticalProgress(snapshot: ProgressSnapshot): CriticalProgressAudit {
  const issues: ProgressIssue[] = [];
  let truncated = false;
  const add = (path: string, message: string) => {
    if (issues.length < 30) issues.push({ path, message }); else truncated = true;
  };
  const shape = (value: unknown, path: string): value is Data => {
    if (record(value)) return true;
    add(path, 'Estrutura de dados incompleta.'); return false;
  };
  function list(value: unknown, path: string, visit: (item: Data, path: string) => void = entity) {
    if (!Array.isArray(value)) { add(path, 'Lista de registros inválida.'); return; }
    const ids = new Set<string>();
    value.forEach((item, index) => {
      const location = `${path}[${index}]`;
      if (!shape(item, location)) return;
      if (!nonempty(item.id)) add(location, 'Registro sem identificação.');
      else if (ids.has(item.id as string)) add(location, 'Identificação repetida nesta lista.');
      else ids.add(item.id as string);
      visit(item, location);
    });
  }
  function reward(value: unknown, path: string, rules: string[]) {
    if (!shape(value, path)) return;
    if (!nonnegative(value.amount) || !element(value.elementId) || typeof value.ruleset !== 'string' || !rules.includes(value.ruleset)) {
      add(path, 'Recibo de recompensa incompatível.');
    }
  }
  function entity(item: Data, path: string) {
    for (const name of nestedLists) if (name in item) list(item[name], `${path}.${name}`, (child, location) => {
      if (name === 'dailyEntries' && (!positive(child.quantity) || !nonempty(child.unit) || !('dateKey' in child) || !validDate(child.recordedAt) || ('target' in child && !positive(child.target)))) add(location, 'Registro de quantidade incompleto.');
      if (name === 'completions' && (!nonempty(child.habitId) || !validDate(child.completionDate) || !nonnegative(child.scoreEarned) || !nonnegative(child.timeSpentMinutes))) add(location, 'Registro de conclusão incompleto.');
      entity(child, location);
    });
    for (const name of ['createdAt', 'updatedAt', 'completionDate', 'recordedAt', 'timestamp']) {
      if (name in item && !validDate(item[name])) add(`${path}.${name}`, 'Data de registro inválida.');
    }
    for (const name of ['completedAt', 'lastCompletedAt', 'lastCompletedDate', 'dueDate', 'lastStartedAt', 'cursorDate']) {
      if (item[name] != null && !validDate(item[name])) add(`${path}.${name}`, 'Data de registro inválida.');
    }
    if ('isCompleted' in item && typeof item.isCompleted !== 'boolean') add(path, 'Estado de conclusão inválido.');
    if ('elementId' in item && !element(item.elementId)) add(path, 'Elemento não reconhecido.');
    if ('dailyTracking' in item && shape(item.dailyTracking, `${path}.dailyTracking`)) {
      const config = item.dailyTracking;
      if (!positive(config.target) || !positive(config.step) || !nonempty(config.unit)) add(`${path}.dailyTracking`, 'Meta, incremento ou unidade do contador inválidos.');
    }
    if ('quantity' in item && (!positive(item.quantity) || !nonempty(item.unit))) add(path, 'Quantidade ou unidade do registro inválida.');
    if ('dateKey' in item) {
      const key = item.dateKey;
      if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key) || !validDate(key)
        || new Date(key).toISOString().slice(0, 10) !== key) add(path, 'Dia do contador inválido.');
    }
    if (typeof item.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate) && !validDayKey(item.dueDate)) add(path, 'Data planejada inválida.');
    if ('untilDate' in item && !validDayKey(item.untilDate)) add(path, 'Data final de recorrência inválida.');
    if ('completionXp' in item) reward(item.completionXp, `${path}.completionXp`, ['ritual-leaf-xp-v1']);
    if ('completionBonus' in item) {
      reward(item.completionBonus, `${path}.completionBonus`, ['achievement-bonus-v1']);
      if (record(item.completionBonus) && (!nonempty(item.completionBonus.id) || !validDate(item.completionBonus.completedAt))) {
        add(`${path}.completionBonus`, 'Identificação ou data da conquista inválida.');
      }
    }
    if (['xpAwarded', 'xpElementId', 'xpRuleset'].some(name => name in item)
      && (!nonnegative(item.xpAwarded) || !element(item.xpElementId) || typeof item.xpRuleset !== 'string'
        || (item.xpRuleset !== 'cycle-xp-v1' && item.xpRuleset !== 'oficio-v1' && item.xpRuleset !== 'liceu-v1' && item.xpRuleset !== 'atelie-v1' && item.xpRuleset !== 'morada-v1' && item.xpRuleset !== 'jardim-v1' && item.xpRuleset !== 'altar-v1'))) add(path, 'Recibo de XP do ciclo incompleto ou incompatível.');
    if ('xpShares' in item && !recordedShares(item)) add(path, 'Divisão do XP por área incompleta ou incompatível.');
    if ('recurrenceConfig' in item && shape(item.recurrenceConfig, `${path}.recurrenceConfig`)) {
      if ('until' in item.recurrenceConfig && !validDayKey(item.recurrenceConfig.until)) add(path, 'Data final de recorrência inválida.');
      const { time, period } = item.recurrenceConfig;
      if (time !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time))) add(path, 'Horário do ciclo inválido.');
      if (period !== undefined && !['madrugada', 'manha', 'tarde', 'noite'].includes(String(period))) add(path, 'Parte do dia do ciclo inválida.');
      const { month, day } = item.recurrenceConfig;
      if (month !== undefined || day !== undefined) {
        if (typeof month !== 'number' || typeof day !== 'number' || !Number.isInteger(month) || !Number.isInteger(day)
          || month < 1 || month > 12 || day < 1 || day > new Date(2000, month, 0).getDate()) add(path, 'Data de recorrência anual inválida.');
      }
      const { everyDays, anchor } = item.recurrenceConfig;
      if (everyDays !== undefined && (typeof everyDays !== 'number' || !Number.isInteger(everyDays) || everyDays < 2 || everyDays > 365)) add(path, 'Intervalo de recorrência inválido.');
      if (anchor !== undefined && !validDayKey(anchor)) add(path, 'Data de referência da recorrência inválida.');
      const { onDays, restDays, restAnchor } = item.recurrenceConfig;
      if ((onDays !== undefined || restDays !== undefined) && [onDays, restDays].some(dias => typeof dias !== 'number' || !Number.isInteger(dias) || dias < 1 || dias > 365)) add(path, 'Dias de pausa da recorrência inválidos.');
      if (restAnchor !== undefined && !validDayKey(restAnchor)) add(path, 'Data de referência da pausa inválida.');
      for (const [key, min, max] of [['daysOfWeek', 0, 6], ['daysOfMonth', 1, 31]] as const) {
        const days = item.recurrenceConfig[key];
        if (days !== undefined && (!Array.isArray(days) || days.some(day => !Number.isInteger(day) || day < min || day > max))) add(path, 'Dias de recorrência inválidos.');
      }
    }
  }
  function profile(value: unknown, path: string) {
    if (!shape(value, path)) return;
    if (shape(value.user, `${path}.user`)) {
      if (!nonempty(value.user.id)) add(`${path}.user`, 'Personagem sem identificação.');
      try { readProfileReminders(value.user.reminderState); } catch { add(`${path}.user.reminderState`, 'Metadados de lembretes incompatíveis. Preserve a cópia para revisão.'); }
      for (const key of ['xp_fire', 'xp_earth', 'xp_water', 'xp_air']) if (!nonnegative(value.user[key])) add(`${path}.user.${key}`, 'XP registrado inválido.');
    }
    for (const name of rootLists) list(value[name], `${path}.${name}`);
    if ('books' in value) list(value.books, `${path}.books`);
    if ('mares' in value) list(value.mares, `${path}.mares`);
    for (const name of ['workJobs', 'workExceptions', 'workShifts', 'sleepEntries', 'foodEntries', 'pantryFoods', 'idiomas', 'leiturasDoOraculo', 'notasDoOraculo', 'tiragensDoOraculo', 'cuidadosDoBaralho', 'estudoDoOraculo', 'baralhosDoOraculo', 'consultasDoOraculo', 'metasDoCeu', 'pessoasDoAstrolabio', 'diarioDoCeu', 'cofreItens', 'cofreLancamentos', 'leiturasDosChakras', 'liceuItens', 'liceuRegistros', 'lacosItens', 'lacosMomentos', 'saudeItens', 'saudeRegistros', 'atelieItens', 'atelieRegistros', 'moradaItens', 'moradaRegistros', 'espelhoItens', 'arcadiaItens', 'arcadiaRegistros', 'listasItens', 'alimentosEmCasa', 'jardimItens', 'jardimRegistros', 'bestiarioItens', 'bestiarioRegistros', 'altarItens', 'altarRegistros']) if (name in value) list(value[name], `${path}.${name}`);
  }
  // Any app version from 0.1.85 on (Matheus, 30/11/2026): the format is guarded by
  // schemaVersion and the structure checks, not by a list of reviewed app versions.
  if (!/^(0\.1\.(8[5-9]|9[0-9]|[1-9][0-9]{2,})|0\.([2-9]|[1-9][0-9]+)\.[0-9]+|[1-9][0-9]*\.[0-9]+\.[0-9]+)$/.test(snapshot.appVersion)) add('appVersion', 'Versão do arquivo inválida.');
  const core = snapshot.stores.core.state;
  profile(core, 'core');
  auditWorkouts(snapshot.stores.fitness.state, 'fitness', add);
  auditProgressLinks(snapshot, add);
  return { issues, truncated };
}
