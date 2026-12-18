/**
 * Os mapas de ensino do Ateliê (ADR-022, fase 2): a lista do que existe para aprender em cada arte, para a pessoa
 * marcar onde está em cada tópico. Só nomes; o app não ensina a arte nem avalia a obra. Arquivo estático, como os
 * mapas de Idiomas (ADR-012): não vai ao servidor, e a arte guarda só o progresso (itens `topico`).
 *
 * RASCUNHOS (18/12/2026): escritos à mão, pedem revisão de alguém da área, como a lista de saúde da Enfermaria.
 * O `id` de um tópico nunca muda e não leva o nível: é o que o progresso guarda.
 */
import type { NivelDoTopico } from './tipos';

export const TRILHAS = [
  { id: 'tecnica', nome: 'Técnica' }, { id: 'teoria', nome: 'Teoria' }, { id: 'ouvido', nome: 'Ouvido e ritmo' },
  { id: 'corpo', nome: 'Corpo e voz' }, { id: 'criacao', nome: 'Criação' }, { id: 'repertorio', nome: 'Repertório e palco' },
  { id: 'estilo', nome: 'Estilos' },
] as const;
export type Trilha = typeof TRILHAS[number]['id'];

export interface TopicoDoMapa { id: string; titulo: string; nivel: NivelDoTopico; trilha: Trilha }
export interface MapaDeArte {
  id: string; nome: string;
  /** Os tipos de arte (catálogo) a que o mapa serve. */
  tipos: readonly string[];
  /** Sempre `rascunho` até alguém da área conferir; a tela mostra "em revisão". */
  situacao: 'rascunho' | 'revisado';
  topicos: readonly TopicoDoMapa[];
}

const t = (id: string, titulo: string, nivel: NivelDoTopico, trilha: Trilha): TopicoDoMapa => ({ id, titulo, nivel, trilha });
const B = 'base', I = 'intermediario', A = 'avancado';

const VIOLAO: MapaDeArte = {
  id: 'violao', nome: 'Violão', tipos: ['instrumento'], situacao: 'rascunho', topicos: [
    t('postura-pegada', 'Postura e pegada do violão', B, 'tecnica'), t('afinacao', 'Afinar de ouvido e com afinador', B, 'ouvido'),
    t('notas-braco', 'Notas nas cordas soltas e no braço até a casa 5', B, 'teoria'), t('acordes-abertos', 'Acordes abertos (C, G, D, Em, Am, E, A)', B, 'tecnica'),
    t('troca-acordes', 'Trocar de acorde sem parar o ritmo', B, 'tecnica'), t('pulsacao-compasso', 'Pulsação e compasso 4/4', B, 'ouvido'),
    t('batida-basica', 'Batida básica', B, 'tecnica'), t('cifras', 'Ler cifras', B, 'teoria'), t('dedilhado-basico', 'Dedilhado básico', B, 'tecnica'),
    t('pestana', 'Pestana e acordes com pestana', I, 'tecnica'), t('escala-maior', 'Escala maior', I, 'teoria'), t('pentatonica', 'Escala pentatônica', I, 'teoria'),
    t('campo-harmonico', 'Campo harmônico', I, 'teoria'), t('batidas-estilos', 'Batidas de estilos (samba, balada, baião)', I, 'ouvido'),
    t('arpejos', 'Arpejos', I, 'tecnica'), t('acordes-setima', 'Acordes com sétima', I, 'teoria'), t('ligados-deslizes', 'Ligados e deslizes', I, 'tecnica'),
    t('tablatura', 'Ler tablatura', I, 'teoria'), t('capotraste', 'Capotraste e transposição', I, 'teoria'),
    t('improviso', 'Improviso sobre uma base', A, 'criacao'), t('acordes-estendidos', 'Acordes estendidos e inversões', A, 'teoria'),
    t('ii-v-i', 'Harmonia funcional (ii–V–I)', A, 'teoria'), t('solos', 'Solos e frases', A, 'tecnica'), t('fingerstyle', 'Fingerstyle', A, 'tecnica'),
    t('repertorio-memoria', 'Repertório de cor', A, 'repertorio'), t('tocar-com-banda', 'Tocar com outras pessoas', A, 'repertorio'),
  ],
};

