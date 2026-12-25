/**
 * Negócio próprio, fase 1 (ADR-035): propostas e trabalhos, clientes, serviços e os dados do negócio. Cada coisa é um item de
 * `listasItens` sob `ID_DO_NEGOCIO`; as metas são as da Carreira, com a marca `negocio`. As horas ficam no Ofício e o dinheiro, no Cofre.
 * Nada aqui paga ponto novo. Puro.
 */
import type { Papel } from '@/lib/bestiario/papel';
import { linha, paragrafo, pedirNome, semVazios } from '@/lib/carreira/regras';
import { emReais } from '@/lib/cofre/dinheiro';
import type { Lancamento } from '@/lib/cofre/tipos';
import { pessoasDe, type ItemDoLacos } from '@/lib/lacos/tipos';
import {
  ID_DO_NEGOCIO, LIMITES, itensDaLista,
  type ClienteDoNegocio, type DadosDoNegocio, type EtapaDoTrabalho, type ItemDeLista, type LinhaDoTrabalho, type RecebidoDoTrabalho, type RegistroDasListas, type ServicoDoNegocio, type TrabalhoDoNegocio,
} from '@/lib/listas/tipos';

export const ROTA_DO_NEGOCIO = '/negocio';
export const MODULO_DO_NEGOCIO = 'modulo_negocio';
export const AREA_DO_NEGOCIO = 'area-empreendedorismo';
export const SUBAREA_DA_ENTREGA = 'sub-empreendedorismo-produto', SUBAREA_DAS_METAS_DO_NEGOCIO = 'sub-empreendedorismo-estrategia';
export const ID_DOS_DADOS = 'negocio:dados';
export const ABAS_DO_NEGOCIO = [{ id: 'trabalhos', rotulo: 'Trabalhos' }, { id: 'clientes', rotulo: 'Clientes' }, { id: 'servicos', rotulo: 'Serviços' }, { id: 'metas', rotulo: 'Metas' }] as const;
export type AbaDoNegocio = typeof ABAS_DO_NEGOCIO[number]['id'];
export const rotaDoNegocio = (aba: AbaDoNegocio) => aba === 'trabalhos' ? ROTA_DO_NEGOCIO : `${ROTA_DO_NEGOCIO}?aba=${aba}`;
export const rotaDoTrabalho = (id: string) => `${ROTA_DO_NEGOCIO}?trabalho=${encodeURIComponent(id)}`;

export const LINHAS_POR_TRABALHO = 40, RECEBIDOS_POR_TRABALHO = 60, VALOR_MAX = 100_000_000_00, QUANTIDADE_MAX = 10_000;

type Item<T> = ItemDeLista & { negocio: T };
export type Dados = Item<DadosDoNegocio>;
export type Servico = Item<ServicoDoNegocio>;
export type Cliente = Item<ClienteDoNegocio>;
export type TrabalhoFeito = Item<TrabalhoDoNegocio>;
const doTipo = <T extends { tipo: string }>(tipo: T['tipo']) => (registros: readonly RegistroDasListas[]) =>
  itensDaLista(registros, ID_DO_NEGOCIO).filter((item): item is Item<T & NonNullable<ItemDeLista['negocio']>> => item.negocio?.tipo === tipo);
export const dadosDoNegocio = (registros: readonly RegistroDasListas[]): Dados | undefined => doTipo<DadosDoNegocio>('dados')(registros).find(item => item.id === ID_DOS_DADOS);
export const servicosDe = (registros: readonly RegistroDasListas[]): Servico[] => doTipo<ServicoDoNegocio>('servico')(registros).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
export const clientesDe = doTipo<ClienteDoNegocio>('cliente');
export const trabalhosDoNegocio = doTipo<TrabalhoDoNegocio>('trabalho');

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const pedirDia = (dia: string | undefined, falta: string) => { if (dia && (!DIA.test(dia) || Number.isNaN(Date.parse(`${dia}T12:00:00Z`)))) throw new Error(falta); return dia || undefined; };
const pedirValor = (valor: number | null | undefined, falta: string, zero = false): number => {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < (zero ? 0 : 1) || valor > VALOR_MAX) throw new Error(falta);
  return valor;
};

// ── dados, serviços e clientes ──────────────────────────────────────────────────────────────────────────────────────────────────
export interface EntradaDosDados { nome: string; faz?: string; contato?: string }
export const conferirDados = (entrada: EntradaDosDados) => ({ nome: pedirNome(entrada.nome, 'Diga o nome do negócio.'), negocio: semVazios<DadosDoNegocio>({ tipo: 'dados', faz: linha(entrada.faz), contato: linha(entrada.contato, 200) }) });

