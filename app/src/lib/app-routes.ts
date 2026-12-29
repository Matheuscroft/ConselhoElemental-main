import {
  Sparkles, Wind, CheckSquare, Flame, Dumbbell, Swords, Mountain, Calendar, Library,
  Orbit, GalleryHorizontalEnd, Dice6, Bot, Shield, Moon, Leaf, Plus, Map as MapIcon, BarChart3, History, Activity,
  CalendarDays, CalendarRange, CalendarClock, FlaskConical, GlassWater, BookMarked, GraduationCap, HeartHandshake, Stethoscope, Languages, Waves, Briefcase, BedDouble, CookingPot, Vault, Flower, Palette, House, ScanFace, PawPrint, TreePalm, ListChecks, Sprout, Layers, type LucideIcon, IdCard, Milestone, Store, Feather,
} from 'lucide-react';

export type RouteGroup = 'Núcleo' | 'Tempo e ciclos' | 'Treino' | 'Domínios';

export interface AppRoute {
  id: string;
  label: string;
  path: string;
  group: RouteGroup;
  icon: LucideIcon;
  description: string;
  /** Appears in the desktop sidebar */
  sidebar?: boolean;
  /** Mobile bottom bar or its "Mais" drawer */
  mobile?: 'bar' | 'more';
  /** Reached only from inside another page */
  via?: string;
}

