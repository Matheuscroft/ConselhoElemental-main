/**
 * O que anda junto com o lazer (ADR-025, fase 3): humor e energia da Maré no mesmo dia e o sono do Repouso na noite seguinte.
 * Mesmas regras dos cruzamentos da Maré: pelo menos 3 dias de cada lado, coincidência e nunca causa, e nada muda pontos. Puro.
 */
import type { Momento } from '@/lib/lacos/tipos';
import { MINIMO_DE_DIAS, comparar, cruzamentos, cruzamentosDeEnergia, type Cruzamento } from '@/lib/mare/padroes';
import type { RegistroMare } from '@/lib/mare/registros';
import { somarDiasNaChave } from '@/lib/oficio/jornada';
import type { RegistroDeSono } from '@/lib/repouso/noites';
import { diasDeLazerEm } from './regras';
import { SUBAREAS_DO_LAZER, type MomentoDeLazer } from './tipos';

export const JANELA_DE_DIAS = 90;
export { MINIMO_DE_DIAS };

export interface OQueAndaJunto {
  humor: Cruzamento | null;
  energia: Cruzamento | null;
  /** Minutos dormidos na noite seguinte. */
  sono: Cruzamento | null;
  /** O humor por tipo de lazer, contra os dias sem nenhum lazer. */
  porTipo: Cruzamento[];
}

export function oQueAndaJunto({ registros, momentosDoLacos, mares, noites }: {
  registros: readonly MomentoDeLazer[]; momentosDoLacos: readonly Momento[]; mares: readonly RegistroMare[]; noites: readonly RegistroDeSono[];
}, hoje: string): OQueAndaJunto {
  // Antes do primeiro momento na Arcádia, "sem lazer" seria só falta de registro. Hoje fica fora: o dia não acabou.
  const primeiro = registros.map(item => item.dia).sort()[0], limite = somarDiasNaChave(hoje, -JANELA_DE_DIAS);
  if (!primeiro) return { humor: null, energia: null, sono: null, porTipo: [] };
  const de = primeiro > limite ? primeiro : limite, vale = (dia: string) => dia >= de && dia < hoje;

  const comLazer = diasDeLazerEm(registros, momentosDoLacos), lazer = [{ id: 'lazer', nome: 'Lazer', dias: comLazer }];
  const humores = mares.filter(item => vale(item.dia));
  const seguintes = noites.filter(item => item.tipo === 'noite').map(item => ({ dia: somarDiasNaChave(item.dia, -1), valor: item.minutos })).filter(item => vale(item.dia));
  return {
    humor: cruzamentos(humores, lazer)[0] ?? null,
    energia: cruzamentosDeEnergia(humores, lazer)[0] ?? null,
    sono: comparar(seguintes, lazer)[0] ?? null,
    porTipo: SUBAREAS_DO_LAZER.flatMap(({ id, nome }) => {
      const dias = new Set(registros.filter(item => item.subarea === id).map(item => item.dia));
      return cruzamentos(humores.filter(item => dias.has(item.dia) || !comLazer.has(item.dia)), [{ id, nome, dias }]);
    }),
  };
}

const comVirgula = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** Abaixo disto a noite é a mesma. */
const FOLGA_DO_SONO_MIN = 10;

/** "0,6 acima", "sem diferença". */
export const diferencaDoHumor = ({ diferenca }: Cruzamento): string => diferenca === 0 ? 'sem diferença' : `${comVirgula(Math.abs(diferenca))} ${diferenca > 0 ? 'acima' : 'abaixo'}`;
/** "35 min a mais", "sem diferença". */
export function diferencaDoSono({ diferenca }: Cruzamento): string {
  const minutos = Math.round(Math.abs(diferenca));
  if (minutos < FOLGA_DO_SONO_MIN) return 'sem diferença';
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return `${h ? `${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min`} a ${diferenca > 0 ? 'mais' : 'menos'}`;
}
