/**
 * Corpo trabalhado (ADR-021): o peso de cada músculo em cada exercício do catálogo, pela série fracionada
 * (Pelland et al., 2026). `direto` vale 1, `indireto` vale 0,5 e `participa` aparece sem somar. Na yoga, `alonga`
 * (principal) e `alongaTambem` contam minutos na aba de mobilidade e alongamento.
 *
 * As tabelas e as fontes estão no ADR-021; aqui só a tradução para ids. Só apresentação: não toca em pontuação.
 */
import type { MuscleGroupId } from '@/types/workout';

export interface PesosDoExercicio {
  direto: readonly MuscleGroupId[];
  indireto?: readonly MuscleGroupId[];
  participa?: readonly MuscleGroupId[];
  alonga?: readonly MuscleGroupId[];
  alongaTambem?: readonly MuscleGroupId[];
}

// Nomes curtos, só para a tabela caber na leitura.
const PS: MuscleGroupId = 'sternal_chest', PSUP: MuscleGroupId = 'upper_chest';
const DA: MuscleGroupId = 'front_delts', DL: MuscleGroupId = 'side_delts', DP: MuscleGroupId = 'rear_delts';
const BI: MuscleGroupId = 'biceps', TRI: MuscleGroupId = 'triceps', ANT: MuscleGroupId = 'forearms';
const AB: MuscleGroupId = 'core', OB: MuscleGroupId = 'obliques', SER: MuscleGroupId = 'serratus', FQ: MuscleGroupId = 'hip_flexors';
const CA: MuscleGroupId = 'upper_back', DOR: MuscleGroupId = 'lats', LOM: MuscleGroupId = 'lower_back';
const GLU: MuscleGroupId = 'glutes', QUA: MuscleGroupId = 'quadriceps', POS: MuscleGroupId = 'hamstrings', ADU: MuscleGroupId = 'adductors';
const PAN: MuscleGroupId = 'calves', TIB: MuscleGroupId = 'tibialis';

const p = (direto: MuscleGroupId[], indireto: MuscleGroupId[] = [], participa: MuscleGroupId[] = [], alonga: MuscleGroupId[] = [], alongaTambem: MuscleGroupId[] = []): PesosDoExercicio =>
  ({ direto, indireto, participa, alonga, alongaTambem });

/** A mesma linha para vários exercícios, com um prefixo de id. */
function linhas(prefixo: string, grupos: ReadonlyArray<[string[], PesosDoExercicio]>): Array<[string, PesosDoExercicio]> {
  return grupos.flatMap(([ids, pesos]) => ids.map((id): [string, PesosDoExercicio] => [`${prefixo}${id}`, pesos]));
}