/** Single source of truth for navigable pages (menus and the page map read from here). */
export const APP_ROUTES: AppRoute[] = [
  { id: 'santuario', label: 'Santuário', path: '/santuario', group: 'Núcleo', icon: Sparkles, description: 'Seu dia e seu personagem', sidebar: true, mobile: 'bar' },
  { id: 'rituais', label: 'Encargos', path: '/rituais', group: 'Núcleo', icon: CheckSquare, description: 'Tarefas que você faz uma vez', sidebar: true, mobile: 'bar' },
  { id: 'invocar', label: 'Invocar', path: '/invocar', group: 'Núcleo', icon: Plus, description: 'Criar encargo, ciclo ou trilha', sidebar: true, mobile: 'bar' },
  { id: 'grimorio', label: 'Grimório', path: '/grimorio', group: 'Núcleo', icon: Library, description: 'Seu personagem e sua evolução', sidebar: true, mobile: 'bar' },
  { id: 'forja', label: 'Forja', path: '/forja', group: 'Núcleo', icon: Bot, description: 'Assistente que cria com você', sidebar: true, mobile: 'more' },
  { id: 'pilares', label: 'Pilares', path: '/pilares', group: 'Núcleo', icon: Shield, description: 'Seus quatro elementos em equilíbrio', sidebar: true, mobile: 'more' },
  { id: 'astrolabio', label: 'Astrolábio', path: '/astrolabio', group: 'Núcleo', icon: Orbit, description: 'Seu mapa astral e o céu', sidebar: true, mobile: 'more' },
  { id: 'oraculo', label: 'Oráculo', path: '/oraculo', group: 'Núcleo', icon: GalleryHorizontalEnd, description: 'Tarô: leituras, diário e cartas', sidebar: true, mobile: 'more' },
  { id: 'chakras', label: 'Chakras', path: '/chakras', group: 'Núcleo', icon: Flower, description: 'Leitura, foco e os sete', sidebar: true, mobile: 'more' },
  { id: 'sopro', label: 'Sopro', path: '/sopro', group: 'Núcleo', icon: Wind, description: 'Respirar, ouvir, meditar e imaginar', mobile: 'more' },
  { id: 'altar', label: 'Altar', path: '/altar', group: 'Núcleo', icon: Flame, description: 'Rituais, práticas e diário', mobile: 'more' },
  { id: 'corpos', label: 'Corpos', path: '/corpos', group: 'Núcleo', icon: Layers, description: 'Os corpos em volta do mago', mobile: 'more' },
  { id: 'panorama', label: 'Panorama', path: '/panorama', group: 'Núcleo', icon: BarChart3, description: 'Ritmo e equilíbrio dos elementos', sidebar: true, mobile: 'more' },
  { id: 'laboratorio', label: 'Laboratório', path: '/laboratorio', group: 'Núcleo', icon: FlaskConical, description: 'Testar efeitos sem ganhar pontos' },
  { id: 'mapa', label: 'Mapa de páginas', path: '/mapa', group: 'Núcleo', icon: MapIcon, description: 'Todas as páginas do app', sidebar: true, mobile: 'more' },

  { id: 'ciclos', label: 'Ciclos', path: '/ciclos', group: 'Tempo e ciclos', icon: Flame, description: 'Hábitos que se repetem', sidebar: true, mobile: 'more' },
  { id: 'hidratacao', label: 'Hidratação', path: '/hidratacao', group: 'Tempo e ciclos', icon: GlassWater, description: 'Água do dia e sua meta', mobile: 'more' },
  { id: 'mare', label: 'Maré', path: '/mare', group: 'Domínios', icon: Waves, description: 'Humor e emoções', mobile: 'more' },
  { id: 'repouso', label: 'Repouso', path: '/repouso', group: 'Domínios', icon: BedDouble, description: 'Sono, descanso e sonhos', mobile: 'more' },
  { id: 'caldeirao', label: 'Caldeirão', path: '/caldeirao', group: 'Domínios', icon: CookingPot, description: 'Alimentação e metas', mobile: 'more' },
  { id: 'oficio', label: 'Ofício', path: '/oficio', group: 'Domínios', icon: Briefcase, description: 'Trabalho, jornada e turnos', mobile: 'more' },
  { id: 'cofre', label: 'Cofre', path: '/cofre', group: 'Domínios', icon: Vault, description: 'Contas, dívidas e quanto sobra', mobile: 'more' },
  { id: 'biblioteca', label: 'Biblioteca', path: '/biblioteca', group: 'Domínios', icon: BookMarked, description: 'Seus livros e leituras', mobile: 'more' },
  { id: 'idiomas', label: 'Idiomas', path: '/idiomas', group: 'Domínios', icon: Languages, description: 'Estudo e mapa de cada idioma', mobile: 'more' },
  { id: 'enfermaria', label: 'Enfermaria', path: '/enfermaria', group: 'Domínios', icon: Stethoscope, description: 'Corpo, consultas e exames', mobile: 'more' },
  { id: 'atelie', label: 'Ateliê', path: '/atelie', group: 'Domínios', icon: Palette, description: 'Artes, musas e prática', mobile: 'more' },
  { id: 'morada', label: 'Morada', path: '/morada', group: 'Domínios', icon: House, description: 'Casa, bens e faxina', mobile: 'more' },
  { id: 'jardim', label: 'Jardim', path: '/jardim', group: 'Domínios', icon: Sprout, description: 'Plantas, rega e cuidados', mobile: 'more' },
  { id: 'espelho', label: 'Espelho', path: '/espelho', group: 'Domínios', icon: ScanFace, description: 'Cabelo, barba, pele e rotinas', mobile: 'more' },
  { id: 'listas', label: 'Listas', path: '/listas', group: 'Domínios', icon: ListChecks, description: 'Mercado, desejos e o que lembrar', mobile: 'more' },
  { id: 'carreira', label: 'Carreira', path: '/carreira', group: 'Domínios', icon: Milestone, description: 'Trajetória, metas, vagas e contatos', mobile: 'more' },
  { id: 'negocio', label: 'Negócio próprio', path: '/negocio', group: 'Domínios', icon: Store, description: 'Propostas, clientes, serviços e metas', mobile: 'more' },
  { id: 'diario', label: 'Meu diário', path: '/diario', group: 'Domínios', icon: Feather, description: 'Escrita livre e anotações reunidas', mobile: 'more' },
  { id: 'documentos', label: 'Documentos', path: '/documentos', group: 'Domínios', icon: IdCard, description: 'Números, validade e arquivos', mobile: 'more' },
  { id: 'lacos', label: 'Laços', path: '/lacos', group: 'Domínios', icon: HeartHandshake, description: 'Família, amigos e rolês', mobile: 'more' },
  { id: 'bestiario', label: 'Bestiário', path: '/bestiario', group: 'Domínios', icon: PawPrint, description: 'Seus bichos: rotina e cuidados', mobile: 'more' },
  { id: 'arcadia', label: 'Arcádia', path: '/arcadia', group: 'Domínios', icon: TreePalm, description: 'Lazer, descanso e hobbies', mobile: 'more' },
  { id: 'liceu', label: 'Liceu', path: '/liceu', group: 'Domínios', icon: GraduationCap, description: 'Cursos e estudos', mobile: 'more' },
  { id: 'jornadas', label: 'Jornadas', path: '/jornadas', group: 'Tempo e ciclos', icon: Swords, description: 'Metas em etapas, médio prazo', sidebar: true, mobile: 'more' },
  { id: 'grandes-obras', label: 'Grandes Obras', path: '/grandes-obras', group: 'Tempo e ciclos', icon: Mountain, description: 'Projetos longos, em capítulos', sidebar: true, mobile: 'more' },
  { id: 'temporal', label: 'Temporal · Semana', path: '/temporal/semana', group: 'Tempo e ciclos', icon: Calendar, description: 'Sua semana, dia a dia', sidebar: true, mobile: 'more' },
  { id: 'temporal-mes', label: 'Temporal · Mês', path: '/temporal/mes', group: 'Tempo e ciclos', icon: CalendarDays, description: 'Seu mês, dia a dia', via: 'Temporal' },
  { id: 'temporal-ano', label: 'Temporal · Ano', path: '/temporal/ano', group: 'Tempo e ciclos', icon: CalendarRange, description: 'Seu ano, mês a mês', via: 'Temporal' },
  { id: 'temporal-calendario', label: 'Temporal · Calendário', path: '/temporal/calendario', group: 'Tempo e ciclos', icon: CalendarClock, description: 'Calendário e Google Calendar', via: 'Temporal' },
  { id: 'lua', label: 'Lua', path: '/lua', group: 'Tempo e ciclos', icon: Moon, description: 'Fases da lua e seu ritmo', sidebar: true, mobile: 'more' },
  { id: 'estacoes', label: 'Estações', path: '/estacoes', group: 'Tempo e ciclos', icon: Leaf, description: 'As estações e seu ciclo', sidebar: true, mobile: 'more' },

  { id: 'fitness', label: 'Exercício Físico', path: '/fitness', group: 'Treino', icon: Dumbbell, description: 'Modalidades, treinos e sequências', via: 'Pilares → Terra' },
  { id: 'treinos', label: 'Treinos', path: '/treinos', group: 'Treino', icon: Dumbbell, description: 'Exercícios, treinos e histórico', mobile: 'more' },
  { id: 'treinos-painel', label: 'Treinos · Painel', path: '/treinos/painel', group: 'Treino', icon: Activity, description: 'Recursos e atividade do dia', via: 'Navegação de treinos' },
  { id: 'treinos-semana', label: 'Treinos · Semana', path: '/treinos/semana', group: 'Treino', icon: CalendarDays, description: 'Resumo dos últimos sete dias', via: 'Navegação de treinos' },
  { id: 'treinos-historico', label: 'Treinos · Histórico', path: '/treinos/historico', group: 'Treino', icon: History, description: 'Sessões de treino por mês', via: 'Navegação de treinos' },
  { id: 'treinos-insights', label: 'Treinos · Insights', path: '/treinos/insights', group: 'Treino', icon: BarChart3, description: 'Corpo e tendências do treino', via: 'Navegação de treinos' },
  { id: 'treinos-corpo', label: 'Treinos · Corpo', path: '/treinos/corpo', group: 'Treino', icon: Activity, description: 'Suas avaliações corporais', via: 'Navegação de treinos' },

  { id: 'cassino', label: 'Cassino Arcano', path: '/cassino-arcano', group: 'Domínios', icon: Dice6, description: 'Sorteia sua próxima atividade', sidebar: true, mobile: 'more' },
];

