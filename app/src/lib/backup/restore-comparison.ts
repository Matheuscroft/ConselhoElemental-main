import { createProgressBackup, inspectProgressBackup, savedStores, type ProgressSnapshot } from './progress-backup';
import { auditCriticalProgress, type CriticalProgressAudit } from './critical-progress';

type Data = Record<string, unknown>;
export interface ComparisonRow {
  label: string; before: number; after: number; added: number; removed: number; changed: number;
}
export interface RestoreComparison {
  audit: CriticalProgressAudit;
  baseline: string; fileCreatedAt: string; fileVersion: string;
  sameOrigin: boolean; sameVersion: boolean;
  rows: ComparisonRow[];
  xp: { label: string; before: number | null; after: number | null }[];
}
const sections = [
  ['tasks', 'Encargos principais'], ['habits', 'Ciclos principais'], ['quests', 'Jornadas'],
  ['projects', 'Grandes obras'], ['drafts', 'Rascunhos'], ['actions', 'Ações'],
  ['executionLogs', 'Registros de execução'], ['cycleSequences', 'Sequências de ciclos'],
  ['sequenceMemberships', 'Vínculos nas sequências'], ['commitments', 'Compromissos'],
  ['customAreas', 'Áreas personalizadas'],
] as const;
const xpKeys = [['xp_earth', 'Terra'], ['xp_fire', 'Fogo'], ['xp_water', 'Água'], ['xp_air', 'Ar']] as const;
function record(value: unknown): value is Data { return !!value && typeof value === 'object' && !Array.isArray(value); }
function invalid(): never { throw new Error('Não foi possível comparar a estrutura detalhada desta cópia. Nenhum dado foi alterado.'); }
/** Key ordering is immaterial; array ordering and all nested data remain meaningful. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (record(value)) return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
export function progressFingerprint(snapshot: ProgressSnapshot): string {
  // Compared as saved (format 2): what is derived, or a stale copy, is not progress.
  return canonical(savedStores(snapshot));
}
function index(value: unknown): Map<string, Data> {
  if (!Array.isArray(value)) invalid();
  const result = new Map<string, Data>();
  for (const item of value) {
    if (!record(item) || typeof item.id !== 'string' || !item.id || result.has(item.id)) invalid();
    result.set(item.id, item);
  }
  return result;
}
function row(label: string, before: unknown = [], after: unknown = []): ComparisonRow {
  const a = index(before), b = index(after);
  return { label, before: a.size, after: b.size,
    added: [...b.keys()].filter(id => !a.has(id)).length,
    removed: [...a.keys()].filter(id => !b.has(id)).length,
    changed: [...b].filter(([id, item]) => a.has(id) && canonical(a.get(id)) !== canonical(item)).length };
}
interface Progress { core: Data; workouts: Data }
function progressOf(snapshot: ProgressSnapshot): Progress {
  const core = snapshot.stores.core.state;
  if (!record(core.user) || sections.some(([key]) => !Array.isArray(core[key]))) invalid();
  return { core, workouts: snapshot.stores.fitness.state };
}
function xp(data: Data | undefined, key: string): number | null {
  if (!data) return null;
  if (!record(data.user)) invalid();
  const value = data.user[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value;
}
function rows(a: Progress, b: Progress): ComparisonRow[] {
  const result = sections.map(([key, label]) => row(label, a.core[key] ?? [], b.core[key] ?? []));
  // Only there when one side has a shelf.
  const shelf = (p: Progress) => Array.isArray(p.core.books) ? p.core.books : [];
  if (shelf(a).length || shelf(b).length) result.push(row('Livros', shelf(a), shelf(b)));
  // Registros de humor (Maré), also only when one side has them.
  const tides = (p: Progress) => Array.isArray(p.core.mares) ? p.core.mares : [];
  if (tides(a).length || tides(b).length) result.push(row('Registros da Maré', tides(a), tides(b)));
  // Ofício (ADR-008), only when one side has it.
  const work = (p: Progress, name: string) => Array.isArray(p.core[name]) ? p.core[name] as unknown[] : [];
  for (const [name, label] of [['workJobs', 'Ofícios'], ['workExceptions', 'Exceções do Ofício'], ['workShifts', 'Turnos do Ofício'], ['sleepEntries', 'Registros de sono'], ['foodEntries', 'Lançamentos de alimentação'], ['pantryFoods', 'Alimentos da despensa'], ['idiomas', 'Idiomas'], ['leiturasDoOraculo', 'Leituras do Oráculo'], ['notasDoOraculo', 'Anotações das cartas'], ['tiragensDoOraculo', 'Tiragens próprias do Oráculo'], ['cuidadosDoBaralho', 'Cuidados do baralho'], ['estudoDoOraculo', 'Estudo das cartas'], ['baralhosDoOraculo', 'Meus baralhos'], ['consultasDoOraculo', 'Consultas a outras artes'], ['metasDoCeu', 'Metas da estação, do signo e da Lua'], ['pessoasDoAstrolabio', 'Pessoas do Astrolábio'], ['cofreItens', 'Contas, assinaturas e dívidas do Cofre'], ['cofreLancamentos', 'Movimentos do Cofre'], ['diarioDoCeu', 'Notas do diário do céu'], ['leiturasDosChakras', 'Leituras e práticas dos chakras'], ['liceuItens', 'Cursos e disciplinas do Liceu'], ['liceuRegistros', 'Aulas e estudo do Liceu'], ['lacosItens', 'Pessoas e grupos do Laços'], ['lacosMomentos', 'Momentos e rolês do Laços'], ['saudeItens', 'Problemas e profissionais da Enfermaria'], ['saudeRegistros', 'Atendimentos e notas da Enfermaria'], ['atelieItens', 'Artes, obras e eventos do Ateliê'], ['atelieRegistros', 'Sessões do Ateliê'], ['moradaItens', 'Bens, cuidados e listas da Morada'], ['moradaRegistros', 'Histórico de cuidados e faxinas da Morada'], ['espelhoItens', 'Ajustes, manutenções, rotinas, produtos, guarda-roupa e registros de fotos do Espelho'], ['arcadiaItens', 'Fila e limites da Arcádia'], ['arcadiaRegistros', 'Momentos de lazer'], ['listasItens', 'Listas, itens e desejos'], ['alimentosEmCasa', 'Alimentos em casa'], ['jardimItens', 'Plantas e cuidados do Jardim'], ['jardimRegistros', 'Regas e cuidados feitos no Jardim'], ['bestiarioItens', 'Bichos, rotina e cuidados do Bestiário'], ['bestiarioRegistros', 'Rotina feita, vacinas, consultas e peso no Bestiário'], ['altarItens', 'Altar'], ['altarRegistros', 'Diário do Altar']] as const) {
    if (work(a, name).length || work(b, name).length) result.push(row(label, work(a, name), work(b, name)));
  }
  result.push(row('Treinos salvos', a.workouts.templates ?? [], b.workouts.templates ?? []));
  result.push(row('Histórico de treinos', a.workouts.nativeHistory ?? [], b.workouts.nativeHistory ?? []));
  // All other fields (subareas, character, onboarding, custom exercises, measurements,
  // active sessions, etc.) are compared too; nothing is silently called equal.
  const remainder = (p: Progress) => {
    const c = { ...p.core }, w = { ...p.workouts };
    for (const [key] of sections) delete c[key];
    delete c.books; delete c.mares; delete c.workJobs; delete c.workExceptions; delete c.workShifts; delete c.sleepEntries; delete c.foodEntries; delete c.pantryFoods; delete c.idiomas; delete c.leiturasDoOraculo; delete c.notasDoOraculo; delete c.tiragensDoOraculo; delete c.cuidadosDoBaralho; delete c.estudoDoOraculo; delete c.baralhosDoOraculo; delete c.consultasDoOraculo; delete c.metasDoCeu; delete c.pessoasDoAstrolabio; delete c.diarioDoCeu; delete c.cofreItens; delete c.cofreLancamentos; delete c.leiturasDosChakras; delete c.liceuItens; delete c.liceuRegistros; delete c.lacosItens; delete c.lacosMomentos; delete c.saudeItens; delete c.saudeRegistros; delete c.atelieItens; delete c.atelieRegistros; delete c.moradaItens; delete c.moradaRegistros; delete c.espelhoItens; delete c.arcadiaItens; delete c.arcadiaRegistros; delete c.listasItens; delete c.alimentosEmCasa; delete c.jardimItens; delete c.jardimRegistros; delete c.bestiarioItens; delete c.bestiarioRegistros; delete c.altarItens; delete c.altarRegistros;
    delete w.templates; delete w.nativeHistory;
    return [{ id: 'other', core: c, workouts: w }];
  };
  result.push(row('Demais dados', remainder(a), remainder(b)));
  return result;
}
export async function compareProgressBackup(text: string, current: ProgressSnapshot): Promise<RestoreComparison> {
  // Freeze the current snapshot before any await and validate both envelopes.
  const frozen = JSON.parse(JSON.stringify(current)) as ProgressSnapshot;
  const [incoming, local] = await Promise.all([
    inspectProgressBackup(text),
    createProgressBackup(frozen).then(inspectProgressBackup),
  ]);
  const a = progressOf(local.backup), b = progressOf(incoming.backup);
  return { audit: auditCriticalProgress(incoming.backup), baseline: progressFingerprint(frozen), fileCreatedAt: incoming.backup.createdAt,
    fileVersion: incoming.backup.appVersion,
    sameOrigin: frozen.source.origin === incoming.backup.source.origin,
    sameVersion: frozen.appVersion === incoming.backup.appVersion,
    rows: rows(a, b),
    xp: xpKeys.map(([key, label]) => ({ label, before: xp(a.core, key), after: xp(b.core, key) })),
  };
}
