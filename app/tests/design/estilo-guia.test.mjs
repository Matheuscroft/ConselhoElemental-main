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
  'YogaPoseDetail.tsx', 'CalisteniaExerciseDetail.tsx', 'fitness/WorkoutPreview.tsx', // só redirecionam para os Treinos
  'Yoga.tsx', 'Calistenia.tsx', // páginas antigas sem rota; as modalidades vivem em /treinos
  'fitness/WorkoutSummary.tsx', // as molduras vêm de WorkoutSummaryView (components/fitness-kit)
  'fitness/HealthInsights.tsx', // as molduras vêm dos painéis da Saúde (saude-painel, corpo-trabalhado)
  'Invocar.tsx', // assistente em folha; o guia vem do escopo .invocar-pagina em invocation.css
  'CriarPersonagem.tsx', 'ElementalPreview.tsx', 'Onboarding.tsx', 'Orbitas.tsx', // cenas, não módulos
]);

/**
 * Ainda no padrão antigo, na fila do redesenho. Esta lista só encolhe:
 * ao passar uma tela para o guia, tire-a daqui (o teste avisa).
 */
const AINDA_NO_PADRAO_ANTIGO = new Set([]);

/** Lua e Estações dividem a mesma moldura de página, que já traz o topo do guia. */
const temTopoDeGuia = (texto) => /ds-topo-guia|ds-moldura|<PaginaDoCeu /.test(texto);

test('a moldura das páginas do céu traz o caminho, o topo do guia e as abas', () => {
  const moldura = readFileSync(resolve(root, 'src/components/cycles/ceu/PaginaDoCeu.tsx'), 'utf8');
  for (const peca of ['ds-trilha', 'ds-topo-guia', 'abas-pagina']) assert.ok(moldura.includes(peca), `falta ${peca}`);
});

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