const MUSCULACAO = linhas('strength-', [
  [['bench-press-barbell', 'bench-press-dumbbell', 'chest-press-machine', 'plate-loaded-chest-press', 'smith-bench-press', 'dumbbell-floor-press', 'cable-chest-isometric'], p([PS, PSUP], [DA, TRI])],
  [['cable-chest-press'], p([PS, PSUP], [DA, TRI], [AB])],
  [['incline-bench-press-barbell', 'incline-bench-press-dumbbell'], p([PSUP], [PS, DA, TRI])],
  [['decline-bench-press-barbell', 'decline-bench-press-dumbbell'], p([PS], [PSUP, DA, TRI])],
  [['close-grip-bench-press'], p([TRI, PS], [PSUP, DA])],
  [['dumbbell-chest-fly', 'pec-deck-fly', 'cable-crossover-mid', 'cable-fly-high-low'], p([PS], [DA, PSUP], [BI])],
  [['cable-fly-low-high'], p([PSUP], [DA, PS], [BI])],
  [['dumbbell-shoulder-press', 'machine-shoulder-press', 'smith-overhead-press', 'shoulder-press-isometric'], p([DA], [DL, TRI, PSUP], [CA, SER])],
  [['barbell-overhead-press'], p([DA], [DL, TRI, PSUP], [CA, SER, AB])],
  [['dumbbell-lateral-raise', 'cable-lateral-raise', 'machine-lateral-raise'], p([DL], [DP, CA])],
  [['dumbbell-front-raise', 'cable-front-raise'], p([DA], [PSUP])],
  [['barbell-bent-over-row', 'barbell-underhand-row', 'pendlay-row'], p([DOR, CA], [DP, BI], [LOM, ANT])],
  [['one-arm-dumbbell-row', 'single-arm-cable-row'], p([DOR, CA], [DP, BI], [AB, ANT])],
  [['chest-supported-dumbbell-row', 'seated-cable-row', 'machine-seated-row', 'cable-row-isometric'], p([DOR, CA], [DP, BI], [ANT])],
  [['reverse-pec-deck', 'dumbbell-rear-delt-fly'], p([DP, CA])],
  [['face-pull'], p([DP, CA], [], [BI])],
  [['cable-external-rotation'], p([DP], [CA])],
  [['lat-pulldown-wide', 'lat-pulldown-neutral', 'lat-pulldown-underhand', 'assisted-pullup-machine'], p([DOR], [BI, CA, DP], [ANT, AB])],
  [['straight-arm-pulldown'], p([DOR], [TRI], [AB])],
  [['cable-pullover', 'dumbbell-pullover'], p([DOR], [TRI, PS], [AB])],
  [['barbell-back-squat'], p([QUA, GLU, ADU], [], [POS, LOM, PAN, AB])],
  [['goblet-squat-dumbbell', 'smith-squat', 'hack-squat-machine', 'leg-press-45', 'leg-press-horizontal'], p([QUA, GLU, ADU], [], [POS, PAN, AB])],
  [['barbell-front-squat'], p([QUA, GLU, ADU], [], [CA, AB])],
  [['bulgarian-split-squat-dumbbell', 'smith-bulgarian-split-squat'], p([QUA, GLU], [ADU], [POS, PAN, AB])],
  [['weighted-wall-sit'], p([QUA], [GLU], [AB])],
  [['leg-extension', 'single-leg-extension', 'leg-extension-isometric'], p([QUA])],
  [['barbell-deadlift'], p([GLU, POS, LOM], [QUA, ADU, CA, ANT], [AB])],
  [['barbell-romanian-deadlift', 'dumbbell-romanian-deadlift'], p([POS, GLU], [ADU, LOM], [ANT, AB])],
  [['good-morning-barbell'], p([POS, GLU], [ADU, LOM], [AB])],
  [['sumo-deadlift'], p([GLU, QUA, ADU], [POS, LOM, CA, ANT], [AB])],
  [['seated-leg-curl', 'lying-leg-curl', 'single-leg-curl'], p([POS], [PAN])],
  [['barbell-hip-thrust', 'smith-hip-thrust', 'glute-drive-machine', 'hip-thrust-isometric'], p([GLU], [POS, QUA, ADU], [AB])],
  [['cable-glute-kickback'], p([GLU], [POS], [AB])],
  [['hip-abduction-machine', 'cable-hip-abduction'], p([GLU], [], [AB])],
  [['hip-adduction-machine', 'cable-hip-adduction'], p([ADU], [], [AB])],
  [['standing-calf-raise-machine', 'seated-calf-raise', 'leg-press-calf-raise', 'dumbbell-calf-raise', 'single-leg-calf-raise-dumbbell'], p([PAN])],
  [['barbell-biceps-curl', 'ez-bar-curl', 'dumbbell-alternating-curl', 'dumbbell-supinating-curl', 'incline-dumbbell-curl', 'preacher-ez-curl', 'preacher-dumbbell-curl', 'preacher-machine-curl', 'concentration-curl', 'spider-curl', 'cable-curl-straight-bar', 'cable-curl-ez-bar', 'bayesian-cable-curl', 'cable-curl-isometric', 'dumbbell-curl-isometric'], p([BI], [ANT])],
  [['dumbbell-hammer-curl', 'cross-body-hammer-curl', 'cable-rope-hammer-curl', 'reverse-curl-ez', 'zottman-curl'], p([BI, ANT])],
  [['cable-triceps-pushdown-bar', 'cable-triceps-pushdown-rope', 'single-arm-cable-triceps', 'ez-skull-crusher', 'triceps-kickback-dumbbell', 'machine-triceps-extension', 'cable-triceps-isometric'], p([TRI], [], [ANT])],
  [['overhead-cable-triceps-extension', 'dumbbell-overhead-triceps-extension'], p([TRI], [], [ANT, DA, DL, DP])],
  [['barbell-shrug', 'dumbbell-shrug'], p([CA], [ANT])],
  [['farmer-carry-dumbbell'], p([ANT, CA], [AB, OB], [GLU, QUA, PAN])],
  [['cable-crunch', 'machine-crunch'], p([AB], [OB])],
  [['cable-woodchop', 'pallof-press-cable'], p([OB, AB], [], [DA, DL, DP])],
  [['weighted-plank-plate'], p([AB], [OB], [DA, GLU, QUA])],
  [['wrist-curl-barbell', 'reverse-wrist-curl-barbell', 'wrist-curl-cable', 'wrist-roller'], p([ANT])],
]);