const PIANO: MapaDeArte = {
  id: 'piano', nome: 'Piano e teclado', tipos: ['instrumento'], situacao: 'rascunho', topicos: [
    t('postura-maos', 'Postura e posição das mãos', B, 'tecnica'), t('notas-teclado', 'Notas no teclado', B, 'teoria'), t('pulsacao-compasso', 'Pulsação e compasso', B, 'ouvido'),
    t('clave-sol', 'Ler na clave de sol', B, 'teoria'), t('clave-fa', 'Ler na clave de fá', B, 'teoria'), t('escala-do', 'Escala de dó maior', B, 'tecnica'),
    t('triades', 'Tríades maiores e menores', B, 'teoria'), t('independencia-inicial', 'Independência das mãos (início)', B, 'tecnica'),
    t('escalas-tons', 'Escalas maiores e menores em vários tons', I, 'tecnica'), t('inversoes', 'Inversões de acordes', I, 'teoria'),
    t('acompanhamento', 'Acompanhamento (baixo e acorde)', I, 'repertorio'), t('duas-claves', 'Ler nas duas claves ao mesmo tempo', I, 'teoria'),
    t('pedal', 'Uso do pedal', I, 'tecnica'), t('dinamica', 'Dinâmica e articulação', I, 'tecnica'), t('setimas', 'Acordes com sétima', I, 'teoria'),
    t('harmonia-funcional', 'Harmonia funcional', A, 'teoria'), t('improviso', 'Improviso', A, 'criacao'), t('voicings', 'Voicings e acordes abertos', A, 'teoria'),
    t('repertorio-memoria', 'Repertório de cor', A, 'repertorio'), t('acompanhar-voz', 'Acompanhar um cantor', A, 'repertorio'),
  ],
};

const CANTO: MapaDeArte = {
  id: 'canto', nome: 'Canto', tipos: ['canto'], situacao: 'rascunho', topicos: [
    t('respiracao', 'Respiração e apoio do ar', B, 'corpo'), t('postura', 'Postura', B, 'corpo'), t('aquecimento', 'Aquecimento vocal', B, 'corpo'),
    t('afinacao', 'Afinação e intervalos', B, 'ouvido'), t('ressonancia', 'Ressonância', B, 'corpo'), t('diccao', 'Dicção e articulação', B, 'tecnica'),
    t('extensao', 'Conhecer a própria extensão vocal', B, 'corpo'), t('pulsacao', 'Pulsação e ritmo', B, 'ouvido'),
    t('apoio', 'Apoio com frases longas', I, 'corpo'), t('registros', 'Passagem entre registros', I, 'corpo'), t('vibrato', 'Vibrato e controle de volume', I, 'tecnica'),
    t('dinamica', 'Dinâmica e fraseado', I, 'tecnica'), t('interpretacao', 'Interpretação da letra', I, 'criacao'), t('cifras', 'Ler cifra ou partitura simples', I, 'teoria'),
    t('cuidado-voz', 'Cuidado com a voz (hidratação, descanso)', I, 'corpo'), t('harmonizar', 'Cantar em duas vozes', I, 'ouvido'),
    t('estilos', 'Estilos e recursos de cada um', A, 'estilo'), t('improviso-vocal', 'Improviso vocal', A, 'criacao'), t('microfone', 'Técnica de microfone', A, 'tecnica'),
    t('performance', 'Presença de palco', A, 'repertorio'), t('repertorio', 'Repertório de cor', A, 'repertorio'),
  ],
};

const DESENHO: MapaDeArte = {
  id: 'desenho', nome: 'Desenho', tipos: ['desenho'], situacao: 'rascunho', topicos: [
    t('pegada', 'Pegada do lápis e controle do traço', B, 'tecnica'), t('linhas-formas', 'Linhas e formas básicas', B, 'tecnica'), t('observacao', 'Observação e medição', B, 'tecnica'),
    t('proporcao', 'Proporção', B, 'teoria'), t('valores', 'Valores de claro e escuro', B, 'tecnica'), t('texturas', 'Texturas', B, 'tecnica'),
    t('perspectiva-1', 'Perspectiva com um ponto de fuga', B, 'teoria'),
    t('perspectiva-2', 'Perspectiva com dois pontos de fuga', I, 'teoria'), t('luz-sombra', 'Luz e sombra', I, 'teoria'), t('composicao', 'Composição', I, 'teoria'),
    t('figura-gesto', 'Figura humana e gesto', I, 'tecnica'), t('natureza-morta', 'Natureza-morta', I, 'tecnica'), t('retrato', 'Retrato e proporções do rosto', I, 'tecnica'),
    t('croqui', 'Croqui rápido', I, 'tecnica'),
    t('anatomia', 'Anatomia artística', A, 'teoria'), t('perspectiva-complexa', 'Perspectiva complexa e escorços', A, 'teoria'), t('narrativa-visual', 'Narrativa visual', A, 'criacao'),
    t('estilo-pessoal', 'Estilo pessoal', A, 'criacao'), t('portfolio', 'Montar um portfólio', A, 'repertorio'),
  ],
};

