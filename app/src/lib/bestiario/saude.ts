/**
 * Vacinas, consultas e cuidados "a cada N dias" (ADR-030). O veterinário manda: aqui só há datas que a pessoa informou, sem
 * sugestão de dose ou intervalo, e sem cobrança por atraso. A referência de vacinas, só para ler, está em `vacinas.ts`. Puro.
 */
import type { Habit } from '@/types';
import { diasEntre, relogioDaUltimaVez, somarDias, type RelogioDaUltimaVez } from '../temporal/ultima-vez';
import { cuidadosDoBicho, idDoCicloDoBicho, type Bicho, type Consulta, type CuidadoDoBicho, type ItemDoBestiario, type Peso, type RegistroDoBestiario, type Vacina } from './tipos';

export const chaveDoNome = (nome: string) => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');

/** As doses do bicho, a mais nova primeiro; a que só foi marcada (sem dia) vale pela data dela. */
export const vacinasDe = (registros: readonly RegistroDoBestiario[], bichoId: string): Vacina[] =>
  registros.filter((item): item is Vacina => item.kind === 'vacina' && item.paiId === bichoId)
    .sort((a, b) => (b.dia ?? b.proxima ?? '').localeCompare(a.dia ?? a.proxima ?? '') || (a.id < b.id ? 1 : -1));
/** De cada vacina, o registro que diz quando é a próxima: o último dela. */
export function vacinasAbertas(registros: readonly RegistroDoBestiario[], bichoId: string): (Vacina & { proxima: string })[] {
  const vistas = new Set<string>();
  return vacinasDe(registros, bichoId).filter((vacina): vacina is Vacina & { proxima: string } => {
    const chave = chaveDoNome(vacina.nome);
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return !!vacina.proxima;
  });
}
export const consultasDe = (registros: readonly RegistroDoBestiario[], bichoId: string): Consulta[] =>
  registros.filter((item): item is Consulta => item.kind === 'consulta' && item.paiId === bichoId).sort((a, b) => b.dia.localeCompare(a.dia) || (a.id < b.id ? 1 : -1));
export const pesosDe = (registros: readonly RegistroDoBestiario[], bichoId: string): Peso[] =>
  registros.filter((item): item is Peso => item.kind === 'peso' && item.paiId === bichoId).sort((a, b) => b.dia.localeCompare(a.dia));
/** "4,2 kg", "85 g". */
export const pesoFalado = (gramas: number) => gramas < 1000 ? `${gramas} g` : `${(gramas / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} kg`;

type CicloLido = Pick<Habit, 'id' | 'completions'>;
/** Os dias em que o cuidado foi feito: a única fonte é o ciclo dele. */
export const diasDoCuidado = (habits: readonly CicloLido[], cuidadoId: string): string[] =>
  (habits.find(habit => habit.id === idDoCicloDoBicho(cuidadoId))?.completions ?? []).flatMap(feita => feita.dateKey ? [feita.dateKey] : []).sort();
export function relogioDoCuidado(cuidado: CuidadoDoBicho, habits: readonly CicloLido[], hoje: string): RelogioDaUltimaVez {
  const { ultimaVez, cadaDias, cadastro } = cuidado;
  return relogioDaUltimaVez([...diasDoCuidado(habits, cuidado.id), ...(ultimaVez ? [ultimaVez] : [])], cadaDias, hoje, ultimaVez ? somarDias(ultimaVez, cadaDias) : cadastro);
}

export interface PertoDoBicho { tipo: 'cuidado' | 'vacina' | 'consulta'; id: string; titulo: string; bicho: Bicho; /** O dia em que vence. */ dia: string; emDias: number }
/** O que vence em até `dias` ou já passou, de todos os bichos presentes, o mais antigo primeiro. */
export function pertoDosBichos(bichos: readonly Bicho[], itens: readonly ItemDoBestiario[], registros: readonly RegistroDoBestiario[], habits: readonly CicloLido[], hoje: string, dias = 7): PertoDoBicho[] {
  return bichos.filter(bicho => !bicho.guardado).flatMap((bicho): PertoDoBicho[] => {
    const em = (dia: string) => diasEntre(hoje, dia);
    return [
      ...cuidadosDoBicho(itens, bicho.id).flatMap((cuidado): PertoDoBicho[] => { const { proximo } = relogioDoCuidado(cuidado, habits, hoje); return proximo ? [{ tipo: 'cuidado', id: cuidado.id, titulo: cuidado.titulo, bicho, dia: proximo, emDias: em(proximo) }] : []; }),
      ...vacinasAbertas(registros, bicho.id).map((vacina): PertoDoBicho => ({ tipo: 'vacina', id: vacina.id, titulo: vacina.nome, bicho, dia: vacina.proxima, emDias: em(vacina.proxima) })),
      ...consultasDe(registros, bicho.id).filter(consulta => consulta.situacao === 'marcada').map((consulta): PertoDoBicho => ({ tipo: 'consulta', id: consulta.id, titulo: consulta.motivo, bicho, dia: consulta.dia, emDias: em(consulta.dia) })),
    ];
  }).filter(item => item.emDias <= dias).sort((a, b) => a.dia.localeCompare(b.dia) || a.titulo.localeCompare(b.titulo, 'pt-BR') || a.bicho.apelido.localeCompare(b.bicho.apelido, 'pt-BR'));
}
