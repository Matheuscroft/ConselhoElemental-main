import { useEffect, useState, type ReactNode } from 'react';
import { useAppStore } from '@/stores/appStore';
import { timerActivity } from '@/lib/timer/runtime';
import { AmpulhetaSimples } from '@/components/foco/AmpulhetaSimples';
import { fracaoDoPlano, marcoAlcancado } from '@/components/foco/foco-tempo';
import { fracaoDaAmpulheta } from '@/lib/foco/ampulheta';
import { alternarCronometro } from '@/components/oficio/vigia-do-ponto';
import { alternarFaxina, listasDaAtiva, segundosDaAtiva, useAtiva } from '@/components/morada/faxina-ativa';
import { LampiaoSimples } from '@/components/morada/LampiaoVivo';
import { minutosDaUltima } from '@/lib/morada/casa';
import { MINUTOS_DA_RAPIDA } from '@/lib/morada/ritmo';
import type { Lista } from '@/lib/morada/tipos';
import { BalaoSimples } from '@/components/arcadia/BalaoVivo';
import { continuarCronometro, pausarCronometro, useCronometro } from '@/components/arcadia/cronometro';
import { segundosDe } from '@/lib/arcadia/cronometro';
import { filaDe, nomeDaSubarea } from '@/lib/arcadia/tipos';
import { ClepsidraSimples } from '@/components/atelie/ClepsidraViva';
import { alternarRelogio, useRelogios } from '@/components/atelie/relogio';
import { blocosValidos, totalDosBlocos } from '@/lib/atelie/ferramentas';
import { RELOGIO_DE_ESTUDO, chaveDoRelogio, segundosDoRelogio } from '@/lib/atelie/relogios';
import { TINTA_DO_ELEMENTO, type Tinta } from '@/lib/atelie/tintas';
import type { Arte } from '@/lib/atelie/tipos';
import type { Disciplina } from '@/lib/liceu/tipos';
import { minutosDeEstudo } from '@/stores/app/liceu';
import type { Candidato } from '@/lib/foco/em-andamento';

/** Um tempo em andamento, pronto para a barra: o nome, o relógio, a peça do módulo e como voltar para ele. */
export interface TempoEmAndamento extends Candidato {
  tipo: 'foco' | 'faxina' | 'sessao' | 'blocos' | 'estudo' | 'lazer';
  nome: string; estado: string; segundos: number; elemento: string; href: string; selo: ReactNode; alternar: () => void;
  plano?: boolean; cumprido?: boolean;
}

const TINTAS: readonly Tinta[] = [{ cor: TINTA_DO_ELEMENTO.fogo, ate: 1 }], TINTAS_DO_ESTUDO: readonly Tinta[] = [{ cor: TINTA_DO_ELEMENTO.ar, ate: 1 }];

/** O cronômetro dos Ciclos, dos Rituais e do Ofício. Quem bate os segundos é o próprio cronômetro. */
function useFoco(): TempoEmAndamento | null {
  const state = useAppStore(), activity = timerActivity(state), timer = state.timer;
  if (!activity || !timer.entityId) return null;
  const params = new URLSearchParams({ atividade: timer.entityId, cronometro: '1' });
  if (timer.entityType === 'TASK') params.set('view', 'lista');
  if (timer.activityDate) params.set('data', timer.activityDate);
  const previstos = 'plannedTimeMinutes' in activity ? activity.plannedTimeMinutes : undefined, previsto = previstos && previstos > 0 ? previstos * 60 : undefined;
  return {
    chave: 'foco', tipo: 'foco', sempre: true, correndo: timer.isRunning, nome: activity.title, estado: timer.isRunning ? 'Em foco' : 'Pausado', segundos: timer.elapsedSeconds, elemento: activity.elementId,
    href: `${timer.entityType === 'TASK' ? '/rituais' : '/ciclos'}?${params}`, alternar: alternarCronometro,
    plano: !!previsto, cumprido: !!previsto && marcoAlcancado(fracaoDoPlano(timer.elapsedSeconds, previsto)) >= 4,
    selo: <AmpulhetaSimples fracao={fracaoDaAmpulheta(timer.elapsedSeconds, previsto)} correndo={timer.isRunning} />,
  };
}