const FLEXAO = p([PS, PSUP], [DA, TRI], [AB, SER]);
const BARRA = p([DOR], [BI, CA, DP], [PS, ANT, AB]);
const CHIN_UP = p([DOR], [BI, CA, PS], [ANT, AB]);
const AGACHAMENTO = p([QUA, GLU, ADU], [], [POS, PAN, AB]);
const ELEVACAO_DE_PERNAS = p([AB, FQ], [OB], [DOR, ANT]);

const CALISTENIA = linhas('calistenia-', [
  [['push-up', 'eccentric-push-up', 'pause-push-up', 'tempo-push-up', 'jump-push-up', 'knee-push-up', 'wall-push-up', 'incline-push-up', 'wide-push-up', 'archer-push-up'], FLEXAO],
  [['close-grip-push-up', 'diamond-push-up'], p([TRI, PS], [PSUP, DA], [AB, SER])],
  [['decline-push-up'], p([PSUP], [PS, DA, TRI], [AB])],
  [['pike-push-up'], p([DA], [TRI, PSUP, DL], [SER, AB])],
  [['scapular-push-up'], p([SER], [], [AB, PS, PSUP])],
  [['dips'], p([PS, TRI], [DA, PSUP], [AB])],
  [['pull-up', 'neutral-grip-pull-up', 'negative-pull-up', 'assisted-pull-up'], BARRA],
  [['chest-to-bar-pull-up'], p([DOR, CA], [BI, DP], [PS, ANT, AB])],
  [['chin-up', 'negative-chin-up', 'chin-up-top-hold', 'flexed-arm-hang'], CHIN_UP],
  [['muscle-up-transition'], p([DOR], [BI, CA, PS, TRI, DA], [ANT, AB])],
  [['australian-row'], p([DOR, CA], [DP, BI], [GLU, AB, ANT])],
  [['scapular-pull-up', 'scapular-australian-row', 'scapular-hang-hold', 'active-hang'], p([CA, DOR], [], [ANT])],
  [['dead-hang'], p([ANT], [], [DOR, DA, DL, DP])],
  [['bodyweight-squat', 'tempo-squat', 'pistol-squat'], AGACHAMENTO],
  [['jump-squat'], p([QUA, GLU, ADU], [PAN], [POS, AB])],
  [['bulgarian-split-squat', 'walking-lunge', 'reverse-lunge', 'step-up'], p([QUA, GLU], [ADU], [POS, PAN, AB])],
  [['lateral-lunge', 'sumo-squat'], p([GLU, ADU, QUA], [], [POS, PAN, AB])],
  [['glute-bridge', 'glute-bridge-single-leg'], p([GLU], [POS, QUA, ADU], [AB])],
  [['wall-sit'], p([QUA], [GLU], [AB])],
  [['step-calf-raise', 'single-leg-step-calf-raise'], p([PAN], [], [AB, GLU])],
  [['tibialis-raise-wall'], p([TIB])],
  [['crunch', 'toe-touch-crunch'], p([AB], [OB])],
  [['bicycle-crunch'], p([OB, AB], [FQ])],
  [['hanging-oblique-knee-raise'], p([OB, AB], [FQ], [DOR, ANT])],
  [['reverse-crunch', 'bent-knee-leg-raise-hover', 'v-up'], p([AB, FQ], [OB])],
  [['hanging-knee-raise', 'hanging-leg-raise', 'hanging-knee-raise-hold'], ELEVACAO_DE_PERNAS],
  [['hollow-body-hold'], p([AB], [FQ, OB])],
  [['plank'], p([AB], [OB], [DA, SER, GLU, QUA])],
  [['side-plank'], p([OB], [AB, LOM], [GLU, DL])],
  [['dead-bug'], p([AB], [FQ], [DA, DL, DP])],
  [['dragon-flag'], p([AB], [FQ, OB, DOR], [GLU])],
  [['arch-hold'], p([LOM], [GLU, CA, POS], [DP])],
  [['handstand-wall-hold'], p([DA], [TRI, CA, DL], [SER, ANT, AB])],
  [['tuck-planche-hold'], p([DA], [PSUP, TRI, SER], [AB, ANT, BI])],
  [['parallel-bar-support-hold'], p([TRI], [PS, DA, DOR], [AB])],
  [['front-lever-tuck-hold'], p([DOR], [CA, DP, AB], [ANT, TRI])],
  [['l-sit-tuck'], p([AB, FQ], [TRI, DOR], [DA, QUA])],
  [['burpee-controlled'], p([QUA, GLU], [PS, TRI, DA], [AB, PAN])],
]);

