import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { apagarArquivos } from '@/lib/enfermaria/arquivos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { EspecialidadeId, Local } from '@/lib/enfermaria/corpo';
import type { EstadoDaEnfermaria } from '@/lib/enfermaria/regras';
import type { SituacaoDoProblema, TipoDeAtendimento } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';

export type PedidoDeJanela =
  | { tipo: 'parte'; local: Local }
  | { tipo: 'corpo'; local: Local }
  | { tipo: 'problema'; id?: string; local?: Local; especialidade?: EspecialidadeId; dentes?: number[] }
  | { tipo: 'dente'; numero: number }
  | { tipo: 'dente-editar'; numero: number }
  | { tipo: 'rotina-da-boca' }
  | { tipo: 'aparelho'; id?: string }
  | { tipo: 'sorriso' }
  | { tipo: 'plano'; id: string }
  | { tipo: 'plano-editar'; id?: string; dentes?: number[] }
  | { tipo: 'plano-fim'; id: string }
  | { tipo: 'atendimento'; id?: string; problemaId?: string; tipoDeAtendimento?: TipoDeAtendimento; especialidade?: EspecialidadeId; retornoDe?: string; profissionalId?: string; dentes?: number[]; /** A etapa do plano que esta ida cumpre. */ etapa?: { planoId: string; etapaId: string }; /** Já abre repetindo uma vez por mês (manutenção do aparelho). */ todoMes?: boolean }
  | { tipo: 'profissional'; id?: string }
  | { tipo: 'nota'; problemaId: string; id?: string }
  | { tipo: 'sessao'; atendimentoId: string; dia: string; /** O dia veio da lista: não muda. */ diaFixo?: boolean }
  | { tipo: 'vacina'; id?: string; /** Outra dose desta vacina. */ nome?: string }
  | { tipo: 'dia-menstrual'; dia: string }
  | { tipo: 'remarcar'; id: string }
  | { tipo: 'apagar-problema'; id: string }
  | { tipo: 'privacidade' }
  | { tipo: 'receita'; id?: string; problemaId?: string }
  | { tipo: 'resultado'; id: string }
  | { tipo: 'tratamento'; problemaId: string }
  | { tipo: 'confirmar'; titulo: string; texto: string; rotulo: string; cancelar?: string; aoConfirmar: () => void };

export const AbrirJanela = createContext<(pedido: PedidoDeJanela) => void>(() => {});
export const useAbrirJanela = () => useContext(AbrirJanela);

/** O que a Enfermaria lê da loja, mais o dia de hoje (que muda à meia-noite). */
export function useEnfermaria(): EstadoDaEnfermaria & { hoje: string } {
  const itens = useAppStore(state => state.saudeItens), registros = useAppStore(state => state.saudeRegistros);
  const tasks = useAppStore(state => state.tasks), habits = useAppStore(state => state.habits);
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date());
  return useMemo(() => ({ itens, registros, tasks, habits: habits as unknown as EstadoDaEnfermaria['habits'], hoje }), [itens, registros, tasks, habits, hoje]);
}

/** Endereços só com o id: nome de problema, parte ou especialidade nunca vão na URL. */
/** Apaga do servidor fotos e PDF que deixaram de ser usados. Sem internet, o arquivo só sobra na pasta da conta. */
export function useDescartarArquivos() {
  const conta = useContext(AccountConnectionContext);
  return (arquivos: readonly string[]) => {
    if (!conta || !arquivos.length) return;
    conta.account().then(({ client }) => apagarArquivos(client as unknown as ClienteDeArquivos, arquivos)).catch(() => {});
  };
}

export const enderecoDoProblema = (id: string) => `/enfermaria/problema/${encodeURIComponent(id)}`;
export const enderecoDoCaderno = (atendimentoId: string) => `/enfermaria/sessoes/${encodeURIComponent(atendimentoId)}`;

// O aviso de privacidade é lido uma vez por aparelho. Quem já tem dados na conta não o vê de novo.
const AVISO = 'enfermaria-aviso-lido';
export function avisoLido(): boolean {
  try { return localStorage.getItem(AVISO) === 'sim'; } catch { return false; }
}
const MUDOU = 'enfermaria-aviso-mudou';
export function marcarAvisoLido() {
  try { localStorage.setItem(AVISO, 'sim'); } catch { /* sem armazenamento: vale só nesta visita */ }
  window.dispatchEvent(new Event(MUDOU));
}
/** Retirar o consentimento: o aviso volta antes do próximo registro. */
export function esquecerAviso() {
  try { localStorage.removeItem(AVISO); } catch { /* nada guardado */ }
  window.dispatchEvent(new Event(MUDOU));
}
/** Lê o aviso e acompanha quando ele muda nesta aba. */
export function useAvisoLido(): boolean {
  return useSyncExternalStore(avisar => { window.addEventListener(MUDOU, avisar); return () => window.removeEventListener(MUDOU, avisar); }, avisoLido, () => false);
}

/** Cor de cada situação no boneco e nos selos. A forma (cheio, pontos, listras, contorno) também diz, além da cor. */
export const COR_DA_SITUACAO: Record<SituacaoDoProblema, string> = {
  ativo: '#F2704F', investigando: '#DFCEF6', recuperacao: '#A3CE9B', acompanhando: '#8BCEE3', resolvido: '#AAB4C4',
};

export const Hoje = () => dailyDateKey(new Date());

/** Só por ação da pessoa: baixa tudo do módulo num arquivo. */
export function exportarEnfermaria() {
  const { saudeItens, saudeRegistros } = useAppStore.getState();
  const url = URL.createObjectURL(new Blob([JSON.stringify({ itens: saudeItens, registros: saudeRegistros }, null, 2)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'enfermaria.json' });
  link.click();
  URL.revokeObjectURL(url);
}
