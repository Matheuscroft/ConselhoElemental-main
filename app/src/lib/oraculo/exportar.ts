/**
 * Exportar o Oráculo (ADR-014, fase 4), pela regra da Maré: só por ação da pessoa, e as perguntas e as anotações
 * ficam fora a menos que ela marque. Anotação é todo texto livre dela: a da leitura, a de cada carta na mesa, a
 * resposta da revisita, "minha anotação" sobre a carta e a nota do cuidado. CSV (uma linha por carta virada) e
 * JSON (tudo, com ids estáveis e nomes, para ler sem o app).
 */
import { cartaPorId } from './cartas';
import type { CuidadoDoBaralho } from './cuidado';
import type { EstudoDaCarta } from './estudo';
import type { Leitura } from './leitura';
import type { NotaDaCarta } from './notas';
import type { TiragemPropria } from './tiragens-proprias';
import type { MeuBaralho } from './meus-baralhos';
import { artePorId, resumoDaConsulta, type Consulta } from './outras-artes';

export interface OpcoesDeExportacao { incluirPerguntas: boolean; incluirAnotacoes: boolean }
export interface OraculoParaExportar {
  leituras: readonly Leitura[];
  notas: readonly NotaDaCarta[];
  tiragens: readonly TiragemPropria[];
  cuidados: readonly CuidadoDoBaralho[];
  estudo: readonly EstudoDaCarta[];
  baralhos?: readonly MeuBaralho[];
  consultas?: readonly Consulta[];
}

