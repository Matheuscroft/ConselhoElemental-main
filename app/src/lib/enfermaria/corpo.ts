/**
 * Enfermaria (ADR-020): o catálogo do corpo e das especialidades, igual para todos e guardado no app.
 * Os ids das partes vão para os registros: depois de publicados, não mudam.
 * O catálogo diz quem costuma cuidar de cada parte. Não sugere doença nem diz o que a pessoa tem.
 */

export type Lado = 'direito' | 'esquerdo';
export type Vista = 'frente' | 'costas';

export type ParteId =
  | 'cabeca' | 'olhos' | 'ouvidos' | 'nariz-garganta' | 'boca-dentes'
  | 'pescoco' | 'peito' | 'barriga' | 'pelve'
  | 'coluna-cervical' | 'coluna-toracica' | 'coluna-lombar' | 'costas' | 'gluteos'
  | 'ombro' | 'braco' | 'cotovelo' | 'antebraco' | 'punho-mao'
  | 'quadril' | 'coxa' | 'joelho' | 'perna' | 'tornozelo-pe'
  | 'corpo-todo' | 'pele' | 'mente';

export type EspecialidadeId =
  | 'clinica-medica' | 'medicina-familia' | 'ortopedia' | 'fisioterapia' | 'reumatologia' | 'neurocirurgia' | 'neurologia'
  | 'oftalmologia' | 'otorrino' | 'fonoaudiologia' | 'odontologia' | 'endocrinologia' | 'cabeca-pescoco' | 'cardiologia'
  | 'pneumologia' | 'mastologia' | 'gastro' | 'nefrologia' | 'ginecologia' | 'urologia' | 'coloproctologia'
  | 'angiologia' | 'dermatologia' | 'alergia' | 'psiquiatria' | 'psicologia'
  | 'cirurgia-mao' | 'cirurgia-vascular' | 'fisiatria' | 'medicina-esportiva' | 'hematologia' | 'infectologia' | 'geriatria';

export interface Especialidade {
  id: EspecialidadeId;
  nome: string;
  /** Uma linha sobre o que ela cuida, sem prometer nada. */
  cuida: string;
  /** Onde os pontos caem quando o atendimento vira encargo ou ciclo. A pessoa pode trocar no encargo ou no ciclo. */
  area: { areaId: string; subareaId: string };
  /** Profissão de saúde com conselho próprio, fora da lista de especialidades médicas do CFM. */
  naoMedica?: true;
}

