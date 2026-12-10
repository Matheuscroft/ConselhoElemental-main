import { corpoDe } from '@/lib/alimentacao/corpo';
import { lerAlimentacao, metaDoDia, refeicoesDe } from '@/lib/alimentacao/dia';
import { calcularMeta, type Meta } from '@/lib/alimentacao/metas';
import { chaveDoDia, idadeEm } from '@/lib/repouso/noites';
import { getBirthDatePreference } from '@/lib/sanctuary/zodiac';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';

/** O que as telas do Caldeirão precisam juntar: o perfil (Core), o corpo (Treino) e a meta que sai dos dois. */
export function useCaldeirao() {
  const user = useAppStore(state => state.user);
  const lancamentos = useAppStore(state => state.foodEntries);
  const medidas = useWorkoutStore(state => state.bodyMeasurements);
  const settings = lerAlimentacao(user.alimentacao);
  const corpo = corpoDe(medidas);
  const nascimento = getBirthDatePreference() ?? settings.nascimento ?? user.repouso?.nascimento;
  const idade = idadeEm(nascimento, chaveDoDia(new Date()));
  const resultado = calcularMeta(corpo, settings, idade);
  const atual: Meta | null = resultado.meta
    ? { kcal: resultado.meta.kcal, proteina: resultado.meta.proteina, carbo: resultado.meta.carbo, gordura: resultado.meta.gordura } : null;
  /** A meta que um dia mostra e um lançamento guarda: dia passado mantém a dele; hoje acompanha a atual. */
  const metaPara = (dia: string): Meta | null => dia < chaveDoDia(new Date()) ? metaDoDia(lancamentos, dia) ?? atual : atual;
  return { settings, corpo, idade, resultado, metaAtual: atual, metaPara, lancamentos, refeicoes: refeicoesDe(settings) };
}