const YOGA = linhas('yoga-', [
  [['tadasana'], p([], [AB, LOM])],
  [['vrksasana'], p([], [GLU, PAN, QUA, AB], [], [ADU])],
  [['virabhadrasana-ii'], p([QUA, GLU], [ADU, DL, AB], [], [ADU], [FQ])],
  [['virabhadrasana-i'], p([QUA, GLU], [AB, LOM, DA], [], [FQ, PAN], [DOR])],
  [['virabhadrasana-iii'], p([GLU, POS, LOM], [AB, QUA, PAN, DA, DL, DP], [], [], [POS])],
  [['utkatasana'], p([QUA, GLU], [LOM, DA, AB], [], [], [DOR])],
  [['ashta-chandrasana'], p([QUA, GLU], [AB, DA, PAN], [], [FQ])],
  [['anjaneyasana'], p([], [QUA, GLU], [], [FQ, QUA])],
  [['utthita-parsvakonasana'], p([QUA, GLU], [ADU, OB, DL], [], [ADU, OB, DOR])],
  [['trikonasana'], p([], [QUA, OB, AB, DL], [], [POS, ADU], [OB])],
  [['parsvottanasana'], p([], [QUA, LOM], [], [POS, PAN])],
  [['garudasana'], p([QUA, GLU], [ADU, AB, PAN], [], [CA, DP, GLU])],
  [['malasana'], p([], [QUA, GLU, AB], [], [ADU, GLU, PAN, LOM])],
  [['uttanasana'], p([], [], [], [POS], [LOM, PAN])],
  [['ardha-uttanasana'], p([LOM], [CA, GLU], [], [POS])],
  [['paschimottanasana'], p([], [], [], [POS, PAN], [LOM])],
  [['upavistha-konasana'], p([], [], [], [ADU, POS], [LOM])],
  [['baddha-konasana'], p([], [], [], [ADU], [GLU, LOM])],
  [['sukhasana'], p([], [LOM, AB], [], [], [ADU, GLU])],
  [['virasana'], p([], [LOM], [], [QUA, TIB])],
  [['ardha-matsyendrasana'], p([], [OB], [], [OB, GLU], [CA])],
  [['eka-pada-rajakapotasana'], p([], [], [], [GLU, FQ], [QUA])],
  [['raja-kapotasana'], p([], [LOM, CA], [], [FQ, QUA, AB, PS, PSUP, DOR], [GLU])],
  [['adho-mukha-svanasana'], p([DA], [TRI, OB, AB, SER], [], [POS, PAN], [DOR])],
  [['kumbhakasana'], p([AB], [OB, TRI, DA, SER])],
  [['bhujangasana'], p([LOM], [GLU, TRI, CA], [], [AB, FQ], [PS, PSUP])],
  [['salamba-bhujangasana'], p([], [LOM, CA], [], [], [AB, FQ])],
  [['urdhva-mukha-svanasana'], p([LOM], [TRI, DA, CA, GLU, QUA], [], [AB, FQ, PS, PSUP])],
  [['salabhasana'], p([LOM, GLU], [POS, CA, DP])],
  [['ustrasana'], p([], [LOM, GLU, QUA], [], [FQ, QUA, AB], [PS, PSUP, DA])],
  [['setu-bandhasana'], p([GLU], [POS, LOM, QUA], [], [FQ], [PS, PSUP])],
  [['urdhva-dhanurasana'], p([TRI, GLU, LOM], [DA, CA, QUA, POS], [], [AB, FQ, PS, PSUP, DOR, QUA])],
  [['matsyasana'], p([], [LOM, CA], [], [PS, PSUP], [AB])],
  [['sarvangasana'], p([], [AB, LOM, TRI, CA], [], [CA])],
  [['navasana'], p([AB, FQ], [OB, QUA, LOM])],
  [['marjaryasana-bitilasana'], p([], [AB, LOM], [], [], [LOM, AB])],
  [['balasana'], p([], [], [], [LOM, GLU], [DOR, QUA])],
  [['uttana-shishosana'], p([], [], [], [DOR, PS, PSUP, DA, DL, DP], [CA])],
  [['ananda-balasana'], p([], [], [], [ADU, GLU, LOM], [POS])],
  [['supta-baddha-konasana'], p([], [], [], [ADU], [PS, PSUP])],
  [['savasana'], p([])],
]);

