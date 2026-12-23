import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';

/** Faz e avisa se não deu. Devolve se deu certo. */
export const fazer = (acao: () => unknown): boolean => { const falha = tentar(acao); if (falha) toast.error(falha); return !falha; };
