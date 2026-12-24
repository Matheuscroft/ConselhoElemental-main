/** A read-only archive of the two existing persist projections, not a new data store. */
import { decodeCore, encodeCore, encodeCoreFaithfully, FORMAT2_CORE_LISTS, FORMAT2_CORE_OBJECTS } from '@/lib/domain/format2';

/**
 * One saved format (fresh start, 02/12/2026): every archive, in the account, in an exported copy or
 * in an internal safety copy, is written in format 2 (`src/lib/domain/format2.ts`), and only format 2
 * is read. Inside the app a snapshot has the memory shape (`schemaVersion: 1`, never written).
 */
export const SAVED_FORMAT = 2;
export const BACKUP_FORMAT = 'conselho-elemental-progress';
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;
export const STORE_KEYS = { core: 'conselho-elemental-storage', fitness: 'dominio-do-mago-workout-storage-v1' } as const;
const coreLists = ['executionLogs', 'customAreas', 'actions', 'tasks', 'habits', 'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts'];
const coreObjects = ['user', 'onboarding', 'customSubareas'];
/** The saved Treinos (one system, no profiles; 02/12/2026), with its own store version. */
export const FITNESS_STORE_VERSION = 2;
const fitnessLists = ['customExercises', 'templates', 'nativeHistory', 'bodyMeasurements', 'ratings'];
const fitnessObjects = ['nativeCheckins'];
type RecordValue = Record<string, unknown>;
export interface StoreArchive { key: string; version: number; state: RecordValue }
export interface ProgressSnapshot {
  format: typeof BACKUP_FORMAT;
  schemaVersion: 1;
  appVersion: string;
  createdAt: string;
  source: { origin: string };
  stores: { core: StoreArchive; fitness: StoreArchive };
}
export interface ProgressBackup extends ProgressSnapshot { checksum: { algorithm: 'SHA-256'; value: string } }
export interface BackupSummary {
  createdAt: string; appVersion: string; origin: string;
  tasks: number; habits: number; quests: number; projects: number;
  drafts: number; executions: number; sessions: number;
}
function fail(message: string): never { throw new Error(message); }
function object(value: unknown): value is RecordValue { return !!value && typeof value === 'object' && !Array.isArray(value); }
function exactKeys(value: RecordValue, keys: readonly string[]) {
  if (Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))) fail('Estrutura de backup incompatível. Nenhum dado foi alterado.');
}
function checkJson(value: unknown, depth = 0): void {
  if (depth > 100) fail('O arquivo tem uma estrutura profunda demais.');
  if (typeof value === 'number' && !Number.isFinite(value)) fail('O arquivo contém um número inválido.');
  if (object(value) || Array.isArray(value)) for (const [key, child] of Object.entries(value)) {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) fail('O arquivo contém uma chave incompatível.');
    checkJson(child, depth + 1);
  }
}
/** 1: the memory shape inside the app (never written); 2: the saved format. */
export type SchemaVersion = 1 | 2;
function checkStore(value: unknown, type: keyof typeof STORE_KEYS, schemaVersion: SchemaVersion = 1): asserts value is StoreArchive {
  if (!object(value)) fail('Falta uma das partes do progresso.');
  exactKeys(value, ['key', 'version', 'state']);
  if (value.key !== STORE_KEYS[type] || value.version !== (type === 'core' ? 0 : FITNESS_STORE_VERSION) || !object(value.state)) fail('Versão de armazenamento incompatível.');
  const state = value.state;
  // Leitura (ADR-006): `books` is optional, so what was saved before it stays valid.
  const lists: readonly string[] = type === 'core' ? [...(schemaVersion === 2 ? FORMAT2_CORE_LISTS : coreLists), ...(Object.hasOwn(state, 'books') ? ['books'] : []), ...(Object.hasOwn(state, 'mares') ? ['mares'] : []), ...['workJobs', 'workExceptions', 'workShifts', 'sleepEntries', 'foodEntries', 'pantryFoods', 'idiomas', 'leiturasDoOraculo', 'notasDoOraculo', 'tiragensDoOraculo', 'cuidadosDoBaralho', 'estudoDoOraculo', 'baralhosDoOraculo', 'consultasDoOraculo', 'metasDoCeu', 'pessoasDoAstrolabio', 'diarioDoCeu', 'cofreItens', 'cofreLancamentos', 'leiturasDosChakras', 'liceuItens', 'liceuRegistros', 'lacosItens', 'lacosMomentos', 'saudeItens', 'saudeRegistros', 'atelieItens', 'atelieRegistros', 'moradaItens', 'moradaRegistros', 'espelhoItens', 'arcadiaItens', 'arcadiaRegistros', 'listasItens', 'alimentosEmCasa', 'jardimItens', 'jardimRegistros', 'bestiarioItens', 'bestiarioRegistros', 'altarItens', 'altarRegistros'].filter(name => Object.hasOwn(state, name))] : fitnessLists;
  const objects: readonly string[] = type === 'core' ? (schemaVersion === 2 ? FORMAT2_CORE_OBJECTS : coreObjects) : fitnessObjects;
  exactKeys(state, [...lists, ...objects, ...(type === 'core' ? [] : ['activeNativeSession'])]);
  if (type === 'fitness' && state.activeNativeSession !== null && !object(state.activeNativeSession)) fail('Dados de progresso incompletos.');
  if (lists.some(key => !Array.isArray(state[key])) || objects.some(key => !object(state[key]))) fail('Dados de progresso incompletos.');
}
function checkSnapshot(value: unknown, schemaVersion: SchemaVersion = 1): asserts value is ProgressSnapshot {
  if (!object(value)) fail('Este arquivo não é um backup de progresso.');
  exactKeys(value, ['format', 'schemaVersion', 'appVersion', 'createdAt', 'source', 'stores']);
  if (value.format !== BACKUP_FORMAT || value.schemaVersion !== schemaVersion) fail('Formato de backup não suportado.');
  if (typeof value.appVersion !== 'string' || typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt))) fail('Metadados do backup inválidos.');
  if (!object(value.source) || !object(value.stores)) fail('Origem ou partes do backup ausentes.');
  exactKeys(value.source, ['origin']); exactKeys(value.stores, ['core', 'fitness']);
  if (typeof value.source.origin !== 'string') fail('Origem do backup inválida.');
  checkStore(value.stores.core, 'core', schemaVersion); checkStore(value.stores.fitness, 'fitness');
  checkJson(value);
}
function checkSize(text: string) {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) fail('O backup excede o limite de 20 MB. Nenhum dado foi alterado.');
}
/** Shared structural boundary for already parsed storage envelopes; no writes or coercion. */
export function validateProgressSnapshot(value: unknown): asserts value is ProgressSnapshot {
  checkSnapshot(value);
}
async function checksum(snapshot: object): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(snapshot)));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
/** Serializes synchronously before hashing so edits during the await cannot change the archive. */
/**
 * `readable` indents the text for a file a person may open (the exported copy). Everything else is compact:
 * indentation only made the account saves ~40% larger (item 10, 01/12/2026); the checksum ignores it.
 */