const TABELA: ReadonlyMap<string, PesosDoExercicio> = new Map([...MUSCULACAO, ...CALISTENIA, ...YOGA]);

/** Posturas que só relaxam: não entram no mapa, contam como minutos de relaxamento. */
export const SO_RELAXA: ReadonlySet<string> = new Set(['yoga-savasana']);

// Cardio e lutas: por atividade, a partir do id e da arte (ADR-021, tabela "Cardio e lutas").
const CORRIDA_PLANA = p([QUA, GLU, POS, PAN], [FQ, ADU, TIB], [AB, OB, LOM]);
const CORRIDA_SUBIDA = p([QUA, GLU, PAN, FQ], [POS, ADU, TIB], [AB, LOM]);
const PEDAL_SENTADO = p([QUA, GLU], [POS, PAN, TIB], [FQ, AB, LOM]);
const PEDAL_EM_PE = p([QUA, GLU], [POS, AB, LOM, BI, ANT], [PAN, TIB, CA]);
const CRAWL = p([DOR, TRI, DA], [DP, PS, OB, QUA, FQ, GLU], [AB, PAN]);
const CHUTE = p([QUA, FQ, GLU], [POS, ADU, PAN, OB, AB, DA, TRI], [LOM]);
const CHUTE_SOCO_CLINCH = p([QUA, FQ, GLU], [POS, ADU, PAN, OB, AB, DA, TRI, PS, CA, BI, ANT], [LOM]);
const AGARRE = p([ANT, CA, DOR, BI], [AB, OB, GLU, QUA, ADU, POS, LOM], [PS, DA, DL, DP]);

