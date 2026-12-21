import { createElement, type ComponentType } from 'react';
import { Award, BookOpenCheck, GraduationCap, Languages, MonitorPlay, School, Target, Wrench } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import type { TipoDeCurso } from '@/lib/liceu/tipos';

type Icone = ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' }>;
/** O curso livre tem sigilo próprio: o livro cujas páginas são asas. */
const LivroAlado: Icone = ({ size }) => createElement(ArcaneIcon, { name: 'livroAlado', size });

export const ICONES_DO_TIPO: Record<TipoDeCurso, Icone> = {
  escola: School, tecnico: Wrench, graduacao: GraduationCap, especializacao: Award, mestrado: BookOpenCheck,
  livre: LivroAlado, video: MonitorPlay, idiomas: Languages, preparatorio: Target,
};
