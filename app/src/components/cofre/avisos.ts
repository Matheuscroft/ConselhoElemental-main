import { toast } from 'sonner';
import { emReais } from '@/lib/cofre/dinheiro';
import { valoresOcultos } from './privacidade';

/** "Pago: Internet · R$ 99,90", com o atalho para corrigir o valor ou o dia. */
export function avisarPagamento(nome: string, valor: number, aoEditar: () => void) {
  toast(`Pago: ${nome} · ${emReais(valor, valoresOcultos())}`, { action: { label: 'Editar', onClick: aoEditar }, duration: 8000 });
}

export const enderecoDoPagamento = (itemId: string, periodo: string) => `/cofre?pagar=${encodeURIComponent(itemId)}&periodo=${encodeURIComponent(periodo)}`;
export const mensagemDe = (erro: unknown) => erro instanceof Error ? erro.message : 'Não foi possível salvar.';