export async function createProgressBackup(input: ProgressSnapshot, options: { readable?: boolean } = {}): Promise<string> {
  checkJson(input);
  const serialized = JSON.stringify(input);
  checkSize(serialized);
  const snapshot: unknown = JSON.parse(serialized);
  checkSnapshot(snapshot);
  const saved = toFormat2(snapshot);
  if (!saved) fail('Este progresso não pôde ser salvo de forma exata. Nenhum dado foi alterado.');
  const result = JSON.stringify({ ...saved, checksum: { algorithm: 'SHA-256', value: await checksum(saved) } }, null, options.readable ? 2 : undefined);
  checkSize(result);
  return result;
}
export async function inspectProgressBackup(text: string): Promise<{ backup: ProgressBackup; summary: BackupSummary }> {
  checkSize(text);
  let value: unknown;
  try { value = JSON.parse(text); } catch { return fail('Não foi possível ler o JSON. Escolha um backup exportado pelo Grimório.'); }
  if (!object(value)) fail('Este arquivo não é um backup de progresso.');
  exactKeys(value, ['format', 'schemaVersion', 'appVersion', 'createdAt', 'source', 'stores', 'checksum']);
  const { checksum: signature, ...snapshot } = value;
  checkSnapshot(snapshot, SAVED_FORMAT);
  if (!object(signature) || signature.algorithm !== 'SHA-256' || typeof signature.value !== 'string' || !/^[a-f0-9]{64}$/.test(signature.value)) fail('Verificação de integridade ausente ou inválida.');
  exactKeys(signature, ['algorithm', 'value']);
  if (await checksum(snapshot) !== signature.value) fail('O conteúdo mudou desde a exportação. Nenhum dado foi alterado.');
  // Back to the memory shape, checked as the app holds it.
  const memory = fromFormat2(snapshot);
  checkSnapshot(memory);
  return { backup: { ...memory, checksum: { algorithm: 'SHA-256', value: await checksum(memory) } }, summary: summarizeProgress(memory) };
}
/** Summary of an already validated snapshot; never use this as an input validator. */
export function summarizeProgress(snapshot: ProgressSnapshot): BackupSummary {
  const core = snapshot.stores.core.state;
  const fitness = snapshot.stores.fitness.state;
  const count = (value: unknown) => Array.isArray(value) ? value.length : 0;
  return { createdAt: snapshot.createdAt, appVersion: snapshot.appVersion, origin: snapshot.source.origin,
    tasks: count(core.tasks), habits: count(core.habits), quests: count(core.quests), projects: count(core.projects), drafts: count(core.drafts), executions: count(core.executionLogs),
    sessions: count(fitness.nativeHistory) };
}

/** Format 2 of a checked snapshot, or `null` when the way back would not reproduce it exactly. */
function toFormat2(snapshot: ProgressSnapshot): RecordValue | null {
  const core = encodeCoreFaithfully(snapshot.stores.core.state);
  if (!core) return null;
  const encoded: unknown = JSON.parse(JSON.stringify({ ...snapshot, schemaVersion: 2, stores: { core: { ...snapshot.stores.core, state: core }, fitness: snapshot.stores.fitness } }));
  try { checkSnapshot(encoded, 2); } catch { return null; }
  return encoded as unknown as RecordValue;
}
/** The memory shape of a checked format 2 snapshot. */
function fromFormat2(snapshot: ProgressSnapshot): ProgressSnapshot {
  const decoded = decodeCore(snapshot.stores.core.state);
  return JSON.parse(JSON.stringify({ ...snapshot, schemaVersion: 1, stores: { core: { ...snapshot.stores.core, state: decoded }, fitness: snapshot.stores.fitness } })) as ProgressSnapshot;
}

/**
 * The two stores as they are saved: the main store in format 2, with Dates normalized as the archive
 * does. Two snapshots with the same saved stores hold the same progress.
 */
export function savedStores(snapshot: ProgressSnapshot): RecordValue {
  const stores = JSON.parse(JSON.stringify(snapshot.stores)) as { core: StoreArchive; fitness: StoreArchive };
  return { ...stores, core: { ...stores.core, state: encodeCore(stores.core.state) } };
}
