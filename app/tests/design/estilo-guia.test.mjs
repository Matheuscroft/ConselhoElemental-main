import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// Estilo do guia de campo (docs/02-Platform-Architecture/11-Estilo-do-Guia.md).
const root = fileURLToPath(new URL('../../', import.meta.url));
const pastaDasPaginas = resolve(root, 'src/pages');
// Inclui as subpastas (fitness, temporal): o nome é o caminho relativo, ex. 'temporal/TemporalWeekPage.tsx'.
const paginas = readdirSync(pastaDasPaginas, { recursive: true })
  .map((nome) => String(nome).split('\\').join('/'))
  .filter((nome) => nome.endsWith('.tsx'));
const ler = (nome) => readFileSync(resolve(pastaDasPaginas, nome), 'utf8');

/** Telas que não são página de módulo, ou com topo próprio aprovado por Fábio. */
const FORA_DO_GUIA = new Set([
  'Chakras.tsx', 'Oraculo.tsx', // topo próprio, aprovado em 19/12/2026
  'temporal/TemporalLayout.tsx', 'fitness/FitnessRoot.tsx', // moldura de rotas, o conteúdo vem das páginas filhas
  'Lua.tsx', // capa de aba; as molduras do guia vêm de LuaPalco (components/cycles/ceu)
  'Invocar.tsx', // assistente em folha; o guia vem do escopo .invocar-pagina em invocation.css
  'CriarPersonagem.tsx', 'ElementalPreview.tsx', 'Onboarding.tsx', 'Orbitas.tsx', // cenas, não módulos
]);

/**
 * Ainda no padrão antigo, na fila do redesenho. Esta lista só encolhe:
 * ao passar uma tela para o guia, tire-a daqui (o teste avisa).
 */
const AINDA_NO_PADRAO_ANTIGO = new Set([
  'Calistenia.tsx', 'CalisteniaExerciseDetail.tsx', 'CassinoArcano.tsx', 'Corpo.tsx',
  'Yoga.tsx', 'YogaPoseDetail.tsx',
  // Subpastas, que o teste passou a ver em 19/12/2026.
  'fitness/ActiveFitnessSession.tsx', 'fitness/HealthDashboard.tsx', 'fitness/HealthInsights.tsx',
  'fitness/HealthWeeklySummary.tsx', 'fitness/NativeWorkoutPreview.tsx', 'fitness/WorkoutHistory.tsx',
  'fitness/WorkoutPreview.tsx', 'fitness/WorkoutSummary.tsx',
  'temporal/TemporalCalendarPage.tsx', 'temporal/TemporalMonthPage.tsx', 'temporal/TemporalWeekPage.tsx',
  'temporal/TemporalYearPage.tsx',
]);

const temTopoDeGuia = (texto) => /ds-topo-guia|ds-moldura/.test(texto);

test('toda página de módulo usa o estilo do guia', () => {
  const semGuia = paginas.filter((nome) =>
    !FORA_DO_GUIA.has(nome) && !AINDA_NO_PADRAO_ANTIGO.has(nome) && !temTopoDeGuia(ler(nome)));
  assert.deepEqual(semGuia, [], `Página nova fora do estilo do guia: use ds-topo-guia e ds-moldura (${semGuia.join(', ')})`);
});

test('a fila do padrão antigo só tem telas que ainda não foram passadas', () => {
  const jaPassadas = [...AINDA_NO_PADRAO_ANTIGO].filter((nome) => paginas.includes(nome) && temTopoDeGuia(ler(nome)));
  assert.deepEqual(jaPassadas, [], `Já estão no guia; tire-as de AINDA_NO_PADRAO_ANTIGO: ${jaPassadas.join(', ')}`);
});

test('módulo volta para a própria área, nunca direto para Pilares', () => {
  const voltamParaPilares = paginas.filter((nome) =>
    !nome.startsWith('Pilar') && /className="ds-elo"\s+to="\/pilares"/.test(ler(nome)));
  assert.deepEqual(voltamParaPilares, [], `Use areaHref(elemento, área): ${voltamParaPilares.join(', ')}`);
});