/** Tudo o que está contando tempo no app, corra ou não: o foco, a faxina, os relógios do Ateliê que viram sessão e o lazer da Arcádia. */
export function useTempos(): TempoEmAndamento[] {
  const foco = useFoco(), ativa = useAtiva(), relogios = useRelogios(), lazer = useCronometro();
  const moradaItens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros), atelieItens = useAppStore(state => state.atelieItens), arcadiaItens = useAppStore(state => state.arcadiaItens), liceuItens = useAppStore(state => state.liceuItens), habits = useAppStore(state => state.habits);
  const correm = (!!ativa && ativa.inicio !== null && ativa.pausadaEm === undefined) || (!!lazer && lazer.pausadoEm === undefined) || Object.values(relogios).some(relogio => relogio.desde !== null);
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => { if (!correm) return; const passo = window.setInterval(() => setAgora(Date.now()), 500); return () => window.clearInterval(passo); }, [correm]);

  const tempos: TempoEmAndamento[] = foco ? [foco] : [];
  // Sem cronômetro ("Só marcar") não há tempo para mostrar; e uma faxina cuja lista foi tirada perdeu o sentido.
  const listas = ativa && ativa.inicio !== null ? listasDaAtiva(ativa, moradaItens.filter((item): item is Lista => item.kind === 'lista' && !item.arquivado)) : [];
  if (ativa && listas.length) {
    const correndo = ativa.pausadaEm === undefined, segundos = segundosDaAtiva(ativa, agora);
    const previsto = (ativa.rapida ? MINUTOS_DA_RAPIDA : minutosDaUltima(listas[0].id, registros) ?? 30) * 60;
    tempos.push({ chave: 'faxina', tipo: 'faxina', correndo, nome: ativa.rapida ? 'Faxina rápida' : listas[0].titulo, estado: correndo ? 'Faxina' : 'Em pausa', segundos, elemento: 'terra', href: '/morada?andamento=1', alternar: alternarFaxina,
      selo: <LampiaoSimples fracao={segundos / previsto} correndo={correndo} /> });
  }
  for (const arte of atelieItens.filter((item): item is Arte => item.kind === 'arte')) for (const tipo of ['sessao', 'blocos'] as const) {
    const chave = chaveDoRelogio(tipo, arte.id), guardado = relogios[chave], segundos = segundosDoRelogio(guardado, agora), correndo = guardado?.desde != null;
    if (!guardado || (!correndo && segundos <= 0)) continue;
    const previsto = (tipo === 'blocos' && guardado.blocos ? totalDosBlocos(blocosValidos(guardado.blocos)) : arte.minutos ?? 30) * 60;
    tempos.push({ chave, tipo, correndo, nome: arte.nome, estado: !correndo ? 'Em pausa' : tipo === 'sessao' ? 'Sessão' : 'Prática', segundos: Math.floor(segundos), elemento: 'fogo', href: `/atelie/${encodeURIComponent(arte.id)}?andamento=${tipo}`, alternar: () => alternarRelogio(chave),
      selo: <ClepsidraSimples fracao={previsto ? segundos / previsto : 0} tintas={TINTAS} /> });
  }
  const estudo = relogios[RELOGIO_DE_ESTUDO], estudados = segundosDoRelogio(estudo, agora);
  if (estudo && (estudo.desde !== null || estudados > 0)) {
    const correndo = estudo.desde !== null, disciplina = liceuItens.find((item): item is Disciplina => item.kind === 'disciplina' && item.id === estudo.atividade);
    tempos.push({ chave: RELOGIO_DE_ESTUDO, tipo: 'estudo', correndo, nome: disciplina?.nome ?? 'Estudo', estado: correndo ? 'Estudo' : 'Em pausa', segundos: Math.floor(estudados), elemento: 'ar',
      href: `/liceu${disciplina ? `/${encodeURIComponent(disciplina.cursoId)}` : ''}?estudar=1`, alternar: () => alternarRelogio(RELOGIO_DE_ESTUDO), selo: <ClepsidraSimples fracao={estudados / (minutosDeEstudo(habits) * 60)} tintas={TINTAS_DO_ESTUDO} /> });
  }
  if (lazer) {
    const correndo = lazer.pausadoEm === undefined;
    tempos.push({ chave: 'arcadia', tipo: 'lazer', correndo, nome: filaDe(arcadiaItens).find(item => item.id === lazer.filaId)?.titulo ?? nomeDaSubarea(lazer.subarea), estado: correndo ? 'Lazer' : 'Em pausa', segundos: segundosDe(lazer, agora), elemento: 'agua', href: '/arcadia', alternar: correndo ? pausarCronometro : continuarCronometro,
      selo: <BalaoSimples correndo={correndo} /> });
  }
  return tempos;
}