const NADO: Readonly<Record<string, PesosDoExercicio>> = {
  butterfly: p([DOR, PS, TRI, DA], [AB, LOM, GLU, QUA]),
  breast: p([ADU, QUA, GLU, PS], [DOR, POS, TRI], [AB]),
  back: p([DOR, TRI, DP], [QUA, FQ, AB, OB]),
  'individual-medley': p([DOR, TRI], [DA, DL, DP, PS, QUA, ADU, GLU, AB]),
  kickboard: p([QUA, FQ, GLU], [POS, PAN, AB]),
  fins: p([QUA, FQ, GLU, POS], [PAN, AB]),
  'pull-buoy': p([DOR, TRI, DA], [PS, DP], [AB]),
  paddles: p([DOR, TRI, DA], [PS, DP], [AB]),
};

const ARTES_DE_CHUTE = new Set(['Taekwondo', 'Karatê', 'Kung fu / Wushu', 'Hapkido', 'Pencak Silat', 'Savate', 'Krav Maga', 'Hung Gar', 'Shaolin do Norte']);
const ARTES_DE_CHUTE_E_SOCO = new Set(['Muay Thai', 'Kickboxing', 'Sanda', 'Lethwei', 'MMA']);
const ARTES_DE_AGARRE = new Set(['Jiu-jitsu', 'Judô', 'Luta olímpica', 'Luta greco-romana', 'Luta livre', 'Sambo', 'Jiu-jitsu tradicional']);

function pesosDoCardio(id: string, familia: string): PesosDoExercicio | undefined {
  if (id.startsWith('sport-run-')) return /hill|trail|cross-country|mountain|ultra/.test(id) ? CORRIDA_SUBIDA : CORRIDA_PLANA;
  if (id.startsWith('sport-cycle-')) return /climbing|mountain|cyclocross|bmx|trials/.test(id) ? PEDAL_EM_PE : PEDAL_SENTADO;
  if (id.startsWith('sport-swim-')) return NADO[id.slice('sport-swim-'.length)] ?? CRAWL;
  if (!id.startsWith('sport-martial-')) return undefined;
  if (ARTES_DE_CHUTE.has(familia)) return CHUTE;
  if (ARTES_DE_CHUTE_E_SOCO.has(familia)) return CHUTE_SOCO_CLINCH;
  if (ARTES_DE_AGARRE.has(familia)) return AGARRE;
  switch (familia) {
    case 'Boxe': return p([DA, TRI, OB], [PS, SER, QUA, GLU, PAN, CA], [AB]);
    case 'Sumô': return p([QUA, GLU, ADU], [ANT, CA, AB, PAN]);
    case 'Capoeira': return p([QUA, GLU, FQ], [DA, TRI, AB, OB, ADU, POS], [ANT]);
    case 'Tai chi': case 'Baguazhang': case 'Xingyiquan': return p([], [QUA, GLU], [AB]);
    case 'Aikido': return p([], [QUA, GLU, ANT], [AB]);
    case 'Kendo': case 'Esgrima': return p([QUA, GLU, PAN], [ANT, DA, TRI], [AB]);
    default: return undefined;
  }
}

/**
 * Os pesos de um exercício do catálogo, pelo id legível (`strength-bench-press-barbell`, `sport-run-continuous`).
 * Sem linha na tabela, devolve `undefined` e quem chama cai nos músculos primários e secundários.
 */
export function pesosDoCatalogo(idLegivel: string | undefined, familia = ''): PesosDoExercicio | undefined {
  if (!idLegivel) return undefined;
  return TABELA.get(idLegivel) ?? pesosDoCardio(idLegivel, familia);
}

/** Para os testes: quantas linhas a tabela fixa tem. */
export const idsDaTabela = (): string[] => [...TABELA.keys()];
