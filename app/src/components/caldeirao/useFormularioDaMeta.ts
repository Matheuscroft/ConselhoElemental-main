import { useId, useState } from 'react';
import { LIMITES_DO_CORPO as L, calcularMeta, imc, objetivosDisponiveis, type Atividade, type Objetivo, type ResultadoDaMeta, type Sexo } from '@/lib/alimentacao/metas';
import { chaveDoDia, idadeEm } from '@/lib/repouso/noites';
import { getBirthDatePreference } from '@/lib/sanctuary/zodiac';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { useCaldeirao } from './useCaldeirao';

const texto = (valor: number | undefined) => valor === undefined ? '' : String(valor).replace('.', ',');
export const nBr = (valor: number, casas = 0) => valor.toLocaleString('pt-BR', { maximumFractionDigits: casas });
const decimal = (valor: string) => Number(valor.replace(',', '.')) || undefined;

/**
 * Os campos, as validações e a gravação de "Corpo e metas". A página inline e a folha "Calcular minha meta"
 * usam este mesmo estado e o mesmo `salvar`: o que é gravado não depende de qual das duas abriu.
 */
export function useFormularioDaMeta() {
  const id = useId();
  const { settings, corpo, idade, resultado } = useCaldeirao();
  const [campos, setCampos] = useState(() => ({
    peso: texto(corpo.pesoKg), altura: texto(corpo.alturaCm), gordura: texto(corpo.gorduraPct), cintura: texto(corpo.cinturaCm),
    kcal: texto(settings.metaKcal), proteina: texto(settings.proteinaPorKg),
  }));
  const [sexo, setSexo] = useState<Sexo>(settings.sexo ?? 'nao_informar');
  const [atividade, setAtividade] = useState<Atividade | ''>(settings.atividade ?? '');
  const [objetivo, setObjetivo] = useState<Objetivo | ''>(settings.objetivo ?? '');
  const [gestante, setGestante] = useState(!!settings.gestante);
  const [lactante, setLactante] = useState(!!settings.lactante);
  const [nascimento, setNascimento] = useState(settings.nascimento ?? '');
  const [salvo, setSalvo] = useState(false), [erro, setErro] = useState('');
  // Quem já informou a data no menu do topo não vê o campo de novo.
  const pedeNascimento = !getBirthDatePreference() && (idade === null || Boolean(settings.nascimento));

  const ler = (valor: string, minimo: number, maximo: number, nome: string): number | undefined => {
    if (!valor.trim()) return undefined;
    const numero = Number(valor.replace(',', '.'));
    if (!Number.isFinite(numero) || numero < minimo || numero > maximo) throw new Error(`${nome}: use um valor entre ${nBr(minimo, 1)} e ${nBr(maximo)}.`);
    return numero;
  };
  const rascunho = { pesoKg: decimal(campos.peso), alturaCm: decimal(campos.altura) };
  const disponiveis = objetivosDisponiveis(rascunho);
  const indice = corpo.pesoKg && corpo.alturaCm && !resultado.semMeta ? imc(corpo.pesoKg, corpo.alturaCm) : null;
  const objetivoValido = objetivo && disponiveis.includes(objetivo) ? objetivo : '';

  /** A meta com o que está digitado agora (só para mostrar no resumo; nada é gravado). */
  const previa = (): ResultadoDaMeta => calcularMeta(
    { ...rascunho, gorduraPct: decimal(campos.gordura), cinturaCm: decimal(campos.cintura) },
    { sexo, atividade: atividade || undefined, objetivo: objetivoValido || undefined, gestante: gestante || undefined, lactante: lactante || undefined,
      metaKcal: decimal(campos.kcal), proteinaPorKg: decimal(campos.proteina) },
    pedeNascimento && nascimento ? idadeEm(nascimento, chaveDoDia(new Date())) : idade);

  /** Valida os dois primeiros campos para o passo 1 poder avançar. */
  const conferirMedidas = () => { ler(campos.peso, L.pesoMin, L.pesoMax, 'Peso'); ler(campos.altura, L.alturaMin, L.alturaMax, 'Altura'); };

  /** Devolve `true` quando gravou. */
  const salvar = (): boolean => {
    try {
      const medida = {
        weightKg: ler(campos.peso, L.pesoMin, L.pesoMax, 'Peso'), heightCm: ler(campos.altura, L.alturaMin, L.alturaMax, 'Altura'),
        bodyFatPercent: ler(campos.gordura, L.gorduraMin, L.gorduraMax, 'Gordura'), waistCm: ler(campos.cintura, 30, 300, 'Cintura'),
      };
      const metaKcal = ler(campos.kcal, 500, L.kcalMax, 'Meta de calorias');
      const proteinaPorKg = ler(campos.proteina, L.proteinaMin, L.proteinaMax, 'Proteína por kg');
      if (nascimento && (nascimento < '1900-01-01' || nascimento > chaveDoDia(new Date()))) throw new Error('Confira a data de nascimento.');
      // Só o que mudou vira uma medida nova no Treino.
      const antes = { weightKg: corpo.pesoKg, heightCm: corpo.alturaCm, bodyFatPercent: corpo.gorduraPct, waistCm: corpo.cinturaCm };
      const mudou = Object.fromEntries(Object.entries(medida).filter(([campo, valor]) => valor !== undefined && valor !== antes[campo as keyof typeof antes]));
      if (Object.keys(mudou).length) useWorkoutStore.getState().addBodyMeasurement(mudou);
      useAppStore.getState().saveFoodProfile({
        ...(pedeNascimento ? { nascimento: nascimento || undefined } : {}),
        sexo, atividade: atividade || undefined, objetivo: objetivo && disponiveis.includes(objetivo) ? objetivo : undefined,
        gestante: gestante || undefined, lactante: lactante || undefined, metaKcal, proteinaPorKg,
      });
      setErro(''); setSalvo(true);
      return true;
    } catch (falha) { setSalvo(false); setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); return false; }
  };

  return {
    id, corpo, resultado, indice, campos, setCampos, sexo, setSexo, atividade, setAtividade, objetivo, setObjetivo, objetivoValido, disponiveis,
    gestante, setGestante, lactante, setLactante, nascimento, setNascimento, pedeNascimento, salvo, setSalvo, erro, setErro,
    salvar, previa, conferirMedidas,
  };
}
export type FormularioDaMeta = ReturnType<typeof useFormularioDaMeta>;
