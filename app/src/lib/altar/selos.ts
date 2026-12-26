/**
 * Os selos de anjos e de planetas que podem marcar um ritual ou um objeto (ADR-031, seção 21). São história e símbolo: não pagam, não têm
 * modo de usar e o app não ensina evocação. Os da Goétia e os espíritos dos planetas ficam de fora, só para leitura. A lista é curta de
 * propósito, porque o app a carrega na abertura: os textos moram em `anjos.ts` e `planetas.ts`. Puro.
 */
export interface Selo { /** "anjo:miguel", "olimpico:och", "planeta:sol" ou "inteligencia:sol". */ id: string; nome: string; /** O arquivo, copiado do livro. */ imagem: string }
export interface GrupoDeSelos { id: 'anjo' | 'olimpico' | 'planeta' | 'inteligencia'; nome: string; selos: readonly Selo[] }

const doAnjo = (grupo: 'anjo' | 'olimpico', nomes: string): readonly Selo[] => nomes.split(' ').map(nome => ({ id: `${grupo}:${nome.toLowerCase()}`, nome, imagem: `/compendio/anjos/${nome.toLowerCase()}.webp` }));
const PLANETAS = [['saturno', 'Saturno'], ['jupiter', 'Júpiter'], ['marte', 'Marte'], ['sol', 'Sol'], ['venus', 'Vênus'], ['mercurio', 'Mercúrio'], ['lua', 'Lua']] as const;

export const GRUPOS_DE_SELOS: readonly GrupoDeSelos[] = [
  { id: 'anjo', nome: 'Anjos dos sete dias', selos: doAnjo('anjo', 'Miguel Gabriel Samael Rafael Sachiel Anael Cassiel') },
  { id: 'olimpico', nome: 'Espíritos olímpicos', selos: doAnjo('olimpico', 'Aratron Bethor Phaleg Och Hagith Ophiel Phul') },
  { id: 'planeta', nome: 'Planetas', selos: PLANETAS.map(([id, nome]) => ({ id: `planeta:${id}`, nome, imagem: `/compendio/planetas/${id}.webp` })) },
  { id: 'inteligencia', nome: 'Inteligências dos planetas', selos: PLANETAS.map(([id, nome]) => ({ id: `inteligencia:${id}`, nome, imagem: `/compendio/planetas/${id}-inteligencia.webp` })) },
];
const SELOS = new Map(GRUPOS_DE_SELOS.flatMap(grupo => grupo.selos.map(selo => [selo.id, { ...selo, nome: grupo.id === 'inteligencia' ? `Selo da inteligência, ${selo.nome}` : `Selo, ${selo.nome}` }] as const)));
export const seloPorId = (id: string): Selo | undefined => SELOS.get(id);
