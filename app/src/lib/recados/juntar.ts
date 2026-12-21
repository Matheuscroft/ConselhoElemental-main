/**
 * Junta os recados de todos os módulos (ADR-023): tira os de módulos desligados, os dispensados ainda no prazo e os fora da
 * hora do dia; ordena pelo tipo e, dentro dele, pelo peso; e corta no limite. Agrupar ("3 encargos atrasados") é trabalho
 * de cada fonte. Puro.
 */
import { estaDispensado } from './dispensas';
import { LIMITE_POR_DIA, TIPOS_DE_RECADO, type Recado, type RecadosGravados } from './tipos';

const naJanela = (recado: Recado, agora: Date) => {
  if (!recado.janela) return true;
  const hora = agora.getHours() + agora.getMinutes() / 60;
  return hora >= recado.janela.de && hora < recado.janela.ate;
};

export function juntarRecados(recados: readonly Recado[], gravado: RecadosGravados, agora: Date, limite = LIMITE_POR_DIA): Recado[] {
  const vistos = new Set<string>();
  const desligados = new Set<string>(gravado.desligados);
  return recados
    .filter(recado => {
      if (vistos.has(recado.id)) return false;
      vistos.add(recado.id);
      return !desligados.has(recado.modulo) && !estaDispensado(gravado, recado.id, agora) && naJanela(recado, agora);
    })
    .sort((a, b) => TIPOS_DE_RECADO.indexOf(a.tipo) - TIPOS_DE_RECADO.indexOf(b.tipo) || b.peso - a.peso || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, limite));
}