const BOM = String.fromCharCode(0xFEFF);
/** Campo de CSV: aspas dobradas e, contra fórmula em planilha, um apóstrofo antes de = + - @. */
const campo = (texto: string) => {
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[",\n\r;]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};
const nomeDaCarta = (id: string) => cartaPorId(id)?.nome ?? id;
const MODO = { fisica: 'física', virtual: 'virtual' } as const;
const ESTADO = { aberta: 'em andamento', concluida: 'concluída', 'nao-terminada': 'não terminada' } as const;
const emOrdem = (leituras: readonly Leitura[]) => [...leituras].sort((a, b) => a.dia.localeCompare(b.dia) || a.registradaEm.localeCompare(b.registradaEm));
const so = <T,>(incluir: boolean, valor: T | undefined) => incluir && valor ? valor : undefined;

/** CSV com BOM (abre certo no Excel): uma linha por carta virada; a leitura sem carta virada sai numa linha só. */
export function paraCsv(leituras: readonly Leitura[], { incluirPerguntas, incluirAnotacoes }: OpcoesDeExportacao): string {
  const cabecalho = ['dia', 'registrada_em', 'modo', 'estado', 'tiragem', 'baralho', 'posicao', 'carta_id', 'carta', 'invertida', 'revisitar_em',
    ...(incluirPerguntas ? ['pergunta'] : []), ...(incluirAnotacoes ? ['anotacao_da_carta', 'anotacao_da_leitura', 'resposta_da_revisita'] : [])];
  const linhas = emOrdem(leituras).flatMap(leitura => {
    const viradas = leitura.mesa.filter(item => item.virada);
    const nomeDaPosicao = (id: string) => leitura.tiragem.posicoes.find(posicao => posicao.id === id)?.nome ?? id;
    const comum = (item?: Leitura['mesa'][number]) => [
      leitura.dia, leitura.registradaEm, MODO[leitura.modo], ESTADO[leitura.estado], leitura.cartaDoDia ? 'Carta do dia' : leitura.tiragem.nome,
      leitura.modo === 'virtual' ? 'do app' : leitura.baralho?.nome ?? '',
      item ? nomeDaPosicao(item.posicao) : '', item?.carta ?? '', item ? nomeDaCarta(item.carta) : '', item ? (item.invertida ? 'sim' : 'não') : '',
      leitura.revisita?.dia ?? '',
      ...(incluirPerguntas ? [leitura.pergunta ?? ''] : []),
      ...(incluirAnotacoes ? [item?.anotacao ?? '', leitura.anotacao ?? '', leitura.revisita?.resposta ?? ''] : []),
    ];
    return (viradas.length ? viradas.map(comum) : [comum()]).map(linha => linha.map(campo).join(','));
  });
  return `${BOM}${[cabecalho.join(','), ...linhas].join('\r\n')}\r\n`;
}

/** JSON com tudo do Oráculo: leituras, tiragens próprias, anotações das cartas, cuidados e estudo. */
export function paraJson(oraculo: OraculoParaExportar, { incluirPerguntas, incluirAnotacoes }: OpcoesDeExportacao, agora = new Date()): string {
  return JSON.stringify({
    origem: 'Conselho Elemental · Oráculo', exportadoEm: agora.toISOString(),
    incluiPerguntas: incluirPerguntas, incluiAnotacoes: incluirAnotacoes,
    leituras: emOrdem(oraculo.leituras).map(leitura => ({
      dia: leitura.dia, registradaEm: leitura.registradaEm, modo: leitura.modo, estado: leitura.estado,
      ...(leitura.cartaDoDia ? { cartaDoDia: true } : {}), ...(leitura.ritual ? { ritual: true } : {}),
      tiragem: { id: leitura.tiragem.id, nome: leitura.tiragem.nome }, baralho: leitura.baralho,
      pergunta: so(incluirPerguntas, leitura.pergunta),
      cartas: leitura.mesa.filter(item => item.virada).map(item => ({
        posicao: { id: item.posicao, nome: leitura.tiragem.posicoes.find(posicao => posicao.id === item.posicao)?.nome ?? item.posicao },
        carta: { id: item.carta, nome: nomeDaCarta(item.carta) }, invertida: item.invertida,
        anotacao: so(incluirAnotacoes, item.anotacao),
      })),
      anotacao: so(incluirAnotacoes, leitura.anotacao),
      revisita: leitura.revisita && { prazo: leitura.revisita.prazo, dia: leitura.revisita.dia, respondidaEm: leitura.revisita.respondidaEm, resposta: so(incluirAnotacoes, leitura.revisita.resposta) },
    })),
    tiragensProprias: oraculo.tiragens.map(tiragem => ({ id: tiragem.id, nome: tiragem.nome, descricao: tiragem.descricao, posicoes: tiragem.posicoes.map(({ id, nome, pergunta }) => ({ id, nome, pergunta })) })),
    anotacoesDasCartas: incluirAnotacoes ? oraculo.notas.map(nota => ({ carta: { id: nota.carta, nome: nomeDaCarta(nota.carta) }, texto: nota.texto, atualizadaEm: nota.atualizadaEm })) : undefined,
    cuidadosDoBaralho: [...oraculo.cuidados].sort((a, b) => a.dia.localeCompare(b.dia)).map(cuidado => ({ tipo: cuidado.tipo, dia: cuidado.dia, baralho: cuidado.baralho, nota: so(incluirAnotacoes, cuidado.nota) })),
    outrasArtes: [...oraculo.consultas ?? []].sort((a, b) => a.dia.localeCompare(b.dia)).map(item => ({ arte: artePorId(item.arte)?.nome ?? item.arte, dia: item.dia, registradaEm: item.registradaEm, resultado: item.visto ? item.onde : resumoDaConsulta(item), pergunta: so(incluirPerguntas, item.pergunta), oQueApareceu: so(incluirAnotacoes, item.visto), anotacao: so(incluirAnotacoes, item.anotacao) })),
    meusBaralhos: (oraculo.baralhos ?? []).map(({ id, nome, nota, guardado }) => ({ id, nome, nota, guardado })),
    estudo: oraculo.estudo.map(item => ({ carta: { id: item.carta, nome: nomeDaCarta(item.carta) }, caixa: item.caixa, proxima: item.proxima, acertos: item.acertos, erros: item.erros })),
  }, null, 2);
}