/** `preco` em centavos. `null` é um valor que não deu para ler. */
export interface EntradaDeServico { nome: string; preco?: number | null; por?: string; sobre?: string }
export const conferirServico = (entrada: EntradaDeServico, parado?: true) => ({
  nome: pedirNome(entrada.nome, 'Diga o que você oferece.'),
  negocio: semVazios<ServicoDoNegocio>({ tipo: 'servico', preco: entrada.preco === undefined ? undefined : pedirValor(entrada.preco, 'Confira o preço.', true), por: linha(entrada.por, 40), sobre: paragrafo(entrada.sobre), parado }),
});
export const precoFalado = ({ negocio }: Pick<Servico, 'negocio'>) => negocio.preco === undefined ? 'Preço a combinar' : [emReais(negocio.preco), negocio.por && `por ${negocio.por}`].filter(Boolean).join(' ');

export interface EntradaDeCliente { nome: string; pessoaId?: string; falar?: string; nota?: string }
export const conferirCliente = (entrada: EntradaDeCliente) => ({ nome: pedirNome(entrada.nome, 'Diga quem é.'), nota: linha(entrada.nota, LIMITES.nota), negocio: semVazios<ClienteDoNegocio>({ tipo: 'cliente', pessoaId: entrada.pessoaId || undefined, falar: linha(entrada.falar, 120) }) });
/** O nome de agora no Laços, quando a pessoa ainda está lá. */
export const nomeDoCliente = (cliente: Cliente, lacos: readonly ItemDoLacos[]) => pessoasDe(lacos).find(pessoa => pessoa.id === cliente.negocio.pessoaId)?.apelido ?? cliente.nome;
/** Para quem é: o cliente ou, se ele foi apagado, o nome que ficou no trabalho. */
export function paraQuem(trabalho: TrabalhoFeito, registros: readonly RegistroDasListas[], lacos: readonly ItemDoLacos[]): string {
  const cliente = clientesDe(registros).find(item => item.id === trabalho.negocio.clienteId);
  return cliente ? nomeDoCliente(cliente, lacos) : trabalho.negocio.para ?? '';
}

// ── propostas e trabalhos ───────────────────────────────────────────────────────────────────────────────────────────────────────
export const ETAPAS_DO_TRABALHO: ReadonlyArray<{ id: EtapaDoTrabalho; nome: string }> = [
  { id: 'proposta', nome: 'Montando a proposta' }, { id: 'enviada', nome: 'Proposta enviada' }, { id: 'andamento', nome: 'Em andamento' }, { id: 'entregue', nome: 'Entregue' }, { id: 'nao', nome: 'Não fechou' },
];
export const nomeDaEtapa = (id: EtapaDoTrabalho) => (ETAPAS_DO_TRABALHO.find(etapa => etapa.id === id) ?? ETAPAS_DO_TRABALHO[0]).nome;

/** `texto` vai para a proposta; `nota` é só da pessoa e nunca sai. */
export interface EntradaDeTrabalhoDoNegocio { nome: string; clienteId?: string; validade?: string; entrega?: string; texto?: string; nota?: string }
export const conferirTrabalhoDoNegocio = (entrada: EntradaDeTrabalhoDoNegocio) => ({
  nome: pedirNome(entrada.nome, 'Dê um nome ao trabalho.'), nota: linha(entrada.nota, LIMITES.nota),
  negocio: { clienteId: entrada.clienteId || undefined, validade: pedirDia(entrada.validade, 'Confira até quando vale.'), entrega: pedirDia(entrada.entrega, 'Confira o dia da entrega.'), texto: paragrafo(entrada.texto) },
});
export interface EntradaDeLinha { texto: string; quantidade?: number | null; valor?: number | null; servicoId?: string }
export function conferirLinha(entrada: EntradaDeLinha): Omit<LinhaDoTrabalho, 'id'> {
  const quantidade = entrada.quantidade === undefined ? 1 : entrada.quantidade;
  if (quantidade === null || !Number.isFinite(quantidade) || quantidade < .01 || quantidade > QUANTIDADE_MAX) throw new Error('Confira a quantidade.');
  return semVazios({ texto: pedirNome(entrada.texto, 'Diga o que está incluído.'), quantidade: Math.round(quantidade * 100) / 100, valor: pedirValor(entrada.valor, 'Confira o valor.', true), servicoId: entrada.servicoId || undefined });
}
export function conferirRecebido(entrada: { valor?: number | null; dia: string }, hoje: string): Omit<RecebidoDoTrabalho, 'id'> {
  const dia = pedirDia(entrada.dia, 'Confira o dia.');
  if (!dia) throw new Error('Diga o dia.');
  if (dia > hoje) throw new Error('Anote o que já recebeu: a data não pode ser no futuro.');
  return { valor: pedirValor(entrada.valor, 'Confira o valor.'), dia };
}

