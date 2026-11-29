/* Revisão local de arquivos de progresso. Este arquivo não acessa rede nem armazenamento. */
(function (root) {
  'use strict';
  const LIMIT = 20 * 1024 * 1024;
  const CORE_LISTS = [
    ['executionLogs', 'Histórico de execução'], ['accounts', 'Perfis'],
    ['customAreas', 'Áreas próprias'], ['actions', 'Ações'],
    ['tasks', 'Rituais'], ['habits', 'Ciclos'],
    ['cycleSequences', 'Sequências de ciclos'], ['sequenceMemberships', 'Vínculos das sequências'],
    ['commitments', 'Compromissos'], ['projects', 'Projetos'],
    ['quests', 'Jornadas'], ['drafts', 'Rascunhos'],
  ];
  const CORE_OBJECTS = [
    ['user', 'Perfil e XP'], ['onboarding', 'Configuração inicial'],
    ['customSubareas', 'Subáreas próprias'],
    ['linkedSubareasByAreaId', 'Vínculos de áreas e subáreas'],
    ['accountDataById', 'Cópias de perfis no armazenamento'],
  ];
  const FITNESS_NAMES = {
    workouts: 'Treinos salvos', sessions: 'Sessões de treino',
    exercisesCatalog: 'Catálogo de exercícios', bodyMeasurements: 'Medidas corporais',
    strengthRecords: 'Recordes de força', strengthProgressPoints: 'Evolução de força',
    strengthStat: 'Estatísticas de força', gamificationLedger: 'Registro de pontos de treino',
    ratings: 'Avaliações de treino', nativeCheckins: 'Check-ins de treino',
    nativeCatalog: 'Catálogo nativo de exercícios', templates: 'Modelos de treino',
    sequences: 'Sequências de treino', activeNativeSession: 'Sessão ativa de treino',
    nativeHistory: 'Histórico de treino',
  };
  const XP_KEYS = ['xp_earth', 'xp_fire', 'xp_water', 'xp_air'];
  function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (object(value)) return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    return JSON.stringify(value) ?? 'null';
  }
  function hex(bytes) { return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function digest(text) {
    if (!root.crypto?.subtle) throw new Error('Este navegador não permite a verificação SHA-256. Abra a página no Chrome ou Edge atualizado.');
    return hex(await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  }
  async function parseArchive(text, filename) {
    if (new TextEncoder().encode(text).length > LIMIT) throw new Error(filename + ': arquivo acima do limite de 20 MB.');
    let archive;
    try { archive = JSON.parse(text); } catch { throw new Error(filename + ': JSON inválido.'); }
    if (!object(archive) || archive.format !== 'conselho-elemental-progress' || archive.schemaVersion !== 1
      || !object(archive.stores) || !object(archive.stores.core?.state) || !object(archive.stores.fitness?.state)
      || archive.stores.core.key !== 'conselho-elemental-storage'
      || archive.stores.fitness.key !== 'dominio-do-mago-workout-storage-v1'
      || !object(archive.checksum) || archive.checksum.algorithm !== 'SHA-256'
      || !/^[a-f0-9]{64}$/.test(archive.checksum.value)) {
      throw new Error(filename + ': estrutura de backup incompatível.');
    }
    const { checksum, ...snapshot } = archive;
    if (await digest(JSON.stringify(snapshot)) !== checksum.value) throw new Error(filename + ': a verificação de integridade falhou.');
    return { archive, filename, sha256: await digest(text) };
  }
  function label(value, fallback) {
    if (!object(value)) return String(value ?? fallback);
    for (const key of ['title', 'name', 'label', 'workoutName', 'taskTitle', 'description']) {
      if (typeof value[key] === 'string' && value[key].trim()) return value[key].trim();
    }
    return fallback;
  }
  function rowsFrom(value, section, path, scope) {
    const rows = [];
    if (Array.isArray(value)) {
      const seen = new Map();
      value.forEach((item, index) => {
        const rawId = typeof item === 'string' && item ? item
          : object(item) && typeof item.id === 'string' && item.id ? item.id : null;
        const count = rawId === null ? 0 : seen.get(rawId) ?? 0;
        if (rawId !== null) seen.set(rawId, count + 1);
        const identity = rawId === null ? '#índice:' + index : rawId + (count ? '#repetido:' + count : '');
        rows.push({ key: section + '/' + scope + '/' + identity, section, path: path + '[' + index + ']',
          scope, identity, label: label(item, 'Registro ' + (index + 1)), value: item,
          ambiguous: rawId === null || count > 0 });
      });
    } else if (object(value)) {
      for (const [key, item] of Object.entries(value)) {
        rows.push({ key: section + '/' + scope + '/' + key, section, path: path + '[' + JSON.stringify(key) + ']',
          scope, identity: key, label: label(item, key), value: item, ambiguous: false });
      }
    } else if (value !== null && value !== undefined) {
      rows.push({ key: section + '/' + scope + '/valor', section, path, scope, identity: 'valor',
        label: label(value, 'Valor'), value, ambiguous: false });
    }
    return rows;
  }
  function extract(parsed) {
    const archive = parsed.archive;
    const core = archive.stores.core.state;
    const fitness = archive.stores.fitness.state;
    const sections = new Map();
    function add(group, title, value, path, scope = 'principal') {
      const section = group + ' / ' + title;
      if (!sections.has(section)) sections.set(section, []);
      sections.get(section).push(...rowsFrom(value, section, path, scope));
    }
    for (const [key, title] of CORE_LISTS) add('Jornada', title, core[key], 'stores.core.state.' + key);
    for (const [key, title] of CORE_OBJECTS) {
      if ((key === 'customSubareas' || key === 'linkedSubareasByAreaId') && object(core[key])) {
        const section = 'Jornada / ' + title;
        if (!sections.has(section)) sections.set(section, []);
        for (const [areaId, items] of Object.entries(core[key])) {
          sections.get(section).push(...rowsFrom(items, section,
            'stores.core.state.' + key + '[' + JSON.stringify(areaId) + ']', areaId));
        }
      } else add('Jornada', title, core[key], 'stores.core.state.' + key);
    }
    for (const [type, title] of [['accountDataById', 'Treinos'], ['nativeDataById', 'Treinos nativos']]) {
      const accounts = fitness[type];
      if (!object(accounts)) continue;
      const allFields = new Set(Object.values(accounts).filter(object).flatMap(value => Object.keys(value)));
      for (const field of allFields) {
        const section = title + ' / ' + (FITNESS_NAMES[field] || field);
        if (!sections.has(section)) sections.set(section, []);
        for (const [accountId, data] of Object.entries(accounts)) {
          if (!object(data)) continue;
          sections.get(section).push(...rowsFrom(data[field], section,
            'stores.fitness.state.' + type + '[' + JSON.stringify(accountId) + '].' + field, accountId));
        }
      }
    }
    return { sections, xp: XP_KEYS.reduce((sum, key) => sum + (Number(core.user?.[key]) || 0), 0) };
  }
  function compare(local, pending, online) {
    const a = extract(local), b = pending ? extract(pending) : null, c = extract(online);
    const names = [...new Set([...a.sections.keys(), ...(b?.sections.keys() || []), ...c.sections.keys()])];
    const sections = names.map(name => {
      const localRows = a.sections.get(name) || [], pendingRows = b?.sections.get(name) || [], onlineRows = c.sections.get(name) || [];
      const byLocal = new Map(localRows.map(row => [row.key, row]));
      const byPending = new Map(pendingRows.map(row => [row.key, row]));
      const byOnline = new Map(onlineRows.map(row => [row.key, row]));
      const keys = [...new Set([...byLocal.keys(), ...byOnline.keys(), ...byPending.keys()])];
      return { name, counts: { local: localRows.length, pending: b ? pendingRows.length : null, online: onlineRows.length },
        rows: keys.map(key => {
          const here = byLocal.get(key), attempt = byPending.get(key), remote = byOnline.get(key);
          const status = !here ? 'Só na conta' : !remote ? 'Só no PC'
            : canonical(here.value) === canonical(remote.value) ? 'Igual' : 'Diferente';
          const pendingStatus = !b ? 'Não carregada' : !here && attempt ? 'Só na tentativa'
            : here && !attempt ? 'Ausente na tentativa'
            : here && attempt && canonical(here.value) === canonical(attempt.value) ? 'Igual ao PC' : 'Diferente do PC';
          return { key, here, attempt, remote, status, pendingStatus };
        }) };
    });
    const localCore = local.archive.stores.core.state, onlineCore = online.archive.stores.core.state;
    const localFitness = local.archive.stores.fitness.state, onlineFitness = online.archive.stores.fitness.state;
    return { sections, xp: { local: a.xp, pending: b?.xp ?? null, online: c.xp },
      sameCore: !!b && canonical(local.archive.stores.core.state) === canonical(pending.archive.stores.core.state),
      sameFitness: !!b && canonical(local.archive.stores.fitness.state) === canonical(pending.archive.stores.fitness.state),
      sameUserId: localCore.user?.id === onlineCore.user?.id,
      sameFitnessAccountId: localFitness.currentAccountId === onlineFitness.currentAccountId,
      sameOrigin: local.archive.source.origin === online.archive.source.origin,
      sameVersion: local.archive.appVersion === online.archive.appVersion };
  }
  function plan(local, pending, online, selected) {
    return { format: 'conselho-elemental-revisao-local', version: 1, createdAt: new Date().toISOString(),
      aviso: 'Plano de revisão. Não altera o PC nem o Supabase. Exclusões dependem de validação dos vínculos e recibos.',
      arquivos: { pc: { nome: local.filename, sha256: local.sha256 },
        tentativa: pending ? { nome: pending.filename, sha256: pending.sha256 } : null,
        conta: { nome: online.filename, sha256: online.sha256 } },
      propostasExclusao: selected.map(item => ({ entidade: item.section, id: item.identity,
        escopo: item.scope, caminho: item.path, nome: item.label,
        situacao: item.status, identidadeAmbigua: item.ambiguous })) };
  }
  root.ArchiveReview = { parseArchive, extract, compare, plan, canonical };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ArchiveReview;
})(typeof globalThis !== 'undefined' ? globalThis : this);