export interface InternalRoute {
  pattern: string;
  label: string;
  opensFrom: string;
}

/** Routes with parameters or redirects; they cannot be opened directly from a menu. */
export const INTERNAL_ROUTES: InternalRoute[] = [
  { pattern: '/onboarding', label: 'Onboarding', opensFrom: 'Primeiro acesso' },
  { pattern: '/criar-personagem', label: 'Criar personagem', opensFrom: 'Primeiro acesso · Grimório' },
  { pattern: '/treinos/preview/:workoutId', label: 'Prévia do treino', opensFrom: 'Treinos' },
  { pattern: '/treinos/resumo/:sessionId', label: 'Resumo do treino', opensFrom: 'Treino em andamento / Histórico' },
  { pattern: '/pilares/:elementId', label: 'Elemento e suas áreas', opensFrom: 'Pilares' },
  { pattern: '/pilares/:elementId/:areaId', label: 'Área e suas subáreas', opensFrom: 'Pilares › elemento' },
  { pattern: '/dominios/yoga', label: 'Yoga (redireciona para a biblioteca de Fitness)', opensFrom: 'Pilares › Terra › Saúde' },
  { pattern: '/dominios/yoga/:poseId', label: 'Detalhe da pose de yoga', opensFrom: 'Yoga' },
  { pattern: '/dominios/calistenia', label: 'Calistenia (redireciona para a biblioteca de Fitness)', opensFrom: 'Pilares › Terra › Saúde' },
  { pattern: '/dominios/calistenia/:exerciseId', label: 'Detalhe do exercício de calistenia', opensFrom: 'Calistenia' },
];

export const SIDEBAR_ROUTES = APP_ROUTES.filter((route) => route.sidebar);
export const MOBILE_MORE_ROUTES = APP_ROUTES.filter((route) => route.mobile === 'more');
