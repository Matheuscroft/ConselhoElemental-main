/**
 * "A cada N dias, da última vez" dos módulos na linha "Desta semana" (ADR-009 §8): os cuidados e as listas de limpeza da Morada
 * (ADR-026), as manutenções do Espelho (ADR-024), as plantas do Jardim (ADR-029), os cuidados dos bichos do Bestiário (ADR-030) e, na Boca (ADR-027), a troca do alinhador. Esses ciclos nunca são
 * "do dia"; sem a linha, não aparecem. Os outros módulos ficam de fora (a Botica tem contagem própria), e a troca da escova também: é
 * um aviso da Boca, não algo a cumprir na semana (Matheus, 23/12/2026).
 *
 * O toque passa pela ação do módulo, sem regra de pontos aqui. O que só o módulo conclui (a faxina, o "Fui", regar) apenas leva até lá.
 */
import { MODULO_DO_BESTIARIO, idDoCicloDoBicho } from '@/lib/bestiario/tipos';
import { MODULO_DA_ENFERMARIA } from '@/lib/enfermaria/regras';
import { REF_DO_ALINHADOR } from '@/lib/enfermaria/rotina-da-boca';
import { moraNaBoca } from '@/lib/espelho/catalogo';
import { MODULO_DO_ESPELHO, idDoCicloDaManutencao, type ItemDoEspelho, type Manutencao } from '@/lib/espelho/tipos';
import { MODULO_DO_JARDIM } from '@/lib/jardim/tipos';
import { MODULO_DA_MORADA, idDoCicloDaLista, idDoCicloDoCuidado, type Cuidado, type RegistroDeCuidado } from '@/lib/morada/tipos';
import { dateOf } from '@/lib/temporal/periodo';
import type { AppState } from '@/stores/app/types';
import type { Habit } from '@/types';

export interface CuidadoDoModulo {
  tipo: 'cuidado' | 'lista' | 'manutencao' | 'alinhador' | 'jardim' | 'bicho';
  /** O nome que abre a linha ("Morada · a cada 90 dias…"). */
  nome: string;
  rota: string;
  /** "Abrir a Morada", quando a linha não conclui: só leva ao módulo. */
  soAbre?: string;
}

/** De que módulo é o ciclo e o que a linha faz com ele; `null` quando não é um dos cuidados dos módulos. Pura. */
export function cuidadoDoModulo(habit: Habit, espelhoItens: readonly ItemDoEspelho[]): CuidadoDoModulo | null {
  const ref = habit.sourceRefId ?? '';
  if (habit.sourceModule === MODULO_DA_MORADA) {
    // Sem `?lista=`: esse endereço já liga o cronômetro, e a linha feita começaria outra faxina.
    if (habit.id === idDoCicloDaLista(ref)) return { tipo: 'lista', nome: 'Morada', rota: '/morada', soAbre: 'Abrir a Morada' };
    return habit.id === idDoCicloDoCuidado(ref) ? { tipo: 'cuidado', nome: 'Morada', rota: '/morada' } : null;
  }
  if (habit.sourceModule === MODULO_DO_ESPELHO && habit.id === idDoCicloDaManutencao(ref)) {
    const manutencao = espelhoItens.find((item): item is Manutencao => item.kind === 'manutencao' && item.id === ref);
    if (manutencao && moraNaBoca(manutencao)) return null;
    // Com profissional, só o "Fui" paga (ADR-024): ele pergunta com quem foi, o preço e as fotos.
    return { tipo: 'manutencao', nome: 'Espelho', rota: '/espelho', ...(manutencao?.quem === 'profissional' ? { soAbre: 'Abrir o Espelho' } : {}) };
  }
  // Regar é dizer qual planta: a linha leva ao Jardim, que é quem conclui e quem desfaz.
  if (habit.sourceModule === MODULO_DO_JARDIM) return { tipo: 'jardim', nome: 'Jardim', rota: '/jardim', soAbre: 'Abrir o Jardim' };
  if (habit.sourceModule === MODULO_DO_BESTIARIO) return habit.id === idDoCicloDoBicho(ref) ? { tipo: 'bicho', nome: 'Bestiário', rota: '/bestiario' } : null;
  if (habit.sourceModule === MODULO_DA_ENFERMARIA && ref === REF_DO_ALINHADOR) return { tipo: 'alinhador', nome: 'Boca', rota: '/enfermaria/boca' };
  return null;
}

type Acoes = Pick<AppState, 'moradaItens' | 'moradaRegistros' | 'fazerCuidado' | 'desfazerCuidado' | 'fazerManutencao' | 'desfazerManutencao' | 'trocarAlinhador' | 'fazerCuidadoDoBicho' | 'desfazerCuidadoDoBicho' | 'uncompleteHabit'>;
/** Para onde ir. Com `aviso`, a tela só oferece o caminho; sem ele, vai direto. */
export interface IdaAoModulo { rota: string; aviso?: string }

/**
 * O toque na linha: conclui hoje ou desfaz (a de hoje; ou a da semana, quando a linha está feita), pela ação do módulo.
 * Devolve o caminho até o módulo quando é lá que se resolve, ou `null` quando já está resolvido.
 */
export function alternarCuidadoDoModulo(linha: { habit: Habit; modulo?: CuidadoDoModulo; feito: boolean; feitoEm: string | null }, today: string, acoes: Acoes): IdaAoModulo | null {
  const { habit, modulo, feitoEm } = linha, ref = habit.sourceRefId ?? '';
  if (!modulo) return null;
  if (modulo.soAbre) return { rota: modulo.rota };
  const desfazer = feitoEm && (feitoEm === today || linha.feito) ? feitoEm : null;
  if (modulo.tipo === 'manutencao') {
    if (desfazer) acoes.desfazerManutencao(ref, desfazer); else acoes.fazerManutencao(ref, today);
    return null;
  }
  if (modulo.tipo === 'bicho') {
    if (desfazer) acoes.desfazerCuidadoDoBicho(ref, desfazer); else acoes.fazerCuidadoDoBicho(ref, today);
    return null;
  }
  if (modulo.tipo === 'alinhador') {
    if (!desfazer) acoes.trocarAlinhador(true);
    else if (desfazer === today) acoes.trocarAlinhador(false);
    else acoes.uncompleteHabit(habit.id, dateOf(desfazer));
    return null;
  }
  if (desfazer) {
    // Desfazer tira o detalhe junto. Se a pessoa contou quem fez, quanto custou ou a leitura, isso se decide no histórico do bem.
    const detalhe = acoes.moradaRegistros.find((item): item is RegistroDeCuidado => item.kind === 'historico' && item.paiId === ref && item.dia === desfazer);
    if (detalhe && (detalhe.quem === 'profissional' || detalhe.valor || detalhe.nota || detalhe.uso !== undefined)) return { rota: modulo.rota, aviso: 'Este cuidado tem detalhes. Desfaça pelo histórico dele, na Morada.' };
    acoes.desfazerCuidado(ref, desfazer);
    return null;
  }
  acoes.fazerCuidado(ref, { dia: today, quem: 'eu' });
  // Sem a leitura, a contagem por uso não zera; um segundo "Fiz" no mesmo dia só a completa, sem pagar de novo.
  const cuidado = acoes.moradaItens.find((item): item is Cuidado => item.kind === 'cuidado' && item.id === ref);
  return cuidado?.cadaUso ? { rota: modulo.rota, aviso: 'Feito. Anote a leitura na Morada para zerar a contagem por uso.' } : null;
}
