import { useState } from 'react';
import { alvoDe, idDaIntencao, type TipoDeAlvo } from '@/lib/altar/camada';
import { MODULO_DO_ALTAR } from '@/lib/altar/pontos';
import { LIMITES } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';

export interface IntencaoNoFormulario { mostrar: boolean; frase: string; mudar: (frase: string) => void; /** Depois de salvar o encargo, ciclo ou treino. */ gravar: (id: string, nome: string) => void }

/**
 * A intenção nos formulários de encargo, ciclo e treino (ADR-031, item 8; Matheus, 24/12/2026). Sempre opcional, e só aparece para quem
 * já usa o Altar. `id` é o que está sendo editado; sem ele, está sendo criado. Vale também nos ciclos que vêm de um módulo, menos nos do
 * próprio Altar, que já têm a sua. Não muda pontos.
 */
export function useIntencao(tipo: TipoDeAlvo, id?: string | null): IntencaoNoFormulario {
  const usa = useAppStore(state => state.altarItens.length > 0 || state.altarRegistros.length > 0);
  const doAltar = useAppStore(state => tipo === 'ciclo' && !!id && state.habits.some(habit => habit.id === id && habit.sourceModule === MODULO_DO_ALTAR));
  const guardada = useAppStore(state => { const item = id ? state.altarItens.find(outro => outro.id === idDaIntencao(alvoDe(tipo, id))) : undefined; return item?.kind === 'intencao' ? item.frase : ''; });
  const [escrita, setEscrita] = useState<{ id?: string | null; frase: string } | null>(null), daqui = escrita && escrita.id === id ? escrita.frase : undefined;
  return {
    mostrar: usa && !doAltar, frase: daqui ?? guardada, mudar: frase => setEscrita({ id, frase: frase.slice(0, LIMITES.texto) }),
    gravar: (alvo, nome) => { if (daqui !== undefined && daqui.trim() !== guardada) useAppStore.getState().porIntencao(alvoDe(tipo, alvo), nome, daqui); setEscrita(null); },
  };
}
