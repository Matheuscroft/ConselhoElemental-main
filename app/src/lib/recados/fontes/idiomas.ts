/**
 * Recados dos Idiomas (ADR-023): as palavras esperando revisão, os dias sem praticar um idioma, o nivelamento antigo e a festa do
 * andar completo na torre. O nome do idioma não é pessoal: aparece sempre. Só lê o módulo (revisão espaçada, sessões do ciclo de
 * estudo, a torre); não pontua. Puro.
 */
import { palavrasParaRevisar } from '@/lib/idiomas/conveniencia';
import { andaresDe } from '@/lib/idiomas/torre';
import type { HabitCompletion } from '@/types';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, numero, type FonteDeRecados } from './comum';

export const PAUSA_DO_IDIOMA_DIAS = 5;
/** O nivelamento mais recente com tanto tempo pede para ser refeito. */
export const NIVELAMENTO_ANTIGO_DIAS = 180;
/** A festa do andar fica estes dias depois do último tópico dominado nele. */
export const ANDAR_FESTA_DIAS = 3;

const IDIOMAS = { rotulo: 'Abrir Idiomas', rota: '/idiomas' };
const diaDa = (conclusao: HabitCompletion) => {
  if (typeof conclusao.dateKey === 'string') return conclusao.dateKey;
  const momento = new Date(conclusao.completionDate);
  return Number.isFinite(momento.getTime()) ? chaveDoDia(momento) : null;
};
const minusculo = (nome: string) => nome.charAt(0).toLowerCase() + nome.slice(1);

export const recadosDosIdiomas: FonteDeRecados = (estado, agora) => {
  const idiomas = estado.idiomas ?? [];
  if (!idiomas.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];

  const revisar = idiomas.reduce((soma, idioma) => soma + palavrasParaRevisar(idioma, hoje).length, 0);
  if (revisar > 0) recados.push({
    id: `idiomas:revisar:${hoje}`, modulo: 'idiomas', tipo: 'convite', peso: 10 + Math.min(revisar, 20),
    titulo: revisar === 1 ? 'Uma palavra esperando revisão' : `${numero(revisar)} revisões esperando`,
    acao: { rotulo: 'Revisar', rota: '/idiomas' }, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
  });

  // Dias sem praticar: as sessões do ciclo de estudo dizem qual idioma foi estudado.
  const estudo = estado.habits.find(habit => habit.sourceModule === 'modulo_idiomas' && !habit.parentId);
  if (estudo) {
    const ultimo = new Map<string, string>();
    for (const conclusao of estudo.completions ?? []) {
      const id = conclusao.estudo?.idiomaId, dia = diaDa(conclusao);
      if (id && dia && dia > (ultimo.get(id) ?? '')) ultimo.set(id, dia);
    }
    for (const idioma of idiomas) {
      const dia = ultimo.get(idioma.id);
      if (!dia) continue;
      const dias = diasEntre(dia, hoje);
      if (dias >= PAUSA_DO_IDIOMA_DIAS) recados.push({
        id: `idiomas:pausa:${idioma.id}:${dia}`, modulo: 'idiomas', tipo: 'convite', peso: Math.min(dias, 30),
        titulo: `Faz ${dias} dias sem praticar ${minusculo(idioma.nome)}`, apoio: 'Dez minutos já mantêm o fio',
        acao: IDIOMAS, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
      });
    }
  }

  for (const idioma of idiomas) {
    // O andar mais alto completo (todo tópico à vista dominado), festejado logo depois do último tópico que fechou.
    const completo = andaresDe(idioma).filter(andar => andar.conta.total > 0 && andar.conta.domino === andar.conta.total).at(-1);
    const fechouEm = completo?.topicos.map(topico => idioma.marcas[topico.id]?.desde.slice(0, 10) ?? '').sort().at(-1);
    if (completo && fechouEm && diasEntre(fechouEm, hoje) >= 0 && diasEntre(fechouEm, hoje) <= ANDAR_FESTA_DIAS) recados.push({
      id: `idiomas:andar:${idioma.id}:${completo.nivel}`, modulo: 'idiomas', tipo: 'festa', peso: 25,
      titulo: `Subiu um andar: ${completo.rotulo}`, apoio: `Todos os tópicos de ${minusculo(idioma.nome)} nesse nível dominados`,
      acao: IDIOMAS, dispensar: { dias: 7 }, maisTarde: { horas: 4 },
    });

    const [ultimo] = idioma.nivelamentos ?? [];
    if (ultimo && diasEntre(ultimo.dia, hoje) >= NIVELAMENTO_ANTIGO_DIAS) recados.push({
      id: `idiomas:nivelamento:${ultimo.id}`, modulo: 'idiomas', tipo: 'convite', peso: 5,
      titulo: `O nivelamento de ${minusculo(idioma.nome)} tem ${Math.floor(diasEntre(ultimo.dia, hoje) / 30)} meses`, apoio: 'Refazer mostra o quanto você andou',
      acao: IDIOMAS, dispensar: { dias: 30 }, maisTarde: { dias: 3 },
    });
  }
  return recados;
};