const estilo = (id: string, nome: string) => t(`estilo-${id}`, `Estilo: ${nome}`, B, 'estilo');
const DANCA: MapaDeArte = {
  id: 'danca', nome: 'Dança (base comum e estilos)', tipos: ['danca'], situacao: 'rascunho', topicos: [
    t('alinhamento', 'Postura e alinhamento', B, 'corpo'), t('aquecimento', 'Aquecimento e alongamento', B, 'corpo'), t('ritmo', 'Ritmo e compasso', B, 'ouvido'),
    t('peso', 'Transferência de peso', B, 'tecnica'), t('isolamentos', 'Isolamentos', B, 'tecnica'), t('equilibrio', 'Equilíbrio', B, 'corpo'),
    t('coordenacao', 'Coordenação', B, 'tecnica'), t('espaco', 'Espaço e direções', B, 'tecnica'), t('musicalidade', 'Musicalidade', B, 'ouvido'),
    t('giros', 'Giros', I, 'tecnica'), t('saltos-quedas', 'Saltos e quedas', I, 'tecnica'), t('transicoes', 'Fluidez nas transições', I, 'tecnica'),
    t('improviso', 'Improvisação', I, 'criacao'), t('memoria-coreografia', 'Memorizar coreografia', I, 'repertorio'), t('expressao', 'Expressão e intenção', I, 'criacao'),
    t('dupla-grupo', 'Dançar em dupla e em grupo', I, 'repertorio'),
    t('composicao', 'Composição coreográfica', A, 'criacao'), t('qualidades', 'Qualidades de movimento', A, 'tecnica'), t('palco', 'Presença de palco', A, 'repertorio'),
    t('resistencia', 'Resistência e preparo físico', A, 'corpo'),
    estilo('ballet', 'Balé'), estilo('jazz', 'Jazz'), estilo('contemporaneo', 'Contemporâneo'), estilo('hip-hop', 'Hip hop'), estilo('samba', 'Samba'),
    estilo('forro', 'Forró'), estilo('salsa', 'Salsa'), estilo('tango', 'Tango'),
  ],
};

const TEATRO: MapaDeArte = {
  id: 'teatro', nome: 'Teatro', tipos: ['teatro'], situacao: 'rascunho', topicos: [
    t('respiracao-voz', 'Respiração e voz', B, 'corpo'), t('diccao', 'Dicção e articulação', B, 'tecnica'), t('presenca', 'Presença cênica', B, 'corpo'),
    t('jogos', 'Jogos teatrais', B, 'criacao'), t('escuta', 'Escuta e reação ao parceiro', B, 'tecnica'), t('corpo-expressivo', 'Corpo expressivo', B, 'corpo'),
    t('leitura-texto', 'Leitura de texto dramático', B, 'teoria'),
    t('personagem', 'Análise de personagem', I, 'teoria'), t('acao', 'Objetivo, obstáculo e ação', I, 'teoria'), t('improviso', 'Improvisação', I, 'criacao'),
    t('memorizacao', 'Memorização de texto', I, 'tecnica'), t('projecao', 'Projeção vocal', I, 'corpo'),
    t('construcao-personagem', 'Construção de personagem', A, 'criacao'), t('subtexto', 'Subtexto', A, 'teoria'), t('cena-parceiro', 'Cena com parceiro', A, 'repertorio'),
    t('estilos', 'Gêneros (drama, comédia, palhaço)', A, 'estilo'), t('audicao', 'Fazer uma audição', A, 'repertorio'), t('ensaio-direcao', 'Ensaio e direção', A, 'repertorio'),
  ],
};

export const MAPAS: readonly MapaDeArte[] = [VIOLAO, PIANO, CANTO, DESENHO, DANCA, TEATRO];
export const mapaDe = (id: string | undefined): MapaDeArte | undefined => MAPAS.find(mapa => mapa.id === id);
/** Os mapas que servem a um tipo de arte. */
export const mapasDoTipo = (tipo: string): MapaDeArte[] => MAPAS.filter(mapa => mapa.tipos.includes(tipo));
/** O id fixo do tópico de um mapa numa arte: dois aparelhos que carregam o mesmo mapa criam as mesmas linhas. */
export const idDoTopicoDoMapa = (arteId: string, topicoId: string) => `topico:${arteId}:${topicoId}`;
