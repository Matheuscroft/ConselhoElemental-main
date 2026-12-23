/**
 * Recados do Espelho (ADR-024, catálogo do ADR-023): a manutenção que passou do prazo (convite), o pote que está para acabar e o
 * que passou da validade depois de aberto (atenção). Nomes de produto e de cuidado seguem "Nomes nos recados"; nunca o de
 * profissional. Só lê o módulo; não conclui nada nem pontua. Puro.
 */
import { moraNaBoca } from '@/lib/espelho/catalogo';
import { pecasParadas } from '@/lib/espelho/guarda-roupa';
import { produtoVisivel, situacaoDoProduto } from '@/lib/espelho/prateleira';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import { SEM_INTERRUPTORES, produtosDe, type AjustesDoEspelho, type Manutencao } from '@/lib/espelho/tipos';
import type { Recado } from '../tipos';
import { chaveDoDia, nomesCurtos, quando, type FonteDeRecados } from './comum';

export const recadosDoEspelho: FonteDeRecados = (estado, agora, { nomes }) => {
  const itens = estado.espelhoItens ?? [];
  if (!itens.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const interruptores = itens.find((item): item is AjustesDoEspelho => item.kind === 'ajustes')?.interruptores ?? SEM_INTERRUPTORES;

  const passadas = itens.flatMap(item => {
    if (item.kind !== 'manutencao' || item.arquivado || moraNaBoca(item)) return [];
    const manutencao = item as Manutencao, relogio = relogioDaManutencao(manutencao, diasDoCiclo(estado.habits, manutencao.id), hoje);
    return relogio.haDias !== null && relogio.emDias !== null && relogio.emDias < 0 && relogio.proximo ? [{ manutencao, haDias: relogio.haDias, emDias: relogio.emDias, proximo: relogio.proximo }] : [];
  }).sort((a, b) => a.emDias - b.emDias);
  if (passadas.length) {
    const [primeira] = passadas, uma = passadas.length === 1;
    recados.push({
      id: `espelho:cuidados:${passadas.map(({ manutencao, proximo }) => `${manutencao.id}@${proximo}`).join(',')}`, modulo: 'espelho', tipo: 'convite', peso: Math.min(-primeira.emDias, 30) / 5,
      titulo: uma
        ? (nomes ? `${primeira.manutencao.titulo}: faz ${primeira.haDias} dias` : `Um cuidado seu passou do prazo`)
        : `${passadas.length} cuidados passaram do prazo`,
      apoio: !uma && nomes ? nomesCurtos(passadas.map(({ manutencao }) => manutencao.titulo)) : undefined,
      acao: { rotulo: 'Ver o Espelho', rota: '/espelho' }, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
    });
  }

  const potes = produtosDe(itens).filter(produto => !produto.arquivado && produtoVisivel(produto, interruptores))
    .map(produto => ({ produto, situacao: situacaoDoProduto(produto, hoje) })).filter(item => item.situacao.aberto);
  const acabando = potes.filter(item => item.situacao.perto).sort((a, b) => (a.situacao.faltam as number) - (b.situacao.faltam as number));
  if (acabando.length) {
    const [primeiro] = acabando, um = acabando.length === 1, faltam = primeiro.situacao.faltam as number;
    recados.push({
      id: `espelho:acabando:${acabando.map(({ produto, situacao }) => `${produto.id}@${situacao.aberto!.id}`).join(',')}`, modulo: 'espelho', tipo: 'atencao', peso: 14 - Math.max(faltam, -7) / 2,
      titulo: um
        ? (nomes ? `${primeiro.produto.nome}: ${faltam < 0 ? 'deve estar acabando' : `acaba ${quando(faltam)}`}` : `Um produto ${faltam < 0 ? 'deve estar acabando' : `acaba ${quando(faltam)}`}`)
        : `${acabando.length} produtos acabando`,
      apoio: um ? 'Quer pôr na lista de compras?' : nomes ? nomesCurtos(acabando.map(({ produto }) => produto.nome)) : undefined,
      acao: { rotulo: 'Ver a prateleira', rota: '/espelho?aba=prateleira' }, dispensar: { dias: 7 }, maisTarde: { dias: 2 },
    });
  }

  // Peças paradas há meio ano: no máximo uma vez por mês, sem nome de peça.
  const paradas = interruptores.roupas ? pecasParadas(itens, hoje) : [];
  if (paradas.length) {
    recados.push({
      id: `espelho:paradas:${hoje.slice(0, 7)}`, modulo: 'espelho', tipo: 'convite', peso: 3,
      titulo: paradas.length === 1 ? 'Uma peça está parada há meio ano' : `${paradas.length} peças paradas há meio ano`,
      apoio: 'Doar, vender ou consertar?',
      acao: { rotulo: 'Ver o guarda-roupa', rota: '/espelho?aba=guarda-roupa' }, dispensar: { dias: 31 }, maisTarde: { dias: 7 },
    });
  }

  const vencidos = potes.filter(item => item.situacao.vencido);
  if (vencidos.length) {
    const [primeiro] = vencidos, um = vencidos.length === 1;
    recados.push({
      id: `espelho:validade:${vencidos.map(({ situacao }) => situacao.aberto!.id).join(',')}`, modulo: 'espelho', tipo: 'atencao', peso: 16,
      titulo: um ? (nomes ? `${primeiro.produto.nome} passou da validade depois de aberto` : 'Um produto passou da validade depois de aberto') : `${vencidos.length} produtos passaram da validade`,
      apoio: !um && nomes ? nomesCurtos(vencidos.map(({ produto }) => produto.nome)) : undefined,
      acao: { rotulo: 'Ver a prateleira', rota: '/espelho?aba=prateleira' }, dispensar: { dias: 30 }, maisTarde: { dias: 3 },
    });
  }
  return recados;
};