export const totalDaLinha = (item: Pick<LinhaDoTrabalho, 'quantidade' | 'valor'>) => Math.round(item.quantidade * item.valor);
export const totalDo = (trabalho: Pick<TrabalhoFeito, 'negocio'>) => (trabalho.negocio.linhas ?? []).reduce((soma, item) => soma + totalDaLinha(item), 0);
/** O recebido que está no Cofre vale como está lá: ajustar o lançamento ajusta aqui. Apagado de lá, fica o que foi anotado. */
export function recebidosDo(trabalho: Pick<TrabalhoFeito, 'negocio'>, lancamentos: readonly Lancamento[]) {
  return (trabalho.negocio.recebidos ?? []).map(item => {
    const noCofre = item.lancamentoId ? lancamentos.find(outro => outro.id === item.lancamentoId) : undefined;
    return { id: item.id, valor: noCofre?.valor ?? item.valor, dia: noCofre?.dia ?? item.dia, noCofre: !!noCofre };
  }).sort((a, b) => b.dia.localeCompare(a.dia));
}
export const recebidoDo = (trabalho: Pick<TrabalhoFeito, 'negocio'>, lancamentos: readonly Lancamento[]) => recebidosDo(trabalho, lancamentos).reduce((soma, item) => soma + item.valor, 0);
export const faltaDo = (trabalho: Pick<TrabalhoFeito, 'negocio'>, lancamentos: readonly Lancamento[]) => Math.max(0, totalDo(trabalho) - recebidoDo(trabalho, lancamentos));

export interface QuadroDoNegocio { conversa: TrabalhoFeito[]; andamento: TrabalhoFeito[]; esperando: TrabalhoFeito[]; encerrados: TrabalhoFeito[]; aReceber: number; noMes: number }
/** Onde está cada trabalho. A receber: o que falta do que já foi combinado; proposta não conta como dinheiro. */
export function quadroDoNegocio(registros: readonly RegistroDasListas[], lancamentos: readonly Lancamento[], hoje: string): QuadroDoNegocio {
  const quadro: QuadroDoNegocio = { conversa: [], andamento: [], esperando: [], encerrados: [], aReceber: 0, noMes: 0 }, mes = hoje.slice(0, 7);
  for (const trabalho of trabalhosDoNegocio(registros)) {
    const { etapa } = trabalho.negocio, falta = faltaDo(trabalho, lancamentos);
    (etapa === 'proposta' || etapa === 'enviada' ? quadro.conversa : etapa === 'andamento' ? quadro.andamento : etapa === 'entregue' && falta ? quadro.esperando : quadro.encerrados).push(trabalho);
    if (etapa === 'andamento' || etapa === 'entregue') quadro.aReceber += falta;
    for (const item of recebidosDo(trabalho, lancamentos)) if (item.dia.startsWith(mes)) quadro.noMes += item.valor;
  }
  const porData = (campo: 'validade' | 'entrega') => (a: TrabalhoFeito, b: TrabalhoFeito) => (a.negocio[campo] ?? '9999').localeCompare(b.negocio[campo] ?? '9999') || a.negocio.mudou.localeCompare(b.negocio.mudou);
  quadro.conversa.sort(porData('validade')); quadro.andamento.sort(porData('entrega')); quadro.esperando.sort((a, b) => a.negocio.mudou.localeCompare(b.negocio.mudou)); quadro.encerrados.sort((a, b) => b.negocio.mudou.localeCompare(a.negocio.mudou));
  return quadro;
}

export const quantidadeFalada = (quantidade: number) => quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const inteira = (dia: string) => dia.split('-').reverse().join('/');
/** A proposta para mandar ao cliente. Só entra o que é para ele: nunca as anotações, o contato dele nem o que já foi recebido. */
export function papelDaProposta(trabalho: TrabalhoFeito, registros: readonly RegistroDasListas[], lacos: readonly ItemDoLacos[]): Papel {
  const { linhas = [], validade, entrega, texto } = trabalho.negocio, dados = dadosDoNegocio(registros), cliente = paraQuem(trabalho, registros, lacos);
  const secao = (titulo: string, conteudo: (string | false | undefined)[]) => { const cheias = conteudo.filter((item): item is string => !!item); return cheias.length ? [{ titulo, linhas: cheias }] : []; };
  return { titulo: `Proposta: ${trabalho.nome}`, apoio: [dados?.nome, dados?.negocio.faz, dados?.negocio.contato].filter(Boolean).join(' · ') || undefined, secoes: [
    ...secao('Para', [cliente]), ...secao('Sobre o trabalho', texto?.split('\n').map(item => item.trim()) ?? []),
    ...secao('O que está incluído', linhas.map(item => item.quantidade === 1 ? `${item.texto}: ${emReais(item.valor)}` : `${item.texto}, ${quantidadeFalada(item.quantidade)} × ${emReais(item.valor)}: ${emReais(totalDaLinha(item))}`)),
    ...secao('Total', [linhas.length > 0 && emReais(totalDo(trabalho))]), ...secao('Prazos', [entrega && `Entrega: ${inteira(entrega)}`, validade && `Proposta válida até ${inteira(validade)}`]),
  ] };
}
