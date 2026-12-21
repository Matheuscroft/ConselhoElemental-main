/**
 * Recados transversais das datas (ADR-023): o mês que fechou (um cartão só para Maré, Caldeirão e Cofre, nos três primeiros dias),
 * a virada do ano (a retrospectiva em 30 e 31/12, o tema e as metas de 1 a 3/1) e o aniversário de quem ainda não tem o mapa
 * pronto (com o mapa, quem fala é a revolução solar do Astrolábio). Só datas e o que já está registrado; não pontua. Puro.
 */
import { mapaPronto } from '@/lib/astrologia/nascimento';
import type { Recado } from '../tipos';
import { chaveDoDia, nomesCurtos, somarDias, type FonteDeRecados } from './comum';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const recadosDasDatas: FonteDeRecados = (estado, agora) => {
  const hoje = chaveDoDia(agora), ano = agora.getFullYear(), mes = agora.getMonth(), dia = agora.getDate(), recados: Recado[] = [];

  // O mês que fechou: só os módulos com registro nele.
  if (dia <= 3) {
    const anterior = chaveDoDia(new Date(ano, mes - 1, 1)).slice(0, 7);
    const no = (lista: readonly { dia: string }[] | undefined) => (lista ?? []).some(item => item.dia.slice(0, 7) === anterior);
    const prontos = [
      no(estado.mares) && { nome: 'Maré', rota: '/mare?aba=padroes' },
      no(estado.foodEntries) && { nome: 'Caldeirão', rota: '/caldeirao' },
      no(estado.cofreLancamentos) && { nome: 'Cofre', rota: '/cofre' },
    ].filter((item): item is { nome: string; rota: string } => !!item);
    if (prontos.length) recados.push({
      id: `datas:mes:${anterior}`, modulo: 'datas', tipo: 'convite', peso: 14,
      titulo: `Seu ${MESES[Number(anterior.slice(5)) - 1]} está pronto`, apoio: `Veja como foi: ${nomesCurtos(prontos.map(item => item.nome), 3)}`,
      acao: { rotulo: `Abrir ${prontos[0].nome === 'Maré' ? 'a' : 'o'} ${prontos[0].nome}`, rota: prontos[0].rota },
      dispensar: { ate: somarDias(hoje, 4 - dia) }, maisTarde: { dias: 1 },
    });
  }

  // A virada do ano.
  if (mes === 11 && dia >= 30) recados.push({
    id: `datas:retrospectiva:${ano}`, modulo: 'datas', tipo: 'convite', peso: 16,
    titulo: dia === 31 ? `Último dia de ${ano}: como foi o ano?` : `${ano} acaba amanhã: como foi o ano?`, apoio: 'Meses, atividades e datas que você quer lembrar',
    acao: { rotulo: 'Ver o ano', rota: '/temporal/ano' }, dispensar: { ate: `${ano + 1}-01-01` }, maisTarde: { horas: 4 },
  });
  if (mes === 0 && dia <= 3) recados.push({
    id: `datas:ano-novo:${ano}`, modulo: 'datas', tipo: 'convite', peso: 16,
    titulo: `${ano} começou: um tema para o ano?`, apoio: 'E as metas da estação', acao: { rotulo: 'Abrir as Estações', rota: '/estacoes' },
    dispensar: { ate: `${ano}-01-04` }, maisTarde: { dias: 1 },
  });

  // O aniversário: 29/02 vira 28/02 nos anos sem ele.
  const { dados, nascimento } = estado.astrologia ?? {};
  if (nascimento && !(dados && mapaPronto(dados, nascimento))) {
    const [, m, d] = nascimento.split('-').map(Number);
    const bissexto = new Date(ano, 1, 29).getMonth() === 1;
    const diaDoAniversario = m === 2 && d === 29 && !bissexto ? 28 : d;
    if (mes === m - 1 && dia === diaDoAniversario) recados.push({
      id: `datas:aniversario:${ano}`, modulo: 'datas', tipo: 'festa', peso: 40,
      titulo: 'Feliz aniversário!', apoio: 'Com a hora e a cidade, o Astrolábio mostra o céu do seu novo ano',
      acao: { rotulo: 'Abrir o Astrolábio', rota: '/astrolabio?aba=mapa' }, dispensar: { dias: 1 }, maisTarde: { horas: 4 },
    });
  }
  return recados;
};