const CHECKUP = { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-checkup' };

/**
 * Os nomes médicos seguem a lista A da Resolução CFM nº 2.472/2026 (55 especialidades), conferida em 17/12/2026.
 * Fisioterapia, fonoaudiologia, odontologia e psicologia são profissões com conselho próprio e vêm marcadas.
 */
export const ESPECIALIDADES: readonly Especialidade[] = [
  { id: 'clinica-medica', nome: 'Clínica médica', cuida: 'O adulto como um todo. Um bom começo quando não se sabe por onde ir.', area: CHECKUP },
  { id: 'medicina-familia', nome: 'Medicina de família e comunidade', cuida: 'Acompanha a pessoa ao longo do tempo, no posto ou no consultório.', area: CHECKUP },
  { id: 'ortopedia', nome: 'Ortopedia e traumatologia', cuida: 'Ossos, articulações, músculos e tendões; lesões e dores de movimento.', area: CHECKUP },
  { id: 'fisioterapia', nome: 'Fisioterapia', cuida: 'Recupera movimento e força depois de lesão, cirurgia ou dor.', area: { areaId: 'area-saude', subareaId: 'sub-saude-fisioterapia' }, naoMedica: true },
  { id: 'reumatologia', nome: 'Reumatologia', cuida: 'Articulações e doenças do sistema imune, como artrite e lúpus.', area: CHECKUP },
  { id: 'neurocirurgia', nome: 'Neurocirurgia', cuida: 'Cirurgia do cérebro, da coluna e dos nervos.', area: CHECKUP },
  { id: 'neurologia', nome: 'Neurologia', cuida: 'Cérebro e nervos: dor de cabeça, tontura, formigamento.', area: CHECKUP },
  { id: 'oftalmologia', nome: 'Oftalmologia', cuida: 'Olhos e visão.', area: { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-visao' } },
  { id: 'otorrino', nome: 'Otorrinolaringologia', cuida: 'Ouvido, nariz, garganta e seios da face.', area: CHECKUP },
  { id: 'fonoaudiologia', nome: 'Fonoaudiologia', cuida: 'Voz, fala, audição e o ato de engolir.', area: CHECKUP, naoMedica: true },
  { id: 'odontologia', nome: 'Odontologia', cuida: 'Dentes, gengiva e boca.', area: { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-bucal' }, naoMedica: true },
  { id: 'endocrinologia', nome: 'Endocrinologia e metabologia', cuida: 'Hormônios, tireoide, diabetes e metabolismo.', area: { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-hormonal' } },
  { id: 'cabeca-pescoco', nome: 'Cirurgia de cabeça e pescoço', cuida: 'Nódulos do pescoço, da tireoide e da boca.', area: CHECKUP },
  { id: 'cardiologia', nome: 'Cardiologia', cuida: 'Coração, pressão e circulação.', area: CHECKUP },
  { id: 'pneumologia', nome: 'Pneumologia', cuida: 'Pulmões e respiração: asma, bronquite, falta de ar.', area: CHECKUP },
  { id: 'mastologia', nome: 'Mastologia', cuida: 'Mamas.', area: CHECKUP },
  { id: 'gastro', nome: 'Gastroenterologia', cuida: 'Estômago, intestino, fígado e digestão.', area: CHECKUP },
  { id: 'nefrologia', nome: 'Nefrologia', cuida: 'Rins: cálculos, infecções e a função dos rins.', area: CHECKUP },
  { id: 'ginecologia', nome: 'Ginecologia e obstetrícia', cuida: 'Útero, ovários, gestação e saúde íntima.', area: CHECKUP },
  { id: 'urologia', nome: 'Urologia', cuida: 'Bexiga e vias urinárias, próstata e saúde íntima.', area: CHECKUP },
  { id: 'coloproctologia', nome: 'Coloproctologia', cuida: 'Intestino grosso, reto e ânus.', area: CHECKUP },
  { id: 'angiologia', nome: 'Angiologia', cuida: 'Veias e artérias: varizes, inchaço e circulação das pernas.', area: CHECKUP },
  { id: 'dermatologia', nome: 'Dermatologia', cuida: 'Pele, cabelo e unhas.', area: { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-pele' } },
  { id: 'alergia', nome: 'Alergia e imunologia', cuida: 'Alergias, rinite, urticária e as defesas do corpo.', area: CHECKUP },
  { id: 'psiquiatria', nome: 'Psiquiatria', cuida: 'Saúde mental, com diagnóstico e remédio quando precisa.', area: { areaId: 'area-emocoes', subareaId: 'sub-emocoes-regulacao' } },
  { id: 'psicologia', nome: 'Psicologia', cuida: 'Terapia pela conversa: emoções, relações e hábitos.', area: { areaId: 'area-desenvolvimento-pessoal', subareaId: 'sub-desenvolvimento-terapia' }, naoMedica: true },
  { id: 'cirurgia-mao', nome: 'Cirurgia da mão', cuida: 'Punho, mão e dedos: tendões, nervos e fraturas.', area: CHECKUP },
  { id: 'cirurgia-vascular', nome: 'Cirurgia vascular', cuida: 'Cirurgia de veias e artérias, como varizes.', area: CHECKUP },
  { id: 'fisiatria', nome: 'Medicina física e reabilitação', cuida: 'O médico da reabilitação: dor crônica, coluna e recuperação de função.', area: CHECKUP },
  { id: 'medicina-esportiva', nome: 'Medicina esportiva', cuida: 'Lesões e cuidados de quem treina ou pratica esporte.', area: CHECKUP },
  { id: 'hematologia', nome: 'Hematologia e hemoterapia', cuida: 'Sangue: anemia, coagulação e doenças do sangue.', area: CHECKUP },
  { id: 'infectologia', nome: 'Infectologia', cuida: 'Infecções, vacinas e doenças transmissíveis.', area: CHECKUP },
  { id: 'geriatria', nome: 'Geriatria', cuida: 'A saúde de quem envelhece, como um todo.', area: CHECKUP },
];

export const especialidade = (id: string | undefined) => ESPECIALIDADES.find(item => item.id === id);

export type GrupoDaParte = 'cabeca' | 'tronco' | 'costas' | 'bracos' | 'pernas' | 'geral';
export const GRUPOS: ReadonlyArray<{ id: GrupoDaParte; nome: string }> = [
  { id: 'cabeca', nome: 'Cabeça' },
  { id: 'tronco', nome: 'Tronco' },
  { id: 'costas', nome: 'Costas' },
  { id: 'bracos', nome: 'Braços' },
  { id: 'pernas', nome: 'Pernas' },
  { id: 'geral', nome: 'Sem um ponto no corpo' },
];

export interface Parte {
  id: ParteId;
  nome: string;
  grupo: GrupoDaParte;
  /** Com lado, o nome concorda: "ombro direito", "coxa direita", "punho e mão direitos". */
  concorda?: 'o' | 'a' | 'os';
  especialidades: EspecialidadeId[];
  /** As partes em volta, para corrigir um toque que pegou a errada. Com lado, a vizinha é do mesmo lado. */
  vizinhas: ParteId[];
}

const ARTICULACAO: EspecialidadeId[] = ['ortopedia', 'fisioterapia', 'reumatologia'];
const COLUNA: EspecialidadeId[] = ['ortopedia', 'neurocirurgia', 'fisiatria', 'fisioterapia', 'reumatologia'];

export const PARTES: readonly Parte[] = [
  { id: 'cabeca', nome: 'Cabeça', grupo: 'cabeca', especialidades: ['neurologia'], vizinhas: ['olhos', 'ouvidos', 'nariz-garganta', 'boca-dentes', 'pescoco'] },
  { id: 'olhos', nome: 'Olhos', grupo: 'cabeca', especialidades: ['oftalmologia'], vizinhas: ['cabeca', 'nariz-garganta'] },
  { id: 'ouvidos', nome: 'Ouvidos', grupo: 'cabeca', especialidades: ['otorrino', 'fonoaudiologia'], vizinhas: ['cabeca', 'nariz-garganta'] },
  { id: 'nariz-garganta', nome: 'Nariz e garganta', grupo: 'cabeca', especialidades: ['otorrino', 'alergia', 'fonoaudiologia'], vizinhas: ['cabeca', 'boca-dentes', 'pescoco'] },
  { id: 'boca-dentes', nome: 'Boca e dentes', grupo: 'cabeca', especialidades: ['odontologia', 'cabeca-pescoco'], vizinhas: ['cabeca', 'nariz-garganta'] },
  { id: 'pescoco', nome: 'Pescoço', grupo: 'tronco', especialidades: ['endocrinologia', 'cabeca-pescoco', 'ortopedia', 'fisioterapia'], vizinhas: ['cabeca', 'nariz-garganta', 'coluna-cervical', 'peito', 'ombro'] },
  { id: 'peito', nome: 'Peito', grupo: 'tronco', especialidades: ['cardiologia', 'pneumologia', 'mastologia'], vizinhas: ['pescoco', 'ombro', 'barriga'] },
  { id: 'barriga', nome: 'Barriga', grupo: 'tronco', especialidades: ['gastro', 'nefrologia'], vizinhas: ['peito', 'pelve', 'coluna-lombar'] },
  { id: 'pelve', nome: 'Pelve', grupo: 'tronco', especialidades: ['ginecologia', 'urologia', 'coloproctologia'], vizinhas: ['barriga', 'quadril', 'gluteos'] },
  { id: 'coluna-cervical', nome: 'Coluna cervical', grupo: 'costas', especialidades: COLUNA, vizinhas: ['pescoco', 'cabeca', 'coluna-toracica', 'costas'] },
  { id: 'coluna-toracica', nome: 'Coluna torácica', grupo: 'costas', especialidades: COLUNA, vizinhas: ['coluna-cervical', 'costas', 'coluna-lombar'] },
  { id: 'coluna-lombar', nome: 'Coluna lombar', grupo: 'costas', especialidades: COLUNA, vizinhas: ['coluna-toracica', 'costas', 'gluteos', 'barriga'] },
  { id: 'costas', nome: 'Costas', grupo: 'costas', especialidades: ['ortopedia', 'fisioterapia', 'reumatologia'], vizinhas: ['coluna-toracica', 'coluna-lombar', 'ombro'] },
  { id: 'gluteos', nome: 'Glúteos', grupo: 'costas', especialidades: ['ortopedia', 'fisioterapia', 'coloproctologia'], vizinhas: ['coluna-lombar', 'quadril', 'coxa'] },
  { id: 'ombro', nome: 'Ombro', grupo: 'bracos', concorda: 'o', especialidades: ARTICULACAO, vizinhas: ['pescoco', 'peito', 'costas', 'braco'] },
  { id: 'braco', nome: 'Braço', grupo: 'bracos', concorda: 'o', especialidades: ['ortopedia', 'fisioterapia'], vizinhas: ['ombro', 'cotovelo'] },
  { id: 'cotovelo', nome: 'Cotovelo', grupo: 'bracos', concorda: 'o', especialidades: ARTICULACAO, vizinhas: ['braco', 'antebraco'] },
  { id: 'antebraco', nome: 'Antebraço', grupo: 'bracos', concorda: 'o', especialidades: ['ortopedia', 'fisioterapia'], vizinhas: ['cotovelo', 'punho-mao'] },
  { id: 'punho-mao', nome: 'Punho e mão', grupo: 'bracos', concorda: 'os', especialidades: ['ortopedia', 'cirurgia-mao', 'fisioterapia', 'reumatologia'], vizinhas: ['antebraco'] },
  { id: 'quadril', nome: 'Quadril', grupo: 'pernas', concorda: 'o', especialidades: ARTICULACAO, vizinhas: ['pelve', 'gluteos', 'coxa'] },
  { id: 'coxa', nome: 'Coxa', grupo: 'pernas', concorda: 'a', especialidades: ['ortopedia', 'fisioterapia', 'angiologia'], vizinhas: ['quadril', 'gluteos', 'joelho'] },
  { id: 'joelho', nome: 'Joelho', grupo: 'pernas', concorda: 'o', especialidades: [...ARTICULACAO, 'medicina-esportiva'], vizinhas: ['coxa', 'perna'] },
  { id: 'perna', nome: 'Perna', grupo: 'pernas', concorda: 'a', especialidades: ['ortopedia', 'angiologia', 'cirurgia-vascular', 'fisioterapia'], vizinhas: ['joelho', 'tornozelo-pe'] },
  { id: 'tornozelo-pe', nome: 'Tornozelo e pé', grupo: 'pernas', concorda: 'os', especialidades: ARTICULACAO, vizinhas: ['perna'] },
  { id: 'corpo-todo', nome: 'Corpo todo', grupo: 'geral', especialidades: ['endocrinologia', 'cardiologia', 'reumatologia', 'alergia', 'hematologia', 'infectologia', 'geriatria'], vizinhas: [] },
  { id: 'pele', nome: 'Pele', grupo: 'geral', especialidades: ['dermatologia', 'alergia'], vizinhas: [] },
  { id: 'mente', nome: 'Mente', grupo: 'geral', especialidades: ['psiquiatria', 'psicologia'], vizinhas: [] },
];

/** Clínica médica e Medicina de família aparecem em todas, para quem não sabe por onde começar. */
const PARA_TODAS: EspecialidadeId[] = ['clinica-medica', 'medicina-familia'];

export const parte = (id: string): Parte | undefined => PARTES.find(item => item.id === id);
export const temLado = (id: string) => Boolean(parte(id)?.concorda);

export interface Local { parte: ParteId; lado?: Lado }

/** "Ombro direito", "Coxa direita", "Punho e mão direitos", "Peito". */
export function nomeDoLocal(local: Local): string {
  const achada = parte(local.parte);
  if (!achada) return 'Parte do corpo';
  if (!local.lado || !achada.concorda) return achada.nome;
  const base = local.lado === 'direito' ? 'direit' : 'esquerd';
  return `${achada.nome} ${base}${achada.concorda}`;
}

export const chaveDoLocal = (local: Local) => local.lado && temLado(local.parte) ? `${local.parte}:${local.lado}` : local.parte;
export const mesmoLocal = (a: Local, b: Local) => chaveDoLocal(a) === chaveDoLocal(b);

/** Quem cuida desta parte: as da parte e, depois, as que servem para todas. */
export function quemCuida(id: ParteId): Especialidade[] {
  const ids = [...(parte(id)?.especialidades ?? []), ...PARA_TODAS.filter(item => !parte(id)?.especialidades.includes(item))];
  return ids.map(item => especialidade(item)!).filter(Boolean);
}

/** As vizinhas de um local, com o mesmo lado quando a vizinha também tem lado. */
export function vizinhasDe(local: Local): Local[] {
  return (parte(local.parte)?.vizinhas ?? []).map(id => temLado(id) && local.lado ? { parte: id, lado: local.lado } : { parte: id });
}

/** Todos os locais escolhíveis, na ordem do catálogo: com lado, primeiro o direito. */
export const TODOS_OS_LOCAIS: readonly Local[] = PARTES.flatMap(item => item.concorda
  ? [{ parte: item.id, lado: 'direito' as const }, { parte: item.id, lado: 'esquerdo' as const }]
  : [{ parte: item.id }]);

/** Lê um local salvo sem confiar nele. */
export function lerLocal(valor: unknown): Local | null {
  if (!valor || typeof valor !== 'object') return null;
  const { parte: id, lado } = valor as { parte?: unknown; lado?: unknown };
  if (typeof id !== 'string' || !parte(id)) return null;
  if (temLado(id)) return lado === 'direito' || lado === 'esquerdo' ? { parte: id as ParteId, lado } : null;
  return { parte: id as ParteId };
}

// ---------- Fase 3: onde exatamente, nomes comuns, membros e órgãos ----------

/** "Onde exatamente", opcional. "Não sei" é uma resposta. */
export type EstruturaId = 'musculo' | 'articulacao' | 'osso' | 'nervo' | 'tendao' | 'ligamento' | 'pele' | 'orgao' | 'nao_sei';
export const ESTRUTURAS: ReadonlyArray<{ id: EstruturaId; nome: string }> = [
  { id: 'musculo', nome: 'Músculo' }, { id: 'articulacao', nome: 'Articulação' }, { id: 'osso', nome: 'Osso' },
  { id: 'nervo', nome: 'Nervo' }, { id: 'tendao', nome: 'Tendão' }, { id: 'ligamento', nome: 'Ligamento' },
  { id: 'pele', nome: 'Pele' }, { id: 'orgao', nome: 'Órgão' }, { id: 'nao_sei', nome: 'Não sei' },
];
export const nomeDaEstrutura = (id: string | undefined) => ESTRUTURAS.find(item => item.id === id)?.nome;

/**
 * Nomes comuns por parte, só para poupar digitação. São nomes, sem sintomas: o app não sugere o que a pessoa tem.
 * A pessoa sempre pode escrever o dela. A revisar por alguém da saúde (ADR-020).
 */
export const COMUNS: Partial<Record<ParteId, readonly string[]>> = {
  cabeca: ['Enxaqueca', 'Cefaleia tensional', 'Concussão', 'Sinusite'],
  olhos: ['Miopia', 'Astigmatismo', 'Hipermetropia', 'Presbiopia', 'Conjuntivite', 'Olho seco', 'Catarata', 'Glaucoma'],
  ouvidos: ['Otite', 'Labirintite', 'Perda auditiva', 'Zumbido'],
  'nariz-garganta': ['Rinite alérgica', 'Sinusite', 'Desvio de septo', 'Amigdalite', 'Faringite'],
  'boca-dentes': ['Cárie', 'Gengivite', 'Periodontite', 'Bruxismo', 'Afta', 'Disfunção da ATM'],
  pescoco: ['Hipotireoidismo', 'Hipertireoidismo', 'Nódulo na tireoide', 'Torcicolo'],
  peito: ['Asma', 'Bronquite', 'Pneumonia', 'Arritmia', 'Costocondrite'],
  barriga: ['Gastrite', 'Refluxo', 'Síndrome do intestino irritável', 'Pedra na vesícula', 'Pedra no rim', 'Hérnia umbilical'],
  pelve: ['Infecção urinária', 'Endometriose', 'Ovário policístico', 'Hemorroida', 'Hiperplasia da próstata', 'Hérnia inguinal'],
  'coluna-cervical': ['Hérnia de disco cervical', 'Cervicalgia', 'Artrose cervical'],
  'coluna-toracica': ['Escoliose', 'Cifose', 'Dorsalgia'],
  'coluna-lombar': ['Hérnia de disco lombar', 'Lombalgia', 'Ciática', 'Escoliose', 'Espondilolistese'],
  costas: ['Contratura muscular', 'Escoliose', 'Dorsalgia'],
  gluteos: ['Síndrome do piriforme', 'Tendinopatia glútea'],
  ombro: ['Tendinite do manguito rotador', 'Bursite', 'Luxação', 'Capsulite adesiva', 'Lesão do lábrum'],
  braco: ['Fratura do úmero', 'Distensão muscular', 'Tendinite do bíceps'],
  cotovelo: ['Epicondilite lateral', 'Epicondilite medial', 'Bursite', 'Fratura'],
  antebraco: ['Fratura do rádio', 'Tendinite', 'Distensão muscular'],
  'punho-mao': ['Síndrome do túnel do carpo', 'Tenossinovite de De Quervain', 'Dedo em gatilho', 'Cisto sinovial', 'Fratura', 'Artrose'],
  quadril: ['Bursite trocantérica', 'Artrose do quadril', 'Impacto femoroacetabular'],
  coxa: ['Distensão muscular', 'Estiramento do posterior da coxa', 'Varizes'],
  joelho: ['Lesão de menisco', 'Lesão do ligamento cruzado', 'Condromalácia patelar', 'Artrose do joelho', 'Tendinite patelar'],
  perna: ['Canelite', 'Varizes', 'Trombose venosa', 'Distensão da panturrilha', 'Fratura'],
  'tornozelo-pe': ['Entorse de tornozelo', 'Fascite plantar', 'Joanete', 'Esporão do calcâneo', 'Tendinite de Aquiles', 'Unha encravada'],
  'corpo-todo': ['Hipertensão', 'Diabetes', 'Colesterol alto', 'Anemia', 'Fibromialgia', 'Gripe', 'Covid'],
  pele: ['Acne', 'Dermatite', 'Psoríase', 'Micose', 'Rosácea', 'Vitiligo', 'Urticária'],
  mente: ['Ansiedade', 'Depressão', 'Insônia', 'TDAH', 'Burnout', 'Transtorno bipolar'],
};

/**
 * Os membros, do tronco para a ponta. Faltar uma parte faz faltar as que vêm depois dela, do mesmo lado:
 * sem o joelho, ficam sem desenho a perna, o tornozelo e o pé.
 */
export const MEMBROS: Readonly<Record<'bracos' | 'pernas', readonly ParteId[]>> = {
  bracos: ['ombro', 'braco', 'cotovelo', 'antebraco', 'punho-mao'],
  pernas: ['quadril', 'coxa', 'joelho', 'perna', 'tornozelo-pe'],
};
export const membroDe = (id: ParteId) => MEMBROS.bracos.includes(id) ? MEMBROS.bracos : MEMBROS.pernas.includes(id) ? MEMBROS.pernas : null;
/** As partes que vêm depois desta no membro, sem ela. */
export const depoisDe = (id: ParteId): readonly ParteId[] => { const membro = membroDe(id); return membro ? membro.slice(membro.indexOf(id) + 1) : []; };
/** A parte de onde o membro sai: o coto quando falta esta. */
export const antesDe = (id: ParteId): ParteId | undefined => { const membro = membroDe(id); return membro ? membro[membro.indexOf(id) - 1] : undefined; };

/** Órgãos que podem ter sido retirados, na lista da parte. Não mudam o desenho. */
export type OrgaoId =
  | 'olho-direito' | 'olho-esquerdo' | 'amigdalas' | 'adenoide' | 'tireoide' | 'mama-direita' | 'mama-esquerda'
  | 'pulmao-direito' | 'pulmao-esquerdo' | 'vesicula' | 'apendice' | 'baco' | 'rim-direito' | 'rim-esquerdo'
  | 'utero' | 'ovario-direito' | 'ovario-esquerdo' | 'prostata';
/** `fim`: a concordância de "retirado" (o útero retirado, a vesícula retirada, as amígdalas retiradas). */
export const ORGAOS: ReadonlyArray<{ id: OrgaoId; nome: string; parte: ParteId; fim: 'o' | 'a' | 'as' }> = [
  { id: 'olho-direito', nome: 'Olho direito', parte: 'olhos', fim: 'o' }, { id: 'olho-esquerdo', nome: 'Olho esquerdo', parte: 'olhos', fim: 'o' },
  { id: 'amigdalas', nome: 'Amígdalas', parte: 'nariz-garganta', fim: 'as' }, { id: 'adenoide', nome: 'Adenoide', parte: 'nariz-garganta', fim: 'a' },
  { id: 'tireoide', nome: 'Tireoide', parte: 'pescoco', fim: 'a' },
  { id: 'mama-direita', nome: 'Mama direita', parte: 'peito', fim: 'a' }, { id: 'mama-esquerda', nome: 'Mama esquerda', parte: 'peito', fim: 'a' },
  { id: 'pulmao-direito', nome: 'Pulmão direito', parte: 'peito', fim: 'o' }, { id: 'pulmao-esquerdo', nome: 'Pulmão esquerdo', parte: 'peito', fim: 'o' },
  { id: 'vesicula', nome: 'Vesícula', parte: 'barriga', fim: 'a' }, { id: 'apendice', nome: 'Apêndice', parte: 'barriga', fim: 'o' }, { id: 'baco', nome: 'Baço', parte: 'barriga', fim: 'o' },
  { id: 'rim-direito', nome: 'Rim direito', parte: 'barriga', fim: 'o' }, { id: 'rim-esquerdo', nome: 'Rim esquerdo', parte: 'barriga', fim: 'o' },
  { id: 'utero', nome: 'Útero', parte: 'pelve', fim: 'o' }, { id: 'ovario-direito', nome: 'Ovário direito', parte: 'pelve', fim: 'o' },
  { id: 'ovario-esquerdo', nome: 'Ovário esquerdo', parte: 'pelve', fim: 'o' }, { id: 'prostata', nome: 'Próstata', parte: 'pelve', fim: 'a' },
];
export const orgaosDaParte = (id: ParteId) => ORGAOS.filter(item => item.parte === id);
export const nomeDoOrgao = (id: string) => ORGAOS.find(item => item.id === id)?.nome ?? id;
/** "Vesícula retirada", "Útero retirado", "Amígdalas retiradas". */
export const orgaoRetirado = (id: string) => `${nomeDoOrgao(id)} retirad${ORGAOS.find(item => item.id === id)?.fim ?? 'o'}`;

/**
 * Onde cada lado da pessoa aparece na tela. De frente, a direita dela fica à esquerda de quem olha;
 * de costas, fica à direita.
 */
export const ladoNaTela = (vista: Vista, lado: Lado): 'esquerda' | 'direita' =>
  (vista === 'frente') === (lado === 'direito') ? 'esquerda' : 'direita';
